// scripts/build-signals.mjs — 급성장 복합 점수(선행 50 + 동행 50)
//
// 화장품 제조업 명단(makers-ledger.json)의 업체마다 아래 신호를 모아 점수를 매긴다. 매일 일부(BATCH)씩
// 돌려 약 일주일에 한 바퀴 — 결과는 data/growth/signals.json(대시보드) · signals-ledger.json(누적 기록).
//
// 선행 지표(커질 준비)
//   · 건축 허가·착공·사용승인 — 제조소 번지의 건축물대장 표제부(허가일·착공일·사용승인일).
//       건축HUB 건축인허가 API(공사 중인 건물까지)는 키에 활용 승인이 나면 저절로 함께 쓴다(2026-11-30: 403 미승인).
//   · 같은 사업자의 새 제조소 허가 — 같은 사업자번호로 더 이른 제조소가 있는데 최근 새 제조소를 허가받음
//   · CGMP 신규 적합 — 식약처 CGMP 목록에 날짜 칸이 없어, 처음 받은 날을 기준으로 그 뒤 새로 오른 곳
//   · 대기배출시설 신규 설치·변경 — 행정안전부 대기배출시설 인허가(인허가일·최종수정일)를 기간으로 한 번에 받아 대조
// 동행 지표(지금 커지는 중)
//   · 국민연금 가입자 3개월 증가 · 고지금액(임금 총액) 3개월 증가율 — data/growth/latest.json
//   · 고용·산재보험 상시근로자 증가 — 근로복지공단(사업자번호 10자리). 현재 값만 주므로 조회 때마다 기록해 비교
//   · 뉴스 — 상호 + 증설·투자·수주·착공·준공 등 낱말이 함께 나온 최근 90일 기사(배포 사이트 프록시의 네이버 검색)
//
// 키: DATA_GO_KR_API_KEY(Secret). 카카오·네이버 키는 Vercel에만 있어 배포된 프록시(SITE)를 거친다.
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('data/growth');
const KEY = process.env.DATA_GO_KR_API_KEY;
const SITE = (process.env.SITE || 'https://vendor-scout-gilt.vercel.app').replace(/\/$/, '');
const BATCH = Number(process.env.BATCH) || 600;
// 공공 API가 느린 날 작업 제한 시간(60분)에 걸리면 그날 결과가 통째로 사라진다 — 업체 확인은 여기까지만 하고 저장한다
const BUDGET = (Number(process.env.BUDGET_MIN) || 35) * 60000;
const DAY = 864e5;
const now = Date.now();
const ymd = (t) => new Date(t).toISOString().slice(0, 10);
const today = ymd(now);
const log = (...a) => console.log('[signals]', ...a);
const notice = (t) => console.log(`::notice::${String(t).replace(/%/g, '%25').replace(/\r?\n/g, ' ').slice(0, 4000)}`);
const nk = (s) => String(s || '').replace(/\(주\)|㈜|주식회사|유한회사|\(유\)|농업회사법인|\s/g, '').toLowerCase();
const d8 = (s) => String(s || '').replace(/\D/g, '').slice(0, 8);
const iso = (s) => { const d = d8(s); return d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : null; };
const ago = (isoDate) => (isoDate ? (now - Date.parse(isoDate)) / DAY : Infinity);
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, { tries = 2, timeout = 25000 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (vendor-scout signals)' }, signal: AbortSignal.timeout(timeout) });
      const t = await r.text();
      if (!t.trim()) throw new Error('빈 응답');
      if (r.status === 403 || r.status === 401) { const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return t;
    } catch (e) { last = e; if (e.status) throw e; await sleep(1200 * (i + 1)); }
  }
  throw last;
}
const getJson = async (url, o) => JSON.parse(await get(url, o));
const itemsOf = (j) => { const b = (j && (j.body || (j.response && j.response.body))) || {}; let it = b.items; if (it && it.item) it = it.item; return { it: Array.isArray(it) ? it : it ? [it] : [], total: Number(b.totalCount) || 0 }; };
const proxy = (svc, q) => getJson(`${SITE}/api/proxy?service=${svc}&${new URLSearchParams(q)}`);
async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const x = list[i++]; await fn(x); } })); }

