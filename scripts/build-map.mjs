// scripts/build-map.mjs — 대시보드 「업체 지도」 자료
//
// 제조업 누적 명단(makers-ledger.json)의 업체마다 시·군·구 칸과 지도 좌표를 붙여 data/growth/map-firms.json으로 낸다.
//   · 시·군·구는 주소 글자로 정한다(좌표가 없어도 전부 센다). 경계 그림은 map-areas.json(고정 파일, 통계청 2018년 경계).
//     2018년 뒤 바뀐 구역: 인천 서구 → 서해구·검단구, 인천 중구·동구 → 제물포구·영종구, 군위군 → 대구, 광주+전남 → 전남광주.
//     앞의 둘은 주소에 옛 이름과 새 이름이 섞여 있어 한 칸으로 합친다. 구가 있는 시(수원·화성 등)는 시 단위로 본다.
//   · 좌표는 카카오 주소 검색(배포 프록시)으로 한 번만 받아 map-coords.json에 쌓는다. GEO=0이면 새로 받지 않는다.
// 사용: node scripts/build-map.mjs   (GEO=이번에 좌표를 받을 업체 수, 기본 0)
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('data/growth');
const SITE = (process.env.SITE || 'https://vendor-scout-gilt.vercel.app').replace(/\/$/, '');
const GEO = Number(process.env.GEO) || 0;
const BUDGET = 12 * 60000, t0 = Date.now();
const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch { return null; } };
const notice = (t) => console.log(`::notice::${t}`);
const nk = (s) => String(s || '').replace(/\(주\)|㈜|주식회사|유한회사|\(유\)|농업회사법인|\s/g, '').toLowerCase();
const today = new Date().toISOString().slice(0, 10);

const SIDO = { 서울: '서울', 부산: '부산', 대구: '대구', 인천: '인천', 대전: '대전', 울산: '울산', 세종: '세종', 경기: '경기', 강원: '강원', 충청북: '충북', 충북: '충북',
  충청남: '충남', 충남: '충남', 전북: '전북', 전라북: '전북', 전남: '전남광주', 전라남: '전남광주', 광주: '전남광주', 경상북: '경북', 경북: '경북', 경상남: '경남', 경남: '경남', 제주: '제주' };
export function areaOf(addr) {
  const w = String(addr || '').trim().split(/\s+/);
  const sd = SIDO[Object.keys(SIDO).sort((a, b) => b.length - a.length).find((k) => (w[0] || '').startsWith(k))];
  if (!sd) return null;
  let n = w[1] || '';
  if (sd === '세종') n = '세종시';
  if (sd === '인천' && /^(서구|서해구|검단구)$/.test(n)) n = '서해구·검단구';
  if (sd === '인천' && /^(중구|동구|제물포구|영종구)$/.test(n)) n = '제물포구·영종구';
  if (sd === '인천' && n === '남구') n = '미추홀구';
  if (sd === '전남광주' && /구$/.test(n)) n = `광주 ${n}`;
  return n === '군위군' ? '대구|군위군' : `${sd}|${n}`;
}

