// nearby.js — 근처 업체 탭
// 조회한 업체(기점)의 주소를 기준으로, 식약처 '화장품 제조업' 허가 업체 중 가까운 곳을
// 지도와 목록으로 보여준다. 방문 가는 길에 들를 만한 곳을 보고 동선을 짜려는 것이다.
//
// 화면 — 시안 A(지도 중심)와 B(리스트·동선)를 합친다
//   머리줄: 조회 업체명 (기준 주소) · [주소 수정] — 기준이 틀렸으면 고쳐서 다시 찾는다
//   지도(A): 기점 ◆, 반경 링, 제조업 허가 ● / CGMP 적합 ●, 선택 업체 카드(주소·차량 이동시간)
//   목록(B): 전체 · CGMP 적합 · 위치 미확인 탭, 지역 단계별 묶음, 펼치면 동선 담기·사전검증 리포트
//
// ── 어떻게 찾나 ──
// 업체의 출처는 식약처 화장품제조업 명단 하나다. 카카오 장소검색으로 긁어 온 업체는 목록에
// 올리지 않는다(허가 없는 판매점·물류창고가 섞였다). 카카오는 '위치를 찾는 도구'로만 쓴다.
//   ① 주소로 먼저 좁힌다 — 기점과 같은 읍·면·동 → 같은 시·군·구 → 같은 시·도 → 인접 시·도.
//      글자 주소만으로 되므로 요청이 없다. 먼 시·군은 그 시·군의 중심 좌표로 거리를 가늠해
//      반경 밖이면 좌표 변환을 하지 않는다(중심점은 순서·거르기에만 쓰고 화면에 찍지 않는다).
//   ② 업체 좌표는 '번지까지 맞은 결과'만 쓴다. 결과의 시·도·시·군이 글자 주소와 달라도 버린다.
//      못 맞으면 업체 이름으로 카카오 지도에서 찾되 시·군까지 같아야 쓴다.
//      끝내 못 맞으면 지도에 찍지 않고 '위치 미확인'으로 목록에만 둔다.
//   ③ 이동시간은 목록에서는 직선거리로 추정하고, 업체를 고르면 카카오내비 실측으로 바꾼다.
//
// 이 파일은 app.js 뒤에 로드되며 app.js의 전역($, el, esc, proxyOnlyGet, proxyGet, pickByKey,
// stripCorp, visitAddress, lookup, mapLimit, BUILD)과 samples.js의 listOf·haversineKm를 쓴다.
// 모두 사용 시점(탭을 연 뒤)에만 부른다.

const NB = {
  RADII: [10, 30, 50],
  DEFAULT_RADIUS: 30,
  MAX_KM: 50,
  GEO_BATCH: 30,          // 먼 단계(같은 시·도 이상) 업체 좌표 변환 — 한 번에 이만큼
  NEAR_CAP: 150,          // 같은 시·군 이내는 자동으로 전부 확인하되 안전 상한
  NAME_RETRY: 12,         // 번지가 안 맞은 가까운 업체를 이름으로 다시 찾는 수
  NED_CAP: 40,            // 같은 시·군 업체 중 번지 주소를 의약품안전나라에서 받아 볼 수(남동구처럼 200곳 넘는 곳도 있다)
  SGG_CAP: 40,            // 한 번에 중심 좌표를 구할 시·군 수(결과는 저장돼 다음부터 요청 없음)
  MFDS_PAGE: 500,
  MFDS_MAX_PAGES: 12,
};
const NB_ORIGIN_KEY = 'vs_nb_origin';   // 업체별로 사용자가 고친 기준 주소

// 인접 시·도 — 50km 반경은 도 경계를 쉽게 넘는다
const NB_ADJ = {
  서울: ['경기', '인천'], 부산: ['경남', '울산'], 대구: ['경북', '경남'], 인천: ['서울', '경기'],
  광주: ['전남'], 대전: ['세종', '충남', '충북'], 울산: ['부산', '경남', '경북'],
  세종: ['대전', '충남', '충북'], 경기: ['서울', '인천', '강원', '충북', '충남'],
  강원: ['경기', '충북', '경북'], 충북: ['경기', '강원', '경북', '대전', '세종', '충남', '전북'],
  충남: ['경기', '충북', '대전', '세종', '전북'], 전북: ['충남', '충북', '경북', '경남', '전남', '광주'],
  전남: ['광주', '전북', '경남'], 경북: ['강원', '충북', '전북', '경남', '대구', '울산'],
  경남: ['부산', '울산', '대구', '경북', '전북', '전남'], 제주: [],
};
// 시·도 정규화(nbSido)와 글자 주소 분해(nbAddrParts)는 공장 소재지 선정에도 쓰여서 app.js에 있다.
const nbRegionText = (p) => (p && p.sido ? [p.sido, p.sgg, p.emd].filter(Boolean).join(' ') : '');

// 기점과 얼마나 같은 지역인가 — 0 같은 읍·면·동 · 1 같은 시·군 · 2 같은 시·도 · 3 인접 시·도 · 4 그 밖
function nbTier(loc, p) {
  if (!p || !p.sido || !loc || !loc.sido) return 4;
  if (p.sido !== loc.sido) return (NB_ADJ[loc.sido] || []).includes(p.sido) ? 3 : 4;
  if ((p.sgg || '') !== (loc.sgg || '')) return 2;
  if (p.emd && loc.emd && p.emd === loc.emd) return 0;
  return 1;
}
function nbTierLabel(st, t) {
  const L = st.loc || {};
  return t === 0 ? `같은 읍·면·동 · ${L.emd}`
    : t === 1 ? `같은 시·군 · ${L.sgg || L.sido}`
      : t === 2 ? `같은 시·도 · ${L.sido}`
        : t === 3 ? '인접 시·도' : '그 밖';
}

// 상호 정규화 — 법인격·괄호·공백을 떼고, 끝에 붙은 사업장 구분(공장·본사·연구소…)을 지운다.
const NB_SITE_TOKEN = /(제?\d*공장|본사|연구소|연구센터|사업장|지점|센터|사무소|캠퍼스|\d+동|R&D센터)$/i;
function nbNorm(s) {
  const toks = stripCorp(String(s || ''))
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .trim().split(/\s+/).filter(Boolean);
  while (toks.length > 1 && NB_SITE_TOKEN.test(toks[toks.length - 1])) toks.pop();
  return toks.join('').replace(NB_SITE_TOKEN, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
}
const nbNameHit = (a, b) => !!a && !!b && (a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a))));

