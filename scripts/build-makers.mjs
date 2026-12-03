// scripts/build-makers.mjs — 화장품 제조업 명단 누적 관리(매주 + 조회 요청 때)
//
// 식약처 화장품 제조업 공개 API(CsmtcsMfcrtrInfoService02 · 2026-12에 01에서 바뀜)의 명단을 받아, 지난번까지 쌓아 둔 누적 명단과 비교한다.
//   data/growth/makers-ledger.json — 누적 명단(업체별 처음 본 날·마지막으로 본 날·빠진 날) + 실행 기록
//   data/growth/makers.json        — 대시보드용 요약(신규·빠진 업체, 월별 신규 허가)
// 명단에는 폐업·상태 칸이 없다(2026-10 확인: INDUTY·ENTP_SEQ·ENTP_NAME·ENTP_PERMIT_DATE·FACTORY_ADDR·BIZRNO뿐).
// 빠진 업체는 지난번 명단과 비교해야만 알 수 있어 누적 명단을 저장소에 남긴다.
// 허가일은 4,318곳 모두에 있고 하루 전 허가분까지 반영돼 있었다(2026-10-08 진단).
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('data/growth');
const KEY = process.env.DATA_GO_KR_API_KEY;
const DAY = 864e5;
const NED_MAX = 40;                    // 대시보드에 띄울 신규 업체 중 번지 주소를 받아 올 수
// 근처 업체 지도는 명단 전체의 번지 주소가 필요하다(공개 API는 시·군까지만 준다).
// 한 번에 다 받으면 오래 걸리므로 매 실행 이만큼씩 채워 몇 주에 걸쳐 명단을 메운다.
const NED_BACKFILL = Number(process.env.NED_BACKFILL) || 400;   // 주간 makers.yml은 더 크게(1500)
// 제조소 주소를 전부(ads) 받도록 바꾼 판 — 이 값이 아닌 업체는 다시 받는다(예전엔 첫 곳만, 목록 주소만 봤다)
// 3: 상호가 아니라 식약처 업체 일련번호(entpSeq)로 주소를 고른다 — 이름이 같은 두 업체(이시스코스메틱·(주)이시스코스메틱)가
//    한 업체의 주소를 함께 쓰던 문제(2026-12)를 고치면서 전부 다시 받는다
const AD_V = 3;
const log = (...a) => console.log('[makers]', ...a);
const notice = (t) => console.log(`::notice::${String(t).replace(/%/g, '%25').replace(/\r?\n/g, ' ').slice(0, 4000)}`);
const nk = (s) => String(s || '').replace(/\(주\)|㈜|주식회사|유한회사|\(유\)|농업회사법인|\s/g, '').toLowerCase();
const ymd = (t) => new Date(t).toISOString().slice(0, 10);
const d8 = (s) => String(s || '').replace(/\D/g, '').slice(0, 8);
const iso8 = (s) => (s && s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : null);
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch { return null; } };

// HTML 엔티티(&#39; &quot; 등)를 글자로 — 안 풀면 「르수아(L'e sua)」가 상호 변경으로 잡힌다
const decodeEnt = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d))).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// 의약품안전나라 목록은 상호 뒤에 영업 상태를 붙인다 — 「아롱공방(휴업)」. 상호와 상태를 나눈다
const STATUS_RE = /\s*\((휴업|폐업|취소|말소|정지)\)\s*$/;
const splitStatus = (n) => { const m = String(n || '').match(STATUS_RE); return { n: String(n || '').replace(STATUS_RE, '').trim(), st: m ? m[1] : null }; };

async function fetchOk(url, init = {}, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (e) { last = e; await new Promise((res) => setTimeout(res, 1500 * (i + 1))); }
  }
  throw last;
}