function variants(a) {
  const s = String(a || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const road = s.match(/^(.*?\S(?:로|길)\s*\d+(?:-\d+)?)/), lot = s.match(/^(.*?\S(?:동|리|가)\s*(?:산\s*)?\d+(?:-\d+)?)/);
  return [...new Set([s, road && road[1], lot && lot[1]].filter(Boolean))];
}
// 찾음 [경도, 위도] · 주소를 못 찾음 null · 연결 실패는 예외(다음 실행에서 다시)
async function locate(a) {
  for (const q of variants(a)) {
    const r = await fetch(`${SITE}/api/proxy?service=kakaoGeocode&${new URLSearchParams({ query: q })}`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    if (!Array.isArray(j.documents)) throw new Error(j.error || '응답 형식 오류');
    // 번지까지 맞은 결과만 — 시·동 이름만 맞으면 엉뚱한 한가운데에 찍힌다
    const d = j.documents.find((x) => /^(ROAD|REGION)_ADDR$/.test(x.address_type || '') && Number(x.x) && Number(x.y));
    if (d) return [Math.round(Number(d.x) * 1e6) / 1e6, Math.round(Number(d.y) * 1e6) / 1e6];
  }
  return null;
}

async function main() {
  const L = read('makers-ledger.json'), M = read('map-areas.json');
  if (!L || !L.firms || !M) { notice('업체 지도: 명단이나 경계 파일이 없어 건너뜀'); return; }
  const live = Object.entries(L.firms).filter(([, r]) => !r.g);
  const C = read('map-coords.json') || {};
  const addr = (r) => r.ad || r.a || '';

  // ① 좌표 — 아직 없거나 주소가 바뀐 업체만
  const todo = live.filter(([id, r]) => /\d/.test(addr(r)) && (!C[id] || C[id][0] !== addr(r))).slice(0, GEO);
  let i = 0, got = 0, none = 0, bad = 0, streak = 0, why = '';
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < todo.length && streak < 15 && Date.now() - t0 < BUDGET) {
      const [id, r] = todo[i++];
      try { const p = await locate(addr(r)); C[id] = p ? [addr(r), ...p] : [addr(r)]; if (p) got++; else none++; streak = 0; } catch (e) { bad++; streak++; why = e.message; }
    }
  }));
  Object.keys(C).forEach((id) => { if (!L.firms[id] || L.firms[id].g) delete C[id]; });
  if (todo.length) fs.writeFileSync(path.join(OUT, 'map-coords.json'), `{\n${Object.entries(C).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`);

  // ② 업체 줄
  const P = M.find((x) => x.t === 'proj'), sgg = M.filter((x) => x.t === 'sgg'), idx = new Map(sgg.map((x, k) => [`${x.s}|${x.n}`, k]));
  const S = read('signals.json'), score = new Map(((S && S.rows) || []).map((r) => [r.id, r.score]));
  const SL = read('signals-ledger.json'), gmp = (SL && SL.gmp && SL.gmp.seen) || {};
  const inGmp = (bz) => { const g = gmp[bz]; return !!g && (!g.l || g.l === SL.gmp.at); };   // 명단에서 빠진 곳은 뺀다
  const N = read('latest.json'), nps = new Map(), T = N ? N.months.length - 1 : 0;
  ((N && N.rows) || []).filter((r) => !r.temp).forEach((r) => new Set([nk(r.nm), nk(r.mfdsName)].filter(Boolean)).forEach((k) => {
    const key = `${r.bz6}|${k}`, o = nps.get(key) || [null, null];
    [T, T - 3].forEach((m, j) => { if (r.s[m] != null) o[j] = (o[j] || 0) + r.s[m]; }); nps.set(key, o);
  }));
  const lost = [], far = [];
  const rows = live.map(([id, r]) => {
    const a = idx.get(areaOf(addr(r)));
    if (a == null) { lost.push(addr(r)); return null; }
    let x = null, y = null;
    const c = C[id];
    if (c && c.length === 3) {
      x = Math.round((P.k * c[1] * Math.PI / 180 + P.tx) * 1e3) / 1e3; y = Math.round((P.ty - P.k * Math.log(Math.tan(Math.PI / 4 + c[2] * Math.PI / 360))) * 1e3) / 1e3;
      const b = sgg[a].b;                       // 좌표가 그 시·군·구 밖이면 쓰지 않는다
      if (x < b[0] - 3 || x > b[2] + 3 || y < b[1] - 3 || y > b[3] + 3) { far.push(`${r.n} ${addr(r)}`); x = y = null; }
    }
    const p = nps.get(`${String(r.bz).slice(0, 6)}|${nk(r.n)}`) || [null, null];
    return [id, r.n, addr(r).split(/\s+/).slice(1).join(' '), a, r.p || '', score.get(id) || 0, inGmp(r.bz) ? 1 : 0, p[0], p[0] != null && p[1] != null ? p[0] - p[1] : null, r.bz || '', x, y];
  }).filter(Boolean);
  const loc = rows.filter((r) => r[10] != null).length;
  const doc = { at: L.at || today, npsYm: N ? N.ym : null, scoreAt: S ? S.at : null, total: rows.length, located: loc, gmpN: (SL && SL.gmp && SL.gmp.n) || null, gmpCo: (SL && SL.gmp && SL.gmp.co) || null };
  fs.writeFileSync(path.join(OUT, 'map-firms.json'), `[\n${[doc, ...rows].map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
  if (lost.length) console.log('시·군·구를 못 정한 주소', lost.slice(0, 10));
  if (far.length) console.log('좌표가 구역 밖', far.length, far.slice(0, 5));
  notice(`업체 지도 ${rows.length}곳(구역 미상 ${lost.length}) · 위치 확인 ${loc}곳 · 이번 좌표 ${got}곳, 주소 못 찾음 ${none}, 연결 실패 ${bad}${why ? `(${why})` : ''}`);
}
main().catch((e) => { console.error(e); notice(`업체 지도 실패: ${e.message}`); process.exit(1); });