// ── 이동시간 ──
// 목록은 요청 없이 추정한다: 직선 × 1.3(도로 우회) ÷ 거리대별 평균속도 + 진출입 3분.
// 가까운 길은 시내·국도라 느리고, 멀수록 고속도로 비중이 커진다.
function nbEstMin(km) {
  const road = km * 1.3;
  const kmh = road < 15 ? 35 : road < 40 ? 50 : 65;
  return Math.round((road / kmh) * 60) + 3;
}
const nbFmtMin = (m) => (m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`);
const nbFmtKm = (km) => (km < 10 ? km.toFixed(1) : String(Math.round(km)));

// ── 주소 → 좌표 (번지까지 맞은 결과만) ──
// 저장 키 vs_geo2. 옛 vs_geo에는 시·군 중심점이 업체 위치처럼 들어가 있어 지운다.
const NB_GEO_KEY = 'vs_geo2';
try { localStorage.removeItem('vs_geo'); } catch { /* 무시 */ }
function nbGeoGet(k) {
  try { const m = JSON.parse(localStorage.getItem(NB_GEO_KEY) || '{}'); return m[k] || null; } catch { return null; }
}
function nbGeoSet(k, g) {
  try {
    const m = JSON.parse(localStorage.getItem(NB_GEO_KEY) || '{}');
    m[k] = g;
    const keys = Object.keys(m);
    if (keys.length > 2500) keys.slice(0, keys.length - 2500).forEach((x) => { delete m[x]; });
    localStorage.setItem(NB_GEO_KEY, JSON.stringify(m));
  } catch { /* 저장 못 해도 이번 조회는 된다 */ }
}
// 식약처 주소는 괄호 속 동명·'외 1필지'·건물동·층이 섞여 있어 그대로는 번지가 안 맞는 일이 많다.
// 뒤를 조금씩 걷어 내며 시도한다 — 도로명은 '…로 12-3'까지, 지번은 '…리 123-4'까지만 남긴다.
function nbAddrVariants(a) {
  const out = [];
  const push = (x) => { x = String(x || '').replace(/\s+/g, ' ').replace(/[,\s]+$/, '').trim(); if (x && !out.includes(x)) out.push(x); };
  const base = String(a || '').replace(/\s+/g, ' ').trim();
  push(base);
  const noParen = base.replace(/\([^)]*\)/g, ' ').replace(/외\s*\d+\s*필지/g, ' ');
  const road = noParen.match(/^(.*?\S(?:로|길)\s*\d+(?:-\d+)?)(?=\D|$)/);
  if (road) push(road[1]);
  const lot = noParen.match(/^(.*?\S(?:동|리|가)\s*(?:산\s*)?\d+(?:-\d+)?)(?=\D|$)/);
  if (lot) push(lot[1]);
  push(noParen.split(',')[0]);
  return out.slice(0, 3);
}
const NB_EXACT = ['ROAD_ADDR', 'REGION_ADDR'];
function nbGeoFromDoc(d) {
  const reg = d.address || d.road_address || {};
  const r3 = String((d.address && d.address.region_3depth_name) || (d.road_address && d.road_address.region_3depth_name) || '');
  const ra = d.road_address, ja = d.address;
  const road = ra && ra.address_name ? `${ra.address_name}${ra.building_name ? ` (${ra.building_name})` : ''}` : '';
  return { lat: Number(d.y), lng: Number(d.x), exact: NB_EXACT.includes(d.address_type),
    sido: nbSido(reg.region_1depth_name || ''), sgg: String(reg.region_2depth_name || '').split(' ')[0] || '',
    emd: r3.split(' ')[0] || '', road, jibun: (ja && ja.address_name) || d.address_name || '' };
}
// expect = 글자 주소에서 뽑은 {sido, sgg}. 좌표 결과의 행정구역이 이것과 달라도 버린다(교차검증).
async function nbGeocode(addr, expect) {
  const cached = nbGeoGet(addr);
  if (cached) return cached;
  let loose = null, g = null;
  for (const q of nbAddrVariants(addr)) {
    let docs = [];
    try { docs = ((await proxyOnlyGet('kakaoGeocode', { query: q })) || {}).documents || []; } catch { docs = []; }
    const d = docs.find((x) => x.address_type === 'ROAD_ADDR') || docs.find((x) => x.address_type === 'REGION_ADDR');
    if (d) { g = nbGeoFromDoc(d); break; }
    if (!loose && docs[0]) loose = nbGeoFromDoc(docs[0]);
  }
  let res;
  if (g && isFinite(g.lat) && isFinite(g.lng)) {
    const bad = expect && ((expect.sido && g.sido && expect.sido !== g.sido) || (expect.sgg && g.sgg && expect.sgg !== g.sgg));
    res = bad ? { status: 'mismatch', got: nbRegionText(g) }
      : { status: 'exact', lat: g.lat, lng: g.lng, sido: g.sido, sgg: g.sgg, emd: g.emd, road: g.road, jibun: g.jibun };
  } else {
    res = { status: 'region', got: loose ? nbRegionText(loose) : '' };   // 동·시 단위까지만 맞음 — 좌표는 버린다
  }
  nbGeoSet(addr, res);
  return res;
}
// 시·군 중심 좌표 — 먼 시·군을 좌표 변환할지 말지 가르는 데만 쓴다(화면에 찍지 않는다)
async function nbSggCenter(sido, sgg) {
  const k = `sgg|${sido} ${sgg}`;
  const c = nbGeoGet(k);
  if (c) return c;
  let res = { none: true };
  try {
    const d = (((await proxyOnlyGet('kakaoGeocode', { query: `${sido} ${sgg}` })) || {}).documents || [])[0];
    if (d && isFinite(Number(d.y))) res = { lat: Number(d.y), lng: Number(d.x) };
  } catch { return null; }   // 네트워크 실패는 저장하지 않는다(다음에 다시)
  nbGeoSet(k, res);
  return res;
}
// 번지가 안 맞은 업체는 이름으로 지도에서 찾는다. 이름과 시·군이 모두 맞는 장소만 쓴다.
async function nbFindByName(st, v) {
  const q = stripCorp(v.name).replace(/\([^)]*\)/g, ' ').trim();
  if (q.length < 2) return null;
  let docs = [];
  try {
    docs = ((await proxyOnlyGet('kakaoKeyword', { query: q, x: String(st.center.lng), y: String(st.center.lat), sort: 'distance', size: '5' })) || {}).documents || [];
  } catch { return null; }
  for (const d of docs) {
    const p = nbAddrParts(d.address_name || d.road_address_name || '');
    if (!nbNameHit(nbNorm(d.place_name), v.key)) continue;
    if (v.parts.sido && p.sido !== v.parts.sido) continue;
    if (v.parts.sgg && p.sgg && p.sgg !== v.parts.sgg) continue;
    const lat = Number(d.y), lng = Number(d.x);
    if (!isFinite(lat) || !isFinite(lng)) continue;
    return { lat, lng, emd: p.emd, road: d.road_address_name || '', jibun: d.address_name || '', phone: d.phone || '', url: d.place_url || '' };
  }
  return null;
}

// ── 식약처 명단 · CGMP (세션 캐시, 동시에 두 번 불러도 요청은 한 벌) ──
let _nbMfds = null, _nbMfdsP = null, _nbGmp = null, _nbGmpP = null;
const nbUnwrap = (r) => (r && r.item && typeof r.item === 'object' ? r.item : r);
function nbTotalCount(d) {
  for (const p of ['response.body.totalCount', 'body.totalCount', 'totalCount']) {
    let cur = d, ok = true;
    for (const seg of p.split('.')) { if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg]; else { ok = false; break; } }
    if (ok && isFinite(Number(cur))) return Number(cur);
  }
  return null;
}
function nbMkFields(r) {
  const nm = pickByKey(r, /BSSH_NM|CMPNY_NM|ENTRPS_?NM|ENTP_?NAME|업체|업소|회사|제조사/i) || pickByKey(r, /_NM$/i);
  const addr = joinAddrFields(r) || pickByKey(r, /ADDR|SITE|LOCP|소재지|주소/i);
  return { nm, key: nbNorm(nm), addr, parts: nbAddrParts(addr),
    rep: pickByKey(r, /PRSNL|PRSDNT|RPRSNTV|REPRE|대표/i),
    // 허가번호와 허가일을 가른다 — ENTP_PERMIT_DATE가 '허가번호' 자리에 들어가 날짜가 번호처럼 보였다
    lcns: pickByKey(r, /(LCNS_?NO|허가번호|PRMISN_?NO|PERMIT_?NO)(?!.*(DATE|DT|DE))/i),
    pdate: pickByKey(r, /(PERMIT|PRMISN|허가|등록)_?(DATE|DT|DE|일)/i),
    raw: r };   // 원 레코드 — 사전검증 조회가 상호 필터로 못 찾을 때 이 명단에서 집어 쓴다(app.js makerLookup)
}
// 주간 집계가 만든 전체 제조업 명단 — 같은 서버의 정적 파일이라 한 번만 읽으면 된다.
// 없으면(아직 집계 전이거나 파일로 연 화면) 공개 API로만 간다.
let _nbLedP = null;
function nbLedger() {
  if (_nbLedP) return _nbLedP;
  _nbLedP = fetch(`data/growth/makers-ledger.json?v=${typeof BUILD === 'number' ? BUILD : 0}`, { cache: 'default' })
    .then((r) => (r.ok ? r.json() : null))
    // 식약처 업체 일련번호(id)를 함께 둔다 — 이름이 같은 두 업체의 주소를 가르는 열쇠
    .then((j) => (j && j.firms ? Object.entries(j.firms).filter(([, r]) => r && !r.g && r.n).map(([id, r]) => ({ ...r, id })) : null))
    .catch(() => null);
  return _nbLedP;
}

function nbMfdsAll() {
  if (_nbMfds) return Promise.resolve(_nbMfds);
  if (_nbMfdsP) return _nbMfdsP;
  _nbMfdsP = (async () => {
    // 제조업만 — 같은 API에 책임판매업·맞춤형판매업이 섞여 온다(INDUTY로 가린다)
    const take = (d) => listOf(d, ['body.items', 'response.body.items.item', 'items']).map(nbUnwrap)
      .filter((r) => !r || r.INDUTY == null || (/제조/.test(String(r.INDUTY)) && !/판매/.test(String(r.INDUTY))));
    // 공개 API가 막혀도(키 미승인 403·점검) 주간 집계 명단만으로 지도는 그린다 — 명단이 전체 제조업체를 담고 있다
    let first = null, apiErr = null;
    try { first = await proxyOnlyGet('maker', { numOfRows: String(NB.MFDS_PAGE), pageNo: '1' }); } catch (e) { apiErr = e; }
    const raw = first ? take(first) : [];
    const total = first ? nbTotalCount(first) : null;
    const pages = !first ? 0 : total ? Math.min(NB.MFDS_MAX_PAGES, Math.ceil(total / NB.MFDS_PAGE)) : 1;
    const rest = []; for (let p = 2; p <= pages; p++) rest.push(p);
    let failed = 0;
    const got = await mapLimit(rest, 2, async (p) => {
      try { return take(await proxyOnlyGet('maker', { numOfRows: String(NB.MFDS_PAGE), pageNo: String(p) })); }
      catch { failed++; return []; }
    });
    got.forEach((g) => raw.push(...g));
    // 공개 API는 제조·책임판매·맞춤형이 섞여 3.3만 건이라, 앞 12쪽(6,000건)만 받으면 제조업체는
    // 4,319곳 중 1,263곳(29%)만 들어온다. 실제로 남원 한미화장품(전체 26,160번째)이 빠져 있었다.
    // 그래서 주간 집계가 만들어 둔 전체 명단(data/growth/makers-ledger.json)을 함께 읽어 합친다.
    const led = await nbLedger();
    if (!first && !(led && led.length)) throw apiErr || new Error('명단 없음');
    const seen = new Set(); const list = [];
    const push = (x) => {
      if (!x.nm || !x.key) return;
      const k = `${x.key}|${String(x.addr || '').replace(/\s/g, '')}`;
      if (seen.has(k)) return; seen.add(k); list.push(x);
    };
    raw.map(nbMkFields).forEach(push);
    // 명단에 있고 API 응답엔 없던 업체를 채운다(상호 기준). 번지 주소(ad)가 있으면 그걸 쓴다.
    const byKey = new Set(list.map((x) => x.key));
    let added = 0;
    (led || []).forEach((r) => {
      const key = nbNorm(r.n);
      if (!key || byKey.has(key)) return;
      const addr = r.ad || r.a;
      push({ nm: r.n, key, addr, parts: nbAddrParts(addr), rep: null, lcns: null, pdate: r.p, bz: r.bz, fromLedger: true, raw: null });
      added++;
    });
    // 명단에만 있던 업체에도 번지 주소가 있으면 API 쪽 레코드에 얹는다
    const ledAd = new Map((led || []).filter((r) => r.ad).map((r) => [nbNorm(r.n), r.ad]));
    list.forEach((x) => { if (!isFullAddr(x.addr) && ledAd.has(x.key)) { x.addr = ledAd.get(x.key); x.parts = nbAddrParts(x.addr); } });
    // 제조소가 여럿인 업체(콜마스크: 인천 서구 1공장 · 남동구 2공장)는 공개 명단에 한 줄(첫 시·군)만 있다.
    // 주간 집계가 받아 둔 제조소 주소 전부(ads)로 펼쳐 공장마다 한 줄씩 올린다.
    const ledAds = new Map((led || []).filter((r) => Array.isArray(r.ads) && r.ads.length > 1).map((r) => [nbNorm(r.n), r.ads]));
    if (ledAds.size) {
      const out = []; const done = new Set();
      list.forEach((x) => {
        const ads = ledAds.get(x.key);
        if (!ads) { out.push(x); return; }
        if (done.has(x.key)) return; done.add(x.key);
        ads.forEach((addr, i) => out.push({ ...x, addr, parts: nbAddrParts(addr), site: i + 1, sites: ads.length }));
      });
      list.length = 0; list.push(...out);
    }
    const full = (!failed && (total != null ? raw.length >= total * 0.98 : raw.length < NB.MFDS_PAGE)) || !!(led && led.length);
    _nbMfds = { list, total, full, failed, ledger: led ? led.length : 0, added, apiErr: apiErr ? String(apiErr.message || apiErr) : null };
    return _nbMfds;
  })().finally(() => { _nbMfdsP = null; });
  return _nbMfdsP;
}
function nbGmpAll() {
  if (_nbGmp) return Promise.resolve(_nbGmp);
  if (_nbGmpP) return _nbGmpP;
  _nbGmpP = (async () => {
    const d = await proxyGet('gmp', { rows: '500' });
    const keys = new Set();
    listOf(d, ['body.items', 'response.body.items.item']).map(nbUnwrap).forEach((r) => {
      Object.entries(r || {}).forEach(([k, v]) => {
        if (/ENTP|BSSH|CMPNY|COMP|업체|업소|NAME|_NM/i.test(k) && v) { const n = nbNorm(v); if (n.length >= 2) keys.add(n); }
      });
    });
    _nbGmp = keys;
    return keys;
  })().finally(() => { _nbGmpP = null; });
  return _nbGmpP;
}

// ── 기준 주소 ──
function nbOriginOverride(vid) {
  try { return (JSON.parse(localStorage.getItem(NB_ORIGIN_KEY) || '{}') || {})[vid] || null; } catch { return null; }
}
function nbSetOriginOverride(vid, addr) {
  try {
    const m = JSON.parse(localStorage.getItem(NB_ORIGIN_KEY) || '{}') || {};
    if (addr) m[vid] = addr; else delete m[vid];
    localStorage.setItem(NB_ORIGIN_KEY, JSON.stringify(m));
  } catch { /* 저장 못 해도 이번 조회는 된다 */ }
}
function nbReportAddr(report) {
  const m = report.meta || {};
  return m.visit_addr || visitAddress(report) || '';
}
// 기점 좌표 — 번지까지 맞아야 한다. 아니면 리포트의 방문 좌표로 가되 경고하고 수정을 권한다.
async function nbCenter(st) {
  const m = st.report.meta || {};
  const addr = st.originAddr;
  if (!addr && !(m.visit_coord && isFinite(m.visit_coord.lat))) {
    throw new Error('기준 주소가 없습니다 — 위의 [주소 수정]으로 방문할 주소를 넣어 주세요');
  }
  const text = nbAddrParts(addr);
  const g = addr ? await nbGeocode(addr, text).catch(() => null) : null;
  if (g && g.status === 'exact') {
    return { lat: g.lat, lng: g.lng, addr, road: g.road || g.jibun || addr, exact: true,
      loc: { sido: g.sido || text.sido, sgg: g.sgg || text.sgg, emd: g.emd || text.emd } };
  }
  if (!st.originEdited && m.visit_coord && isFinite(m.visit_coord.lat) && isFinite(m.visit_coord.lng)) {
    return { lat: m.visit_coord.lat, lng: m.visit_coord.lng, addr, road: addr, exact: false, loc: text };
  }
  throw new Error(`'${addr}'을(를) 번지까지 찾지 못했습니다 — 도로명(○○로 12)이나 지번(○○리 123)까지 넣어 주세요`);
}
// 사용자가 고친 주소 확인 — 주소로 안 되면 장소 이름으로도 찾아 본다(예: 회사 이름 + 지역)
async function nbResolveOrigin(text) {
  const g = await nbGeocode(text, null).catch(() => null);
  if (g && g.status === 'exact') return { addr: text, shown: g.road || g.jibun || text };
  let docs = [];
  try { docs = ((await proxyOnlyGet('kakaoKeyword', { query: text, size: '1' })) || {}).documents || []; } catch { docs = []; }
  const d = docs[0];
  if (d && (d.road_address_name || d.address_name)) {
    const a = d.road_address_name || d.address_name;
    const g2 = await nbGeocode(a, null).catch(() => null);
    if (g2 && g2.status === 'exact') return { addr: a, shown: `${d.place_name} · ${a}` };
  }
  return null;
}

// ── 데이터 수집 ──
// 명단 업체 중 기점과 같은 시·도·인접 시·도인 것을 목록 후보로 올린다(아직 좌표 없음).
function nbSeed(st) {
  const near = new Set([st.loc.sido, ...(NB_ADJ[st.loc.sido] || [])].filter(Boolean));
  st.items = [];
  st.mfds.list.forEach((r, i) => {
    if (!r.addr || !r.parts.sido || !near.has(r.parts.sido)) return;
    const tier = nbTier(st.loc, r.parts);
    // 조회 업체 자신은 뺀다. 기준 주소를 옮겨도 마찬가지다(다른 시로 옮기면 멀리서 자기 자신이 나왔다).
    // 같은 시·군 안에서는 '에이디인터내셔날 제2공장'처럼 접두까지 보고, 그 밖에서는 이름이 똑같을 때만 —
    // '코스맥스'로 조회했다고 먼 곳의 '코스맥스엔비티'까지 지우면 안 된다.
    if (st.vendorKey && (r.key === st.vendorKey || (tier <= 1 && nbNameHit(r.key, st.vendorKey)))) return;
    st.items.push({ id: `m${i}`, name: r.nm, key: r.key, addr: r.addr, parts: { ...r.parts }, tier, site: r.site || 0, sites: r.sites || 0,
      lat: null, lng: null, km: null, geo: 'pending', phone: '', url: '', lcns: r.lcns, pdate: r.pdate, rep: r.rep,
      cgmp: st.gmp ? st.gmp.has(r.key) : false });
  });
}
// 공장이 여럿인 업체는 이름 뒤에 몇 번째 제조소인지 붙인다(같은 이름 핀이 두 개 뜨므로)
const nbLabel = (v) => (v.sites > 1 ? `${v.name} · 제조소 ${v.site}/${v.sites}` : v.name);
function nbApplyGeo(st, v, g) {
  if (g && g.status === 'exact') {
    v.lat = g.lat; v.lng = g.lng; v.km = haversineKm(st.center.lat, st.center.lng, g.lat, g.lng); v.geo = 'exact';
    v.mapAddr = g.road || g.jibun || '';
    if (g.emd && !v.parts.emd) v.parts.emd = g.emd;
  } else {
    v.geo = g && g.status === 'mismatch' ? 'mismatch' : 'region';
    v.geoNote = g && g.got ? g.got : '';
  }
  v.tier = nbTier(st.loc, v.parts);
}
// 먼 단계(같은 시·도 이상) 업체는 시·군 중심으로 거리를 가늠해 반경 밖이면 건너뛴다
async function nbRankFar(st) {
  const far = st.items.filter((v) => v.geo === 'pending' && v.tier >= 2 && v.sggKm == null);
  const keys = [...new Set(far.map((v) => `${v.parts.sido}|${v.parts.sgg}`))]
    .sort((a, b) => (a.startsWith(st.loc.sido + '|') ? 0 : 1) - (b.startsWith(st.loc.sido + '|') ? 0 : 1));
  let asked = 0;
  for (const k of keys) {
    const [sido, sgg] = k.split('|');
    const cached = nbGeoGet(`sgg|${sido} ${sgg}`);
    if (!cached && asked >= NB.SGG_CAP) continue;
    if (!cached) asked++;
    const c = cached || await nbSggCenter(sido, sgg);
    if (!c) continue;
    const km = c.none ? Infinity : haversineKm(st.center.lat, st.center.lng, c.lat, c.lng);
    far.filter((v) => `${v.parts.sido}|${v.parts.sgg}` === k).forEach((v) => {
      v.sggKm = km;
      if (km > NB.MAX_KM + 15) v.geo = 'far';     // 그 시·군 중심이 반경에서 한참 멀다 — 좌표 변환하지 않는다
    });
  }
}
async function nbGeocodeList(st, list) {
  let done = 0;
  await mapLimit(list, 3, async (v) => {
    const g = await nbGeocode(v.addr, v.parts).catch(() => null);
    nbApplyGeo(st, v, g);
    if (++done % 8 === 0) { st.phase = `업체 위치 확인 ${done}/${list.length}`; nbPaint(st); }
  });
}
async function nbNameRetry(st) {
  const retry = st.items.filter((v) => (v.geo === 'region' || v.geo === 'mismatch') && v.tier <= 1 && !v.nameTried)
    .slice(0, NB.NAME_RETRY);
  await mapLimit(retry, 2, async (v) => {
    v.nameTried = true;
    const hit = await nbFindByName(st, v).catch(() => null);
    if (!hit) return;
    v.lat = hit.lat; v.lng = hit.lng; v.km = haversineKm(st.center.lat, st.center.lng, hit.lat, hit.lng);
    v.geo = 'name'; v.phone = v.phone || hit.phone; v.url = v.url || hit.url; v.mapAddr = hit.road || hit.jibun || '';
    if (hit.emd && !v.parts.emd) v.parts.emd = hit.emd;
    v.tier = nbTier(st.loc, v.parts);
  });
}
// ── 번지 주소 보강(의약품안전나라) ──
// 식약처 공개 명단의 주소는 '전북특별자치도 남원시'처럼 시·군까지다. 그 상태로는 지도에 못 찍고
// 거리도 안 나온다. 사전검증 리포트가 쓰는 의약품안전나라 업체정보에서 번지까지 있는 제조소
// 주소를 받아 채운다(같은 시·군 업체만, 한 번에 NED_CAP곳). 받은 주소는 브라우저에 보관한다.
const NB_NED_KEY = 'vs_nb_ned|';
function nbNedCache(key) {
  try { const o = JSON.parse(localStorage.getItem(NB_NED_KEY + key) || 'null'); if (o && Date.now() - o.at < 30 * 864e5) return o; } catch { /* 없음 */ }
  return null;
}
// 제조소가 여럿이면 전부 돌려준다(첫 곳만 쓰면 다른 공장은 근처 업체에 영영 안 나온다)
async function nbNedAddrs(name, key) {
  const c = nbNedCache(key);
  if (c && Array.isArray(c.addrs)) return c.addrs;
  let addrs = [];
  try {
    const r = typeof nedrugMaker === 'function' ? await nedrugMaker(name) : null;
    if (r && r.found && r.sites) addrs = r.sites.map((x) => x.addr).filter((a) => a && isFullAddr(a));
  } catch { /* 실패도 기록해 두 번 묻지 않는다 */ }
  try { localStorage.setItem(NB_NED_KEY + key, JSON.stringify({ at: Date.now(), addrs })); } catch { /* 저장 못 해도 동작 */ }
  return addrs;
}
async function nbNedRound(st) {
  if (!getProxy()) return;
  const need = st.items.filter((v) => v.tier <= 1 && !nbPlaced(v) && !v.nedTried && !isFullAddr(v.addr)).slice(0, NB.NED_CAP);
  if (!need.length) return;
  st.phase = `제조소 번지 주소를 의약품안전나라에서 확인하는 중 (${need.length}곳)`;
  nbPaint(st);
  await mapLimit(need, 3, async (v) => {
    v.nedTried = true;
    const addrs = await nbNedAddrs(v.name, v.key);
    if (!addrs.length) return;
    // 이미 다른 줄로 올라와 있는 제조소는 빼고, 나머지를 이 줄과 새 줄들에 나눠 담는다
    const sq = (a) => String(a || '').replace(/\s/g, '');
    const have = new Set(st.items.filter((x) => x !== v && x.key === v.key).map((x) => sq(x.addr)));
    const todo = addrs.filter((a) => !have.has(sq(a)));
    if (!todo.length) return;
    const n = addrs.length;
    const rows = todo.map((addr, k) => {
      const x = k === 0 ? v : { ...v, id: `${v.id}s${k}`, parts: { ...v.parts }, lat: null, lng: null, km: null, geo: 'pending' };
      x.addr = addr; x.parts = nbAddrParts(addr); x.tier = nbTier(st.loc, x.parts); x.nedAddr = true;
      if (n > 1) { x.site = addrs.indexOf(addr) + 1; x.sites = n; }
      if (k) st.items.push(x);
      return x;
    });
    for (const x of rows) {
      const g = await nbGeocode(x.addr, { sido: x.parts.sido, sgg: x.parts.sgg }).catch(() => null);
      if (g) nbApplyGeo(st, x, g);
    }
  });
}

// 한 차례: 저장된 좌표 먼저 → 같은 시·군 이내 전부 → 먼 단계 가까운 시·군부터 GEO_BATCH곳
async function nbGeocodeRound(st) {
  const pending = () => st.items.filter((v) => v.geo === 'pending');
  for (const v of pending()) { const c = nbGeoGet(v.addr); if (c) nbApplyGeo(st, v, c); }
  const near = pending().filter((v) => v.tier <= 1).slice(0, NB.NEAR_CAP);
  if (near.length) await nbGeocodeList(st, near);
  await nbNedRound(st);          // 시·군까지만 있는 주소를 번지까지 채운다
  await nbNameRetry(st);
  st.phase = '먼 지역은 시·군 단위로 거리를 가늠하는 중'; nbPaint(st);
  await nbRankFar(st);
  const far = pending().filter((v) => v.tier >= 2 && v.sggKm != null && v.sggKm !== Infinity)
    .sort((a, b) => a.sggKm - b.sggKm).slice(0, NB.GEO_BATCH);
  if (far.length) await nbGeocodeList(st, far);
  st.geoRemain = pending().filter((v) => v.tier >= 2).length;
}

async function nbLoad(st) {
  st.loading = true; st.error = null; st.items = []; st.sel = null; st.open = null; st.route = [];
  st.drawnRadius = null;
  nbPaint(st);
  try {
    st.center = await nbCenter(st);
    st.loc = st.center.loc;
  } catch (e) { st.center = null; st.loading = false; st.error = e.message; nbPaint(st); return; }
  try {
    st.phase = '식약처 화장품 제조업 명단을 받는 중';
    nbPaint(st);
    const [m, g] = await Promise.allSettled([nbMfdsAll(), nbGmpAll()]);
    if (m.status === 'fulfilled') st.mfds = m.value;
    else { st.error = `식약처 제조업 명단을 받지 못했습니다 (${String(m.reason && m.reason.message || m.reason)})`; return; }
    if (g.status === 'fulfilled') st.gmp = g.value; else st.gmpErr = String(g.reason && g.reason.message || g.reason);
    nbSeed(st);
    st.phase = '가까운 지역부터 업체 위치를 번지 단위로 확인하는 중';
    nbPaint(st);
    await nbGeocodeRound(st);
  } catch (e) {
    st.note = e && e.message ? e.message : String(e);
  } finally {
    st.loading = false; st.phase = null;
    if (!st.error && !st.sel) { const first = nbVisible(st).find(nbPlaced); if (first) nbSelect(st, first.id, { quiet: true }); }
    nbPaint(st);
  }
}

// ── 화면 ──
const nbStates = new Map();       // vendor_id → 상태(탭을 오가도, 리포트를 다시 그려도 유지)
const _nbActiveTab = new Map();   // vendor_id → 'report' | 'nearby'

// 지도에 찍을 수 있는가 — 번지까지 맞았거나, 이름·시군으로 지도에서 찾은 것
const nbPlaced = (v) => v.geo === 'exact' || v.geo === 'name';
// 목록: 좌표가 있으면 반경 안, 좌표가 없으면 같은 시·군 이내(주소로 가까움이 확인된 것)
function nbVisible(st) {
  return st.items.filter((v) => (nbPlaced(v) ? v.km <= st.radius : (v.tier <= 1 && v.geo !== 'far')))
    .sort((a, b) => a.tier - b.tier || (a.km ?? 1e9) - (b.km ?? 1e9) || String(a.name).localeCompare(String(b.name)));
}
function nbFiltered(st) {
  const vis = nbVisible(st);
  return st.filter === 'gmp' ? vis.filter((v) => v.cgmp)
    : st.filter === 'unplaced' ? vis.filter((v) => !nbPlaced(v)) : vis;
}
const nbCls = (v) => (v.cgmp ? 'gmp' : 'reg');
function nbGeoText(v) {
  if (v.nedAddr && nbPlaced(v)) return '의약품안전나라 제조소 주소를 번지까지 확인';
  return v.geo === 'exact' ? '식약처 등록 주소를 번지까지 확인'
    : v.geo === 'name' ? '등록 주소가 번지까지 안 맞아 업체 이름·시군으로 지도에서 찾음'
      : v.geo === 'mismatch' ? `등록 주소를 좌표로 바꾸니 다른 지역(${v.geoNote || '?'})이 나와 지도에 표시하지 않음`
        : v.geo === 'region' ? `번지까지 안 맞음${v.geoNote ? ` (${v.geoNote}까지만 확인)` : ''} — 지도에 표시하지 않음`
          : '위치 확인 전';
}
// 이동 — 실측이 있으면 실측, 없으면 추정
const NB_SAME_KM = 0.15;   // 이보다 가까우면 기점과 같은 부지로 본다
function nbKakaoRoute(st, stops) {
  const pt = (n, lat, lng) => `${encodeURIComponent(String(n).replace(/[,/]/g, ' '))},${lat},${lng}`;
  return 'https://map.kakao.com/link/by/car/'
    + [pt(`${st.vendorName}(기점)`, st.center.lat, st.center.lng), ...stops.map((s) => pt(s.name, s.lat, s.lng))].join('/');
}
// 선택한 업체의 실제 차량 이동시간 — 카카오내비 길찾기(업체당 한 번, 결과는 기억)
function nbDrive(st, v) {
  if (!v || !nbPlaced(v) || v.drive || v.driveP || !st.center || v.km < NB_SAME_KM) return;
  v.driveP = proxyOnlyGet('kakaoDirections', { origin: `${st.center.lng},${st.center.lat}`, destination: `${v.lng},${v.lat}` })
    .then((d) => {
      const r = d && d.routes && d.routes[0];
      v.drive = r && (r.result_code == null || r.result_code === 0) && r.summary
        ? { min: Math.round(r.summary.duration / 60), km: r.summary.distance / 1000,
          toll: r.summary.fare && Number(r.summary.fare.toll) > 0 ? Number(r.summary.fare.toll) : null }
        : { err: (r && r.result_msg) || '경로를 찾지 못함' };
    })
    .catch((e) => { v.drive = { err: e.message }; })
    .finally(() => { v.driveP = null; nbPaint(st); });
}
// 동선 순서 — 기점에서 가장 가까운 곳부터 차례로(탐욕 근사). 좌표가 확인된 곳만.
function nbRouteOrder(st) {
  const left = st.items.filter((v) => st.route.includes(v.id) && nbPlaced(v));
  const out = []; let cur = st.center; let dist = 0, min = 0;
  while (left.length) {
    let bi = 0, bd = Infinity;
    left.forEach((v, i) => { const d = haversineKm(cur.lat, cur.lng, v.lat, v.lng); if (d < bd) { bd = d; bi = i; } });
    const v = left.splice(bi, 1)[0]; out.push(v); dist += bd; min += nbEstMin(bd); cur = v;
  }
  return { stops: out, km: dist, min };
}

function nbHeadHtml(st) {
  const addrShown = st.center ? (st.center.road || st.center.addr) : (st.originAddr || '주소 없음');
  const edited = !!nbOriginOverride(st.vid);
  if (st.editing) {
    return `<form class="nb-oform" data-form="origin">`
      + `<label for="nbOriginIn"><b>${esc(st.vendorName)}</b> 기준 주소 수정</label>`
      + `<div class="nb-orow"><input id="nbOriginIn" class="nb-oin" type="text" value="${esc(st.originAddr || '')}" placeholder="예: 경기도 파주시 탄현면 방촌로 100" autocomplete="off">`
      + `<button type="submit" class="nb-btn dark">이 주소로 다시 찾기</button>`
      + `<button type="button" class="nb-btn" data-act="cancel-origin">취소</button></div>`
      + (st.editErr ? `<div class="nb-oerr">${esc(st.editErr)}</div>` : '<div class="nb-ohint">도로명(○○로 12)이나 지번(○○리 123)까지 넣으면 정확합니다. 회사·건물 이름으로도 찾아 봅니다.</div>')
      + `</form>`;
  }
  return `<div class="nb-origin-line"><b class="nb-oname">${esc(st.vendorName)}</b>`
    + `<span class="nb-oaddr">(${esc(addrShown)})</span>`
    + (st.center && !st.center.exact ? '<span class="nb-owarn">번지 미확인</span>' : '')
    + (edited ? '<span class="nb-oedited">수정한 주소</span>' : '')
    + `<button type="button" class="nb-btn sm" data-act="edit-origin">주소 수정</button>`
    + (edited ? `<button type="button" class="nb-btn sm" data-act="reset-origin">원래 주소로</button>` : '')
    + `</div><small class="nb-osub">이 주소 기준 · 식약처 화장품 제조업 허가 업체</small>`;
}

// 고른 업체의 실행 버튼 — 동선·길찾기·카카오맵·리포트. 목록 줄 안(업체명 아래)에서 펼친다.
// 예전에는 지도·목록 아래에 상세 칸이 따로 있었는데, 업체명 옆 CGMP 배지와 같은 말을 되풀이하고
// 고를 때마다 시선이 화면 아래로 내려가야 했다. 쓰는 건 결국 이 버튼 네 개였다.
function nbActsHtml(st, s) {
  const pl = nbPlaced(s);
  const mapUrl = s.url || (pl
    ? `https://map.kakao.com/link/map/${encodeURIComponent(s.name.replace(/[,/]/g, ' '))},${s.lat},${s.lng}`
    : `https://map.kakao.com/link/search/${encodeURIComponent(s.addr || s.name)}`);
  return `<div class="nb-selacts">`
    + (pl ? `<button type="button" class="nb-btn sm${st.route.includes(s.id) ? '' : ' blue'}" data-act="route" data-id="${esc(s.id)}">${st.route.includes(s.id) ? '동선에서 빼기' : '동선에 추가'}</button>`
      : `<button type="button" class="nb-btn sm" disabled title="위치가 번지까지 확인되지 않아 동선에 넣지 않습니다">동선에 추가 불가</button>`)
    + (pl ? `<a class="nb-btn sm" href="${esc(nbKakaoRoute(st, [s]))}" target="_blank" rel="noopener">길찾기</a>`
      : `<button type="button" class="nb-btn sm" disabled title="위치가 번지까지 확인되지 않았습니다">길찾기</button>`)
    + `<a class="nb-btn sm" href="${esc(mapUrl)}" target="_blank" rel="noopener">카카오맵</a>`
    + `<button type="button" class="nb-btn sm dark" data-act="report" data-id="${esc(s.id)}">사전검증 리포트</button>`
    + (pl ? '' : `<span class="nb-actwhy">${esc(nbGeoText(s))}</span>`)
    + `</div>`;
}