// 식약처 명단 전체(제조·책임판매·맞춤형) — 책임판매 기록은 '기존 책임판매업자가 제조에 진입' 표시에 쓴다
async function register() {
  const BASE = 'https://apis.data.go.kr/1471000/CsmtcsMfcrtrInfoService02/getCsmtcsMfcrtrInfoList02';
  const page = async (n) => {
    const q = new URLSearchParams({ serviceKey: KEY, type: 'json', pageNo: String(n), numOfRows: '500' });
    const j = await (await fetchOk(`${BASE}?${q}`)).json();
    const b = j.body || (j.response && j.response.body) || {};
    let it = b.items; if (it && it.item) it = it.item;
    it = Array.isArray(it) ? it : (it ? [it] : []);
    return { total: Number(b.totalCount) || 0, items: it.map((x) => (x && x.item && typeof x.item === 'object' ? x.item : x)) };
  };
  const first = await page(1);
  const pages = Math.ceil(first.total / 500);
  const all = [...first.items];
  for (let p = 2; p <= pages; p += 4) {
    // 한 쪽이라도 실패하면 그 쪽 업체가 전부 '빠짐'으로 잡힌다 — 실패를 삼키지 않고 실행을 멈춘다
    const got = await Promise.all([p, p + 1, p + 2, p + 3].filter((x) => x <= pages).map((x) => page(x)));
    got.forEach((g) => all.push(...g.items));
  }
  if (all.length < first.total * 0.98) throw new Error(`명단을 다 받지 못했습니다 (${all.length}/${first.total})`);
  return { all, total: first.total };
}

// 의약품안전나라 목록 화면 — 번지까지 있는 제조소 주소(공개 API는 시·군까지만)
// 식약처 CGMP(우수화장품 제조 및 품질관리기준) 적합업소 — 항목 이름이 확정되지 않아(BSSH_NM·ENTP_NAME 등)
// 레코드의 모든 값을 상호 키로 바꿔 모은다. 사전검증 리포트(matchByName)와 같은 방식이다.
async function gmpNames() {
  const BASE = 'https://apis.data.go.kr/1471000/CsmtcsGmpStbltCompInfo/getCsmtcsGmpStbltCompInfo';
  const page = async (n) => {
    const q = new URLSearchParams({ serviceKey: KEY, type: 'json', pageNo: String(n), numOfRows: '500' });
    const j = await (await fetchOk(`${BASE}?${q}`)).json();
    const b = j.body || (j.response && j.response.body) || {};
    let it = b.items; if (it && it.item) it = it.item;
    it = Array.isArray(it) ? it : (it ? [it] : []);
    return { total: Number(b.totalCount) || 0, items: it.map((x) => (x && x.item && typeof x.item === 'object' ? x.item : x)) };
  };
  const first = await page(1);
  const all = [...first.items];
  for (let p = 2; p <= Math.ceil(first.total / 500); p++) all.push(...(await page(p)).items);
  const names = new Set();
  all.forEach((x) => Object.values(x || {}).forEach((v) => { const k = nk(v); if (k.length >= 2 && !/^\d+$/.test(k)) names.add(k); }));
  return { names, n: all.length };
}

// 한 줄에 여러 제조소가 이어진 주소를 곳별로 나눈다 — app.js splitSiteAddrs와 같은 규칙
function splitSites(str) {
  const SIDO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/;
  const out = [];
  String(str || '').split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean).forEach((tok) => {
    const prev = out[out.length - 1];
    if (SIDO.test(tok) || !prev) { out.push(tok); return; }
    const road = prev.match(/^(.*?\s)([가-힣A-Za-z0-9]+?)(\d+)(번?길)\s*\d/);
    if (/^\d+번?길\s*\d/.test(tok) && road) { out.push(`${road[1]}${road[2]}${tok}`); return; }
    const region = prev.match(/^(.*?(?:읍|면|동|가)\s)/) || prev.match(/^(.*?(?:시|군|구)\s)/);
    if (/^[가-힣A-Za-z0-9]+(?:로|길)\s*\d/.test(tok) && region) out.push(`${region[1]}${tok}`);
  });
  // 도로명 번호 뒤의 동·층은 떼어 낸다(좌표는 번호까지로 찾는다)
  return out.map((b) => { const t = b.replace(/\s+/g, ' ').trim(); const m = t.match(/^(.*?(?:로|길)\s*\d+(?:-\d+)?)(?:\s|$)/); return (m ? m[1] : t).slice(0, 120); });
}