// ── CGMP 목록(전체 약 200곳) ──
async function gmpList() {
  const BASE = 'https://apis.data.go.kr/1471000/CsmtcsGmpStbltCompInfo/getCsmtcsGmpStbltCompInfo';
  const all = [];
  for (let p = 1; p <= 20; p++) {
    const x = itemsOf(await getJson(`${BASE}?${new URLSearchParams({ serviceKey: KEY, type: 'json', pageNo: String(p), numOfRows: '100' })}`));
    all.push(...x.it); if (!x.it.length || all.length >= x.total) break;
  }
  return all.map((r) => ({ bz: String(r.BIZRNO || '').replace(/\D/g, ''), k: nk(r.ENTP_NAME), n: r.ENTP_NAME, a: r.MFTR_ADDR || '' }));
}

// ── 대기배출시설 — 최근 인허가 + 최근 수정 건을 기간 조건으로 일괄 ──
async function airRecent(field, since) {
  const BASE = 'https://apis.data.go.kr/1741000/air_pollution_facility_installation/info';
  const page = (p, rows) => getJson(`${BASE}?${new URLSearchParams({ serviceKey: KEY, returnType: 'json', pageNo: String(p), numOfRows: String(rows), [`cond[${field}::GTE]`]: since })}`, { tries: 3, timeout: 40000 }).then(itemsOf);
  let rows = 1000;
  const first = await page(1, rows);
  // 한 쪽 최대 건수가 1000보다 작으면 그 크기로 쪽을 다시 센다 — 아니면 쪽 사이가 비어 버린다
  if (first.it.length < Math.min(rows, first.total)) rows = first.it.length || 100;
  const out = [...first.it];
  const pages = Math.ceil(first.total / rows);
  for (let p = 2; p <= Math.min(pages, 600); p += 4) {
    const got = await Promise.all([p, p + 1, p + 2, p + 3].filter((x) => x <= pages).map((x) => page(x, rows)));
    got.forEach((g) => out.push(...g.it));
  }
  if (out.length < first.total * 0.98) throw new Error(`대기배출 ${field} 일부만 받음 (${out.length}/${first.total})`);
  return out;
}