function nbRowHtml(st, v) {
  const open = st.sel === v.id, inRoute = st.route.includes(v.id), pl = nbPlaced(v);
  // 거리와 차량 시간은 방문 일정을 짜는 기준이라 줄에서 바로 보여야 한다(실측이 오면 실측으로 바뀐다)
  const dist = pl ? `<b>${nbFmtKm(v.km)}</b><i>km</i>` : `<b class="nb-dq">—</b><i>${v.geo === 'pending' ? '확인 전' : '미확인'}</i>`;
  const drive = pl && v.km >= NB_SAME_KM
    ? (v.drive && v.drive.min != null ? `차량 ${nbFmtMin(v.drive.min)}` : `차량 약 ${nbFmtMin(nbEstMin(v.km))}`)
    : (pl ? '기점과 같은 위치' : '');
  const driveSub = pl && v.km >= NB_SAME_KM
    ? (v.drive && v.drive.min != null ? `도로 ${nbFmtKm(v.drive.km)}km · 실측` : (v.driveP ? '추정 · 실측 확인 중' : '추정'))
    : '';
  return `<div class="nb-row${open ? ' open' : ''}${st.sel === v.id ? ' sel' : ''}${pl ? '' : ' unplaced'}" data-row="${esc(v.id)}">`
    + `<button type="button" class="nb-rowbtn" data-act="pick" data-id="${esc(v.id)}" aria-expanded="${open}">`
    + `<span class="nb-d">${dist}</span>`
    + `<span class="nb-main"><span class="nb-nm"><span class="nb-mark ${nbCls(v)}"></span>${esc(v.name)}${v.sites > 1 ? `<span class="nb-site">제조소 ${v.site}/${v.sites}</span>` : ''}</span>`
    + `<span class="nb-sub">${esc(v.addr || nbRegionText(v.parts))}</span>`
    + (drive ? `<span class="nb-time">${esc(drive)}${driveSub ? `<em>${esc(driveSub)}</em>` : ''}</span>` : '')
    + `</span>`
    + (v.cgmp ? '<span class="nb-chip">CGMP</span>' : '')
    + (inRoute ? '<span class="nb-inroute" title="동선에 담음">동선</span>' : '')
    + `</button>`
    // 고른 줄에서만 실행 버튼을 편다 — 버튼은 중첩될 수 없어 줄 버튼 바깥(형제)에 둔다
    + (open ? nbActsHtml(st, v) : '')
    + `</div>`;
}