// 의약품안전나라에서 제조소 주소를 전부 받는다. 목록의 주소 칸이 빈 업체가 많아(콜마스크 등 절반쯤)
// 상세 화면의 「공장정보」 표를 먼저 보고, 없으면 목록 주소를 쓴다.
const NEDRUG = 'https://nedrug.mfds.go.kr';
async function nedrugAddrs(name, seq, known) {
  const nm = String(name || '').replace(/\(주\)|㈜|주식회사/g, '').trim();
  const url = `${NEDRUG}/pbp/CCBBA01/getList?searchYn=true&page=1&limit=50&cobCode=V&entpName=${encodeURIComponent(nm)}`;
  const UA = { headers: { 'User-Agent': 'Mozilla/5.0 vendor-scout' } };
  // 전체 목록에서 이미 이 업체 줄(일련번호 일치)을 받았으면 검색을 건너뛴다
  const html = known ? '' : await (await fetchOk(url, UA, 2)).text();
  const txt = (h) => decodeEnt(String(h || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => {
    const href = (m[1].match(/href=["']([^"']*getItem[^"']*)["']/i) || [])[1];
    if (!href) return null;
    const tds = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => txt(x[1]));
    return { href: href.replace(/&amp;/g, '&'), name: tds[1] || '', addr: tds[4] || '', seq: (href.match(/entpSeq=(\d+)/) || [])[1] || '' };
  }).filter(Boolean);
  // 같은 이름이 둘 이상일 수 있다 — 업체 일련번호가 맞는 줄만. 번호가 없으면 이름이 같은 줄이 하나일 때만
  const same = rows.filter((r) => nk(r.name) === nk(name));
  const hit = known || rows.find((r) => seq && r.seq === String(seq)) || (same.length === 1 ? same[0] : null);
  if (!hit) return [];
  let fac = [];
  try {
    const h = await (await fetchOk(`${NEDRUG}${hit.href.startsWith('/') ? '' : '/'}${hit.href}`, UA, 2)).text();
    const at = h.search(/공장정보/);
    const seg = at >= 0 ? h.slice(at, at + 20000) : '';
    fac = [...seg.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => txt(x[1])))
      .filter((tds) => tds.length >= 2 && /(시|군|구|도)\s/.test(tds[1])).map((tds) => tds[1]);
  } catch { /* 목록 주소로 */ }
  const src = fac.length ? fac : (hit.addr ? [hit.addr] : []);
  return [...new Set(src.flatMap(splitSites))].filter((a) => /\d/.test(a)).slice(0, 8);
}

// 의약품안전나라 화장품제조업 전체 목록 — 공개 API는 폐업·취소된 업체를 한동안 남겨 둔다
// (2026-11-30 확인: API 4,155곳 중 10곳이 의약품안전나라에 없음, 반대 경우 0곳). 사이트 목록을 기준으로 삼는다.
async function nedrugList() {
  const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' } };
  const txt = (h) => decodeEnt(String(h || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const page = async (p) => (await fetchOk(`${NEDRUG}/pbp/CCBBA01/getList?searchYn=true&page=${p}&limit=100&cobCode=V&sort=&sortOrder=`, UA, 3)).text();
  const rows = (h) => [...h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => {
    const href = (m[1].match(/href=["']([^"']*getItem[^"']*)["']/i) || [])[1];
    if (!href) return null;
    const tds = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => txt(x[1]));
    const ns = splitStatus(tds[1]);
    return { seq: (href.match(/entpSeq=(\d+)/) || [])[1] || '', href: href.replace(/&amp;/g, '&'), n: ns.n, st: ns.st, ind: tds[2] || '', p: d8(tds[3]), a: tds[4] || '' };
  }).filter((r) => r && r.seq);
  const first = await page(1);
  const total = Number(((txt(first).match(/총\s*([\d,]+)\s*건/) || [])[1] || '').replace(/,/g, '')) || 0;
  if (!total) throw new Error('총 건수를 읽지 못함');
  const all = rows(first);
  const pages = Math.ceil(total / 100);
  for (let p = 2; p <= pages; p += 4) {
    const got = await Promise.all([p, p + 1, p + 2, p + 3].filter((x) => x <= pages).map(page));
    got.forEach((h) => all.push(...rows(h)));
  }
  const map = new Map(all.filter((r) => /제조/.test(r.ind) || !r.ind).map((r) => [r.seq, r]));
  // 목록을 거의 다 받았을 때만 쓴다 — 덜 받으면 받지 못한 쪽 업체가 전부 '빠짐'으로 잡힌다
  if (map.size < total * 0.995) throw new Error(`목록을 다 받지 못함 (${map.size}/${total})`);
  return { map, total };
}

export async function main() {
  if (!KEY) { notice('제조업 명단: DATA_GO_KR_API_KEY가 없어 건너뜀'); return; }
  fs.mkdirSync(OUT, { recursive: true });
  const now = Date.now(), today = ymd(now);
  // 식약처 공개 API가 막혀도(2026-12-03 키 미승인 403) 의약품안전나라 전체 목록만으로 명단을 갱신한다.
  // 사업자번호는 지난 명단 값을 그대로 두고, 새로 생긴 업체는 번호 없이 들어간다(API가 돌아오면 채워진다).
  let reg = null, regErr = '';
  try { reg = await register(); } catch (e) { regErr = e.message; log(`공개 API 실패: ${e.message} — 의약품안전나라 목록으로 갱신`); }
  const { all, total } = reg || { all: [], total: 0 };
  const isMaker = (x) => /제조/.test(String(x.INDUTY || '')) && !/판매/.test(String(x.INDUTY || ''));
  const makers = all.filter(isMaker);
  // 사업자번호별 다른 기록 — 기존 책임판매업자·기존 제조사의 새 공장 표시용
  const byBz = new Map();
  all.forEach((x) => {
    const bz = String(x.BIZRNO || '').replace(/\D/g, '');
    if (bz.length !== 10) return;
    if (!byBz.has(bz)) byBz.set(bz, []);
    byBz.get(bz).push({ seq: String(x.ENTP_SEQ || ''), sale: /판매/.test(String(x.INDUTY || '')), p: d8(x.ENTP_PERMIT_DATE) });
  });
  log(`명단 ${all.length}/${total} · 제조 ${makers.length}`);
  let ned = null, nedListErr = '';
  try { ned = await nedrugList(); log(`의약품안전나라 ${ned.total}곳`); } catch (e) { nedListErr = e.message; log(`의약품안전나라 목록 실패: ${e.message}`); }
  if (!reg && !ned) throw new Error(`공개 API(${regErr})와 의약품안전나라 목록(${nedListErr}) 모두 실패`);
  const GRACE = ymd(now - 14 * DAY).replace(/-/g, '');   // 갓 허가된 곳은 사이트 반영이 늦을 수 있어 2주 유예

  const prev = readJson('makers-ledger.json');
  const base = !prev || !prev.firms;                     // 첫 실행 — 비교 대상이 없어 '이번 조회 추가'를 세지 않는다
  const firms = base ? {} : prev.firms;
  // 지난 갱신에 상태 꼬리표·HTML 엔티티가 상호에 섞여 들어간 것을 걷어 내고, 그 때문에 생긴 가짜 상호 변경 기록을 지운다
  Object.values(firms).forEach((r) => {
    const c = splitStatus(decodeEnt(r.n)); r.n = c.n; if (c.st && !r.st) r.st = c.st;
    if (r.on) { r.on = splitStatus(decodeEnt(r.on)).n; if (nk(r.on) === nk(r.n)) { delete r.on; delete r.rn; } }
    if (r.to) r.to = splitStatus(decodeEnt(r.to)).n;
  });
  const idOf = (x) => String(x.ENTP_SEQ || '') || `${String(x.BIZRNO || '').replace(/\D/g, '')}|${nk(x.ENTP_NAME)}`;
  const cur = new Set();
  const added = [], renamed = [], nedGone = [];
  const take = (id, rec) => {
    cur.add(id);
    const old = firms[id];
    if (!old) { firms[id] = { ...rec, f: today, l: today }; if (!base) added.push(id); return; }
    if (old.g) { delete old.g; delete old.gw; old.back = today; if (!base) added.push(id); }       // 빠졌다가 다시 들어옴
    if (rec.n && nk(old.n) !== nk(rec.n)) { old.on = old.n; old.rn = today; renamed.push(id); }
    Object.assign(old, Object.fromEntries(Object.entries(rec).filter(([, v]) => v)), { l: today });
  };
  makers.forEach((x) => {
    const id = idOf(x);
    const bz = String(x.BIZRNO || '').replace(/\D/g, '');
    const rec = { n: String(x.ENTP_NAME || '').trim(), bz, a: String(x.FACTORY_ADDR || '').trim(), p: d8(x.ENTP_PERMIT_DATE) };
    // 공개 API엔 남아 있지만 의약품안전나라 목록에서 내려간 업체 — 폐업·허가 취소 추정
    if (ned && !ned.map.has(id) && rec.p && rec.p < GRACE) {
      const old = firms[id];
      if (!old) { firms[id] = { ...rec, f: today, l: today, g: today, gw: 'ned' }; return; }
      Object.assign(old, rec);
      if (!old.g) { old.g = today; old.gw = 'ned'; nedGone.push(id); }
      return;
    }
    take(id, rec);
  });
  // 반대로 의약품안전나라엔 있는데 공개 API엔 아직 없는 업체(사이트가 더 빨리 반영) — 사이트 정보로 넣는다
  const nedOnly = [];
  if (ned) ned.map.forEach((r, id) => { if (cur.has(id)) return; nedOnly.push(id); take(id, { n: r.n, a: r.a, p: r.p, src: 'ned' }); if (!firms[id].bz) firms[id].bz = ''; });
  // 영업 상태(휴업 등) — 의약품안전나라 목록의 상호 꼬리표에서. 상태가 풀리면 지운다
  if (ned) ned.map.forEach((r, id) => { if (!firms[id]) return; if (r.st) { if (firms[id].st !== r.st) firms[id].stAt = today; firms[id].st = r.st; } else { delete firms[id].st; delete firms[id].stAt; } });
  const removed = [...Object.keys(firms).filter((id) => !cur.has(id) && !firms[id].g), ...nedGone.filter((id) => !cur.has(id))];
  removed.forEach((id) => { if (!firms[id].g) { firms[id].g = today; firms[id].gw = 'api'; } });
  // 같은 사업자번호가 빠지고 새로 들어왔으면 '빠짐+추가'가 아니라 상호·기록 변경이다
  const addedBz = new Map(added.map((id) => [firms[id].bz, id]));
  const pairs = [];
  removed.forEach((id) => { const bz = firms[id].bz; if (bz && addedBz.has(bz)) pairs.push([id, addedBz.get(bz)]); });
  pairs.forEach(([o, n]) => { firms[n].on = firms[o].n; firms[n].rn = today; firms[o].to = firms[n].n; });
  const pairOld = new Set(pairs.map((p) => p[0])), pairNew = new Set(pairs.map((p) => p[1]));
  const addedReal = added.filter((id) => !pairNew.has(id));
  const removedReal = removed.filter((id) => !pairOld.has(id));

  // ── 대시보드에 올릴 업체: 이번 조회 추가 + 허가일 90일 이내 ──
  const since = (n) => ymd(now - n * DAY).replace(/-/g, '');
  const live = Object.entries(firms).filter(([, r]) => !r.g);
  const showIds = new Set([...addedReal, ...live.filter(([, r]) => r.p >= since(90)).map(([id]) => id)]);

  // 번지 주소 보강(의약품안전나라) — 아직 없는 것만, 최근 허가 순으로 최대 NED_MAX곳
  const need = [...showIds].filter((id) => firms[id] && firms[id].adV !== AD_V).sort((a, b) => firms[b].p.localeCompare(firms[a].p)).slice(0, NED_MAX);
  // 그 밖의 업체도 조금씩 채운다 — 근처 업체 지도가 번지 주소를 쓰기 때문(허가 최신 순)
  const backfill = live.map(([id]) => id)
    .filter((id) => !showIds.has(id) && firms[id] && firms[id].adV !== AD_V)
    .sort((a, b) => firms[b].p.localeCompare(firms[a].p)).slice(0, NED_BACKFILL);
  // 의약품안전나라 전체 목록(일련번호별 주소)이 있으면 상세를 열기 전에 목록 주소부터 번호로 맞춰 넣는다
  if (ned) live.forEach(([id, r]) => {
    const row = ned.map.get(id);
    if (!row || r.adV === AD_V || !/\d/.test(row.a || '')) return;
    const sp = splitSites(row.a).filter((x) => /\d/.test(x));
    if (sp.length) { r.ad = sp[0]; if (sp.length > 1) r.ads = sp.slice(0, 8); else delete r.ads; r.adSrc = 'list'; }
  });
  let nedOk = 0, nedErr = '', stop = false;
  const fill = async (id) => {
    if (stop) return;
    try {
      const ads = await nedrugAddrs(firms[id].n, id, ned && ned.map.get(id) ? { href: ned.map.get(id).href, addr: ned.map.get(id).a } : null);
      firms[id].adTry = today; firms[id].adV = AD_V;
      if (ads.length) { firms[id].ad = ads[0]; firms[id].adSrc = 'detail'; nedOk++; if (ads.length > 1) firms[id].ads = ads; else delete firms[id].ads; }
      // 번호로 이 업체 줄을 못 찾았으면 예전에 상호로 받아 둔(남의 것일 수 있는) 주소는 지운다
      else if (firms[id].adSrc !== 'list') { delete firms[id].ad; delete firms[id].ads; }
    }
    catch (e) { nedErr = e.message; stop = true; }      // 사이트가 막히면 더 두드리지 않는다
  };
  for (const id of need) await fill(id);
  for (let i = 0; i < backfill.length && !stop; i += 6) {
    await Promise.all(backfill.slice(i, i + 6).map(fill));
  }
  const adN = live.filter(([, r]) => r.ad).length;

  // 국민연금(가장 최근 월간 스냅숏) · 채용공고(jobs.json)
  const snaps = fs.readdirSync(OUT).filter((f) => /^snap-\d{4}-\d{2}\.json$/.test(f)).sort();
  const snap = snaps.length ? readJson(snaps[snaps.length - 1]) : null;
  const npsBy = new Map();
  ((snap && snap.rows) || []).forEach((r) => {
    [nk(r.nm), nk(r.mfds)].filter(Boolean).forEach((k) => {
      const key = `${r.bz6}|${k}`; const o = npsBy.get(key);
      npsBy.set(key, { cnt: (o ? o.cnt : 0) + (Number(r.cnt) || 0) });
    });
  });
  // CGMP 적합업소 — 실패해도 명단 갱신은 계속(배지만 '확인 못 함')
  let gmp = null;
  try { gmp = await gmpNames(); log(`CGMP 적합업소 ${gmp.n}건`); } catch (e) { log(`CGMP 목록 실패: ${e.message}`); }
  const jobs = readJson('jobs.json');
  const jobBy = new Map(((jobs && jobs.rows) || []).map((r) => [nk(r.nm), r.cur]));

  const view = (id) => {
    const r = firms[id];
    const other = (byBz.get(r.bz) || []).filter((o) => o.seq !== id);
    const nps = npsBy.get(`${r.bz.slice(0, 6)}|${nk(r.n)}`);
    return {
      id, n: r.n, a: r.a, ad: r.ad || null, ads: r.ads || null, p: iso8(r.p), f: r.f, st: r.st || undefined,
      add: addedReal.includes(id) || undefined,
      on: r.rn === today ? r.on : undefined,
      // 같은 사업자번호의 더 이른 책임판매업 기록 → 브랜드사가 제조로 진입 / 더 이른 제조 기록 → 기존 제조사의 새 제조소
      sale: other.some((o) => o.sale && o.p && o.p < r.p) || undefined,
      more: other.some((o) => !o.sale && o.p && o.p < r.p) || undefined,
      nps: nps ? nps.cnt : null,
      job: jobBy.has(nk(r.n)) ? jobBy.get(nk(r.n)) : undefined,
      gmp: gmp ? gmp.names.has(nk(r.n)) : null,          // true 적합 · false 목록에 없음 · null 목록 조회 실패
    };
  };
  const recent = [...showIds].map(view).sort((a, b) => String(b.p).localeCompare(String(a.p)) || a.n.localeCompare(b.n));
  // 빠진 업체는 누적으로 — 상호 변경(같은 사업자번호로 다시 들어옴)은 빼고, 최근에 빠진 순
  const gone = Object.entries(firms).filter(([, r]) => r.g && !r.to)
    .sort((a, b) => b[1].g.localeCompare(a[1].g) || String(b[1].p).localeCompare(String(a[1].p)))
    .slice(0, 400).map(([id, r]) => ({ ...view(id), g: r.g, gw: r.gw || 'api', last: r.l || null, now: r.g === today || undefined }));
  const goneAll = Object.values(firms).filter((r) => r.g && !r.to).length;
  const renames = pairs.map(([o, n]) => ({ from: firms[o].n, to: firms[n].n, a: firms[n].a }))
    .concat(renamed.map((id) => ({ from: firms[id].on, to: firms[id].n, a: firms[id].a })));

  // 월별 신규 허가(최근 13개월) — 지금 명단에 있는 업체의 허가일 기준
  const months = [];
  for (let i = 12; i >= 0; i--) { const t = new Date(now); t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() - i); months.push(t.toISOString().slice(0, 7)); }
  const monthly = months.map((ym) => ({ ym, n: live.filter(([, r]) => r.p.startsWith(ym.replace('-', ''))).length }));
  const cnt = (n) => live.filter(([, r]) => r.p >= since(n)).length;

  const runs = [...((prev && prev.runs) || []), { at: today, total: live.length, added: addedReal.length, removed: removedReal.length, renamed: renames.length, ned: ned ? ned.total : null, base }].slice(-104);
  const doc = {
    builtAt: new Date(now).toISOString(), at: today, prevAt: base ? null : prev.at, base,
    source: reg ? '식약처 화장품 제조업 허가 명단(공개 API) · 의약품안전나라 화장품제조업 목록(대조) · 인원 국민연금 월간 파일' : '의약품안전나라 화장품제조업 목록(식약처 공개 API 응답 없음) · 인원 국민연금 월간 파일', apiErr: regErr || null,
    ned: ned ? { total: ned.total, apiOnly: Object.values(firms).filter((r) => r.g && r.gw === 'ned').length, nedOnly: nedOnly.length } : { err: nedListErr },
    npsYm: snap ? snap.ym : null, gmpOk: !!gmp, gmpN: gmp ? gmp.n : null, jobsAt: jobs ? jobs.builtAt : null,
    total: live.length, counts: { d30: cnt(30), d90: cnt(90), d365: cnt(365), added: addedReal.length, removed: removedReal.length, removedAll: goneAll, renamed: renames.length },
    monthly, recent, removed: gone, renames, runs: runs.slice(-12),
  };
  fs.writeFileSync(path.join(OUT, 'makers-ledger.json'), JSON.stringify({ v: 1, at: today, runs, firms }));
  fs.writeFileSync(path.join(OUT, 'makers.json'), JSON.stringify(doc));
  if (regErr) notice(`식약처 공개 API 실패(${regErr}) — 이번 갱신은 의약품안전나라 목록 기준. data.go.kr 「식품의약품안전처_화장품 제조업 정보」 활용신청 상태를 확인하세요`);
  notice(`제조업 명단 ${live.length}곳${base ? ' (첫 실행 — 기준 명단 저장)' : ` · 지난 조회(${prev.at}) 대비 추가 ${addedReal.length} · 빠짐 ${removedReal.length} · 상호변경 ${renames.length}`}`
    + ` · 의약품안전나라 ${ned ? `${ned.total}곳(API에만 남은 곳 이번 ${nedGone.length} · 사이트에만 ${nedOnly.length})` : `대조 못 함(${nedListErr})`} · 누적 빠짐 ${goneAll}`
    + ` · CGMP 목록 ${gmp ? `${gmp.n}건(전체 명단 중 적합 ${live.filter(([, r]) => gmp.names.has(nk(r.n))).length}곳 · 신규 중 ${recent.filter((r) => r.gmp).length}곳)` : '조회 실패'}`
    + ` · 최근 30일 허가 ${doc.counts.d30} · 번지 보강 이번 ${nedOk}곳(신규 ${need.length} + 메우기 ${backfill.length} 시도) · 누적 ${adN}/${live.length}${nedErr ? ` (중단: ${nedErr})` : ''}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); notice(`제조업 명단 갱신 실패: ${e.message}`); process.exit(1); });