// ── 주소 → 법정동·지번(카카오, 프록시) ──
function addrVariants(a) {
  const s = String(a || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const out = [s];
  const road = s.match(/^(.*?\S(?:로|길)\s*\d+(?:-\d+)?)/); if (road) out.push(road[1]);
  const lot = s.match(/^(.*?\S(?:동|리|가)\s*(?:산\s*)?\d+(?:-\d+)?)/); if (lot) out.push(lot[1]);
  const noSub = s.match(/^(.*?\S(?:로|길)\s*\d+)-\d+/); if (noSub) out.push(noSub[1]);
  return [...new Set(out)].filter(Boolean).slice(0, 4);
}
async function geocode(a) {
  for (const q of addrVariants(a)) {
    const j = await proxy('kakaoGeocode', { query: q });
    const d = ((j && j.documents) || []).find((x) => x.address && x.address.b_code && x.address.main_address_no);
    if (!d) continue;
    const x = d.address;
    return { sg: x.b_code.slice(0, 5), bj: x.b_code.slice(5, 10), gb: x.mountain_yn === 'Y' ? '1' : '0', bun: String(x.main_address_no).padStart(4, '0'), ji: String(x.sub_address_no || 0).padStart(4, '0') };
  }
  return null;
}

// ── 건축 — 표제부(사용승인된 건물) · 인허가(공사 중 포함, 승인 시) ──
const ARCH = { on: null, why: '' };
async function buildings(g) {
  const base = { serviceKey: KEY, _type: 'json', numOfRows: '100', pageNo: '1', sigunguCd: g.sg, bjdongCd: g.bj, platGbCd: g.gb, bun: g.bun, ji: g.ji };
  const ev = [];
  const t = itemsOf(await getJson(`https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo?${new URLSearchParams(base)}`));
  t.it.forEach((x) => ev.push({ src: '대장', pms: iso(x.pmsDay), stc: iso(x.stcnsDay), apr: iso(x.useAprDay), use: String(x.mainPurpsCdNm || '').trim(), area: Number(x.totArea) || 0, nm: `${x.bldNm || ''} ${x.dongNm || ''}`.trim() }));
  if (ARCH.on !== false) {
    try {
      const a = itemsOf(await getJson(`https://apis.data.go.kr/1613000/ArchPmsHubService/getApBasisOulnInfo?${new URLSearchParams(base)}`, { tries: 1 }));
      ARCH.on = true;
      a.it.forEach((x) => ev.push({ src: '인허가', pms: iso(x.archPmsDay), stc: iso(x.realStcnsDay || x.stcnsSchedDay), apr: iso(x.useAprDay), use: String(x.mainPurpsCdNm || '').trim(), area: Number(x.totArea) || 0, kind: String(x.archGbCdNm || '').trim(), nm: String(x.bldNm || '').trim() }));
    } catch (e) { if (e.status === 403 || e.status === 401) { ARCH.on = false; ARCH.why = `API 미승인(HTTP ${e.status}) — data.go.kr 활용신청 필요`; } }
  }
  // 제조소 번지의 부지·건물 규모(리포트용) — 대지는 필지 하나라 최댓값, 건축·연면적은 동별 합
  const num = (v) => Number(String(v == null ? '' : v).replace(/,/g, '')) || 0;
  const uses = {}; t.it.forEach((x) => { const u = String(x.mainPurpsCdNm || '').trim(); if (u) uses[u] = (uses[u] || 0) + num(x.totArea); });
  const aprs = t.it.map((x) => iso(x.useAprDay)).filter(Boolean).sort();
  const site = t.it.length ? { plat: Math.max(0, ...t.it.map((x) => num(x.platArea))), arch: Math.round(t.it.reduce((a, x) => a + num(x.archArea), 0)),
    tot: Math.round(t.it.reduce((a, x) => a + num(x.totArea), 0)), n: t.it.length, flr: Math.max(0, ...t.it.map((x) => Number(x.grndFlrCnt) || 0)),
    use: Object.entries(uses).sort((a, b) => b[1] - a[1]).slice(0, 2).map((u) => u[0]), apr0: aprs[0] || null, apr1: aprs[aprs.length - 1] || null,
    kic: t.it.some((x) => /지식산업|아파트형/.test(`${x.mainPurpsCdNm || ''}${x.etcPurps || ''}`)) } : null;
  // 최근 3년 안에 일이 있었던 건물만 남긴다
  return { ev: ev.filter((e) => [e.pms, e.stc, e.apr].some((d) => d && ago(d) <= 3 * 365)).slice(0, 12), site };
}

// ── 고용·산재 — 사업자번호의 상시근로자 합 ──
async function insure(bz) {
  const one = async (fg) => {
    const x = await get(`https://apis.data.go.kr/B490001/gySjbPstateInfoService/getGySjBoheomBsshItem?${new URLSearchParams({ serviceKey: KEY, v_saeopjaDrno: bz, opaBoheomFg: fg, pageNo: '1', numOfRows: '100' })}`);
    if (!/<resultCode>00</.test(x)) throw new Error((x.match(/<resultMsg>([^<]*)/) || [])[1] || '응답 오류');
    return [...x.matchAll(/<sangsiInwonCnt>(\d+)</g)].reduce((s, m) => s + Number(m[1]), 0);
  };
  const [sj, gy] = await Promise.allSettled([one('1'), one('2')]);
  if (sj.status === 'rejected' && gy.status === 'rejected') throw sj.reason;
  // 고용보험은 본사 한 곳에 몰아 신고하는 경우가 많아 두 보험 중 큰 값을 회사 인원으로 본다
  return Math.max(sj.status === 'fulfilled' ? sj.value : 0, gy.status === 'fulfilled' ? gy.value : 0);
}

// ── 뉴스 — 상호가 제목에 있고 확장 낱말이 함께 있는 최근 90일 기사 ──
const NEWS_RE = /증설|증축|신공장|공장\s*(?:신축|준공|착공|확장|가동|완공)|제\s*\d\s*공장|착공|준공|투자\s*(?:유치|확대|계획)|시설\s*투자|설비\s*투자|수주|공급\s*계약|수출\s*계약|생산\s*(?:능력|라인)\s*(?:확대|증설|확충)|캐파|CAPA|상장|IPO|인수|합병|M&A/i;
// 같은 이름의 다른 업종 회사(양자컴퓨터 디웨이브 등)를 거르려고 화장품 맥락 낱말이 함께 있어야 센다
const COS_RE = /화장품|코스메틱|뷰티|K-?뷰티|스킨케어|기초|색조|ODM|OEM|더마|선크림|마스크팩|에센스/i;
const strip = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'");
async function news(name) {
  const key = String(name || '').replace(/\(주\)|㈜|주식회사|유한회사|농업회사법인/g, '').trim();
  if (key.replace(/\s/g, '').length < 3) return { skip: '상호가 짧아 기사 대조 생략' };
  const j = await proxy('naverNews', { query: `"${key}"`, display: '100', sort: 'date' });
  if (j && j.error) throw new Error(j.error);
  const hits = ((j && j.items) || []).map((x) => ({ d: ymd(Date.parse(x.pubDate) || now), t: strip(x.title), s: strip(x.description), l: x.originallink || x.link }))
    .filter((x) => ago(x.d) <= 90 && x.t.replace(/\s/g, '').includes(key.replace(/\s/g, '')) && NEWS_RE.test(`${x.t} ${x.s}`) && COS_RE.test(`${x.t} ${x.s}`));
  const seen = new Set(); const uniq = hits.filter((x) => { const k = x.t.replace(/\W/g, '').slice(0, 24); if (seen.has(k)) return false; seen.add(k); return true; });
  return { n: uniq.length, top: uniq.slice(0, 3).map(({ d, t, l }) => ({ d, t: t.slice(0, 90), l })) };
}

export async function main() {
  if (!KEY) { notice('복합 점수: DATA_GO_KR_API_KEY가 없어 건너뜀'); return; }
  const ML = readJson('makers-ledger.json');
  if (!ML || !ML.firms) { notice('복합 점수: 제조업 누적 명단이 없어 건너뜀'); return; }
  const firms = ML.firms;
  const live = Object.entries(firms).filter(([, r]) => !r.g);
  const S = readJson('signals-ledger.json') || { v: 1, geo: {}, bld: {}, ins: {}, news: {}, gmp: null, air: {} };
  const errs = {};
  const err = (k, e) => { errs[k] = errs[k] || String(e && e.message || e).slice(0, 120); };

  // ① CGMP — 처음 받은 날 기준
  try {
    const list = await gmpList();
    if (!S.gmp) S.gmp = { base: today, seen: {} };
    list.forEach((g) => { const k = g.bz || g.k; if (k && !S.gmp.seen[k]) S.gmp.seen[k] = { f: today, n: g.n, k: g.k }; });
    // l = 마지막으로 명단에 있던 날(명단에서 빠진 곳을 가려낸다), co = 회사 수(명단은 제조소마다 한 줄이라 줄 수보다 적다)
    const cur = new Set(list.map((g) => g.bz || g.k).filter(Boolean)); cur.forEach((k) => { S.gmp.seen[k].l = today; });
    S.gmp.n = list.length; S.gmp.co = cur.size; S.gmp.at = today;
    log(`CGMP ${list.length}곳 (기준일 ${S.gmp.base})`);
  } catch (e) { err('gmp', e); }

  // ② 대기배출 — 최근 13개월 인허가 + 최근 6개월 수정
  const airBy = { bz: new Map(), nm: new Map() };
  let airOk = false;            // 못 받은 날은 지난번에 맞춰 둔 결과(S.airSig)를 쓴다 — 아니면 점수가 하루 내려갔다 올라온다
  try {
    const since = (n) => ymd(now - n * DAY).replace(/-/g, '');
    const [nw, md] = await Promise.all([airRecent('LCPMT_YMD', since(395)), airRecent('LAST_MDFCN_PNT', since(183))]);
    const put = (r, kind) => {
      const rec = { kind, permit: iso(r.LCPMT_YMD), mod: String(r.LAST_MDFCN_PNT || '').slice(0, 10) || null, cls: r.BTP_NM || '', st: r.DTL_SALS_STTS_NM || r.SALS_STTS_NM || '', nm: r.BPLC_NM || '', a: r.ROAD_NM_ADDR || r.LOTNO_ADDR || '', mng: r.MNG_NO || '' };
      if (/폐업|취소/.test(rec.st)) return;
      const bz = String(r.BRNO || '').replace(/\D/g, '');
      const add = (m, k) => { if (!k) return; const a = m.get(k) || []; if (!a.some((x) => x.mng && x.mng === rec.mng && x.kind === rec.kind)) a.push(rec); m.set(k, a); };
      if (bz.length === 10) add(airBy.bz, bz);
      add(airBy.nm, nk(r.BPLC_NM));
    };
    nw.forEach((r) => put(r, 'new'));
    // 수정 건 중 인허가가 오래된 곳만 '변경' — 갓 허가된 건은 위의 신규로 이미 잡힌다
    md.filter((r) => { const p = iso(r.LCPMT_YMD); return r.DAT_UPDT_SE === 'U' && (!p || ago(p) > 395); }).forEach((r) => put(r, 'mod'));
    S.air = { at: today, nNew: nw.length, nMod: md.length }; airOk = true;
    log(`대기배출 최근 인허가 ${nw.length} · 최근 수정 ${md.length}`);
  } catch (e) { err('air', e); }

  // ③ 이번 실행에서 새로 볼 업체 — 오래전에 본 곳부터(국민연금에 잡히는 곳 우선)
  const lastAt = (id) => Math.min(...['bld', 'ins', 'news'].map((k) => {
    const x = k === 'ins' ? S.ins[firms[id].bz] : S[k][id];
    return x && x.at ? Date.parse(x.at) : 0;
  }));
  // TOP=N이면 지난 점수 상위 N곳을 먼저(리포트에 실릴 업체의 규모를 먼저 채운다)
  const prevTop = (Number(process.env.TOP) || 0) ? ((readJson('signals.json') || {}).rows || []).slice(0, Number(process.env.TOP)).map((r) => r.id).filter((id) => firms[id] && !firms[id].g) : [];
  const queue = [...new Set([...prevTop, ...live.map(([id]) => id).sort((a, b) => lastAt(a) - lastAt(b))])].slice(0, BATCH);
  let nGeo = 0, nBld = 0, nIns = 0, nNews = 0;
  const insDone = new Set();
  let nLate = 0;
  await pool(queue, 5, async (id) => {
    if (Date.now() - now > BUDGET) { nLate++; return; }
    const r = firms[id];
    // 건축 — 번지 주소가 있을 때만
    const addr = r.ad || '';
    if (addr && /\d/.test(addr)) {
      try {
        let g = S.geo[id];
        if (!g || g.a !== addr) { g = { a: addr, k: await geocode(addr), at: today }; S.geo[id] = g; nGeo++; }
        if (g.k) { const b = await buildings(g.k); S.bld[id] = { at: today, ev: b.ev, site: b.site }; nBld++; }
        else S.bld[id] = { at: today, none: '주소를 지번으로 바꾸지 못함' };
      } catch (e) { err('bld', e); }
    } else S.bld[id] = { at: today, none: '번지 주소 없음' };
    // 고용·산재 — 사업자번호 단위(같은 회사 여러 제조소는 한 번만)
    const bz = r.bz;
    if (/^\d{10}$/.test(bz) && bz !== '0000000000' && !insDone.has(bz)) {
      insDone.add(bz);
      try {
        const c = await insure(bz);
        const h = (S.ins[bz] && S.ins[bz].h) || [];
        if (!h.length || h[h.length - 1][0] !== today) h.push([today, c]);
        S.ins[bz] = { at: today, h: h.slice(-30) }; nIns++;
      } catch (e) { err('ins', e); }
    }
    // 뉴스
    try { const x = await news(r.n); S.news[id] = { at: today, ...x }; nNews++; } catch (e) { err('news', e); }
  });
  if (nLate) notice(`복합 점수: 응답이 느려 ${nLate}곳은 다음 실행으로 넘김`);
  log(`이번 확인 ${queue.length - nLate}곳 · 주소 변환 ${nGeo} · 건축 ${nBld} · 고용산재 ${nIns} · 뉴스 ${nNews}`);

  // ④ 국민연금(latest.json) — 사업자번호 앞 6자리·상호로 업체에 붙인다
  const G = readJson('latest.json');
  const npsBy = new Map();
  if (G && G.rows) {
    const L = G.months.length - 1;
    G.rows.filter((x) => !x.temp).forEach((x) => {
      [...new Set([nk(x.nm), nk(x.mfdsName)].filter(Boolean))].forEach((k) => {
        const key = `${x.bz6}|${k}`; const o = npsBy.get(key) || { s: Array(L + 1).fill(0), a: Array(L + 1).fill(0), miss: Array(L + 1).fill(false) };
        x.s.forEach((v, i) => { if (v == null) o.miss[i] = true; else o.s[i] += v; });
        x.a.forEach((v, i) => { if (v != null) o.a[i] += v; });
        npsBy.set(key, o);
      });
    });
  }

  // ⑤ 점수
  const byBz = new Map();
  live.forEach(([id, r]) => { if (r.bz && r.bz !== '0000000000') { const a = byBz.get(r.bz) || []; a.push(id); byBz.set(r.bz, a); } });
  const gmpBase = S.gmp ? S.gmp.base : null;
  const cap = (v, m) => Math.min(m, Math.round(v * 10) / 10);
  const rows = live.map(([id, r]) => {
    const sig = [];
    const add = (grp, key, pts, t, d, extra) => { if (pts > 0) sig.push({ g: grp, k: key, p: Math.round(pts), t, d: d || null, ...(extra || {}) }); };
    // 건축
    const B = S.bld[id];
    let bPts = 0, bBest = null;
    ((B && B.ev) || []).forEach((e) => {
      const since = (dd) => (dd && r.p && d8(dd) >= r.p ? ago(dd) : Infinity);   // 이 업체가 허가받은 뒤의 일만
      // 지식산업센터는 절반, 작은 부속동(경비실·창고 100㎡ 미만)은 빼고 500㎡ 미만은 절반
      const kic = (/지식산업|아파트형/.test(e.use) ? 0.5 : 1) * (e.area && e.area < 100 ? 0 : e.area && e.area < 500 ? 0.5 : 1);
      const cand = [];
      if (!e.apr && (e.stc || e.pms)) { const a = since(e.stc || e.pms); if (a <= 365) cand.push([25, e.stc ? '착공' : '허가', e.stc || e.pms]); else if (a <= 730) cand.push([12, e.stc ? '착공' : '허가', e.stc || e.pms]); }
      if (e.apr) { const a = since(e.apr); if (a <= 365) cand.push([20, '사용승인', e.apr]); else if (a <= 730) cand.push([10, '사용승인', e.apr]); }
      cand.forEach(([p, what, dd]) => { const pts = p * kic; if (pts > bPts) { bPts = pts; bBest = { what, dd, e }; } });
    });
    if (bBest) add('lead', 'bld', bPts, `건축 ${bBest.what} ${bBest.dd.slice(0, 7)}${bBest.e.kind ? `(${bBest.e.kind})` : ''} · ${bBest.e.use || '용도 미상'}${bBest.e.area ? ` ${Math.round(bBest.e.area).toLocaleString()}㎡` : ''}`, bBest.dd);
    // 같은 사업자 새 제조소
    const sib = (byBz.get(r.bz) || []).filter((x) => x !== id);
    if (sib.length && r.p && sib.some((x) => firms[x].p && firms[x].p < r.p)) {
      const a = ago(iso(r.p));
      add('lead', 'site', a <= 365 ? 15 : a <= 730 ? 7 : 0, `같은 사업자 새 제조소 허가 ${iso(r.p).slice(0, 7)} (제조소 ${sib.length + 1}곳)`, iso(r.p));
    } else if (r.p) {
      // 이 업체가 아니라 같은 사업자의 다른 제조소가 새로 생겼으면 그 회사 전체에 신호
      const nw = sib.filter((x) => firms[x].p && firms[x].p > r.p && ago(iso(firms[x].p)) <= 730).sort((a, b) => firms[b].p.localeCompare(firms[a].p))[0];
      if (nw) { const a = ago(iso(firms[nw].p)); add('lead', 'site', a <= 365 ? 15 : 7, `같은 사업자 새 제조소 허가 ${iso(firms[nw].p).slice(0, 7)} · ${firms[nw].a || ''}`.trim(), iso(firms[nw].p)); }
    }
    // CGMP 신규
    const gm = S.gmp && (S.gmp.seen[r.bz] || Object.values(S.gmp.seen).find((x) => x.k && x.k === nk(r.n)));
    if (gm && gm.f > gmpBase && ago(gm.f) <= 365) add('lead', 'gmp', 10, `CGMP 신규 적합 (${gm.f} 처음 확인)`, gm.f);
    // 대기배출
    const airs = [...(airBy.bz.get(r.bz) || []), ...((airBy.nm.get(nk(r.n)) || []).filter((x) => !r.a || String(x.a).startsWith(String(r.a).split(' ')[0].slice(0, 2))))];
    const an = airs.filter((x) => x.kind === 'new').sort((a, b) => String(b.permit).localeCompare(String(a.permit)))[0];
    const am = airs.filter((x) => x.kind === 'mod').sort((a, b) => String(b.mod).localeCompare(String(a.mod)))[0];
    if (!airOk) { const o = (S.airSig || {})[id]; if (o) add('lead', 'air', o.p, o.t, o.d); }
    else if (an) add('lead', 'air', 10, `대기배출시설 신규 설치 ${String(an.permit).slice(0, 7)}${an.cls ? ` · ${an.cls}` : ''}`, an.permit);
    else if (am) add('lead', 'air', 5, `대기배출시설 신고 내용 변경 ${String(am.mod).slice(0, 7)}${am.cls ? ` · ${am.cls}` : ''}`, am.mod);
    // 국민연금
    const N = npsBy.get(`${String(r.bz).slice(0, 6)}|${nk(r.n)}`);
    let nps = null;
    if (N) {
      const L = N.s.length - 1, B3 = L - 3;
      const cur = N.miss[L] ? null : N.s[L], base = N.miss[B3] ? null : N.s[B3];
      const net = cur != null && base != null ? cur - base : null, rate = base > 0 && net != null ? net / base : null;
      const pay = N.a[B3] > 0 && N.a[L] > 0 ? N.a[L] / N.a[B3] - 1 : null;
      nps = { cur, base, net, rate, pay };
      if (net != null && net >= 3 && rate != null) add('co', 'nps', net >= 20 ? 15 : cap((rate / 0.4) * 15, 15), `국민연금 3개월 ${base}→${cur}명 (+${net}, ${Math.round(rate * 100)}%)`);
      if (pay != null && pay >= 0.1 && (cur || 0) >= 5) add('co', 'pay', cap((pay / 0.4) * 15, 15), `임금 총액(고지금액) 3개월 +${Math.round(pay * 100)}%`);
    }
    // 고용·산재 — 4주~4개월 전 기록과 비교
    const H = S.ins[r.bz] && S.ins[r.bz].h;
    let ins = null;
    if (H && H.length) {
      const last = H[H.length - 1];
      const ref = H.filter(([d]) => ago(d) >= 28 && ago(d) <= 130)[0];
      ins = { cur: last[1], at: last[0], ref: ref || null };
      if (ref && ref[1] > 0) {
        const net = last[1] - ref[1], rate = net / ref[1];
        if (net >= 3 && rate >= 0.05) add('co', 'ins', cap((rate / 0.3) * 10, 10), `고용·산재 상시근로자 ${ref[1]}→${last[1]}명 (${ref[0].slice(5)} 대비 +${net})`);
      }
    }
    // 뉴스
    const W = S.news[id];
    if (W && W.n) add('co', 'news', W.n >= 3 ? 10 : W.n === 2 ? 7 : 4, `확장 관련 기사 ${W.n}건(90일) · ${W.top[0].t}`, W.top[0].d, { links: W.top });
    const lead = Math.min(50, sig.filter((s) => s.g === 'lead').reduce((a, s) => a + s.p, 0));
    const co = Math.min(50, sig.filter((s) => s.g === 'co').reduce((a, s) => a + s.p, 0));
    return { id, n: r.n, bz: r.bz, a: r.ad || r.a || '', p: iso(r.p), score: lead + co, lead, co, sig, nps, ins: ins ? ins.cur : null,
      site: B && B.site ? B.site : null, seen: { bld: B ? (B.ev ? B.at : `${B.at}:${B.none}`) : null, news: W ? W.at : null, ins: H ? H[H.length - 1][0] : null } };
  });

  if (airOk) S.airSig = Object.fromEntries(rows.map((r) => [r.id, r.sig.find((s) => s.k === 'air')]).filter(([, s]) => s).map(([id, s]) => [id, { p: s.p, t: s.t, d: s.d }]));

  // 지난달 자료 때의 점수와 비교 — 국민연금 기준월이 바뀌면 직전 점수를 기준으로 굳힌다
  const ym = G ? G.ym : null;
  if (!S.last) { const o = readJson('signals.json'); if (o && o.rows) S.last = { ym: o.coverage.npsYm, at: o.at, s: Object.fromEntries(o.rows.map((r) => [r.id, r.score])) }; }
  if (S.last && S.last.ym && ym && S.last.ym !== ym) S.base = S.last;
  if (S.base) rows.forEach((r) => { r.prev = S.base.s[r.id] || 0; });
  S.last = { ym, at: today, s: Object.fromEntries(rows.filter((r) => r.score > 0).map((r) => [r.id, r.score])) };

  const covered = (k) => live.filter(([id, r]) => (k === 'ins' ? S.ins[r.bz] : S[k][id])).length;
  const ranked = rows.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || b.lead - a.lead);
  const doc = {
    builtAt: new Date(now).toISOString(), at: today, total: live.length,
    weights: { lead: 50, co: 50, bld: 25, site: 15, gmp: 10, air: 10, nps: 15, pay: 15, ins: 10, news: 10 },
    coverage: { bld: covered('bld'), bldOk: live.filter(([id]) => S.bld[id] && S.bld[id].ev).length, ins: covered('ins'), news: covered('news'), npsYm: G ? G.ym : null,
      gmpBase, gmpN: S.gmp ? S.gmp.n : null, air: S.air || null, arch: ARCH.on === true ? 'on' : ARCH.why || '확인 전', batch: BATCH },
    base: S.base ? { ym: S.base.ym, at: S.base.at } : null,
    errs, counts: { any: ranked.length, s30: ranked.filter((x) => x.score >= 30).length, s50: ranked.filter((x) => x.score >= 50).length },
    rows: ranked.slice(0, 400),
  };
  S.at = today;
  fs.writeFileSync(path.join(OUT, 'signals-ledger.json'), JSON.stringify(S));
  fs.writeFileSync(path.join(OUT, 'signals.json'), JSON.stringify(doc));
  notice(`복합 점수 ${today} · 신호 있는 업체 ${ranked.length}곳(30점↑ ${doc.counts.s30} · 50점↑ ${doc.counts.s50}) · 이번 확인 ${queue.length - nLate}곳 · 누적 확인 건축 ${doc.coverage.bld}/${live.length} 고용산재 ${doc.coverage.ins} 뉴스 ${doc.coverage.news}`
    + ` · CGMP ${S.gmp ? S.gmp.n : '실패'}(기준 ${gmpBase}) · 대기 신규 ${S.air && S.air.nNew} · 건축인허가 ${doc.coverage.arch}${Object.keys(errs).length ? ` · 오류 ${JSON.stringify(errs)}` : ''}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); notice(`복합 점수 실패: ${e.message}`); process.exit(1); });