function nbListHtml(st) {
  const vis = nbVisible(st);
  const n = { all: vis.length, gmp: vis.filter((v) => v.cgmp).length, unplaced: vis.filter((v) => !nbPlaced(v)).length };
  const tabs = [['all', '전체', n.all], ['gmp', 'CGMP 적합', n.gmp], ['unplaced', '위치 미확인', n.unplaced]]
    .map(([id, l, c]) => `<button type="button" class="nb-tab" data-act="filter" data-f="${id}" aria-pressed="${st.filter === id}">${l} <b>${c}</b></button>`).join('');
  const rows = nbFiltered(st);
  // 지역 단계별로 묶는다 — 같은 읍·면·동 → 같은 시·군 → 같은 시·도 → 인접 시·도
  let body = '';
  let lastTier = -1;
  rows.forEach((v) => {
    if (v.tier !== lastTier) {
      const grp = rows.filter((x) => x.tier === v.tier);
      const unp = grp.filter((x) => !nbPlaced(x)).length;
      body += `<div class="nb-grp"><b>${esc(nbTierLabel(st, v.tier))}</b><span>${grp.length}곳${unp ? ` · 위치 미확인 ${unp}` : ''}</span></div>`;
      lastTier = v.tier;
    }
    body += nbRowHtml(st, v);
  });
  if (!rows.length) body = `<div class="nb-empty">${st.loading ? '찾는 중…' : '해당하는 업체가 없습니다.'}</div>`;
  if (!st.loading && st.geoRemain > 0) {
    body += `<button type="button" class="nb-more-btn" data-act="more">다른 시·군 업체 ${Math.min(NB.GEO_BATCH, st.geoRemain)}곳 위치 더 확인 <small>남은 ${st.geoRemain}곳 · 가까운 시·군부터 · 주소 변환 요청이 나갑니다</small></button>`;
  }
  const r = nbRouteOrder(st);
  const foot = `<div class="nb-route"><div><small>오늘 동선</small><b>기점 포함 ${r.stops.length + 1}곳</b>`
    + (r.stops.length ? `<small>직선 합계 약 ${Math.round(r.km)}km · 차량 약 ${nbFmtMin(r.min)}(추정) · ${esc(r.stops.map((s) => s.name).join(' → '))}</small>` : '<small>목록에서 업체를 누르면 나오는 「동선에 추가」로 담으세요 (위치가 확인된 곳만)</small>')
    + `</div>`
    + (r.stops.length ? `<button type="button" class="nb-btn" data-act="clear">비우기</button>`
      + `<a class="nb-btn dark" href="${esc(nbKakaoRoute(st, r.stops.slice(0, 6)))}" target="_blank" rel="noopener">카카오맵 경로 보기</a>` : '')
    + `</div>`
    + (r.stops.length > 6 ? '<div class="nb-note">카카오맵 경로는 기점 포함 7곳까지만 넘깁니다 — 앞의 6곳까지 열립니다.</div>' : '');
  const placed = vis.filter(nbPlaced).length, gmpN = vis.filter((v) => v.cgmp).length;
  const sum = `<div class="nb-sum">반경 ${st.radius}km · 제조업 허가 업체 <b>${vis.length}</b>곳 (CGMP ${gmpN})`
    + (vis.length - placed ? ` <span class="nb-sum-warn">· 위치 미확인 ${vis.length - placed}곳은 지도에 없음</span>` : '') + '</div>';
  return `${sum}<div class="nb-tabs" role="group" aria-label="거르기">${tabs}</div><div class="nb-rows">${body}</div>${foot}`;
}

function nbStatusLine(st) {
  const bits = [];
  if (st.center && !st.center.exact) bits.push('<b class="nb-warn">기준 주소가 번지까지 확인되지 않아 거리가 부정확할 수 있습니다 — 주소 수정을 권합니다</b>');
  if (st.mfds) bits.push(`식약처 화장품 제조업 명단 ${st.mfds.list.length.toLocaleString()}곳 중 기점 주변 시·도 ${st.items.length.toLocaleString()}곳 대조`
    + (st.mfds.full ? '' : ' (명단 일부만 받음)')
    + (st.mfds.apiErr ? ' · 식약처 공개 API 응답 없음 — 주간 명단(의약품안전나라 대조)으로 표시' : ''));
  const c = (g) => st.items.filter((v) => v.geo === g).length;
  if (st.items.length) bits.push(`위치: 번지 확인 ${c('exact')} · 이름으로 찾음 ${c('name')} · 번지 불일치 ${c('region') + c('mismatch')} · 반경 밖 시·군 ${c('far')} · 확인 전 ${c('pending')}`);
  if (st.gmpErr) bits.push('CGMP 명단 조회 실패');
  return bits.join(' · ');
}

function nbPaint(st) {
  const pane = st.pane;
  if (!pane || !pane.isConnected) return;
  if (!pane.querySelector('.nb')) {
    pane.innerHTML = `<div class="nb">`
      + `<div class="nb-head"><div class="nb-title"></div>`
      + `<div class="nb-legend"><span><i class="nb-mark reg"></i>제조업 허가</span><span><i class="nb-mark gmp"></i>CGMP 적합</span></div>`
      + `<div class="nb-seg" role="group" aria-label="반경">${NB.RADII.map((r) => `<button type="button" data-act="radius" data-r="${r}">${r}km</button>`).join('')}</div></div>`
      // 지도 | 업체 목록 좌우 이분할. 고른 업체의 실행 버튼은 그 줄 안에서 편다(상세 칸은 없앴다)
      + `<div class="nb-body"><div class="nb-top"><div class="nb-map" role="region" aria-label="근처 업체 지도"></div>`
      + `<div class="nb-listcol" aria-live="polite"></div></div></div>`
      + `<div class="nb-status"></div></div>`;
  }
  const title = pane.querySelector('.nb-title');
  // 주소를 고치는 중에는 머리줄을 다시 그리지 않는다(입력하던 글자가 날아간다)
  if (!(st.editing && title.querySelector('form'))) title.innerHTML = nbHeadHtml(st);
  pane.querySelectorAll('.nb-seg button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.r) === st.radius)));
  const status = pane.querySelector('.nb-status');
  if (st.error) {
    pane.querySelector('.nb-listcol').innerHTML = `<div class="nb-empty err">${esc(st.error)}</div>`;
    status.textContent = '';
    nbDrawMapSafe(st);
    return;
  }
  // 목록을 통째로 다시 그리면 스크롤이 맨 위로 튄다 — 업체를 누를 때마다 목록이 처음으로
  // 돌아가 방금 고른 줄을 다시 찾아야 했다. 다시 그리기 전후로 스크롤 위치를 옮겨 둔다.
  const col = pane.querySelector('.nb-listcol');
  const prevRows = col.querySelector('.nb-rows');
  const keepTop = prevRows ? prevRows.scrollTop : 0;
  col.innerHTML = nbListHtml(st);
  const rows = col.querySelector('.nb-rows');
  if (rows && keepTop) rows.scrollTop = keepTop;
  status.innerHTML = (st.phase ? `<span class="nb-spin" aria-hidden="true"></span>${esc(st.phase)} · ` : '') + nbStatusLine(st)
    + ' · 거리는 직선, 이동시간은 추정(업체를 고르면 카카오내비 실측)입니다';
  nbDrawMapSafe(st);
}
// 지도가 어떤 이유로 못 그려져도 목록·데이터 수집은 계속 가야 한다. 여기서 막는다.
function nbDrawMapSafe(st) {
  try { nbDrawMap(st); }
  catch (e) {
    const box = st.pane && st.pane.querySelector('.nb-map');
    if (box && !box.querySelector('.nb-maperr')) box.insertAdjacentHTML('beforeend', `<div class="nb-empty err nb-maperr">지도를 그리지 못했습니다 — 목록은 그대로 쓸 수 있습니다 (${esc(e.message)})</div>`);
  }
}

// ── 지도(Leaflet · OpenStreetMap 타일) ──
// 카카오 지도 JS는 도메인 등록된 공개 키를 화면에 넣어야 해서 쓰지 않는다.
// Leaflet은 저장소에 넣어 두었고(assets/vendor), 타일은 키가 필요 없는 OSM을 쓴다.
let _nbLeafletP = null;
function nbLoadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (_nbLeafletP) return _nbLeafletP;
  _nbLeafletP = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = `assets/vendor/leaflet/leaflet.css?v=${BUILD}`;
    document.head.appendChild(css);
    const s = document.createElement('script');
    s.src = `assets/vendor/leaflet/leaflet.js?v=${BUILD}`;
    s.onload = () => resolve(window.L);
    s.onerror = () => { _nbLeafletP = null; reject(new Error('지도 라이브러리를 불러오지 못했습니다')); };
    document.head.appendChild(s);
  });
  return _nbLeafletP;
}
const nbCssVar = (n, fb) => (getComputedStyle(document.documentElement).getPropertyValue(n).trim() || fb);

// ── 지도 엔진 ──
// 프록시에 카카오 JavaScript 키(KAKAO_JS_KEY)가 있고 이 도메인이 카카오에 등록돼 있으면 카카오맵,
// 아니면 오픈스트리트맵(Leaflet). 한 번 정하면 이 화면에서는 그대로 쓴다.
let _nbEngineP = null;
// 왜 카카오 지도를 못 썼는지 — 예전에는 전부 삼키고 '연결되지 않음' 한 줄만 남아,
// 키가 없는 건지·도메인 등록이 풀린 건지·한도를 넘긴 건지 화면에서 알 수가 없었다.
let _nbKakaoWhy = null;
function nbKakaoWhy() { return _nbKakaoWhy; }
function nbMapEngine() {
  if (_nbEngineP) return _nbEngineP;
  _nbEngineP = (async () => {
    let r;
    try { r = await proxyOnlyGet('kakaoMapKey', {}); }
    catch (e) {
      const m = String(e && e.message || e);
      _nbKakaoWhy = /미설정|404/.test(m)
        ? { code: 'nokey', msg: '프록시에 카카오 JavaScript 키(KAKAO_JS_KEY)가 없습니다' }
        : { code: 'proxy', msg: `프록시에서 키를 받지 못했습니다 — ${m}` };
      return 'leaflet';
    }
    if (!r || !r.key) { _nbKakaoWhy = { code: 'nokey', msg: '프록시가 카카오 JavaScript 키를 주지 않았습니다' }; return 'leaflet'; }
    try {
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('시간 초과(8초)')), 8000);
        const sc = document.createElement('script');
        sc.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(r.key)}&autoload=false`;
        sc.onload = () => {
          // SDK가 오류 응답이면 스크립트는 떠도 kakao 객체가 없다 — onload만 믿으면 안 된다
          if (!window.kakao || !window.kakao.maps) { clearTimeout(t); reject(new Error('SDK는 응답했으나 kakao 객체가 없습니다(키 거부 가능)')); return; }
          try { window.kakao.maps.load(() => { clearTimeout(t); resolve(); }); } catch (e) { clearTimeout(t); reject(e); }
        };
        sc.onerror = () => { clearTimeout(t); reject(new Error('SDK 응답 없음(차단·네트워크·키 거부)')); };
        document.head.appendChild(sc);
      });
      _nbKakaoWhy = null;
      return 'kakao';
    } catch (e) {
      _nbKakaoWhy = { code: 'sdk', msg: `카카오 지도 SDK를 불러오지 못했습니다 — ${String(e && e.message || e)}`, keyTail: String(r.key).slice(-4) };
      return 'leaflet';
    }
  })();
  return _nbEngineP;
}

// 카카오 지도가 안 뜨는 원인을 서버(프록시)를 통해 확인한다 — 브라우저만으로는 구분이 안 된다.
// 반환: 사람이 읽는 진단 문장(원인 + 할 일).
async function nbKakaoDiag() {
  const why = nbKakaoWhy();
  if (!why) return '카카오 지도가 정상 동작 중입니다.';
  if (why.code === 'nokey') return `${why.msg} — Vercel 프로젝트 환경변수에 KAKAO_JS_KEY를 넣고 다시 배포하세요(키는 저장소에 두지 않습니다).`;
  if (why.code === 'proxy') return `${why.msg} — 프록시 주소와 배포 상태를 먼저 확인하세요.`;
  let d = null;
  try { d = await proxyOnlyGet('kakaoSdkCheck', { origin: location.origin }); } catch (e) { return `${why.msg} (서버 확인도 실패: ${String(e && e.message || e)})`; }
  if (!d) return why.msg;
  if (d.code === 'ok') {
    return `서버에서 이 도메인(${location.origin})으로 확인했을 때는 카카오 SDK가 정상 응답했습니다(HTTP ${d.status}). `
      + '브라우저에서만 막힌 것이라, 광고·추적 차단 확장이나 사내망 차단을 확인해 보세요.';
  }
  if (d.code === 'domain') {
    return `카카오가 이 도메인을 거부했습니다(HTTP ${d.status}). 2025년 12월 개편으로 도메인 등록 위치가 바뀌었습니다 — `
      + `카카오 개발자 콘솔 > 내 애플리케이션 > 앱 > 플랫폼 키 > JavaScript 키 > JavaScript SDK 도메인에 <b>${esc(location.origin)}</b>을 등록하세요`
      + `${d.keyTail ? ` (지금 쓰는 JavaScript 키 …${esc(d.keyTail)})` : ''}.`;
  }
  if (d.code === 'limit') return `카카오맵 일일 호출 한도를 넘었습니다(HTTP ${d.status}). 테스트 앱은 하루 100건입니다 — 콘솔에서 유료 API > 카카오맵을 '사용함'으로 바꾸거나 다음 날 다시 시도하세요.`;
  if (d.code === 'nokey') return '프록시에 KAKAO_JS_KEY가 없습니다 — Vercel 환경변수를 확인하세요.';
  if (d.code === 'net') return `프록시에서 카카오로 연결하지 못했습니다 — ${esc(d.detail || '')}`;
  return `카카오 SDK 응답이 정상이 아닙니다(HTTP ${d.status}) — ${esc(String(d.detail || '').slice(0, 160))}`;
}
window.nbKakaoDiag = nbKakaoDiag;
window.nbKakaoWhy = nbKakaoWhy;
function nbPanTo(st, v) {
  if (st.kmap && window.kakao && window.kakao.maps) st.kmap.panTo(new window.kakao.maps.LatLng(v.lat, v.lng));
  else if (st.map) st.map.panTo([v.lat, v.lng]);
}

// 카카오맵으로 그리기 — Leaflet 판과 같은 것(반경 링·기점·핀·이름표 겹침 피하기)을 카카오 객체로 그린다
function nbDrawKakao(st, box) {
  const K = window.kakao.maps;
  const c = new K.LatLng(st.center.lat, st.center.lng);
  if (!st.kmap || st.kmapBox !== box) {
    box.innerHTML = '';
    box.classList.add('kakao');
    st.kmap = new K.Map(box, { center: c, level: 9 });
    st.kmapBox = box;
    st.kobjs = [];
    st.kmap.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
    // 지도 위에서는 휠로 바로 확대·축소한다(사용자 요청). 지도가 화면을 가득 채우지 않아
    // 페이지 스크롤이 막히는 일은 적고, 지도 밖으로 커서를 빼면 그대로 페이지가 스크롤된다.
    st.kmap.setZoomable(true);
    st.drawnRadius = null;
  }
  const map = st.kmap;
  map.relayout();
  (st.kobjs || []).forEach((o) => o.setMap(null));
  st.kobjs = [];
  const add = (o) => { o.setMap(map); st.kobjs.push(o); return o; };
  const reg = nbCssVar('--pin-reg', '#1D4ED8');
  add(new K.Circle({ center: c, radius: st.radius * 1000, strokeWeight: 1.5, strokeColor: reg, strokeOpacity: 0.55, strokeStyle: 'dash', fillColor: reg, fillOpacity: 0.05 }));
  add(new K.Circle({ center: c, radius: st.radius * 500, strokeWeight: 1, strokeColor: reg, strokeOpacity: 0.35, strokeStyle: 'shortdash', fillOpacity: 0 }));
  const node = (cls, html, w, h) => { const d = document.createElement('div'); d.className = cls; d.style.width = `${w}px`; d.style.height = `${h}px`; d.style.position = 'relative'; d.innerHTML = html; return d; };
  const overlay = (pos, el, z) => add(new K.CustomOverlay({ position: pos, content: el, xAnchor: 0.5, yAnchor: 0.5, zIndex: z || 1 }));
  const up = (km) => new K.LatLng(st.center.lat + km / 111.32, st.center.lng);
  overlay(up(st.radius), node('nb-rlabel', `<span>${st.radius}km</span>`, 48, 18));
  overlay(up(st.radius / 2), node('nb-rlabel half', `<span>${st.radius / 2}km</span>`, 48, 18));
  if (st.drawnCenter !== `${st.center.lat},${st.center.lng}`) { st.drawnRadius = null; st.drawnCenter = `${st.center.lat},${st.center.lng}`; }
  // 반경·기점이 바뀐 첫 그림에서만 움직인다 — 업체를 고를 때마다 다시 그리는데 그때마다 튀면 산만하다
  const fresh = st.drawnRadius !== st.radius;
  overlay(c, node('nb-origin-pin', `${fresh ? '<span class="nb-pulse" aria-hidden="true"></span>' : ''}<span class="nb-dia"></span><span class="nb-plabel strong">${esc(st.vendorName)} · 기점</span>`, 18, 18), 1000);
  if (st.drawnRadius !== st.radius) {
    const dLat = st.radius / 111.32, dLng = st.radius / (111.32 * Math.cos(st.center.lat * Math.PI / 180));
    map.setBounds(new K.LatLngBounds(new K.LatLng(st.center.lat - dLat, st.center.lng - dLng), new K.LatLng(st.center.lat + dLat, st.center.lng + dLng)), 8, 8, 8, 8);
    st.drawnRadius = st.radius;
  }
  // 이름표 겹침 — Leaflet 판과 같은 상자 계산을 카카오 화면 좌표로
  const proj = map.getProjection();
  const pt = (lat, lng) => proj.containerPointFromCoords(new K.LatLng(lat, lng));
  const vis = nbVisible(st).filter(nbPlaced);
  const boxes = [];
  const boxOf = (p, text, left, origin) => {
    const w = Math.min(180, String(text).length * 12 + 4);
    const x0 = origin ? p.x + 15 : left ? p.x - 10 - w : p.x + 10;
    return { x0: x0 - 2, x1: x0 + w + 2, y0: p.y - 10, y1: p.y + 10 };
  };
  const hit = (b) => boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  const cp = pt(st.center.lat, st.center.lng);
  boxes.push(boxOf(cp, `${st.vendorName} · 기점`, false, true));
  boxes.push({ x0: cp.x - 10, x1: cp.x + 10, y0: cp.y - 10, y1: cp.y + 10 });
  vis.forEach((v) => { const q = pt(v.lat, v.lng); boxes.push({ x0: q.x - 7, x1: q.x + 7, y0: q.y - 7, y1: q.y + 7 }); });
  const labelSide = new Map();
  vis.slice().sort((a, b) => (b.id === st.sel) - (a.id === st.sel) || a.km - b.km).forEach((v) => {
    const p = pt(v.lat, v.lng);
    for (const left of [false, true]) {
      const bx = boxOf(p, nbLabel(v), left);
      if (!hit(bx)) { boxes.push(bx); labelSide.set(v.id, left ? 'left' : 'right'); return; }
    }
    if (v.id === st.sel) labelSide.set(v.id, 'left');
  });
  vis.forEach((v) => {
    const on = v.id === st.sel;
    const side = labelSide.get(v.id);
    const label = side ? `<span class="nb-plabel${on ? ' strong' : ''}${side === 'left' ? ' left' : ''}">${esc(nbLabel(v))}</span>` : '';
    const el2 = node('nb-pinwrap', `<span class="nb-pin ${nbCls(v)}${on ? ' on' : ''}${fresh ? ' pop' : ''}" style="--d:${nbPopDelay(st, v)}ms"></span>${label}`, 32, 32);
    el2.title = nbLabel(v); el2.style.cursor = 'pointer';
    el2.addEventListener('click', (e) => { e.stopPropagation(); nbSelect(st, v.id, { fromMap: true }); });
    overlay(new K.LatLng(v.lat, v.lng), el2, on ? 900 : 10);
  });
}

// 핀이 가까운 업체부터 차례로 뜨게 한다 — '어디부터 갈지'가 순서로 보인다
function nbPopDelay(st, v) {
  const key = `${st.radius}|${st.drawnCenter}|${st.items.length}`;
  if (st._popKey !== key) {
    st._popKey = key;
    st._popRank = new Map(nbVisible(st).filter(nbPlaced).sort((a, b) => a.km - b.km).map((x, i) => [x.id, i]));
  }
  return Math.min(st._popRank.get(v.id) ?? 20, 20) * 45;
}

function nbDrawMap(st) {
  const box = st.pane && st.pane.querySelector('.nb-map');
  if (!box || st.pane.hidden) return;
  if (!st.center) { if (st.layer) st.layer.clearLayers(); (st.kobjs || []).forEach((o) => o.setMap(null)); return; }
  if (!st.engine) {
    box.classList.add('loading');
    nbMapEngine().then((e) => { st.engine = e; nbDrawMap(st); });
    return;
  }
  if (st.engine === 'kakao') {
    box.classList.remove('loading');
    try { nbDrawKakao(st, box); return; } catch (e) {
      // 카카오 지도가 그리다 실패하면(키 권한·도메인 문제) 이 화면은 오픈스트리트맵으로 바꾼다
      st.engine = 'leaflet'; st.kmap = null; box.innerHTML = ''; box.classList.remove('kakao');
    }
  }
  if (!window.L) {
    box.classList.add('loading');
    nbLoadLeaflet().then(() => nbDrawMap(st)).catch((e) => { box.innerHTML = `<div class="nb-empty err">${esc(e.message)}</div>`; });
    return;
  }
  box.classList.remove('loading');
  const L = window.L;
  const c = [st.center.lat, st.center.lng];
  if (!st.map || st.map.getContainer() !== box) {
    if (st.map) { try { st.map.remove(); } catch {} }
    // 정수 줌만 쓰면 반경 링이 지도의 절반만 채우고 가운데에 핀이 몰린다 — 1/4 단계로 맞춘다
    st.map = L.map(box, { zoomControl: true, scrollWheelZoom: true, attributionControl: true, zoomSnap: 0.25, zoomDelta: 0.5 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(st.map);
    // 레이어보다 시점이 먼저다 — 시점 없는 지도에 원을 올리면 투영을 못 해 예외가 난다
    st.map.setView(c, 11);
    st.layer = L.layerGroup().addTo(st.map);
    st.drawnRadius = null;
  }
  const map = st.map;
  map.invalidateSize();
  const reg = nbCssVar('--pin-reg', '#1D4ED8');
  st.layer.clearLayers();
  L.circle(c, { radius: st.radius * 1000, color: reg, weight: 1.5, opacity: 0.55, dashArray: '5 5', fillColor: reg, fillOpacity: 0.05, interactive: false }).addTo(st.layer);
  L.circle(c, { radius: st.radius * 500, color: reg, weight: 1, opacity: 0.35, dashArray: '3 5', fill: false, interactive: false }).addTo(st.layer);
  const up = (km) => [st.center.lat + km / 111.32, st.center.lng];
  L.marker(up(st.radius), { interactive: false, keyboard: false, icon: L.divIcon({ className: 'nb-rlabel', html: `<span>${st.radius}km</span>`, iconSize: [48, 18], iconAnchor: [24, 9] }) }).addTo(st.layer);
  L.marker(up(st.radius / 2), { interactive: false, keyboard: false, icon: L.divIcon({ className: 'nb-rlabel half', html: `<span>${st.radius / 2}km</span>`, iconSize: [48, 18], iconAnchor: [24, 9] }) }).addTo(st.layer);
  // 원을 새로 그렸으면(주소를 고쳤으면) 기점도 새 위치로 옮긴다
  if (st.drawnCenter !== `${c[0]},${c[1]}`) { st.drawnRadius = null; st.drawnCenter = `${c[0]},${c[1]}`; }
  const fresh = st.drawnRadius !== st.radius;   // 반경·기점이 바뀐 첫 그림에서만 움직인다
  L.marker(c, { keyboard: false, zIndexOffset: 1000, icon: L.divIcon({ className: 'nb-origin-pin', html: `${fresh ? '<span class="nb-pulse" aria-hidden="true"></span>' : ''}<span class="nb-dia"></span><span class="nb-plabel strong">${esc(st.vendorName)} · 기점</span>`, iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(st.layer);
  // 시점을 먼저 맞춘다 — 이름표 겹침은 화면 좌표로 따지므로 줌이 정해진 뒤여야 한다
  // (원의 getBounds()는 그리기 직후 불안정해서 좌표에서 바로 계산한다)
  if (st.drawnRadius !== st.radius) { map.fitBounds(L.latLng(c).toBounds(st.radius * 2000), { padding: [8, 8], animate: false }); st.drawnRadius = st.radius; }
  // 지도에는 위치가 확인된 업체만 찍는다 — 시·군 중심점 같은 추정 위치는 찍지 않는다
  const vis = nbVisible(st).filter(nbPlaced);
  // 이름표 겹침 피하기 — 이미 붙인 이름표(기점 포함)와 상자가 겹치면 그 핀은 이름을 붙이지 않는다.
  // 고른 업체는 반드시 붙이되, 오른쪽이 막히면 왼쪽에 붙인다.
  const boxes = [];
  // 상자 위치는 CSS와 같아야 한다: 핀 상자(32px, 가운데 기준)에서 오른쪽 이름표는 left:26px → 핀+10,
  // 왼쪽 이름표는 right:26px → 핀−10에서 끝난다. 기점은 18px 상자에 left:24px → 기점+15.
  // 글자 폭은 넉넉히(12px/자) 잡고 사이를 4px 띄운다.
  const boxOf = (pt, text, left, origin) => {
    const w = Math.min(180, String(text).length * 12 + 4);
    const x0 = origin ? pt.x + 15 : left ? pt.x - 10 - w : pt.x + 10;
    return { x0: x0 - 2, x1: x0 + w + 2, y0: pt.y - 10, y1: pt.y + 10 };
  };
  const hit = (b) => boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  const cp = map.latLngToContainerPoint(c);
  boxes.push(boxOf(cp, `${st.vendorName} · 기점`, false, true));
  boxes.push({ x0: cp.x - 10, x1: cp.x + 10, y0: cp.y - 10, y1: cp.y + 10 });   // 기점 마름모 자체
  vis.forEach((v) => { const q = map.latLngToContainerPoint([v.lat, v.lng]); boxes.push({ x0: q.x - 7, x1: q.x + 7, y0: q.y - 7, y1: q.y + 7, pin: true }); });
  const order = vis.slice().sort((a, b) => (b.id === st.sel) - (a.id === st.sel) || a.km - b.km);   // 고른 것 먼저
  const labelSide = new Map();
  order.forEach((v) => {
    const pt = map.latLngToContainerPoint([v.lat, v.lng]);
    for (const left of [false, true]) {
      const bx = boxOf(pt, nbLabel(v), left);
      if (!hit(bx)) { boxes.push(bx); labelSide.set(v.id, left ? 'left' : 'right'); return; }
    }
    if (v.id === st.sel) labelSide.set(v.id, 'left');   // 둘 다 막혀도 고른 것은 붙인다
  });
  vis.forEach((v) => {
    const on = v.id === st.sel;
    const side = labelSide.get(v.id);
    const label = side ? `<span class="nb-plabel${on ? ' strong' : ''}${side === 'left' ? ' left' : ''}">${esc(nbLabel(v))}</span>` : '';
    const m = L.marker([v.lat, v.lng], {
      title: nbLabel(v), alt: nbLabel(v), riseOnHover: true, zIndexOffset: on ? 900 : 0,
      icon: L.divIcon({ className: 'nb-pinwrap', html: `<span class="nb-pin ${nbCls(v)}${on ? ' on' : ''}${fresh ? ' pop' : ''}" style="--d:${nbPopDelay(st, v)}ms"></span>${label}`, iconSize: [32, 32], iconAnchor: [16, 16] }),
    }).addTo(st.layer);
    m.on('click', () => nbSelect(st, v.id, { fromMap: true }));
  });
}

function nbSelect(st, id, opts = {}) {
  st.sel = id;
  if (opts.fromMap) st.open = id;
  const v = st.items.find((x) => x.id === id);
  nbDrive(st, v);                                        // 고른 업체만 실측 이동시간을 묻는다
  if (opts.quiet) return;
  nbPaint(st);
  if (v && !opts.fromMap && nbPlaced(v)) nbPanTo(st, v);
  // 지도에서 고른 경우에만 목록을 그 줄로 옮긴다 — 목록 칸 안에서만 움직이고 페이지는 건드리지 않는다
  if (opts.fromMap) {
    const row = st.pane.querySelector(`[data-row="${CSS.escape(id)}"]`);
    const box = st.pane.querySelector('.nb-rows');
    if (row && box) box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
    else if (row) row.scrollIntoView({ block: 'nearest' });
  }
}

// ── 기준 주소 수정 ──
function nbForceHead(st) {
  const title = st.pane && st.pane.querySelector('.nb-title');
  if (!title) return;
  const prev = title.querySelector('.nb-oin');
  const keep = prev ? prev.value : null;
  title.innerHTML = nbHeadHtml(st);
  const i = title.querySelector('.nb-oin');
  if (i) { if (keep != null) i.value = keep; i.focus(); }
}
async function nbSubmitOrigin(st, text) {
  const t = String(text || '').trim();
  if (!t) { st.editErr = '주소를 입력해 주세요'; nbForceHead(st); return; }
  st.editErr = null;
  const btn = st.pane.querySelector('.nb-oform [type=submit]');
  if (btn) { btn.disabled = true; btn.textContent = '주소 확인 중…'; }
  const r = await nbResolveOrigin(t).catch(() => null);
  if (!r) {
    st.editErr = `'${t}'을(를) 번지까지 찾지 못했습니다. 도로명이나 지번까지 넣어 주세요.`;
    nbForceHead(st);
    return;
  }
  nbSetOriginOverride(st.vid, r.addr);
  st.originAddr = r.addr; st.originEdited = true; st.editing = false; st.editErr = null;
  nbLoad(st);
}

function nbBind(st) {
  st.pane.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form="origin"]');
    if (!f) return;
    e.preventDefault();
    nbSubmitOrigin(st, (f.querySelector('.nb-oin') || {}).value);
  });
  st.pane.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && st.editing && e.target.closest('.nb-oform')) { st.editing = false; st.editErr = null; nbForceHead(st); }
  });
  st.pane.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !st.pane.contains(b)) return;
    const act = b.dataset.act, id = b.dataset.id;
    if (act === 'radius') { st.radius = Number(b.dataset.r); if (st.sel && !nbVisible(st).some((v) => v.id === st.sel)) st.sel = (nbVisible(st).find(nbPlaced) || {}).id || null; nbPaint(st); }
    else if (act === 'filter') { st.filter = b.dataset.f; nbPaint(st); }
    else if (act === 'pick') {
      // 같은 줄을 다시 누르면 접는다 — 버튼 줄이 펴진 채로 남아 있을 이유가 없다
      nbSelect(st, st.sel === id ? null : id);
      // 누른 자리에 그대로 둔다 — 버튼이 펴지면서 줄이 길어져 아래가 잘릴 때만 그만큼만 내린다
      const row = st.pane.querySelector(`.nb-row[data-row="${CSS.escape(id)}"]`);
      const box = st.pane.querySelector('.nb-rows');
      if (row && box) {
        const r = row.getBoundingClientRect(), b = box.getBoundingClientRect();
        if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 6;
        else if (r.top < b.top) box.scrollTop -= b.top - r.top + 6;
      }
    }
    else if (act === 'route') { st.route = st.route.includes(id) ? st.route.filter((x) => x !== id) : st.route.concat(id); nbPaint(st); }
    else if (act === 'clear') { st.route = []; nbPaint(st); }
    else if (act === 'more') {
      st.loading = true; st.phase = '다른 시·군 업체 위치를 더 확인하는 중'; nbPaint(st);
      nbGeocodeRound(st).finally(() => { st.loading = false; st.phase = null; nbPaint(st); });
    }
    else if (act === 'edit-origin') { st.editing = true; st.editErr = null; nbForceHead(st); }
    else if (act === 'cancel-origin') { st.editing = false; st.editErr = null; nbForceHead(st); }
    else if (act === 'reset-origin') {
      nbSetOriginOverride(st.vid, null);
      st.originAddr = nbReportAddr(st.report); st.originEdited = false; st.editing = false;
      nbLoad(st);
    }
    else if (act === 'report') {
      const v = st.items.find((x) => x.id === id);
      if (!v) return;
      const q = document.getElementById('q'); if (q) q.value = v.name;
      const bz = document.getElementById('bno'); if (bz) bz.value = '';
      lookup(v.name, '');
    }
  });
}

function nbOpen(pane, report) {
  const vid = (report.meta && report.meta.vendor_id) || 'x';
  let st = nbStates.get(vid);
  if (!st) {
    const name = String((report.meta && report.meta.vendor_name) || '');
    const over = nbOriginOverride(vid);
    st = { vid, report, vendorName: stripCorp(name) || name, vendorKey: nbNorm(name), radius: NB.DEFAULT_RADIUS,
      filter: 'all', sel: null, open: null, route: [], items: [],
      originAddr: over || nbReportAddr(report), originEdited: !!over,
      loading: false, started: false };
    nbStates.set(vid, st);
  }
  st.report = report;
  if (st.pane !== pane) { st.pane = pane; st.map = null; st.kmap = null; pane.innerHTML = ''; nbBind(st); }
  if (!getProxy()) {
    pane.innerHTML = '<div class="nb"><div class="nb-empty">근처 업체는 실데이터 연결(프록시) 상태에서만 볼 수 있습니다 — 우측 상단 실데이터 연결을 먼저 해 주세요.</div></div>';
    return;
  }
  if (!st.started) { st.started = true; nbLoad(st); } else nbPaint(st);
}

// ── 리포트 화면에 탭을 붙인다 ── render()가 다 그린 뒤 부른다.
// 툴바 아래의 모든 내용을 '사전검증 리포트' 탭으로 옮기고, 옆에 '근처 업체' 탭을 둔다.
// 닫힌 탭은 hidden이라 인쇄에도 나오지 않는다(조회 화면 그대로 인쇄).
// areaEl(app.js renderAreaTab)이 있으면 가운데에 '공장 면적' 탭을 둔다.
function mountReportTabs(root, report, actions, areaEl) {
  if (!root || !actions || actions.parentNode !== root) return;
  const vid = (report.meta && report.meta.vendor_id) || 'x';
  const B = report.meta && report.meta.bld && report.meta.bld.arch ? report.meta.bld : null;
  const tabs = [{ id: 'report', label: '사전검증 리포트' }];
  // 오피스형 입주사는 건물 전체 평수를 탭에 띄우지 않는다 — 호실 면적이 있으면 그것을, 없으면 '확인 필요'
  const tabSub = !B ? '' : B.unit ? (B.unit.area && B.unit.area.excl ? `${unitWord(B.unit)} 약 ${Math.round(B.unit.area.excl / 3.305785).toLocaleString()}평` : `${unitWord(B.unit)} 확인 필요`)
    : `약 ${Math.round(B.arch / 3.305785).toLocaleString()}평`;
  if (areaEl) tabs.push({ id: 'area', label: `공장 면적${tabSub ? ` <small class="rtab-sub">${tabSub}</small>` : ''}` });
  tabs.push({ id: 'nearby', label: '근처 업체' });
  // 조회 대기 화면에 넘겨 보이던 업계 소식을 여기서 전체 목록으로 다시 본다(프록시가 있어야 조회된다)
  const hasTrend = typeof mountTrendPane === 'function' && typeof getProxy === 'function' && getProxy();
  if (hasTrend) tabs.push({ id: 'news', label: '뷰티관련 기사' });
  const bar = el('div', 'rtabs');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', '리포트 보기');
  bar.innerHTML = tabs.map((t) => `<button type="button" role="tab" class="rtab" data-tab="${t.id}" id="rtab-${t.id}" aria-controls="rpane-${t.id}">${t.label}</button>`).join('')
    + '<span class="rtab-ink" aria-hidden="true"></span><span class="rtab-prog" aria-hidden="true"><i></i></span>';
  const ink = bar.querySelector('.rtab-ink');
  // 밑줄을 고른 탭 아래로 옮긴다(첫 그림에서는 미끄러지지 않고 바로 놓는다)
  const placeInk = (instant) => {
    const on = bar.querySelector('.rtab[aria-selected="true"]');
    if (!on || !ink) return;
    if (instant) ink.style.transition = 'none';
    inkTo(ink, on);
    if (instant) { void ink.offsetWidth; ink.style.transition = ''; }
  };
  const pane = (id, cls) => { const p = el('div', cls); p.id = `rpane-${id}`; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', `rtab-${id}`); return p; };
  const panes = { report: pane('report', 'tabpane'), nearby: pane('nearby', 'tabpane nbpane') };
  if (areaEl) { panes.area = pane('area', 'tabpane atpane'); panes.area.appendChild(areaEl); }
  if (hasTrend) panes.news = pane('news', 'tabpane trpane');
  let n = actions.nextSibling;
  while (n) { const nx = n.nextSibling; panes.report.appendChild(n); n = nx; }
  // 업체명 줄 — 탭 줄이 위에 붙으면 그 위에 나타난다(자리를 차지하지 않아 본문이 밀리지 않는다)
  const rn = el('div', 'rname'); rn.setAttribute('aria-hidden', 'true');
  rn.innerHTML = `<b>${esc((report.meta && report.meta.vendor_name) || '')}</b>`;
  root.appendChild(rn);
  root.appendChild(bar);
  // 경로·인쇄·공유 버튼은 탭 줄 오른쪽에 — 따로 한 줄을 차지하지 않게
  actions.classList.add('in-tabs');
  bar.appendChild(actions);
  tabs.forEach((t) => root.appendChild(panes[t.id]));
  let first = true;
  const show = (tab) => {
    if (!panes[tab]) tab = 'report';
    const prev = _nbActiveTab.get(vid);
    _nbActiveTab.set(vid, tab);
    bar.querySelectorAll('.rtab').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    tabs.forEach((t) => { panes[t.id].hidden = t.id !== tab; });
    placeInk(first);
    // 탭을 바꿀 때만 새 내용이 살짝 떠오르며 나타난다(처음 그릴 때·같은 탭은 그대로)
    if (!first && prev !== tab) {
      const p = panes[tab];
      // 새 탭은 늘 맨 위부터 — 앞 탭에서 내려가 있던 위치가 그대로 남으면 새 탭의 중간이 보인다.
      // 탭 줄은 sticky라 붙어 있을 때 그 위치로는 원래 자리를 알 수 없다 → 붙지 않는 패널의 윗변으로 잰다.
      // (enter 애니메이션의 translate가 섞이기 전에 잰다)
      p.classList.remove('enter');
      // 옮겨 가는 방향으로 밀려 들어온다(오른쪽 탭이면 오른쪽에서)
      const ti = (id) => tabs.findIndex((t) => t.id === id);
      p.style.setProperty('--pane-dx', `${ti(tab) > ti(prev) ? 28 : -28}px`);
      const topH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0;
      const lim = topH + RN_H + bar.offsetHeight;
      const pt = p.getBoundingClientRect().top;
      if (pt < lim) window.scrollTo({ top: Math.max(0, window.scrollY + pt - lim), behavior: 'auto' });
      void p.offsetWidth; p.classList.add('enter');
    }
    first = false;
    if (tab === 'nearby') nbOpen(panes.nearby, report);
    if (tab === 'news' && !panes.news.dataset.on) { panes.news.dataset.on = '1'; mountTrendPane(panes.news); }
  };
  // 탭 이름(공장 면적 평수 등)이나 화면 폭이 바뀌면 밑줄 길이를 다시 맞춘다
  if (window.ResizeObserver) new ResizeObserver(() => placeInk(true)).observe(bar);
  bar.addEventListener('click', (e) => { const b = e.target.closest('.rtab'); if (b) show(b.dataset.tab); });
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = Math.max(0, tabs.findIndex((t) => t.id === (_nbActiveTab.get(vid) || 'report')));
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].id;
    show(next); bar.querySelector(`[data-tab="${next}"]`).focus();
  });
  show(_nbActiveTab.get(vid) || 'report');
  readGuide(bar, panes.report);
}
// 리포트 읽는 동안 — 탭 줄 아래 얇은 줄이 읽은 만큼 차고(스크롤 진행 바), 넓은 화면에서는 오른쪽 점이
// 지금 단락을 짚는다(페이지 인디케이터). 점을 누르면 그 단락으로 간다. 리포트 탭이 아닐 때는 숨긴다.
let _rgOff = null;
function readGuide(bar, pane) {
  if (_rgOff) _rgOff();
  const prog = bar.querySelector('.rtab-prog i');
  const secs = [];
  const add = (node, label) => { if (node && label) secs.push({ node, label }); };
  add(pane.querySelector('.verdict'), '판정');
  add(pane.querySelector('.evc'), '근거');
  pane.querySelectorAll(':scope > details.rsec').forEach((d) => {
    const t = (d.querySelector('.rsec-t') || {}).textContent || '';
    add(d, t.replace(/\s*·.*$/, '').replace(/^방문 전 /, '').slice(0, 10));
  });
  const dots = document.createElement('nav');
  dots.className = 'rg-dots'; dots.setAttribute('aria-label', '리포트 단락 바로가기');
  dots.innerHTML = secs.map((x, i) => `<button type="button" data-i="${i}" data-l="${esc(x.label)}" aria-label="${esc(x.label)}로 이동"></button>`).join('');
  document.body.appendChild(dots);
  const topH = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0) + RN_H + bar.offsetHeight;
  dots.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const n = secs[Number(b.dataset.i)].node;
    if (n.tagName === 'DETAILS' && !n.open) n.open = true;
    window.scrollTo({ top: window.scrollY + n.getBoundingClientRect().top - topH() - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  let raf = 0;
  const paint = () => {
    raf = 0;
    if (!pane.isConnected) { off(); return; }
    const vis = !pane.hidden && pane.offsetParent !== null;
    dots.hidden = !vis || secs.length < 2;
    if (!vis) { prog.style.width = '0%'; return; }
    const r = pane.getBoundingClientRect(), h = topH();
    const span = r.height - (window.innerHeight - h);
    prog.style.width = `${Math.max(0, Math.min(100, span > 0 ? ((h - r.top) / span) * 100 : 100))}%`;
    let cur = 0;
    secs.forEach((x, i) => { if (x.node.getBoundingClientRect().top <= h + window.innerHeight * 0.3) cur = i; });
    dots.querySelectorAll('button').forEach((b, i) => (i === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
  const off = () => { window.removeEventListener('scroll', req); window.removeEventListener('resize', req); clearInterval(tick); dots.remove(); _rgOff = null; };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  // 탭을 바꾸거나 단락을 펼쳐 길이가 달라져도 맞춘다
  const tick = setInterval(req, 1200);
  _rgOff = off;
  paint();
}
window.mountReportTabs = mountReportTabs;
