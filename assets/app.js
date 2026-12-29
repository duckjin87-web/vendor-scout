// app.js — vendor-scout 데모 프론트엔드
// src/report/schema.js의 스냅샷 리포트(JSON)를 화면에 렌더링. API 호출은 데모 모드에서 목데이터로 대체.

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};
// 이 파일에 박아 둔 빌드 번호. index.html의 ?v=와 반드시 같은 값으로 함께 올린다.
// (배포 스크립트가 세 자산의 ?v=와 이 상수가 어긋나면 배포를 막는다)
const BUILD = 305;
// 미끄러지는 표시(탭 밑줄·세그먼트 손잡이)를 고른 칸 아래로 — 너비를 바꾸지 않고 transform 하나로.
// 표시는 CSS에서 너비 100px로 두고, 칸 너비만큼 가로로 늘린다(scaleX). 레이아웃을 다시 계산하지 않아 약한 기기에서도 끊기지 않는다.
const inkTo = (ink, on) => { if (ink && on && on.offsetWidth) ink.style.transform = `translateX(${on.offsetLeft}px) scaleX(${on.offsetWidth / 100})`; };
// 선 아이콘 한 벌(lucide 모양, 24 격자 · 선 1.5) — 이모지 대신 쓴다. 색은 글자색을 따른다.
const IC_P = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  minus: '<path d="M5 12h14"/>',
  'chev-l': '<path d="m15 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  tri: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  dash: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  plug: '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
  clip: '<path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 0 1 5.7 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  bank: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l9 5H3z"/>',
  signal: '<path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  pencil: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  locate: '<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="1.5"/>',
  sq: '<rect x="3" y="3" width="18" height="18" rx="3"/>',
  sqck: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
};
const ic = (n, cls) => `<svg class="ic${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC_P[n] || ''}</svg>`;
// 자료 문장 속 표식(★ 핵심 · ⚠ 경고)을 화면에서는 아이콘으로 — 원문 표식은 자료·인쇄용으로 그대로 둔다
const noteMark = (s) => esc(s).replace(/^\s*★\s*/, '').replace(/⚠️?\s*/g, ic('tri', 'ic-w'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 오류값을 사람이 읽을 수 있는 문자열로 — 오류는 문자열일 수도, Error일 수도,
// Vercel 플랫폼 오류처럼 {code, message} 객체일 수도 있다. 어느 쪽이든 화면에
// "[object Object]"가 찍히면 원인을 통째로 잃는다. 여기서 한 번에 막는다.
function errText(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v !== 'object') return String(v);
  // Vercel 플랫폼 오류는 {error:{code,message}} 형태로 한 겹 감싸서 온다 — 안으로 들어간다
  if (v.error && typeof v.error === 'object' && !Array.isArray(v.error)) return errText(v.error);
  const parts = [v.message, typeof v.error === 'string' ? v.error : null, typeof v.detail === 'string' ? v.detail : null]
    .filter((x) => typeof x === 'string' && x);
  if (v.code && !parts.length) parts.push(String(v.code));
  else if (v.code) parts.unshift(`[${v.code}]`);
  if (parts.length) return parts.join(' · ');
  try { return JSON.stringify(v).slice(0, 300); } catch { return String(v); }
}

const GRADE_LABEL = { A: '공식 API', B: '공공DB 간접', C: '추정/프록시', D: '데이터 공백' };
// 항목 신뢰도는 점으로 그린다 — 종합판정(A~D)과 같은 글자를 쓰면 둘을 헷갈린다(실무 검토 의견)
const GRADE_DOTS = { A: '●●●', B: '●●○', C: '●○○', D: '○○○' };
// 공식 API로 확인된 항목(A)은 표시하지 않는다 — 모든 줄에 ●●●이 붙어 있으면 정작 눈여겨봐야 할
// 추정·공백 항목이 묻힌다. 믿을 수 없는 것만 표를 단다(always=true면 범례·판정 설명용으로 A도 그린다).
const relDots = (g, always) => ((!always && g === 'A') ? ''
  : `<span class="gdot rel g${esc(g)}" title="신뢰도 ${esc(GRADE_DOTS[g] || '')} · ${esc(GRADE_LABEL[g] || '')}" aria-label="신뢰도 ${esc(GRADE_LABEL[g] || '')}">${GRADE_DOTS[g] || ''}</span>`);

let currentReport = null;
let _srcOpen = false;   // 데이터 소스 상태 패널 펼침 여부(재렌더 시 유지)
let _editingCheck = null;  // 수정 중인 직접추가 항목 id — 재렌더로 편집 폼을 그린다

// ── 식약처 실데이터(빌드타임): Actions가 GitHub Secret으로 구운 정적 JSON ──
let STATIC_INDEX = null;
async function loadStaticIndex() {
  try {
    const r = await fetch('data/mfds/index.json', { cache: 'no-store' });
    if (r.ok) STATIC_INDEX = await r.json();
  } catch { /* 아직 데이터 없음 → 데모 모드 */ }
}
function staticHit(key) {
  if (!STATIC_INDEX) return null;
  return STATIC_INDEX.find((e) => e.name === key || e.id === key)
    || STATIC_INDEX.find((e) => e.name.includes(key) || key.includes(e.name)) || null;
}

// ── 실데이터 연결 (프록시 경유) ──
// data.go.kr·네이버는 브라우저 직접 호출이 CORS로 막힌다. 프록시(Vercel /api/proxy 또는 Worker)
// 주소만 저장해 두고, 모든 조회를 프록시로 중계한다. API 키는 프록시 서버(환경변수)에만 있고 여기엔 없다.
// ── 화면 테마 ──
// 'auto'는 저장하지 않고 속성을 지운다 — 그래야 기기 설정이 바뀔 때 따라 움직인다.
// (첫 그림 전 적용은 index.html 인라인 스크립트가 맡는다. 여기는 전환·버튼 상태만.)
const THEME_KEY = 'vs_theme';
const getTheme = () => { try { const t = localStorage.getItem(THEME_KEY); return t === 'dark' || t === 'light' ? t : 'auto'; } catch { return 'auto'; } };
function setTheme(mode) {
  const root = document.documentElement;
  if (mode === 'dark' || mode === 'light') {
    root.setAttribute('data-theme', mode);
    try { localStorage.setItem(THEME_KEY, mode); } catch { /* 저장 못 해도 이번 세션은 적용된다 */ }
  } else {
    root.removeAttribute('data-theme');
    try { localStorage.removeItem(THEME_KEY); } catch {}
  }
  syncThemeUI();
}
function syncThemeUI() {
  const cur = getTheme();
  document.querySelectorAll('[data-set-theme]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.getAttribute('data-set-theme') === cur));
  });
}

const PROXY_KEY = 'vs_proxy';
const _ls = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const _sls = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
const getProxy = () => _ls(PROXY_KEY);
const isConnected = () => !!getProxy();
function setProxy(v) { _sls(PROXY_KEY, (v || '').trim()); }

// ── 데이터 소스 제외 설정 ──
// 조회 실패했거나 불필요한 소스를 사용자가 리포트에서 빼도록. 제외 목록은 브라우저에 저장.
const EXCLUDED_KEY = 'vs_excluded';
const getExcluded = () => { try { return new Set(JSON.parse(_ls(EXCLUDED_KEY) || '[]')); } catch { return new Set(); } };
function toggleExcluded(key) { const s = getExcluded(); s.has(key) ? s.delete(key) : s.add(key); _sls(EXCLUDED_KEY, JSON.stringify([...s])); }

// ── 사용자 추가 체크 항목 / 체크 상태 ──
// 자동 도출 항목만으로는 부족하다. 자료를 훑다가 "이건 물어봐야겠다" 싶은 게 생기면
// 그 자리에서 적어 방문 체크리스트에 넣을 수 있어야 한다. 업체별로 브라우저에 저장한다.
// 체크 상태도 함께 저장한다 — 홈페이지 분석이 끝나면 목록이 다시 그려지는데,
// 그때 이미 체크해둔 항목이 전부 풀려버리는 문제가 있었다.
const CUSTOM_KEY = 'vs_custom_checks';   // { [vendorId]: [{id,text,cat,pri,at}] }
const CHECKED_KEY = 'vs_checked';        // { [vendorId]: [itemKey, ...] }
const _readMap = (k) => { try { return JSON.parse(_ls(k) || '{}') || {}; } catch { return {}; } };
const _writeMap = (k, m) => _sls(k, JSON.stringify(m));

const getCustomChecks = (vid) => (vid ? (_readMap(CUSTOM_KEY)[vid] || []) : []);
function addCustomCheck(vid, item) {
  if (!vid) return null;
  const m = _readMap(CUSTOM_KEY);
  const row = { id: `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString().slice(0, 10), ...item };
  m[vid] = [...(m[vid] || []), row];
  _writeMap(CUSTOM_KEY, m);
  return row;
}
function updateCustomCheck(vid, id, patch) {
  const m = _readMap(CUSTOM_KEY);
  if (!m[vid]) return;
  m[vid] = m[vid].map((x) => (x.id === id ? { ...x, ...patch } : x));
  _writeMap(CUSTOM_KEY, m);
}
function removeCustomCheck(vid, id) {
  const m = _readMap(CUSTOM_KEY);
  if (!m[vid]) return;
  m[vid] = m[vid].filter((x) => x.id !== id);
  _writeMap(CUSTOM_KEY, m);
}
// 항목 식별키 — 자동 항목은 문구가 바뀌지 않는 한 같은 키를 유지해야 체크가 살아남는다
function checkKeyOf(it) {
  if (it.uid) return it.uid;
  let h = 5381;
  const s = `${it.cat}|${it.text}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return `a${h.toString(36)}`;
}
// 항목별 메모 — 방문 전에 물어볼 말을 적어 두거나, 방문해서 들은 답을 적는 칸.
// 체크 표시와 같은 키를 쓰므로 문구가 그대로면 다시 조회해도 남아 있다.
const MEMO_KEY = 'vs_memos';             // { [vendorId]: { [itemKey]: '메모' } }
const getMemos = (vid) => (vid ? (_readMap(MEMO_KEY)[vid] || {}) : {});
function setMemo(vid, key, text) {
  if (!vid) return;
  const m = _readMap(MEMO_KEY);
  const o = { ...(m[vid] || {}) };
  if (text && text.trim()) o[key] = text.trim(); else delete o[key];
  m[vid] = o;
  _writeMap(MEMO_KEY, m);
}
const getCheckedSet = (vid) => new Set(vid ? (_readMap(CHECKED_KEY)[vid] || []) : []);
function toggleChecked(vid, key, on) {
  if (!vid) return;
  const m = _readMap(CHECKED_KEY);
  const set = new Set(m[vid] || []);
  on ? set.add(key) : set.delete(key);
  m[vid] = [...set];
  _writeMap(CHECKED_KEY, m);
}

// 필드/블록의 출처 문자열 → 소스 키 (제외 필터링용). 매핑 안 되는 항목(이동거리·PLT 등)은 항상 표시.
function srcKeyOf(sourceStr) {
  const s = String(sourceStr || '');
  if (/재무/.test(s)) return 'finance';
  if (/기능성|보고품목/.test(s)) return 'rpt';
  if (/국민연금/.test(s)) return 'nps';
  if (/제조업|화장품제조/.test(s)) return 'maker';
  if (/GMP/.test(s)) return 'gmp';
  if (/뉴스/.test(s)) return 'news';
  if (/공장|산업단지|산단/.test(s)) return 'factory';
  if (/국세청|사업자상태/.test(s)) return 'nts';
  return null; // 기업기본정보 등 핵심/비-API 항목은 제외 불가
}

// 프록시 주소 + 쿼리 → 최종 요청 URL. 루트 워커(경로 없음)엔 /를 붙이고, /api/proxy 같은 경로엔 그대로.
function buildProxyUrl(params) {
  const base = getProxy().replace(/\/+$/, '');
  const qs = new URLSearchParams(params).toString();
  // 경로가 있으면(/api/proxy) 그대로, 없으면(https://x.workers.dev) 루트 슬래시 추가
  const hasPath = /^https?:\/\//i.test(base) ? new URL(base).pathname.length > 1 : base.length > 0;
  return `${base}${hasPath ? '' : '/'}?${qs}`;
}

// 서비스별 파라미터 매핑(논리키 → 실제 data.go 파라미터명). 실제 엔드포인트 URL은
// 프록시(api/proxy.js·worker.js)에 단일 정의 — 화이트리스트로 오픈프록시 방지.
const PARAM_MAP = {
  corp:      { name: 'corpNm', bzno: 'bzno', rows: 'numOfRows' }, // 상호 또는 사업자등록번호로 조회
  finance:   { crno: 'crno', rows: 'numOfRows', page: 'pageNo', year: 'bizYear' },
  financeBs: { crno: 'crno', rows: 'numOfRows', page: 'pageNo', year: 'bizYear' },
  financeIs: { crno: 'crno', rows: 'numOfRows', page: 'pageNo', year: 'bizYear' },
  rpt:       { name: 'entp_name', rows: 'numOfRows' },
  npsSearch: { name: 'wkplNm', bz: 'bzowrRgstNo', page: 'pageNo', rows: 'numOfRows' }, // 국민연금 V2 — camelCase
  npsDetail: { seq: 'seq', ym: 'dataCrtYm' },
  maker:     { name: 'bssh_nm', rows: 'numOfRows' },
  gmp:       { rows: 'numOfRows' }, // 적합업체 현황(목록형) — 전체 받아 프론트에서 업체명 필터
  factory:   { name: 'cmpnyNm', rows: 'numOfRows' }, // 산단공 공장등록 — 회사명 검색
  // 건축물대장 — 법정동코드(시군구 5 + 법정동 5)와 지번(본번·부번 4자리)으로 찾는다
  bldTitle: { sigunguCd: 'sigunguCd', bjdongCd: 'bjdongCd', platGbCd: 'platGbCd', bun: 'bun', ji: 'ji', rows: 'numOfRows' },
  bldRecap: { sigunguCd: 'sigunguCd', bjdongCd: 'bjdongCd', platGbCd: 'platGbCd', bun: 'bun', ji: 'ji', rows: 'numOfRows' },
  bldExpos: { sigunguCd: 'sigunguCd', bjdongCd: 'bjdongCd', platGbCd: 'platGbCd', bun: 'bun', ji: 'ji', hoNm: 'hoNm', dongNm: 'dongNm', rows: 'numOfRows', page: 'pageNo' },
  bldFlr: { sigunguCd: 'sigunguCd', bjdongCd: 'bjdongCd', platGbCd: 'platGbCd', bun: 'bun', ji: 'ji', dongNm: 'dongNm', rows: 'numOfRows', page: 'pageNo' },   // 층별개요
  factoryBass:  { name: 'cmpnyNm', manageNo: 'fctryManageNo', rows: 'numOfRows' },
  factoryLand:  { name: 'cmpnyNm', manageNo: 'fctryManageNo', rows: 'numOfRows' },
  factoryFclty: { name: 'cmpnyNm', manageNo: 'fctryManageNo', rows: 'numOfRows' },
  recall:    { rows: 'numOfRows', page: 'pageNo' }, // 화장품 회수·판매중지 — 목록형, 프론트에서 업체명 필터
  insure:    { bz: 'v_saeopjaDrno', fg: 'opaBoheomFg', rows: 'numOfRows' }, // 고용·산재보험 가입 사업장(1=산재, 2=고용)
  // 대기배출시설 — cond[필드::연산자] 필터. 공장은 사업자번호가 비었거나 지점 번호라 상호·주소로도 찾는다
  air:       { bzEq: 'cond[BRNO::EQ]', nameLike: 'cond[BPLC_NM::LIKE]', roadLike: 'cond[ROAD_NM_ADDR::LIKE]', lotLike: 'cond[LOTNO_ADDR::LIKE]', rows: 'numOfRows' },
};

// data.go 공통 에러 메시지 → 사용자 조치 안내
function friendlyDataGoErr(msg) {
  msg = String(msg || '').trim();
  if (/NOT_REGISTERED|UNREGISTERED/i.test(msg)) return `${msg} → 이 API의 data.go 활용신청(승인) 필요`;
  if (/LIMITED_NUMBER|EXCEEDS/i.test(msg)) return `${msg} → 일일 호출한도 초과`;
  if (/DEADLINE|EXPIRED/i.test(msg)) return `${msg} → 활용기간 만료(연장 필요)`;
  return msg;
}

// data.go 응답 해석 — HTTP 200이어도 본문(XML 또는 JSON 헤더)에 에러가 실려 온다
async function parseDataGo(res) {
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* XML일 수 있음 */ }
  if (data) {
    const h = (data.response && data.response.header) || data.header || {};
    const code = h.resultCode != null ? String(h.resultCode).trim() : null;
    if (code && code !== '00' && code !== '0') throw new Error(friendlyDataGoErr(h.resultMsg || `API 오류(code ${code})`));
    return data;
  }
  // XML 응답 — 관세청 등 일부 API는 성공도 XML로 준다. 에러/성공을 구분해 파싱.
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) {
    throw new Error(friendlyDataGoErr(`응답 형식 오류(XML/HTML 아님): ${text.slice(0, 80)}`));
  }
  const tag = (n) => { const e = doc.getElementsByTagName(n)[0]; return e ? e.textContent.trim() : null; };
  const authMsg = tag('returnAuthMsg');
  if (authMsg) throw new Error(friendlyDataGoErr(authMsg)); // 미승인 키·한도초과 등
  const code = tag('resultCode') || tag('returnReasonCode');
  const msg = tag('resultMsg') || tag('errMsg') || tag('cmmMsgHeader');
  const ok = !code || code === '00' || code === '0' || /정상|NORMAL|SUCCESS/i.test(msg || '');
  if (!ok) throw new Error(friendlyDataGoErr(msg || `API 오류(code ${code})`));
  // 성공 XML → <item> 배열을 표준 구조로 반환(itemsOf/listOf 호환)
  const items = [...doc.getElementsByTagName('item')].map((it) => {
    const o = {};
    for (const c of it.children) o[c.tagName] = c.textContent.trim();
    return o;
  });
  return { response: { body: { items: { item: items } } } };
}

// 논리 파라미터 → 실제 파라미터로 매핑
function mapParams(logical, map) {
  const out = {};
  for (const [lk, v] of Object.entries(logical)) if (v != null && v !== '' && map[lk]) out[map[lk]] = v;
  return out;
}

// 프록시 비정상응답(res.ok=false) 본문에서 사람이 읽을 오류 메시지 추출
// (프록시가 { error, detail, upstreamStatus } 형태로 실어보냄. error가 객체여도 문자열화)
async function proxyErrMsg(res) {
  const body = await res.text().catch(() => '');
  try {
    const j = JSON.parse(body);
    // hint는 '다음에 뭘 하면 되는지'라 오류만큼 중요 — 함께 노출
    // 값이 객체여도 errText가 읽을 수 있게 풀어준다(그냥 이으면 [object Object]가 된다)
    const parts = [j.error, j.detail, j.hint].map(errText).filter(Boolean);
    if (parts.length) return parts.join(' · ');
  } catch { /* JSON 아님 */ }
  return body ? body.slice(0, 200) : `프록시 HTTP ${res.status}`;
}

// 브라우저 fetch 재시도 — 순간 네트워크 실패("Failed to fetch")·연결끊김을 짧게 재시도.
// (프록시 도달 전 클라이언트단 실패라 서버 재시도로는 못 잡음)
async function fetchRetry(url, opts, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try { return await fetch(url, opts); }
    catch (e) { lastErr = e; if (i < tries - 1) await new Promise((r) => setTimeout(r, 500 * (i + 1))); }
  }
  throw lastErr;
}

// 동시성 제한 병렬 실행 — 브라우저 동시연결 포화("Failed to fetch") 방지
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let idx = 0;
  const worker = async () => { while (idx < items.length) { const i = idx++; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

// ── 조회 속도 ──
// 업체와 상관없이 늘 같은 목록(CGMP 적합업소 · 회수·판매중지)은 매번 실시간으로 받는다.
// 받은 목록은 저장해 두되, 실시간 조회가 실패하거나 LIST_WAIT_MS 안에 안 오면 7일 이내 저장본을 대신 쓴다
// (실시간 조회는 뒤에서 계속 돌아 저장본을 새로 고친다). 저장본을 쓴 경우 __savedAt에 저장 시각을 남긴다.
const LIST_WAIT_MS = 4000;
const LIST_KEEP_MS = 7 * 24 * 3600e3;
function liveFirstList(key, fn) {
  let saved = null;
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null');
    if (c && c.data && Date.now() - c.at < LIST_KEEP_MS) saved = c;
  } catch { /* 저장소 차단 — 실시간만 */ }
  const useSaved = () => ({ ...saved.data, __savedAt: saved.at });
  const fresh = fn().then((data) => {
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch { /* 용량 초과 등 */ }
    return data;
  });
  if (!saved) return fresh;
  const slow = new Promise((r) => setTimeout(() => r(null), LIST_WAIT_MS));
  return Promise.race([fresh.then((d) => ({ d }), () => ({ failed: true })), slow])
    .then((r) => (r && r.d ? r.d : useSaved()));
}
// 짧은 메모 — 같은 조회 안에서 후보 추천과 리포트 조립이 같은 요청을 두 번 하지 않게(실패는 기억하지 않는다)
const _memo = new Map();
function memoAsync(key, ttlMs, fn) {
  const hit = _memo.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.p;
  const p = fn();
  _memo.set(key, { at: Date.now(), p });
  p.catch(() => _memo.delete(key));
  return p;
}

// 공공데이터 조회 — 프록시 경유. logical: { name?, crno?, bz6?, seq?, ym?, hs?, from?, to? }
async function proxyGet(service, logical) {
  const map = PARAM_MAP[service];
  if (!map) throw new Error(`알 수 없는 service: ${service}`);
  if (!getProxy()) throw new Error('프록시 미설정 — 우측 상단 실데이터 연결에 프록시 주소(/api/proxy)를 입력하세요');
  const url = buildProxyUrl({ service, ...mapParams(logical, map) });
  let res;
  try { res = await fetchRetry(url, { headers: { Accept: 'application/json' } }); }
  catch (e) { throw new Error(`프록시 연결 실패: ${e.message}`); }
  if (!res.ok) throw new Error(await proxyErrMsg(res));
  return parseDataGo(res);
}

// 네이버 뉴스/웹 / 카카오 / 페이지 대조 — 프록시 전용 (CORS 차단, 응답이 data.go 형식 아님)
async function proxyOnlyGet(service, params) {
  const proxy = getProxy();
  if (!proxy) throw new Error('프록시 미설정 — 이 소스는 프록시 경유 전용');
  // 웹 페이지 원문은 Node 함수(/api/page)로 바로 — Edge 경유는 25초 안에 답해야 해 느린 사이트(사람인 기업정보)가 504로 끊겼다
  const direct = service === 'fetchPage' && /\/api\/proxy\/?$/.test(proxy)
    ? `${proxy.replace(/\/api\/proxy\/?$/, '/api/page')}?${new URLSearchParams(params)}` : null;
  let res;
  try { res = await fetchRetry(direct || buildProxyUrl({ service, ...params }), { headers: { Accept: 'application/json' } }); }
  catch (e) { throw new Error(`프록시 연결 실패: ${e.message}`); }
  if (!res.ok) throw new Error(await proxyErrMsg(res));
  return res.json();
}

// ── 홈페이지 추적 ──
// 네이버 웹문서 검색으로 후보 사이트 추출 → 각 페이지에서 상호·대표자·사업자번호·주소 대조.
// 근거 가중합 4점 이상이면 '확정 제안'. 포털·블로그·쇼핑·구인 도메인은 후보에서 제외.
// 홈페이지 후보에서 제외할 도메인.
// 뷰티맥스 조회에서 후보 3건이 전부 노이즈였다(홈페이지 제작 대행사·알바몬·사업자정보 집계).
// 기존 목록은 이름 뒤에 점이 붙는 형태만 막아서 albamon·moneypin·bizno가 그대로 통과했다.
// 유형별로 나눠 관리한다 — 어느 유형이 새로 생겼는지 알아야 계속 손볼 수 있다.
const HP_SKIP_GROUPS = {
  포털·SNS: /(^|\.)(naver|daum|kakao|tistory|blog|cafe|youtube|instagram|facebook|linkedin|google|wikipedia|namu\.wiki|blogspot|medium|threads|twitter|pinterest|band\.us)(\.|$)/i,
  채용: /(^|\.)(jobkorea|saramin|wanted|incruit|catch|albamon|alba\.co\.kr|jobplanet|work24|worknet|jobaba|kosmes|superpass|rocketpunch|jumpit|programmers)(\.|$)/i,
  사업자정보집계: /(^|\.)(moneypin|bizno|nicebizinfo|cretop|sbiz24|findbiz|jaoms|ktdb|wgbiz|innobiz|kisline|saramin|ppomppu|marketbz|bizdang|happycampus|benecafe|toss|thevc|innoforest|nicednb|companywise|bizinfo)(\.|$)/i,
  쇼핑·오픈마켓: /(^|\.)(11st|coupang|gmarket|auction|ssg|smartstore|interpark|tmon|wemakeprice|lotteon|oliveyoung|naverpay)(\.|$)/i,
  // 홈페이지 제작·디자인 대행사 포트폴리오 — 고객사 상호가 그대로 실려 상위에 올라온다(ipdesign.kr 사례)
  // ※ 아임웹·카페24·모두 같은 '빌더'는 여기서 뺐다. 아래 HP_BUILDERS 참고.
  제작대행: /(^|\.)(ipdesign|sitepro|homepage|webmaker|webdesign)(\.|$)/i,
  공공·기관: /(^|\.)((go|or|ac|re)\.kr$|molit\.|data\.go\.)/i,
  언론: /(^|\.)(news|press|newsis|yna|mk\.co\.kr|hankyung|edaily|etnews|mt\.co\.kr|sedaily|cosmorning|beautynury|cosinkorea|cncnews|thebk|jangup|geniepark|cmn\.co\.kr|bokuennews|dailycosmetic|beautyhankook|hitnews|yakup|newswire)(\.|$)/i,
};
// 홈페이지 빌더 플랫폼. 영세 제조업체는 자기 도메인을 사지 않고 여기에 그냥 얹는 경우가 많다
// (cellab.imweb.me 처럼). 여태 이것들을 '제작대행'으로 싸잡아 걸러서, 정작 찾아야 할
// 업체 홈페이지를 후보에서 지우고 있었다. 플랫폼 대문(imweb.me)만 걸러내고
// 서브도메인(cellab.imweb.me)은 그 업체의 홈페이지로 본다.
const HP_BUILDERS = [
  'imweb.me', 'cafe24.com', 'modoo.at', 'creatorlink.net', 'wixsite.com', 'weebly.com',
  'makeshop.co.kr', 'godomall.com', 'sixshop.com', 'shopby.kr', 'mycafe24.com', 'site123.me',
  'creatorlink.com', 'squarespace.com', 'wordpress.com', 'webnode.kr',
];
function hpSkipReason(host) {
  const h = String(host || '').toLowerCase().replace(/^www\./, '');
  const builder = HP_BUILDERS.find((d) => h === d || h.endsWith('.' + d));
  if (builder) return h === builder ? '제작대행' : null;   // 서브도메인 = 그 업체 사이트
  for (const [why, re] of Object.entries(HP_SKIP_GROUPS)) if (re.test(h)) return why;
  return null;
}
function hpAddrCores(addr) {
  return String(addr || '').replace(/\s/g, '').match(/[가-힣]{2,}(읍|면|동|리|가|로|길)/g) || [];
}
// ── 홈페이지 정보 추출 (생산 CAPA · 인증) ──
// HTML → 가독 텍스트 (script/style·태그 제거, 엔티티·공백 정리)
// 「&middot; FDA 등재」처럼 기호 이름이 글자로 남지 않게 한 번에 푼다. 모르는 이름은 그대로 둔다
const HTML_ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', bull: '•', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', copy: '©', reg: '®', trade: '™', times: '×', deg: '°', sup2: '²', sup3: '³', plusmn: '±', micro: 'µ', ensp: ' ', emsp: ' ', thinsp: ' ', zwnj: '', zwj: '', shy: '' };
function decodeEnt(all, n) {
  if (n[0] !== '#') { const v = HTML_ENT[n.toLowerCase()]; return v == null ? all : v; }
  const c = /^#x/i.test(n) ? parseInt(n.slice(2), 16) : Number(n.slice(1));
  return c > 32 && c <= 0x10ffff && !(c >= 0x7f && c <= 0xa0) ? String.fromCodePoint(c) : ' ';
}
function htmlToText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:br|\/li|\/p|\/div|\/h[1-6]|\/tr|\/td|\/th|\/section)\b[^>]*>/gi, '\n') // 블록 경계 → 줄바꿈(문장 분리 보존)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, decodeEnt)
    .replace(/[ \t\f\v\r]+/g, ' ')
    .replace(/ *\n[ \n]*/g, '\n').trim();
}
// 인증 키워드 사전 — 홈페이지에 게재된 인증 문구 탐지(과대광고 아닌 표기 여부만)
// grp: 제조품질 / 국가규제 / 친환경·윤리 / 시험·평가 / 기업인증
// ── 인증 '보유' 판정 ──
// 키워드가 본문에 나왔다는 것만으로 인증을 가졌다고 볼 수 없다. 유스케어팜 사례가 정확히
// 그랬다 — 보도자료의 "원료가 미국화장품협회에 등록, cGMP(미국 FDA 의약품 품질 관리 기준)"
// 라는 설명 문장에서 CGMP를 뽑아, 식약처 GMP API가 '미등재'라고 답한 업체에 CGMP를 달았다.
// 그래서 문장 단위로 보고 (1) 소유를 뜻하는 표현이 있는지 (2) 남의 것을 가리키는 문맥은
// 아닌지를 함께 본다. 근거가 약하면 버리지 않고 '언급'으로 낮춰 표시한다.
const OWN_CUES = /(인증|취득|획득|보유|적합\s*판정|적합업소|인정|등재|지정|받았|받아|완료|유지|승인|허가|등록(?!된\s*원료)|certified|accredited)/;
// 남의 인증·설명·계획을 가리키는 문맥 — 이게 걸리면 '보유'로 보지 않는다
const THIRD_PARTY = /(원료|성분|협회|기준(?:이|입니다|을)|이란|란\s|의미|추진|예정|계획|준비\s*중|목표|협력사|고객사|파트너사|공급사|타사|해당\s*없|미보유|미인증|미등재)/;
function certOwnership(sentence) {
  const t = String(sentence || '');
  if (!t) return { level: 'weak', why: '근거 문장 없음' };
  if (THIRD_PARTY.test(t)) return { level: 'weak', why: '타사·원료·설명 문맥으로 보임' };
  if (OWN_CUES.test(t)) return { level: 'own', why: null };
  return { level: 'mention', why: '보유를 뜻하는 표현 없이 언급만 확인' };
}

const CERT_PATTERNS = [
  // ── 제조·품질 시스템 ──
  { label: 'CGMP (우수화장품제조)', grp: '제조품질', re: /\bCGMP\b|우수화장품\s*제조|우수화장품\s*및\s*품질관리/i },
  { label: 'ISO 22716 (화장품GMP)', grp: '제조품질', re: /ISO\s*22716/i },
  { label: 'ISO 9001 (품질경영)', grp: '제조품질', re: /ISO\s*9001/i },
  { label: 'ISO 14001 (환경경영)', grp: '제조품질', re: /ISO\s*14001/i },
  { label: 'ISO 45001 (안전보건)', grp: '제조품질', re: /ISO\s*45001/i },
  { label: 'ISO 13485 (의료기기)', grp: '제조품질', re: /ISO\s*13485/i },
  { label: 'ISO 22000/HACCP (식품안전)', grp: '제조품질', re: /ISO\s*22000|HACCP|해썹/i },
  { label: 'ISO 27001 (정보보안)', grp: '제조품질', re: /ISO\s*27001/i },
  { label: '의약외품 제조업 허가', grp: '제조품질', re: /의약외품\s*(제조업)?\s*(허가|신고|등록)/i },
  // ── 국가·지역 규제 ──
  { label: 'MoCRA (미국 화장품규제현대화법)', grp: '국가규제', re: /\bMoCRA\b|모크라|화장품\s*규제\s*현대화|Modernization\s*of\s*Cosmetics\s*Regulation/i },
  { label: '미국 FDA 등록', grp: '국가규제', re: /\bFDA\b\s*(등록|registration|승인|인증)?|FDA\s*시설\s*등록/i },
  { label: '중국 NMPA(위생허가)', grp: '국가규제', re: /\bNMPA\b|\bCFDA\b|위생허가|중국\s*수출\s*허가/i },
  { label: 'EU CPNP 등록', grp: '국가규제', re: /\bCPNP\b|유럽\s*화장품\s*등록|EU\s*화장품\s*규정|1223\/2009/i },
  { label: '일본 후생노동성 허가', grp: '국가규제', re: /후생노동성|厚生労働省|일본\s*제조판매업/i },
  { label: 'ASEAN/기타 수출 인증', grp: '국가규제', re: /ASEAN\s*화장품|아세안\s*인증|BPOM|FDA\s*필리핀/i },
  // ── 친환경·윤리·원료 ──
  { label: '할랄(HALAL)', grp: '친환경·윤리', re: /할랄|HALAL|JAKIM|\bMUI\b|KMF\s*할랄/i },
  { label: '비건(VEGAN)', grp: '친환경·윤리', re: /비건|VEGAN|EVE\s*VEGAN|비건표준인증원/i },
  { label: '코셔(KOSHER)', grp: '친환경·윤리', re: /코셔|KOSHER/i },
  { label: 'ECOCERT/COSMOS(유기농)', grp: '친환경·윤리', re: /ECOCERT|COSMOS|유기농\s*인증|NATRUE/i },
  { label: '크루얼티프리(무동물실험)', grp: '친환경·윤리', re: /cruelty[\s-]*free|크루얼티\s*프리|leaping\s*bunny|무동물실험/i },
  { label: 'RSPO(지속가능 팜오일)', grp: '친환경·윤리', re: /\bRSPO\b|지속가능\s*팜/i },
  { label: 'EWG 그린등급', grp: '친환경·윤리', re: /\bEWG\b/i },
  { label: '친환경·저탄소 인증', grp: '친환경·윤리', re: /친환경\s*인증|탄소\s*(중립|발자국)\s*인증|녹색기업|환경표지/i },
  // ── 시험·평가 ──
  { label: '더마테스트', grp: '시험·평가', re: /dermatest|더마테스트/i },
  { label: '피부 저자극 테스트', grp: '시험·평가', re: /피부\s*저?\s*자극\s*(테스트|시험)|첩포\s*시험|patch\s*test/i },
  { label: '인체적용시험(임상)', grp: '시험·평가', re: /인체\s*적용\s*시험|임상\s*시험|효능\s*평가/i },
  { label: '기능성화장품 심사·보고', grp: '시험·평가', re: /기능성화장품\s*(심사|보고|인정)/i },
  // ── 기업 인증 ──
  { label: '특허 보유', grp: '기업인증', re: /특허\s*(제?\s*[\d\-]+\s*호|출원|등록|보유)/i },
  { label: '벤처기업·이노비즈·메인비즈', grp: '기업인증', re: /벤처기업\s*인증|이노비즈|INNO-?BIZ|메인비즈|MAIN-?BIZ/i },
  { label: '기업부설연구소 인정', grp: '기업인증', re: /기업부설연구소\s*(인정|설립|등록)/i },
  { label: '수출유망중소기업·글로벌강소', grp: '기업인증', re: /수출유망중소기업|글로벌\s*강소기업|월드클래스/i },
];
// 동일 도메인 링크 추출 (서브페이지 탐색용)
// <a> 외에 프레임셋(<frame>/<iframe>)과 JS 내비게이션(location.href='...')까지 본다.
// 구형 국내 사이트는 본문이 프레임 안에 있어 <a>만 보면 링크가 0개로 나온다.
function extractLinks(html, baseUrl) {
  let origin = ''; try { origin = new URL(baseUrl).origin; } catch { return []; }
  const out = []; const seen = new Set();
  const add = (href, anchor) => {
    if (!href || out.length >= 80) return;
    let abs; try { abs = new URL(href, baseUrl).href; } catch { return; }
    if (!/^https?:/i.test(abs)) return;
    try { if (new URL(abs).origin !== origin) return; } catch { return; }
    const key = abs.replace(/#.*$/, '');
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ href: abs, anchor: anchor || '' });
  };
  let m;
  const aRe = /<a\b[^>]*href\s*=\s*["']([^"'#\s]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  while ((m = aRe.exec(html))) add(m[1], htmlToText(m[2]));
  // 프레임/아이프레임 — 실제 본문이 여기 있는 경우가 많아 앵커 텍스트가 없어도 반드시 포함
  const fRe = /<(?:frame|iframe)\b[^>]*\bsrc\s*=\s*["']([^"'#\s]+)["']/gi;
  while ((m = fRe.exec(html))) add(m[1], '프레임 본문');
  // JS 이동 경로 — 메뉴가 스크립트로 구현된 사이트 대응
  const jRe = /(?:location\.href|location\.replace|window\.open)\s*\(?\s*=?\s*["']([^"'#\s]+\.(?:html?|php|asp|jsp))["']/gi;
  while ((m = jRe.exec(html))) add(m[1], '');
  return out;
}
// 생산능력 관련 문장 발췌 (키워드 + 숫자가 함께 있는 짧은 구절)
function extractCapaSnippets(text) {
  const parts = String(text).split(/\n+|[.。!?]\s|\s{3,}/).map((s) => s.trim()).filter(Boolean);
  // '평'을 맨글자로 두면 '구매평'이 면적 단위로 잡힌다. 씨앤티드림 조회에서 생산능력 6줄이
  // 전부 네이버 페이 구매평이었다("씌우기 너무 어려웠지만 바꿔서 좋아요"). 면적의 '평'은
  // 반드시 숫자 뒤에 온다 — 3,000평. 숫자를 앞에 붙여 단위일 때만 인정한다.
  const KEY = /(생산\s*능력|생산량|월\s*생산|연간?\s*생산|일\s*생산|생산\s*라인|자동화\s*라인|충전\s*라인|생산\s*설비|생산\s*시설|공장\s*면적|연면적|부지|대지\s*면적|생산\s*규모|생산\s*capa|capacity|[\d,]\s*(?:㎡|평)\b)/i;
  // 쇼핑몰 홈페이지는 구매평·배송안내가 본문의 대부분이다. 숫자가 있다고 생산능력이 아니다.
  const NOISE = /(구매평|구매\s*후기|사용\s*후기|상품\s*평|리뷰|평점|별점|배송|반품|교환|환불|적립금|쿠폰|장바구니|주문|결제|회원|로그인|문의|댓글|공지사항|이벤트)/;
  const NUM = /\d/;
  const out = [];
  for (const p of parts) {
    if (p.length < 5 || p.length > 140) continue;
    if (NOISE.test(p)) continue;
    if (/\d{4}[-.]\d{2}[-.]\d{2}\s+\d{2}:\d{2}/.test(p)) continue;   // 작성일시가 박힌 줄 = 게시물
    if (KEY.test(p) && NUM.test(p)) { const s = p.replace(/\s{2,}/g, ' ').trim(); if (!out.includes(s)) out.push(s); }
    if (out.length >= 6) break;
  }
  return out;
}
// 확정 홈페이지에서 인증·생산능력 추출 (메인 + 관련 서브페이지 최대 2개)
async function extractSiteInfo(baseUrl, mainHtml) {
  let html = mainHtml;
  if (!html) { const g = await fetchPageSmart(baseUrl); html = g.html; if (g.url) baseUrl = g.url; }
  if (!html) return null;
  const texts = [htmlToText(html)]; const pages = [baseUrl];
  const REL = /(인증|certif|품질|quality|생산|시설|facilit|공장|factory|설비|장비|회사\s*소개|about|company|연구|R&?D|사업|business)/i;
  const seen = new Set([baseUrl.replace(/\/+$/, '')]); const targets = [];
  for (const l of extractLinks(html, baseUrl)) {
    const key = l.href.replace(/\/+$/, ''); if (seen.has(key)) continue;
    if (REL.test(l.anchor) || REL.test(l.href)) { targets.push(l.href); seen.add(key); }
    if (targets.length >= 2) break;
  }
  const subs = await Promise.all(targets.map((u) =>
    proxyOnlyGet('fetchPage', { url: u }).then((p) => ({ u, t: htmlToText((p && p.text) || '') })).catch(() => null)));
  subs.forEach((s) => { if (s && s.t) { texts.push(s.t); pages.push(s.u); } });
  const all = texts.join('\n').slice(0, 400000);
  const certs = CERT_PATTERNS.filter((c) => c.re.test(all)).map((c) => c.label);
  const capa = extractCapaSnippets(all);
  const oem = ['OEM', 'ODM', 'OGM', 'OBM'].filter((k) => new RegExp(`\\b${k}\\b`, 'i').test(all));
  return (certs.length || capa.length || oem.length) ? { certs, capa, oemOdm: oem, pages } : null;
}

// ── 페이지 가져오기(스킴·www 변형 폴백) ──
// 국내 중소 제조사 홈페이지는 http 전용이거나 www 전용인 경우가 흔하다.
// 한 형태만 시도하면(예: https + www제거) 멀쩡한 사이트도 전부 실패하므로 변형을 순차 시도한다.
function urlVariants(u) {
  const out = []; const seen = new Set();
  const push = (s) => { if (s && !seen.has(s)) { seen.add(s); out.push(s); } };
  let p;
  try { p = new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`); } catch { return [String(u)]; }
  const bare = p.hostname.replace(/^www\./, '');
  const rest = (p.pathname || '/') + (p.search || '');
  push(p.href);                                   // 사용자가 준 원본 우선
  push(`https://www.${bare}${rest}`);
  push(`http://www.${bare}${rest}`);
  push(`http://${bare}${rest}`);
  return out.slice(0, 4);
}
// 첫 화면이 다른 주소로 넘기기만 하는 사이트 — 브라우저는 따라가지만 원문만 받는 우리는 빈 화면을 읽었다.
// (코스크리에타: coscreator.co.kr → /default/. 본문 0자라 홈페이지로 확정도 못 하고 분석은 오류 페이지만 읽었다)
// 메타 새로고침 · location 이동 · 프레임 하나짜리 포워딩을 본문이 거의 없을 때만 따라간다.
function pageForward(html, base) {
  const h = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  if (htmlToText(h).replace(/\s/g, '').length > 200) return null;
  const m = h.match(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"'>]*?url\s*=\s*["']?([^"'>\s]+)/i)
    || h.match(/(?:^|[\s;{(.])location(?:\.href)?\s*=\s*["']([^"']+)["']/i) || h.match(/location\.(?:replace|assign)\s*\(\s*["']([^"']+)["']/i)
    || h.match(/<i?frame\b[^>]*\bsrc\s*=\s*["']([^"'#\s]+)["']/i);
  if (!m) return null;
  try { const u = new URL(m[1].replace(/&amp;/g, '&'), base); return /^https?:$/.test(u.protocol) && u.href !== base ? u.href : null; } catch { return null; }
}
// 없는 페이지 안내문 — 200으로 답하는 호스팅이 많아 글자로도 본다. 여태 이 안내문이 '추출 키워드'로 올라왔다
const GONE_RE = /(페이지를?\s*찾을\s*수\s*(?:가\s*)?없|찾을\s*수\s*없는\s*(?:페이지|주소)|요청하신\s*(?:페이지|주소|URL)|존재하지\s*않는\s*(?:페이지|주소)|page\s*(?:is\s*)?not\s*found|404\s*(?:not\s*found|error)|error\s*404|서비스\s*이용에\s*불편을?\s*드려)/i;
// 확장자 없이 내려오는 PDF·그림 — 앞부분 표식이나 깨진 글자 비율로 가린다
function notText(t) {
  const h = String(t || '').slice(0, 4000);
  return /^(%PDF-|\uFFFDPNG|GIF8|PK\x03\x04|RIFF)/.test(h) || (h.match(/[\uFFFD\x00-\x08\x0E-\x1F]/g) || []).length > h.length * 0.08;
}
function pageGone(p) {
  const st = Number(p && p.status) || 200; if (st >= 400) return true;
  const h = String((p && p.text) || ''), t = `${htmlToText(h)} ${imageAndAttrTexts(h).join(' ')}`;
  return t.replace(/\s/g, '').length < 900 && (GONE_RE.test(t) || /error_txt\d/i.test(h));
}
// 변형을 시도해 '내용이 있는' 첫 응답을 채택. 실제 도달 주소도 함께 반환.
async function fetchPageSmart(url) {
  let lastErr = null, thin = null;
  for (const u of urlVariants(url)) {
    let p;
    try { p = await proxyOnlyGet('fetchPage', { url: u }); }
    catch (e) { lastErr = e && e.message ? e.message : String(e); continue; }
    let html = String((p && p.text) || ''), at = (p && p.url) || u;
    for (let hop = 0; hop < 3; hop++) {
      const to = pageForward(html, at); if (!to) break;
      const q = await proxyOnlyGet('fetchPage', { url: to }).catch(() => null);
      if (!q || !q.text || pageGone(q)) break;
      p = q; html = String(q.text); at = q.url || to;
    }
    if (pageGone(p)) { lastErr = '없는 페이지'; continue; }
    if (html.replace(/\s/g, '').length > 200) return { html, url: at };
    if (html && !thin) thin = { html, url: at }; // 빈약해도 최후 후보로 보관
  }
  if (thin) return thin;
  return { html: '', url, err: lastErr || '응답 없음' };
}

// ── 홈페이지 심층분석: 키워드 휴리스틱(무료·API키 불필요) ──
// 홈페이지 유형(정적 HTML / 자바스크립트 SPA / 이미지 위주)에 상관없이 최대한 텍스트를 확보한다.
//  ① 본문 텍스트  ② meta(description·keywords·og)  ③ 임베드 JSON(__NEXT_DATA__·JSON-LD 등 SPA 대응)
//  ④ 이미지 alt·파일명·title/aria-label(그림으로 된 사이트 대응)  ⑤ noscript  ⑥ 링크 앵커(메뉴)
function metaTexts(html) {
  const out = []; const re = /<meta\b[^>]*>/gi; let m;
  while ((m = re.exec(html)) && out.length < 40) {
    const tag = m[0];
    const name = ((tag.match(/(?:name|property)\s*=\s*["']([^"']+)["']/i) || [])[1] || '');
    const content = ((tag.match(/content\s*=\s*["']([^"']*)["']/i) || [])[1] || '').trim();
    if (!content || content.length > 400) continue;
    if (/description|keywords|og:|twitter:|subject|author|classification/i.test(name)) out.push(content);
  }
  const t = (html.match(/<title[^>]*>([\s\S]{0,200}?)<\/title>/i) || [])[1];
  if (t) out.unshift(htmlToText(t));
  return out;
}
// SPA(리액트/뷰/넥스트 등)는 본문이 JS 안에 있어 HTML 텍스트가 비어 보인다 → 임베드 JSON에서 문자열 회수
function embeddedJsonTexts(html) {
  const blobs = [];
  const ld = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi; let m;
  while ((m = ld.exec(html)) && blobs.length < 6) blobs.push(m[1]);
  const nextD = html.match(/<script[^>]*id\s*=\s*["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (nextD) blobs.push(nextD[1]);
  const stateRe = /window\.__(?:NUXT|INITIAL_STATE|PRELOADED_STATE|APOLLO_STATE|INITIAL_DATA)__\s*=\s*([\s\S]{0,200000}?)(?:;\s*(?:<\/script>|window\.)|<\/script>)/gi;
  while ((m = stateRe.exec(html)) && blobs.length < 10) blobs.push(m[1]);
  const out = [];
  for (const b of blobs) {
    // JSON 파싱 대신 문자열 리터럴만 회수(형식이 깨져 있어도 안전)
    const sre = /"((?:[^"\\]|\\.){2,300})"/g; let s;
    while ((s = sre.exec(b)) && out.length < 600) {
      let v = s[1];
      if (/^(https?:|\/|#|[a-f0-9]{16,}$)/i.test(v)) continue;      // URL·해시 제외
      if (!/[가-힣]|[A-Za-z]{3,}/.test(v)) continue;                 // 의미 없는 토큰 제외
      // 짧은 영문은 대개 JSON 키 이름이라 제외하되, 대문자 약어(CGMP·ISO·OEM 등)는 인증/사업유형 단서라 보존
      if (/^[a-z0-9_\-.]+$/.test(v) && v.length < 6) continue;
      v = v.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
           .replace(/\\n/g, ' ').replace(/\\"/g, '"').replace(/\\\//g, '/').trim();
      if (v.length >= 2) out.push(v);
    }
  }
  return out;
}
// 이미지로 내용을 채운 사이트 — alt·파일명·title/aria-label에서 단서 회수
function imageAndAttrTexts(html) {
  const out = [];
  const imgRe = /<img\b[^>]*>/gi; let m;
  while ((m = imgRe.exec(html)) && out.length < 300) {
    const tag = m[0];
    const alt = ((tag.match(/\balt\s*=\s*["']([^"']+)["']/i) || [])[1] || '').trim();
    if (alt && alt.length <= 120) out.push(alt);
    const src = ((tag.match(/\b(?:src|data-src)\s*=\s*["']([^"']+)["']/i) || [])[1] || '');
    if (src) {
      let base = src.split(/[?#]/)[0].split('/').pop() || '';
      try { base = decodeURIComponent(base); } catch { /* 인코딩 아님 */ }
      const nm = base.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_\-+%]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
      // 파일명이 의미를 담은 경우만(한글 또는 3자 이상 영단어), 해시/일련번호 제외
      if (nm && nm.length <= 60 && /[가-힣]|[A-Za-z]{3,}/.test(nm) && !/^[0-9a-f]{8,}$/i.test(nm)) out.push(nm);
    }
  }
  const attrRe = /\b(?:title|aria-label|data-title)\s*=\s*["']([^"']{2,120})["']/gi;
  while ((m = attrRe.exec(html)) && out.length < 450) { const v = m[1].trim(); if (/[가-힣]|[A-Za-z]{3,}/.test(v)) out.push(v); }
  const nsRe = /<noscript[^>]*>([\s\S]*?)<\/noscript>/gi;
  while ((m = nsRe.exec(html))) { const v = htmlToText(m[1]); if (v) out.push(v); }
  return out;
}
// 한 페이지에서 모든 전략으로 텍스트 확보 → {text, richness}
// 「ISO 22716, 9001, 13485 인증」처럼 앞에만 ISO를 쓴 나열 — 뒤의 번호를 놓치지 않게 풀어 쓴다
// 「충진기」는 충전기의 현장 표기 — 같은 설비로 읽는다(비앤씨: 액상충진기)
const isoExpand = (t) => String(t || '').replace(/충진(?=\s?(?:기|실|라인|설비|포장|공정|노즐|머신))/g, '충전').replace(/ISO\s*\d{4,5}(?:\s*[:：]\s*\d{4})?(?:\s*[,/·&]\s*\d{4,5}(?!\d)(?:\s*[:：]\s*\d{4})?)+/gi, (m) => m.replace(/([,/·&]\s*)(\d{4,5})/g, '$1ISO $2'));
function harvestFromHtml(html, baseUrl) {
  const body = htmlToText(html);
  const parts = [body];
  parts.push(metaTexts(html).join('\n'));
  parts.push(embeddedJsonTexts(html).join('\n'));
  parts.push(imageAndAttrTexts(html).join('\n'));
  if (baseUrl) parts.push(extractLinks(html, baseUrl).map((l) => l.anchor).filter(Boolean).join(' '));
  const text = isoExpand(parts.filter(Boolean).join('\n'));
  return { text, bodyLen: body.length, totalLen: text.length };
}
// ── 사이트 유형 판별 ── 수집 전략과 결과 신뢰도 표시에 쓴다
function siteTypeOf(html, first) {
  const h = String(html || '');
  const builder = /cdn\.imweb\.me|imweb/i.test(h) ? '아임웹' : /cafe24|echosting/i.test(h) ? '카페24' : /wixstatic|wix\.com/i.test(h) ? 'Wix'
    : /sixshop/i.test(h) ? '식스샵' : /godomall|nhn-commerce/i.test(h) ? '고도몰' : /gnuboard|\/g5\/|g5_/i.test(h) ? '그누보드' : /wp-content|wordpress/i.test(h) ? '워드프레스'
      : /modoo\.at/i.test(h) ? '네이버 모두' : null;
  const frame = /<frameset|<frame\b/i.test(h);
  const spa = (first && first.bodyLen < 400) && /id=["'](?:__next|app|root|__nuxt)["']|__NUXT__|__NEXT_DATA__|ng-version|data-reactroot/i.test(h);
  const imgN = (h.match(/<img\b/gi) || []).length;
  const imgHeavy = !!first && first.bodyLen < 1200 && imgN >= 6;
  const label = frame ? '프레임 구조' : spa ? '자바스크립트 렌더링(SPA)' : imgHeavy ? '이미지 위주' : builder ? `${builder} 사이트` : '일반 HTML';
  return { label, builder, frame, spa, imgHeavy };
}
const decodeURIComponentSafe = (u) => { try { return decodeURIComponent(u); } catch { return String(u || ''); } };
const sameSite = (u, base) => { try { return new URL(u).hostname.replace(/^www\./, '') === new URL(base).hostname.replace(/^www\./, ''); } catch { return false; } };
// 사이트맵(.xml) — 사이트맵 색인이면 한 단계 더 들어간다
async function sitemapUrls(baseUrl) {
  const origin = new URL(baseUrl).origin;
  const read = async (u) => { const p = await proxyOnlyGet('fetchPage', { url: u }).catch(() => null); return String((p && p.text) || ''); };
  let xml = await read(`${origin}/sitemap.xml`);
  if (!/<loc>/i.test(xml)) { const rb = await read(`${origin}/robots.txt`); const sm = (rb.match(/sitemap:\s*(\S+)/i) || [])[1]; if (sm) xml = await read(sm); }
  let locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
  if (/<sitemapindex/i.test(xml)) {
    const subs = await Promise.all(locs.slice(0, 3).map(read));
    locs = subs.flatMap((x) => [...x.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&')));
  }
  return locs.filter((u) => sameSite(u, baseUrl) && !/\.(jpg|png|gif|pdf|zip)$/i.test(u)).slice(0, 400);
}
// 회사소개서·카탈로그 PDF 링크
function extractPdfLinks(html, baseUrl) {
  const out = [], re = /<a\b[^>]*href\s*=\s*["']([^"']+\.pdf(?:\?[^"']*)?)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi; let m;
  while ((m = re.exec(String(html || ''))) && out.length < 8) {
    let href; try { href = new URL(m[1], baseUrl).href; } catch { continue; }
    const name = htmlToText(m[2]).trim() || decodeURIComponentSafe(href.split('/').pop());
    const w = /(소개서|회사\s*소개|브로슈어|브로셔|brochure|catalog|카탈로그|company|profile|introduc|설비|공장|factory|인증)/i.test(`${name} ${href}`) ? 2 : 1;
    out.push({ href, name, w });
  }
  return out.sort((a, b) => b.w - a.w);
}
// PDF 본문 — pdf.js(UMD)로 앞 15쪽 글자를 꺼낸다. 글자가 없는(스캔) PDF는 빈 값
let _pdfjsP = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (_pdfjsP) return _pdfjsP;
  const V = '3.11.174', base = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${V}`;
  _pdfjsP = new Promise((ok, no) => {
    const sc = document.createElement('script'); sc.src = `${base}/pdf.min.js`;
    sc.onload = async () => {
      const L = window.pdfjsLib; if (!L) { no(new Error('PDF 엔진 로드 실패')); return; }
      // 다른 도메인 워커는 바로 못 띄운다 — 내용을 받아 blob 주소로 띄운다
      try { const w = await (await fetch(`${base}/pdf.worker.min.js`)).text(); L.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([w], { type: 'text/javascript' })); } catch { /* 메인 스레드로 처리 */ }
      ok(L);
    };
    sc.onerror = () => { _pdfjsP = null; no(new Error('PDF 엔진 로드 실패(네트워크)')); };
    document.head.appendChild(sc);
  });
  return _pdfjsP;
}
// 휴대폰·데이터 절약 모드에서는 큰 소개서를 받지 않는다
const pdfMax = () => (window.matchMedia('(min-width: 768px)').matches && !(navigator.connection && navigator.connection.saveData) ? { max: '45' } : {});
async function pdfText(href) {
  const r = await fetch(buildProxyUrl({ service: 'doc', url: href, ...pdfMax() }), { signal: AbortSignal.timeout(50000) });
  if (!r.ok) return null;
  const buf = await r.arrayBuffer();
  const L = await loadPdfJs();
  const doc = await L.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const out = [];
  for (let i = 1; i <= Math.min(15, doc.numPages); i++) {
    const pg = await doc.getPage(i); const tc = await pg.getTextContent();
    out.push(tc.items.map((x) => x.str).join(' '));
  }
  return out.join('\n').replace(/[ \t]{2,}/g, ' ');
}

async function gatherSiteText(baseUrl, companyName, seedUrls) {
  const got = await fetchPageSmart(baseUrl);
  const html = got.html;
  if (!html) return null;
  baseUrl = got.url || baseUrl;                 // 실제로 열린 주소 기준으로 링크 해석
  const first = harvestFromHtml(html, baseUrl);
  const texts = [first.text]; const pages = [baseUrl];
  // 관련 페이지 우선순위 — 설비·인증·시설 페이지가 뒤로 밀려 수집에서 빠지는 일이 있었다.
  // (유스케어팜: 회사소개 계열 6개만 받고 제품·기술 페이지를 놓쳤다)
  const REL_TIERS = [
    [3, /(설비|장비|equip|시설|facilit|공장|factory|생산|production|제조|manufactur|라인|클린룸)/i],
    [3, /(인증|certif|품질|quality|GMP|ISO|허가|특허|patent)/i],
    [2, /(제품|product|브랜드|brand|품목|라인업|item)/i],
    [2, /(회사\s*소개|about|company|기업|연혁|history|overview|비전)/i],
    [1, /(연구|R&?D|기술|tech|사업|business|수출|export|글로벌|global)/i],
    [1, /(오시는|contact|location|찾아|고객)/i],
  ];
  const FILE_RE = /\.(pdf|png|jpe?g|gif|webp|svg|bmp|ico|zip|hwpx?|docx?|xlsx?|pptx?|mp4|mov|avi)(\?|#|$)/i;   // 글이 아닌 파일 — 본문으로 읽으면 깨진 글자가 설비·용량으로 잡힌다
  const SKIP_PAGE = /(wp-login|wp-admin|\/login|logout|join|mypage|cart|basket|privacy|policy|terms|agreement|email_?refuse|sitemap)/i, FOREIGN = /\/(en|eng|english|cn|chn|zh|jp|jpn|ja|vn|ru)(\/|$|\.)/i;
  const relRank = (str) => { for (const [w, re] of REL_TIERS) if (re.test(str)) return w; return 0; };
  const seen = new Set([baseUrl.replace(/\/+$/, '')]); let targets = [];
  const scored = [];
  for (const l of extractLinks(html, baseUrl)) {
    const key = l.href.replace(/\/+$/, ''); if (seen.has(key)) continue;
    // 프레임 본문은 주제어와 무관해도 반드시 포함(구형 프레임셋 사이트의 실제 내용)
    if (l.anchor === '프레임 본문') { targets.push(l.href); seen.add(key); continue; }
    let w = Math.max(relRank(l.anchor || ''), relRank(l.href || ''));
    if (SKIP_PAGE.test(l.href) || FILE_RE.test(l.href)) continue;
    if (w && !FOREIGN.test(baseUrl) && FOREIGN.test(l.href)) w = 0.5;   // 같은 내용의 외국어 쪽이 한글 설비·인증 쪽의 자리를 빼앗지 않게
    // 게시판 글 하나하나는 보도자료라 사실 추출에 해로우면서 수집 칸만 잡아먹는다 — 목록만 허용
    if (w && !/wr_id=|\bidx=|articleView|view\.php\?/i.test(l.href)) scored.push({ href: l.href, key, w });
  }
  scored.sort((a, b) => b.w - a.w);
  for (const c of scored) { if (seen.has(c.key)) continue; seen.add(c.key); targets.push(c.href); if (targets.length >= 14) break; }
  // ★ 검색결과가 알려준 실제 내용 페이지를 최우선으로 넣는다.
  //   (예: 루트는 프레임셋인데 검색결과는 /about/intro.html 을 가리키는 경우 — 추측 경로보다 확실)
  for (const sd of (seedUrls || [])) {
    try {
      const u = new URL(sd, baseUrl).href;
      const key = u.replace(/\/+$/, '');
      if (!seen.has(key) && !FILE_RE.test(u)) { targets.unshift(u); seen.add(key); }
    } catch { /* 무시 */ }
  }
  // 그래도 본문이 빈약하면 흔한 회사소개 경로를 추측해 추가 시도
  if (first.bodyLen < 400 && targets.length < 4) {
    for (const p of ['/about', '/company', '/sub/company', '/company.html', '/about.html', '/introduce', '/kr/company']) {
      try { const u = new URL(p, baseUrl).href; if (!seen.has(u.replace(/\/+$/, ''))) { targets.push(u); seen.add(u.replace(/\/+$/, '')); } } catch { /* 무시 */ }
      if (targets.length >= 6) break;
    }
  }
  targets = targets.slice(0, 14);   // 회사소개 계열만 받고 설비·제품 페이지를 놓치던 문제
  const rawHtmls = [html];
  const rawPages = [{ u: baseUrl, h: html }];   // 이미지 주소를 페이지 기준으로 풀기 위해(OCR)
  // ① 사이트 유형 — 수집 방법을 고르고 결과를 믿을 만한지 알리는 데 쓴다
  const siteType = siteTypeOf(html, first);
  // ② 메뉴가 자바스크립트로만 그려지거나 관련 링크가 적으면 사이트맵에서 페이지를 찾는다
  const via = { sitemap: 0, depth2: 0, pdf: 0 };
  if (scored.length < 4 || siteType.spa) {
    const sm = await sitemapUrls(baseUrl).catch(() => []);
    sm.map((u) => ({ u, w: relRank(decodeURIComponentSafe(u)) })).filter((x) => x.w >= 2).sort((a, b) => b.w - a.w)
      .forEach((x) => { const k = x.u.replace(/\/+$/, ''); if (!seen.has(k) && targets.length < 20) { seen.add(k); targets.push(x.u); via.sitemap++; } });
  }
  const fetchAll = (list) => Promise.all(list.map((u) =>
    proxyOnlyGet('fetchPage', { url: u }).then((p) => (pageGone(p) || notText(p && p.text) ? null : { u, h: (p && p.text) || '' })).catch(() => null)));
  const pageTexts = [{ u: baseUrl, t: first.text, kind: 'html' }];
  const take = (subs) => subs.forEach((s) => {
    if (s && s.h) { const r = harvestFromHtml(s.h, s.u); rawPages.push(s); if (r.text) { texts.push(r.text); pages.push(s.u); rawHtmls.push(s.h); pageTexts.push({ u: s.u, t: r.text, kind: 'html' }); } }
  });
  const subs = await fetchAll(targets);
  take(subs);
  // ③ 두 번째 층 — 설비·인증 페이지가 「회사소개」 아래 하위 메뉴에 있는 사이트가 많다(관련도 높은 것만 6개)
  const deeper = [];
  subs.filter(Boolean).forEach((s) => {
    if (!s.h || relRank(decodeURIComponentSafe(s.u)) < 2) return;
    extractLinks(s.h, s.u).forEach((l) => {
      const k = l.href.replace(/\/+$/, ''), w = Math.max(relRank(l.anchor || ''), relRank(decodeURIComponentSafe(l.href)));
      if (w >= 3 && !seen.has(k) && !SKIP_PAGE.test(l.href) && !FILE_RE.test(l.href) && (FOREIGN.test(baseUrl) || !FOREIGN.test(l.href)) && !/wr_id=|\bidx=|articleView|view\.php\?/i.test(l.href) && sameSite(l.href, baseUrl)) { seen.add(k); deeper.push(l.href); }
    });
  });
  if (deeper.length) { const d2 = await fetchAll(deeper.slice(0, 6)); take(d2); via.depth2 = d2.filter((x) => x && x.h).length; }
  // ④ 회사소개서·카탈로그 PDF — 설비 목록·생산능력이 PDF에만 있는 경우가 많다(최대 2개, 앞 15쪽)
  const pdfLinks = [];
  rawPages.forEach((pg) => extractPdfLinks(pg.h, pg.u).forEach((x) => { if (!pdfLinks.some((y) => y.href === x.href)) pdfLinks.push(x); }));
  const scanPdf = [];
  for (const pl of pdfLinks.slice(0, 2)) {
    const t = await pdfText(pl.href).catch(() => null);
    if (t && t.replace(/\s/g, '').length > 80) { texts.push(isoExpand(t)); pages.push(pl.href); pageTexts.push({ u: pl.href, t: isoExpand(t), kind: 'pdf', name: pl.name }); via.pdf++; }
    else if (t != null) scanPdf.push(pl);   // 그림으로만 된 소개서 — 쪽을 그려서 글자를 읽는다(OCR)
  }

  const homeText = texts.join('\n');
  // ★ 홈페이지 본문과 웹 검색 텍스트는 절대 합치지 않는다.
  //   합치면 집계사이트·채용공고·'다른 회사' 스니펫이 인증·주소·사업장 같은 사실 항목을 오염시킨다.
  //   검색 보완분은 keywords 용도로만, 그것도 상호가 실제 포함된 스니펫만 사용한다.
  let webText = '';
  if (homeText.replace(/\s/g, '').length < 300 && companyName) {
    try {
      const w = await proxyOnlyGet('naverWeb', { query: `${companyName} 화장품 제조`, display: '25' });
      const key = stripCorp(companyName).replace(/\s/g, '');
      webText = ((w && w.items) || [])
        .map((it) => `${String(it.title || '')} ${String(it.description || '')}`.replace(/<\/?b>/g, ''))
        .filter((s) => key.length < 2 || s.replace(/\s/g, '').includes(key)) // 타사 스니펫 배제
        .join('\n');
    } catch { /* 검색 실패 무시 */ }
  }
  return {
    text: homeText.slice(0, 500000),          // 사실 추출용 = 홈페이지 본문만
    webText: webText.slice(0, 100000),        // 참고용(키워드 전용)
    pages, webFallback: !!webText, thin: homeText.replace(/\s/g, '').length < 1500,
    html: rawHtmls.join('\n').slice(0, 600000), // 설비 추정용 원본(이미지 태그 분석)
    pageTexts: pageTexts.map((x) => ({ ...x, t: x.t.slice(0, 120000) })),   // 페이지별 본문 — 용어가 어느 페이지에서 나왔는지
    siteType, via, pdfFound: pdfLinks.length, pdfMiss: pdfLinks.slice(0, 2).filter((x) => !pages.includes(x.href) && !scanPdf.includes(x)).map((x) => ({ href: x.href, name: x.name })),
    ocrCands: [...scanPdf.slice(0, 1).flatMap((pl) => [1, 2, 3, 4, 5, 6].map((pg) => ({ url: pl.href, pdf: pg, file: `${pl.name || 'PDF'} ${pg}쪽`.slice(0, 60), page: pl.href, score: 6 }))), ...ocrCandidates(rawPages)],          // 글자가 든 것으로 보이는 이미지(OCR 버튼용)
    resolvedUrl: baseUrl,
  };
}

// ── 키워드 추출 — 사이트 유형과 무관하게 확보된 텍스트에서 빈도 기반 핵심어 도출 ──
const KW_STOP = new Set((
  '그리고 그러나 하지만 또한 위해 통해 대한 대하여 있는 있습니다 합니다 입니다 등의 등을 이나 에서 으로 하는 하여 되는 된다 같은 경우 ' +
  '우리 저희 고객 회사 기업 홈페이지 사이트 페이지 메뉴 바로가기 더보기 전체 목록 검색 로그인 회원가입 이용약관 개인정보 처리방침 ' +
  '저작권 무단 전재 재배포 금지 서울 경기 문의 상담 안내 소개 정보 관련 다양한 최고 최상 다음 이전 확인 신청 접수 오시는길 찾아오시는 ' +
  '사업자등록번호 대표이사 개인정보처리방침 이메일무단수집거부 거치고 이곳 여기 각종 통한 위한 모든 하나 함께 이상 이하 ' +
  // 채용공고·집계사이트 스니펫에서 흔한 잡음(회사 자체 정보가 아님)
  '기업정보 직원수 채용 년차 근무환경 복리후생 연봉 급여 신입 경력 채용정보 구인 지원자격 우대사항 마감일 모집 ' +
  '자동등록방지 보안절차 자바스크립트 브라우저 로딩 팝업 닫기 이메일 팩스 전화번호 대표번호 상호명 업태 종목 ' +
  '공장찾기 위세브 기업분석 재무정보 신용등급 매출액순위 공고 채용공고 ' +
  // 집계사이트 요약표의 '항목명'들 — 회사 고유 정보가 아니라 표 라벨이라 키워드로서 무의미
  '사원수 기업구분 자본금 억원 백만원 천원 주요사업 매출액 영업이익 당기순이익 총자산 총부채 설립일 대표자명 ' +
  // 자바스크립트 차단·로봇검증 안내문에 흔한 영단어(사이트 내용이 아님)
  'please prove human enable javascript browser verify checking security connection redirect ' +
  'All Rights Reserved Copyright the and for with our your this that from are was has have not you all can more ' +
  'about home page site menu login search contact info news event list view detail'
).split(/\s+/));
function extractKeywords(text, limit = 24) {
  const counts = new Map();
  const bump = (w, n = 1) => counts.set(w, (counts.get(w) || 0) + n);
  // 한국어는 조사가 붙어 같은 말이 다르게 세어지므로(예: 유화탱크/유화탱크를) 흔한 조사를 떼고 집계
  const JOSA = /(으로써|으로서|에서는|에게서|이라고|라고는|으로|에서|에게|부터|까지|보다|처럼|만큼|과의|와의|의|를|을|은|는|이|가|도|와|과|에|로|년|월|일)$/;
  const ko = String(text).match(/[가-힣]{2,12}/g) || [];
  for (const raw of ko) {
    let w = raw;
    const cut = w.replace(JOSA, '');
    if (cut.length >= 2) w = cut;                 // 떼고도 2자 이상일 때만 적용
    if (w.length < 2 || KW_STOP.has(w)) continue;
    bump(w);
  }
  const en = String(text).match(/[A-Za-z][A-Za-z0-9+#&.-]{2,20}/g) || [];
  for (const raw of en) {
    const w = raw.replace(/[.\-]+$/, '');
    if (w.length < 3 || KW_STOP.has(w) || KW_STOP.has(w.toLowerCase())) continue;
    if (/^(?:logo|img|image|txt|icon|btn|banner|bg|slide|thumb|cropped|oembed|embed|json|xml|rss|feed|main|sub|page|visual|certifications?|untitled|error)[\w-]*$/i.test(w) || /[a-z]\d{1,3}$/i.test(w)) continue;   // 그림 파일명·코드 조각
    bump(/^[A-Z0-9+#&-]+$/.test(w) ? w : w.toLowerCase());
  }
  // 도메인 관련어 가중치 — 화장품 제조 문맥에서 의미 있는 단어를 위로
  const BOOST = /(화장품|제조|생산|공장|설비|라인|충전|유화|품질|인증|연구|개발|처방|원료|용기|포장|수출|납품|브랜드|기능성|스킨|크림|세럼|앰플|마스크|선크림|클렌징|샴푸|바디|헤어|OEM|ODM|GMP|ISO|비건|할랄|특허|클린룸|무균|안정성|시험)/i;
  const arr = [...counts.entries()]
    .map(([w, c]) => [w, c * (BOOST.test(w) ? 3 : 1)])
    .filter(([w, c]) => c >= 2 || BOOST.test(w))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w, c]) => ({ word: w, score: c }));
  return arr;
}
// 문장 단위로 키워드 포함 짧은 구절 발췌
function pickSentences(text, re, { min = 4, max = 130, cap = 5 } = {}) {
  const parts = String(text).split(/\n+|[.。!?]\s|\s{3,}/).map((s) => s.replace(/\s{2,}/g, ' ').trim()).filter(Boolean);
  const out = [];
  for (const p of parts) {
    if (p.length < min || p.length > max) continue;
    if (re.test(p) && !out.includes(p)) out.push(p);
    if (out.length >= cap) break;
  }
  return out;
}
const PROD_CATS = [
  ['기초/스킨케어', /기초화장품|스킨케어|skin\s*care|토너|에센스|세럼|앰플|크림|로션|essence|serum/i],
  ['색조/메이크업', /색조|메이크업|make\s*up|파운데이션|쿠션|립스틱|틴트|아이섀도|마스카라/i],
  ['마스크팩', /마스크팩|시트마스크|마스크\s*시트|sheet\s*mask|팩\b/i],
  ['선케어', /선케어|선크림|자외선\s*차단|sun\s*(care|screen|block)|SPF/i],
  ['클렌징', /클렌징|cleansing|폼클렌|클렌저|세안/i],
  ['헤어', /헤어|샴푸|hair|린스|트리트먼트|두피/i],
  ['바디', /바디\s*(케어|로션|워시)|body\s*(care|wash|lotion)/i],
  ['기능성화장품', /기능성화장품|미백|주름개선|안티에이징|anti[-\s]*aging/i],
  ['더모/코스메슈티컬', /더모코스메틱|코스메슈티컬|cosmeceutical|dermo/i],
  ['향수/방향', /향수|퍼퓸|fragrance|perfume|디퓨저/i],
];
const EXPORT_MKTS = ['미국', '중국', '일본', '베트남', '태국', '인도네시아', '말레이시아', '필리핀', '싱가포르', '대만', '홍콩', '러시아', '유럽', '독일', '프랑스', '영국', '캐나다', '호주', '인도', '중동', 'UAE', '사우디', '브라질', '멕시코'];
const EQUIP_RE = /(충전\s*(기|라인)|튜브\s*충전|파우치\s*충전|제조\s*(기|탱크)|유화\s*(기|탱크)|호모\s*믹서|homogen|디스퍼|반응기|믹싱\s*탱크|포장\s*라인|카톤|라벨러|클린\s*룸|clean\s*room|자동화\s*라인|생산\s*라인\s*\d)/i;
// ═══ 생산설비 추정 (OCR 대체) ═══
// 이미지 안의 글자는 읽을 수 없으므로, 설비 사진의 파일명·alt·주변 문구를 설비 지식베이스와
// 대조해 '어떤 설비로 보이는지'를 추정한다. 반드시 [추정]으로 표기하고 근거를 함께 남긴다.
// 가마(제조·유화 탱크) 제조사 — 사용자가 지정한 업체를 우선 수록. 필요 시 이 배열만 늘리면 된다.
const EQUIP_VENDORS = [
  { name: '선진', re: /선진(?:기계|테크|엔지니어링|이엔지|테크놀로지)?/ },
  { name: '우원', re: /우원(?:기계|테크|산업|이엔지)?/ },
];
// 설비 유형 — 본문 문구(text)와 이미지 단서(asset: 파일명/alt)를 각각 매칭
const EQUIP_TYPES = [
  { label: '제조·유화 가마(탱크)', text: /(가마|제조\s*탱크|유화\s*(기|탱크|가마)|진공\s*유화|emulsif|호모\s*믹서|homo\s*mixer)/i,
    asset: /(가마|gama|kama|유화|emul|탱크|tank|호모|homo|믹서|mixer|반응기|reactor)/i },
  { label: '충전기(필링)', text: /(충전\s*(기|라인)|튜브\s*충전|파우치\s*충전|로터리\s*충전|filling|filler)/i,
    asset: /(충전|filling|filler|튜브|tube|파우치|pouch|노즐|nozzle)/i },
  { label: '포장·라벨 설비', text: /(포장\s*(기|라인)|라벨(러|링)?|카톤|실링\s*기|packing|labeler|carton|sealing)/i,
    asset: /(포장|packing|package|라벨|label|카톤|carton|실링|sealing)/i },
  { label: '교반·분산기(아지·디스퍼)', text: /(아지\s*믹서|디스퍼|disper|agitator|교반기|패들\s*믹서)/i,
    asset: /(아지|agi|디스퍼|disper|교반|stir|paddle)/i },
  { label: '클린룸·공조', text: /(클린\s*룸|clean\s*room|무진실|공조\s*설비|헤파|HEPA)/i,
    asset: /(클린룸|cleanroom|clean_room|무진|hepa|공조)/i },
  { label: '시험·품질 설비', text: /(항온\s*(조|항습)|점도계|경도계|입도\s*분석|시험\s*실|실험실|분석\s*장비)/i,
    asset: /(시험|실험|lab|검사|inspect|분석|analy|현미경|micro)/i },
  { label: '보관·물류(창고)', text: /(자동\s*창고|물류\s*센터|원료\s*창고|보관\s*시설|팔레트)/i,
    asset: /(창고|warehouse|물류|logis|보관|storage)/i },
];
// ── 화장품 충전·포장 설비 사전 (설비 탭) ──
// grp: 충전 / 제조 / 포장 / 부대. text=본문 문구, asset=이미지 파일명·alt 단서
const FILL_EQUIP = [
  // ── 충전 설비(제형·용기 형태별) ──
  { label: '튜브 충전기', grp: '충전', text: /튜브\s*(충전|필링|성형)|tube\s*fill/i, asset: /튜브|tube/i },
  { label: '용기(보틀) 충전기', grp: '충전', text: /(용기|보틀|병)\s*(충전|필링)|bottle\s*fill/i, asset: /보틀|bottle|용기/i },
  { label: '멀티 충전기', grp: '충전', text: /멀티\s*(충전|필러|라인)|multi\s*fill/i, asset: /멀티|multi/i },
  { label: '멀티셀 충전기', grp: '충전', text: /멀티\s*셀|multi\s*cell/i, asset: /멀티셀|multicell|multi_cell/i },
  { label: '단발(단발기) 충전', grp: '충전', text: /단발\s*(기|충전|라인)?/i, asset: /단발|danbal/i },
  { label: '대용량 충전기', grp: '충전', text: /대용량\s*(충전|필링|라인|생산)/i, asset: /대용량|large|bulk/i },
  { label: '마스크팩 충전기', grp: '충전', text: /마스크\s*(팩)?\s*(충전|자동|라인|성형)|시트\s*마스크\s*충전/i, asset: /마스크|mask/i },
  { label: '파우치 충전기', grp: '충전', text: /파우치\s*(충전|필링|성형)|pouch\s*fill|스파우트/i, asset: /파우치|pouch|스파우트|spout/i },
  { label: '앰플·바이알 충전기', grp: '충전', text: /(앰플|앰퓰|바이알)\s*(충전|필링)?/i, asset: /앰플|ampoule|ampul|vial/i },
  { label: '스틱 충전기', grp: '충전', text: /스틱\s*(충전|필링|포장)|stick\s*fill/i, asset: /스틱|stick/i },
  { label: '스파우트·젤리스틱', grp: '충전', text: /젤리\s*스틱|스틱\s*파우치/i, asset: /jelly|젤리/i },
  { label: '에어리스·펌프 충전', grp: '충전', text: /에어리스|airless|펌프\s*(용기|충전)/i, asset: /airless|에어리스|pump/i },
  { label: '스프레이·에어졸 충전', grp: '충전', text: /(스프레이|에어졸|에어로졸)\s*(충전|라인)?/i, asset: /스프레이|spray|aerosol/i },
  { label: '쿠션·콤팩트 충전', grp: '충전', text: /(쿠션|콤팩트|팩트)\s*(충전|성형|라인)?/i, asset: /쿠션|cushion|compact/i },
  { label: '립스틱·성형 충전', grp: '충전', text: /(립스틱|립밤)\s*(성형|충전|몰딩)?/i, asset: /립스틱|lipstick|lipbalm/i },
  { label: '자동·로터리 충전 라인', grp: '충전', text: /(자동|로터리|인라인|직선식)\s*충전\s*(기|라인)?/i, asset: /rotary|auto.?fill|로터리/i },
  { label: '반자동 충전기', grp: '충전', text: /반자동\s*(충전|필링)/i, asset: /반자동|semi.?auto/i },
  // ── 제조(벌크) 설비 ──
  { label: '제조·유화 가마(탱크)', grp: '제조', text: /(가마|제조\s*탱크|유화\s*(기|탱크|가마)|진공\s*유화|emulsif)/i, asset: /가마|gama|kama|유화|emul|탱크|tank/i },
  { label: '호모믹서·디스퍼', grp: '제조', text: /(호모\s*믹서|homo\s*mixer|디스퍼|disper|아지\s*믹서|교반기)/i, asset: /호모|homo|디스퍼|disper|아지|agi/i },
  { label: '숙성·저장 탱크', grp: '제조', text: /(숙성\s*탱크|저장\s*탱크|보관\s*탱크|holding\s*tank)/i, asset: /숙성|storage.?tank/i },
  { label: '칭량·원료 계량', grp: '제조', text: /(칭량|원료\s*계량|평량)\s*(실|시스템)?/i, asset: /칭량|weighing/i },
  // ── 포장 설비 ──
  { label: '실링·캡핑기', grp: '포장', text: /(실링|씰링|캡핑|캡\s*체결)\s*(기|라인)?|sealing|capping/i, asset: /실링|sealing|캡핑|capping/i },
  { label: '라벨러·인쇄', grp: '포장', text: /(라벨(러|링)?|레이저\s*인쇄|각인)\s*(기|라인)?|labeler/i, asset: /라벨|label/i },
  { label: '카톤·박스 포장기', grp: '포장', text: /(카톤|단상자|박스)\s*(포장|삽입)?\s*(기|라인)?|carton/i, asset: /카톤|carton|박스|box/i },
  { label: '수축포장·쉬링크', grp: '포장', text: /(수축\s*포장|쉬링크|shrink)/i, asset: /shrink|쉬링크/i },
  // ── 부대 설비 ──
  { label: '클린룸·공조', grp: '부대', text: /(클린\s*룸|clean\s*room|무진실|공조\s*설비|헤파|HEPA)/i, asset: /클린룸|cleanroom|clean_room|hepa/i },
  { label: '정제수 제조(RO)', grp: '부대', text: /(정제수|순수|RO\s*시스템|역삼투)/i, asset: /정제수|purified|ro.?system/i },
  { label: '금속검출·중량선별', grp: '부대', text: /(금속\s*검출|중량\s*선별|checkweigher|metal\s*detect)/i, asset: /금속검출|metal.?detect|checkweigh/i },
  { label: '시험·품질 설비', grp: '부대', text: /(항온\s*(조|항습)|점도계|경도계|입도\s*분석|시험\s*실|실험실|분석\s*장비)/i, asset: /시험|실험|lab|검사|분석|현미경/i },
  { label: '자동창고·물류', grp: '부대', text: /(자동\s*창고|물류\s*센터|원료\s*창고|팔레트)/i, asset: /창고|warehouse|물류|logis/i },
];
// ── 설비/인증 용어 사전(어휘 매칭) ──
// 카테고리 라벨만 보여주면 실제로 무엇이 적혀 있었는지 알 수 없으므로,
// 사이트에 '실제로 표기된 용어'를 그대로 회수해 그룹별로 보여준다.
const EQUIP_LEX = [
  { grp: '제조 설비', re: /(제조탱크|저장탱크|원료탱크|유상용해조|수상용해조|용해조|가온탱크|냉각탱크|교반탱크|아지테이터|아지호모믹서|진공호모믹서|호모믹서|진공유화기|유화기|디스퍼믹서|디스퍼|고속믹서|헨셀믹서|3단\s?롤밀|롤밀|분산기|분쇄기|분말혼합기|파우더압축기|추출기|농축기|초순수제조기|정제수\s?제조설비|정제수\s?제조기|RO\s?설비|UV\s?살균기|필터하우징|CIP\s?세척설비|SIP\s?살균설비|위생용\s?펌프|로브펌프|다이어프램펌프|이송컨베이어|원료칭량대|원료보관랙|검체보관설비|제조용\s?배관|위생배관|가마)/gi },
  { grp: '충전 설비', re: /(액상충전기|스킨충전기|토너충전기|로션충전기|에센스충전기|세럼충전기|크림충전기|연고충전기|겔충전기|점도액충전기|피스톤충전기|서보충전기|중량식충전기|유량식충전기|정량충전기|다열충전기|자동충전기|반자동충전기|튜브충전기|병충전기|자용기충전기|드로퍼충전기|스포이드충전기|에어리스용기충전기|펌프용기충전기|스틱충전기|립밤충전기|립글로스충전기|가온충전기|마스크팩충전기|파우치충전기|샘플충전기|형상파우치충전기|분말충전기|타정기|질소충전설비|다노즐충전기|충전노즐|자동용기공급기|정렬기|세병기|누액검사기|중량검사기|멀티셀|단발기|대용량\s?충전)/gi },
  { grp: '포장 설비', re: /(자동캡핑기|인라인캡핑기|토크캡핑기|펌프캡핑기|스포이드캡핑기|캡핑기|튜브실링기|고주파실링기|초음파실링기|파우치실링기|마스크팩실링기|알루미늄실링기|인덕션실러|열접착기|자동라벨링기|원형라벨러|양면라벨러|수축라벨러|라벨러|로트인쇄기|유통기한인쇄기|잉크젯프린터|레이저마킹기|자동카토너|카토너|박스포장기|케이스포장기|필름포장기|수축포장기|랩핑기|번들포장기|세트포장기|비전검사기|자동검사기|금속검출기|중량선별기|봉함기|테이핑기|박스실러|팔레타이저|로봇패킹|컨베이어|자동이송시스템|바코드검증기|QR코드검증기)/gi },
  { grp: '품질·시험 설비', re: /(pH\s?미터|Brookfield\s?점도계|점도계|비중계|수분측정기|굴절계|색차계|색도계|입도분석기|원심분리기|항온항습기|항온조|안정성시험기|가속시험기|광안정성시험기|동결융해시험기|열충격시험기|미생물시험설비|배양기|무균작업대|클린벤치|오토클레이브|ICP-?MS|HPLC|GC-?MS|\bGC\b|FT-?IR|UV-?VIS|밀봉강도시험기|낙하시험기|인장시험기)/gi },
  { grp: '시설·안전', re: /(클린룸|클린벤치|공조설비|항온항습|국소배기장치|국소배기|집진설비|집진기|방폭설비|방폭인증|폐수처리설비|대기오염방지시설|압력용기\s?검사|소방시설|위험물관리|SUS\s?316L|SUS\s?304|데드레그|클린유틸리티|압축공기\s?품질관리|정제수\s?품질관리|스마트팩토리|\bMES\b|\bERP\b|제조실행시스템)/gi },
];
const CERT_LEX = [
  { grp: '등록·인허가', re: /(화장품제조업\s?등록|화장품책임판매업\s?등록|책임판매관리자|제조관리자|품질관리자|제조소\s?현장심사|GMP\s?적합판정|제조소\s?등록)/gi },
  { grp: '품질시스템', re: /(우수화장품\s?제조\s?및\s?품질관리기준|품질관리시스템|품질경영시스템|환경경영시스템|안전보건경영시스템|제조기록서|품질기록서|원료관리|일탈관리|변경관리|불만처리|회수관리|교육훈련|내부심사|공급업체평가|추적성|교정관리)/gi },
  { grp: '밸리데이션·적격성', re: /(세척밸리데이션|공정밸리데이션|충전밸리데이션|시험법밸리데이션|컴퓨터시스템밸리데이션|밸리데이션|설비적격성평가|적격성평가|\bDQ\b|\bIQ\b|\bOQ\b|\bPQ\b)/gi },
  { grp: '시험·평가 항목', re: /(제품안전성평가|미생물시험|방부력시험|안정성시험|피부자극시험|인체적용시험|기능성화장품\s?심사|기능성화장품\s?보고|표시[·\s]?광고\s?실증|전성분\s?표시|알레르기\s?유발성분\s?표시)/gi },
  { grp: '안전·환경 규제', re: /(산업안전보건법|위험성평가|전기안전|KC\s?인증|전기용품\s?안전인증|화학물질관리|MSDS|폐기물관리|에너지관리|온실가스관리|CE\s?인증|UL\s?인증|ATEX\s?인증)/gi },
];
// 텍스트에서 사전에 실제로 등장한 용어를 그대로 회수(표기 형태 보존, 중복 제거)
function extractLexicon(text, lex) {
  const out = [];
  for (const l of lex) {
    const re = new RegExp(l.re.source, l.re.flags);
    const seen = new Map(); // 소문자 정규화 키 → 원문 표기
    let m;
    while ((m = re.exec(text)) && seen.size < 40) {
      const term = (m[1] || m[0]).replace(/\s+/g, ' ').trim();
      const key = term.toLowerCase().replace(/\s/g, '');
      if (!seen.has(key)) seen.set(key, term);
    }
    if (seen.size) out.push({ grp: l.grp, terms: [...seen.values()] });
  }
  return out;
}

// ── 키워드 카테고리 분류 ──
// 빈도 상위 키워드를 성격별로 묶어 보여준다(평면 나열보다 무엇을 하는 회사인지 빨리 파악).
const KW_CATS = [
  { cat: '설비·시설', re: /(설비|장비|시설|공장|라인|탱크|가마|믹서|유화|충전|포장|캡핑|실링|라벨|클린룸|정제수|컨베이어|기계|자동화|인프라)/ },
  { cat: '인증·품질', re: /(인증|CGMP|GMP|ISO|할랄|HALAL|비건|VEGAN|코셔|MoCRA|FDA|NMPA|CPNP|특허|품질|시험|검사|밸리데이션|적합|기준|관리기준|안전)/i },
  // 짧은 토막(립·팩 등)은 다른 단어에 섞여 오분류되므로(설'립' → 제품) 완전한 형태로만 매칭
  { cat: '제품·제형', re: /(화장품|스킨케어|스킨|토너|로션|에센스|세럼|앰플|크림|마스크팩|시트마스크|마스크|선크림|선케어|클렌징|샴푸|헤어|바디|색조|메이크업|쿠션|립스틱|립밤|립글로스|립틴트|기능성|제형|원료|성분|브랜드|제품)/ },
  { cat: '생산·사업', re: /(제조|생산|OEM|ODM|OBM|위탁|납품|수출|공급|개발|연구|연구소|R&D|처방|물류|가동)/i },
  { cat: '기업정보', re: /(설립|대표|본사|사옥|직원|임직원|중소기업|법인|업종|소재|주소|연혁|비전|경영|서울|부산|인천|대구|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)/ },
];
function categorizeKeywords(kws) {
  const buckets = new Map();
  const etc = [];
  for (const k of kws || []) {
    const w = typeof k === 'object' ? k.word : k;
    const hit = KW_CATS.find((c) => c.re.test(String(w)));
    if (hit) { if (!buckets.has(hit.cat)) buckets.set(hit.cat, []); buckets.get(hit.cat).push(k); }
    else etc.push(k);
  }
  const out = KW_CATS.filter((c) => buckets.has(c.cat)).map((c) => ({ cat: c.cat, items: buckets.get(c.cat) }));
  if (etc.length) out.push({ cat: '기타', items: etc });
  return out;
}

// ── 생산 CAPA 추출 (CAPA 탭) ──
// 월/일/연/시간당 생산량, 설비별 수량(라인 수·가마 기수), 규모(면적) 등을 수치와 함께 회수
const CAPA_RULES = [
  // 기간별 생산능력을 먼저 매칭(뒤의 '설비 용량' 규칙이 같은 수치를 가로채지 않도록 순서 중요)
  { kind: '월 생산능력', re: /(?:월\s*(?:간|평균|최대)?\s*(?:생산량|생산능력|생산|capa|캐파)?\s*[:\-]?\s*)([\d,.]+\s*(?:만|억)?\s*(?:개|ea|EA|톤|t\b|kg|L\b|리터|pcs|병|본))/gi },
  { kind: '일 생산능력', re: /(?:(?:1\s*)?일\s*(?:평균|최대)?\s*(?:생산량|생산능력|생산|capa)?\s*[:\-]?\s*)([\d,.]+\s*(?:만|억)?\s*(?:개|ea|EA|톤|t\b|kg|L\b|리터|pcs|병|본))/gi },
  { kind: '연 생산능력', re: /(?:연\s*(?:간|평균|최대)?\s*(?:생산량|생산능력|생산|capa)?\s*[:\-]?\s*)([\d,.]+\s*(?:만|억)?\s*(?:개|ea|EA|톤|t\b|kg|L\b|리터|pcs|병|본))/gi },
  { kind: '시간당 생산능력', re: /([\d,.]+\s*(?:개|ea|EA|pcs|병|본)\s*\/\s*(?:시간|hr|h|분|min)(?!\s*당))/gi },
  { kind: '분당 생산속도', re: /분\s*당\s*(?:속도|생산량|생산)?\s*[:：]?\s*([\d,.]+\s*(?:만)?\s*(?:개|ea|EA|pcs|병|본))/gi },
  { kind: '시간당 생산능력', re: /(?:시간\s*당|hr당)\s*(?:생산량|생산)?\s*[:：]?\s*([\d,.]+\s*(?:만)?\s*(?:개|ea|EA|pcs|병|본))/gi },
  { kind: '설비 용량', re: /([\d,.]+\s*(?:톤|t\b|ton|L\b|리터|kg)\s*(?:짜리|규모|용량)?\s*(?:가마|탱크|유화기|믹서|제조기)?)/gi },
  { kind: '설비 보유 수량', re: /((?:가마|탱크|유화기|충전기|충전\s*라인|생산\s*라인|라인)\s*[\d,.]+\s*(?:기|대|식|개|라인|EA|ea))/gi },
  { kind: '설비 보유 수량', re: /([\d,.]+\s*(?:기|대|식|라인)\s*(?:의\s*)?(?:가마|탱크|유화기|충전기|충전\s*라인|생산\s*라인))/gi },
  { kind: '공장 규모', re: /((?:\d{1,3}(?:,\d{3})+|\d{2,6})(?:\.\d+)?[ \t]*(?:㎡|m2|평(?![가-힣]))[ \t]*(?:규모|부지|대지|연면적|건평)?)/gi },
];
function extractCapa(text) {
  const out = []; const seen = new Set();
  const claimed = []; // 이미 더 구체적인 규칙이 가져간 구간 — 중복 분류 방지("일 생산 12톤"이 설비 용량으로도 잡히는 문제)
  const overlaps = (a, b) => claimed.some(([s, e]) => a < e && b > s);
  for (const r of CAPA_RULES) {
    const re = new RegExp(r.re.source, r.re.flags);
    let m;
    while ((m = re.exec(text)) && out.length < 24) {
      const val = (m[1] || m[0]).replace(/\s{2,}/g, ' ').trim();
      if (!/\d/.test(val)) continue;
      const start = m.index, end = m.index + m[0].length;
      if (overlaps(start, end)) continue;
      const key = `${r.kind}|${val}`;
      if (seen.has(key)) continue;
      seen.add(key); claimed.push([start, end]);
      // 근거 문장(앞뒤 맥락) 확보
      const ctx = text.slice(Math.max(0, start - 45), Math.min(text.length, end + 45))
        .replace(/\s+/g, ' ').trim();
      out.push({ kind: r.kind, value: val, context: ctx });
    }
  }
  return out;
}

// 이미지 태그에서 (파일명, alt) 쌍을 뽑아 설비 사진 후보로 사용
function imageAssets(html) {
  const out = []; const re = /<img\b[^>]*>/gi; let m;
  while ((m = re.exec(html)) && out.length < 400) {
    const tag = m[0];
    const alt = ((tag.match(/\balt\s*=\s*["']([^"']*)["']/i) || [])[1] || '').trim();
    let src = ((tag.match(/\b(?:src|data-src|data-original)\s*=\s*["']([^"']+)["']/i) || [])[1] || '');
    if (!src && !alt) continue;
    let file = src.split(/[?#]/)[0].split('/').pop() || '';
    try { file = decodeURIComponent(file); } catch { /* 인코딩 아님 */ }
    out.push({ file, alt, src });
  }
  return out;
}
// ═══ 이미지 글자 읽기(OCR) ═══
// 화장품 OEM 홈페이지는 설비 목록·인증서·생산능력을 표 '그림'으로 올리는 곳이 많다(본문에는 한 줄도 없음).
// 버튼을 누르면 후보 이미지를 프록시(service=img)로 받아 브라우저에서 Tesseract(한글+영문)로 읽고,
// 읽은 글자에 본문과 같은 규칙(인증·설비 용어·생산능력 수치)을 다시 돌려 결과에 「이미지」 근거로 더한다.
// 로고·아이콘·버튼·배경은 빼고, 설비·인증·소개 페이지의 큰 콘텐츠 이미지를 앞에 둔다.
const OCR_SKIP = /(logo|icon|ico_|_ico|btn|button|arrow|sns|facebook|insta|youtube|blog|kakao|naver|top_|gnb|lnb|bg_|_bg|bullet|blank|spacer|loading|banner_s|quick|favicon|close|prev|next|more|search|menu|line_|dot|sprite|flag|map_)/i;
const OCR_HOT = /(설비|장비|equip|facilit|시설|공장|factory|생산|product|capa|라인|line|인증|cert|gmp|iso|품질|quality|연혁|history|about|company|회사|소개|intro|organ|조직|특허|patent|award|수상|cleanroom|클린룸|process|공정|제조|manufact|r&d|연구|lab)/i;
// 그림 주소 — <img> 말고도 늦게 불러오는 그림(data-*), srcset, 배경 그림(style), 크게 보기 링크까지
function ocrAssets(html) {
  const out = [], h = String(html || ''), nm = (u) => { const f = String(u).split(/[?#]/)[0].split('/').pop() || ''; try { return decodeURIComponent(f); } catch { return f; } };
  (h.match(/<img\b[^>]*>/gi) || []).slice(0, 400).forEach((tag) => {
    const at = (n) => ((tag.match(new RegExp(`\\b${n}\\s*=\\s*["']([^"']+)["']`, 'i')) || [])[1] || '').replace(/&amp;/g, '&').trim();
    const set = at('srcset') || at('data-srcset'), big = set && set.split(/,\s+/).map((x) => x.trim().split(/\s+/)).sort((a, b) => (parseFloat(b[1]) || 0) - (parseFloat(a[1]) || 0))[0];
    const src = (big && big[0]) || at('data-src') || at('data-lazy-src') || at('data-original') || at('data-lazy') || (tag.match(/[\s"']src\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    if (src) out.push({ src, file: nm(src), alt: at('alt') });
  });
  for (const m of h.matchAll(/background(?:-image)?\s*:\s*[^;"']*url\(\s*(?:&quot;|["'])?([^"')&]+\.(?:jpe?g|png|webp|gif))/gi)) out.push({ src: m[1], file: nm(m[1]), alt: '', bg: true });
  for (const m of h.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+\.(?:jpe?g|png|webp))["']/gi)) out.push({ src: m[1], file: nm(m[1]), alt: '' });
  return out;
}
function ocrCandidates(pages) {
  const out = [], seen = new Set();
  (pages || []).forEach(({ u, h }, pi) => {
    ocrAssets(h).forEach((a) => {
      if (!a.src || /^data:/i.test(a.src)) return;
      let url; try { url = new URL(a.src, u).href; } catch { return; }
      if (seen.has(url) || !/^https?:/i.test(url)) return;
      const nm = `${a.file} ${a.alt}`;
      if (/\.(svg|ico)(\?|$)/i.test(url) || OCR_SKIP.test(a.file)) return;
      seen.add(url);
      // 점수 — 설비·인증 단서(파일명·alt·페이지 주소) > 하위 페이지 콘텐츠 이미지 > 첫 화면 이미지
      const score = (OCR_HOT.test(nm) ? 4 : 0) + (OCR_HOT.test(u) ? 2 : 0) + (pi > 0 ? 1 : 0) + (a.alt && a.alt.length > 6 ? 1 : 0) - (a.bg ? 1 : 0);
      out.push({ url, file: (a.alt || a.file || '').slice(0, 60), page: u, score });
    });
  });
  // 한 쪽(예: 특허증 24장)이 자리를 다 차지하지 않게 — 같은 쪽에서 뽑힐수록 순서를 조금씩 뒤로
  const pick = [], n = {}, eff = (x) => x.score - 0.7 * (n[x.page] || 0);
  while (out.length && pick.length < 30) { let b = 0; out.forEach((x, i) => { if (eff(x) > eff(out[b])) b = i; }); const [x] = out.splice(b, 1); n[x.page] = (n[x.page] || 0) + 1; pick.push(x); }
  return pick;
}
// 소개서 PDF가 그림뿐일 때 그 쪽을 그려서 돌려준다
async function pdfPageImage(href, no) {
  if (!pdfPageImage.d || pdfPageImage.u !== href) {
    pdfPageImage.u = href;
    pdfPageImage.d = (async () => { const r = await fetch(buildProxyUrl({ service: 'doc', url: href, ...pdfMax() }), { signal: AbortSignal.timeout(50000) }); if (!r.ok) throw new Error('PDF'); const L = await loadPdfJs(); return L.getDocument({ data: new Uint8Array(await r.arrayBuffer()), isEvalSupported: false }).promise; })();
  }
  const doc = await pdfPageImage.d; if (no > doc.numPages) return null;
  const pg = await doc.getPage(no), b = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(3, 1700 / b.width) });
  const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
  await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; return c;
}
let _tessP = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (_tessP) return _tessP;
  _tessP = new Promise((ok, no) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    sc.onload = () => (window.Tesseract ? ok(window.Tesseract) : no(new Error('OCR 엔진을 불러오지 못했습니다')));
    sc.onerror = () => { _tessP = null; no(new Error('OCR 엔진을 불러오지 못했습니다(네트워크)')); };
    document.head.appendChild(sc);
  });
  return _tessP;
}
// 한글 OCR은 글자 사이에 빈칸을 끼우는 일이 잦다('클 린 룸') — 한 글자씩 떨어진 한글을 붙인다
const ocrTidy = (t) => String(t || '').replace(/(?<=[가-힣]) (?=[가-힣](?:\s|$))/g, '').replace(/[|_~`]+/g, ' ').replace(/[ \t]{2,}/g, ' ')
  .split('\n').map((x) => x.trim()).filter((x) => x.replace(/[^가-힣A-Za-z0-9]/g, '').length >= 2).join('\n');
// cands: ocrCandidates 결과, onStep(i, n, msg). 여유 있는 기기는 두 줄로 나눠 읽어 시간을 줄인다
async function runSiteOcr(cands, onStep, max = 16) {
  const T = await loadTesseract();
  onStep(0, 0, '한글 인식 모델을 받는 중… (처음 한 번 약 10MB)');
  const out = []; let tried = 0, i = 0; const goal = Math.min(max, cands.length);
  const lane = async () => {
    const worker = await T.createWorker(['kor', 'eng'], 1, { logger: () => {} });
    try {
      while (i < cands.length && tried < max) {
        const c = cands[i++], k = i;
        let src;
        try {
          if (c.pdf) { src = await pdfPageImage(c.url, c.pdf); if (!src) continue; } else {
            const r = await fetch(buildProxyUrl({ service: 'img', url: c.url }), { signal: AbortSignal.timeout(20000) });
            if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) continue;
            const blob = await r.blob(), bm = await createImageBitmap(blob);
            // 아이콘·장식(작은 그림)은 건너뛴다 — 글자가 든 콘텐츠 이미지는 대개 가로 280px 이상
            if (bm.width < 280 || bm.height < 120 || blob.size < 9000) { bm.close(); continue; }
            // 작은 그림은 키우고 아주 큰 그림은 줄여야 한글이 제대로 읽힌다
            const z = bm.width < 1200 ? Math.min(2.5, 1500 / bm.width) : bm.width > 2600 ? 2200 / bm.width : 1;
            src = blob;
            if (z !== 1) { src = document.createElement('canvas'); src.width = bm.width * z; src.height = bm.height * z; const g = src.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, src.width, src.height); g.drawImage(bm, 0, 0, src.width, src.height); }
            bm.close();
          }
        } catch { continue; }
        if (tried >= max) break;
        tried++;
        onStep(tried, goal, `이미지 ${tried}장째 읽는 중 — ${c.file || c.url.split('/').pop()}`);
        try {
          const { data } = await worker.recognize(src);
          const lines = (data.lines || []).filter((l) => (l.confidence || 0) >= 55).map((l) => l.text).join('\n');
          out.push({ k, url: c.url, page: c.page, file: c.file || c.url.split('/').pop(), conf: Math.round(data.confidence || 0), text: ocrTidy(lines || '').slice(0, 4000) });
        } catch { /* 이 이미지만 건너뜀 */ }
      }
    } finally { try { await worker.terminate(); } catch { /* 무시 */ } }
  };
  const two = (navigator.hardwareConcurrency || 2) >= 4 && (navigator.deviceMemory || 4) >= 4;
  const rs = await Promise.allSettled(two ? [lane(), lane()] : [lane()]);
  if (rs.every((r) => r.status === 'rejected')) throw rs[0].reason;
  return out.sort((x, y) => x.k - y.k);
}
// ── 인증서 그림 읽기 ──
// 인증서는 제목·번호·유효기간이 정해진 자리에 있어, 읽은 글자에서 문서 종류와 기한을 뽑아 따로 보여 준다.
// ISO는 글자 인식이 '180 45001'처럼 잘못 읽는 일이 잦아 그 꼴까지 받는다.
const OCR_ISO = /(?:[I1l|][S5][O0]|18[0O]|I80)\s*[-:]?\s*(22716|9001|14001|45001|13485|22000|27001)/g;
const ocrFixIso = (t) => String(t || '').replace(OCR_ISO, 'ISO $1');
const CERT_DOCS = [
  ['CGMP 적합업소 증명서', /우수\s*화장품\s*제조[^\n]{0,20}품질\s*관리\s*기준[^\n]{0,12}(적합|증명)|CGMP[^\n]{0,20}(적합업소|증명서|certificate)/i],
  ['화장품제조업 등록필증', /화장품\s*제조업\s*등록\s*필?증/], ['화장품책임판매업 등록필증', /화장품\s*(책임\s*판매업|제조판매업)\s*등록\s*필?증/], ['의약외품 제조업 신고서', /의약외품\s*제조업\s*(신고|허가)/],
  ['벤처기업확인서', /벤처기업\s*확인서/], ['이노비즈 확인서', /기술\s*혁신형\s*.{0,2}소기업/], ['메인비즈 확인서', /경영\s*혁신형\s*.{0,2}소기업/], ['기업부설연구소 인정서', /기업부설\s*연구소\s*인정/], ['연구개발전담부서 인정서', /연구개발\s*전담\s*부서/],
  ['공장등록증명서', /공장\s*등록\s*(증명|증)/], ['비건 인증서', /vegan[^\n]{0,40}certif|certif[^\n]{0,40}vegan|비건[^\n]{0,10}인증서/i], ['할랄 인증서', /halal[^\n]{0,40}certif|certif[^\n]{0,40}halal|할랄[^\n]{0,10}인증서/i],
  ['상표등록증', /상\s*표\s*등\s*록\s*증|CERTIFICATE OF (?:TRADE|SERVICE) ?MARK/i], ['디자인등록증', /디\s*자\s*인\s*등\s*록\s*증|CERTIFICATE OF DESIGN/i], ['실용신안등록증', /실용신안\s*등록증/], ['특허증', /특\s*허\s*증|CERTIFICATE OF PATENT/i],
];
// 유효기간의 끝 날짜 — 날짜가 하나만 읽혔으면 시작일일 수 있어 만료일로 쓰지 않는다(필코 ISO 45001: 뒤 날짜가 뭉개졌다)
function certEnd(t) {
  const at = t.search(/유효\s*기간|만료|valid|expir/i), re = /(20\d\d)\D{0,4}(1[0-2]|0?[1-9])\D{1,4}(3[01]|[12]\d|0?[1-9])(?![\d|IlO])/g;
  const iso = (m) => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  if (at < 0) { const m = t.match(/(20\d\d)[.\-/](\d\d)[.\-/](\d\d)\s*[~\-–]?\s*(20\d\d)[.\-/](\d\d)[.\-/](\d\d)/); return m && m[4] > m[1] ? `${m[4]}-${m[5]}-${m[6]}` : null; }
  const seg = t.slice(at, at + 140), D = [...seg.matchAll(re)];
  const L = [...new Set(D.map(iso))].sort();
  if (L.length > 1) return L[L.length - 1];
  if (!L.length) return null;
  const rest = seg.slice(D[0].index + D[0][0].length), m = rest.match(/(20\d\d)\D{0,4}(1[0-2]|0?[1-9])(?!\d)/);
  if (m && m[1] > D[0][1]) return `${m[1]}-${m[2].padStart(2, '0')}`;   // 일(日)만 뭉개진 경우 — 달까지만
  return /만료|expir|까지|until/i.test(seg.slice(0, D[0].index + D[0][0].length + 6)) ? L[0] : null;
}
function readCertDocs(imgs) {
  const out = [];
  imgs.forEach((x) => {
    const t = ocrFixIso(x.text || ''), names = CERT_DOCS.filter(([, re]) => re.test(t)).map(([n]) => n).slice(0, 1);
    if (!names.length && /(인증서|인증\s*(번호|유효|범위|기관)|인중|certificate|경영\s*시스템)/i.test(t)) names.push(...[...new Set([...t.matchAll(/ISO (\d{4,5})/g)].map((m) => `ISO ${m[1]} 인증서`))]);
    if (!names.length) return;
    const no = (t.match(/제\s*(\d[\d-]{0,18}\d|\d)\s*호/) || [])[1] || null;
    const until = certEnd(t);
    names.forEach((n) => { if (!out.some((o) => o.n === n && o.u === x.url)) out.push({ n, no, until, u: x.url, conf: x.conf }); });
  });
  return out;
}
// 읽은 글자를 본문과 같은 규칙으로 다시 훑어 심층분석 결과(state.data.tabs)에 「이미지」 근거로 더한다
function mergeOcrIntoDeep(state, imgs) {
  const withText = imgs.filter((x) => x.text && x.text.replace(/\s/g, '').length >= 8);
  const d = state.data || (state.data = { company_name: null });
  const tabs = d.tabs || (d.tabs = {});
  const found = { cert: 0, equip: 0, capa: 0 };
  const whereOf = (re) => { const hit = withText.find((x) => re.test(x.text)); return hit ? hit.file : '이미지'; };
  withText.forEach((x) => { x.text = ocrFixIso(x.text); });
  const all = withText.map((x) => x.text).join('\n');
  const docs = readCertDocs(withText); if (docs.length) d.certDocs = docs;
  const docHas = (label) => docs.find((o) => (/^ISO \d/.test(o.n) ? label.startsWith(o.n.replace(' 인증서', '')) : /^CGMP/.test(o.n) ? /^CGMP/.test(label) : false));
  (tabs.cert || []).forEach((c) => { if (c.level !== 'own' && c.level !== 'conflict' && docHas(c.label)) Object.assign(c, { level: 'own', why: null, page: docHas(c.label).u }); });
  // 인증
  const have = new Set((tabs.cert || []).map((c) => c.label));
  CERT_PATTERNS.forEach((c) => {
    if (have.has(c.label) || !c.re.test(all)) return;
    const ev = pickSentences(all, c.re, { cap: 1 })[0] || null;
    const img = withText.find((x) => c.re.test(x.text));
    (tabs.cert || (tabs.cert = [])).push({ label: c.label, grp: c.grp, evidence: `[이미지 글자 · ${whereOf(c.re)}] ${ev ? ev.slice(0, 100) : ''}`, ocr: true, page: img ? img.url : null, ...(docHas(c.label) ? { level: 'own', why: null } : certOwnership(ev)) });
    found.cert++;
  });
  // 설비·인증 용어
  const mergeTerms = (key, lex) => {
    extractLexicon(all, lex).forEach((g) => {
      const list = tabs[key] || (tabs[key] = []);
      const grp = list.find((x) => x.grp === g.grp) || (list.push({ grp: g.grp, terms: [] }), list[list.length - 1]);
      const low = new Set(grp.terms.map((t) => t.toLowerCase().replace(/\s/g, '')));
      g.terms.forEach((t) => {
        const k = t.toLowerCase().replace(/\s/g, '');
        // 본문에도 있던 용어면 '교차 확인'으로 남기고, 새 용어면 이미지 출처로 더한다
        const hit = withText.find((x) => x.text.toLowerCase().replace(/\s/g, '').includes(k));
        const ts = d.termSrc || (d.termSrc = {}); const a = ts[k] || (ts[k] = []); if (hit && !a.some((x) => x.u === hit.url)) a.push({ kind: 'img', u: hit.url });
        const tp = d.termPages || (d.termPages = {}); if (hit && !tp[k]) tp[k] = hit.url;
        if (!low.has(k)) { grp.terms.push(`${t} (이미지)`); low.add(k); if (key === 'equipTerms') found.equip++; }
      });
    });
  };
  mergeTerms('equipTerms', EQUIP_LEX);
  mergeTerms('certTerms', CERT_LEX);
  // 생산능력 수치
  const capaSeen = new Set((tabs.capa || []).map((c) => `${c.kind}|${c.value}`));
  withText.forEach((x) => extractCapa(x.text).forEach((c) => {
    const k = `${c.kind}|${c.value}`; if (capaSeen.has(k)) return; capaSeen.add(k);
    (tabs.capa || (tabs.capa = [])).push({ ...c, context: `[이미지 · ${x.file}] ${c.context}`, ocr: true, page: x.url });
    found.capa++;
  }));
  const own = (tabs.cert || []).filter((c) => c.level === 'own').map((c) => c.label); if (own.length) d.quality_certifications = own;
  state.ocr = { at: Date.now(), docs: docs.length, tried: imgs.length, read: withText.length, found,
    imgs: imgs.map((x) => ({ url: x.url, page: x.page, file: x.file, conf: x.conf, text: (x.text || '').slice(0, 1200) })) };
  if (state.err && (found.cert || found.equip || found.capa)) state.err = null;
  return state;
}
function ocrBlockHtml(state) {
  const c = state.ocrCands || [];
  const O = state.ocr;
  if (state.ocrBusy) return `<div class="sd-ocr busy"><b>이미지 글자 읽기</b><span class="sd-ocr-msg">${esc(state.ocrBusy)}</span><i class="sd-ocr-bar"><i style="width:${state.ocrPct || 4}%"></i></i></div>`;
  if (O) {
    const f = O.found || {};
    const sum = [O.docs ? `인증서 ${O.docs}` : '', f.cert ? `인증 ${f.cert}` : '', f.equip ? `설비 용어 ${f.equip}` : '', f.capa ? `생산능력 수치 ${f.capa}` : ''].filter(Boolean).join(' · ');
    return `<div class="sd-ocr done"><b>이미지 글자 읽기</b><span>${O.tried}장 읽음 · 글자 있는 이미지 ${O.read}장${sum ? ` → 새로 찾은 것: <em>${esc(sum)}</em>` : ' → 새로 더할 내용 없음'}</span>`
      + (O.imgs.some((x) => x.text) ? `<details class="sd-ocr-raw"><summary>읽은 원문 보기</summary>${O.imgs.filter((x) => x.text).map((x) => `<div class="sd-ocr-it"><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.file)}</a><small>인식 신뢰도 ${x.conf}%</small><pre>${esc(x.text)}</pre></div>`).join('')}</details>` : '')
      + '<small class="sd-mini">글자 인식은 그림 품질에 따라 틀릴 수 있습니다 — 「이미지」 표시가 붙은 항목은 원본 그림으로 확인하세요.</small></div>';
  }
  if (!c.length) return '';
  return `<div class="sd-ocr"><b>이미지 글자 읽기</b><span>홈페이지 이미지 ${c.length}장 중 설비·인증·소개 그림을 골라 글자를 읽습니다 (최대 16장 · 30초~1분)</span>`
    + '<button type="button" class="nb-btn sm dark sd-ocr-run">이미지 글자 읽기</button>'
    + (state.ocrErr ? `<small class="sd-ocr-err">${esc(state.ocrErr)}</small>` : '') + '</div>';
}

// 설비 추정 — {label, confidence, basis, evidence}
function inferEquipment(html, text) {
  const assets = imageAssets(html || '');
  const T = String(text || '');
  const results = [];
  for (const t of EQUIP_TYPES) {
    const inText = t.text.test(T);
    const hits = assets.filter((a) => t.asset.test(`${a.file} ${a.alt}`)).slice(0, 3);
    if (!inText && !hits.length) continue;
    // 본문에도 있고 사진 단서도 있으면 확실, 하나만 있으면 추정
    const confidence = inText && hits.length ? 'high' : (inText ? 'mid' : 'low');
    const ev = [];
    if (inText) { const s = pickSentences(T, t.text, { cap: 1 }); if (s.length) ev.push(`본문: ${s[0].slice(0, 70)}`); else ev.push('본문에 관련 문구 있음'); }
    hits.forEach((h) => ev.push(`이미지: ${(h.alt || h.file).slice(0, 50)}`));
    results.push({ label: t.label, confidence, basis: inText && hits.length ? '본문+이미지' : (inText ? '본문' : '이미지 파일명/alt'), evidence: ev.slice(0, 3) });
  }
  // 가마 제조사 — 설비 문맥 주변에서만 인정(회사명 오탐 방지)
  const vendorHits = [];
  for (const v of EQUIP_VENDORS) {
    const near = new RegExp(`${v.re.source}[^\\n]{0,30}(가마|탱크|유화|믹서|설비|기계)|(가마|탱크|유화|믹서|설비|기계)[^\\n]{0,30}${v.re.source}`, 'i');
    const inText = near.test(T);
    const inAsset = assets.some((a) => v.re.test(`${a.file} ${a.alt}`));
    if (inText || inAsset) vendorHits.push({ name: v.name, where: inText ? '본문' : '이미지' });
  }
  // 용량 표기(3톤 가마, 500L 등) — 설비 규모 추정 근거
  const capHits = [];
  const capRe = /(\d[\d,.]*)\s*(톤|t\b|ton|L\b|리터|kg)\s*(?:짜리|규모|용량)?\s*(가마|탱크|유화|믹서|제조)?/gi;
  let cm; const seenCap = new Set();
  while ((cm = capRe.exec(T)) && capHits.length < 5) {
    const whole = cm[0].trim();
    if (!cm[3] && !/톤|ton|L|리터/i.test(cm[2])) continue;
    if (seenCap.has(whole)) continue; seenCap.add(whole);
    capHits.push(whole);
  }
  return { items: results, vendors: vendorHits, capacities: capHits, imageCount: assets.length };
}

async function siteDeepHeuristic(name, hpUrl, seeds) {
  let baseUrl = hpUrl;
  const seedList = [...(seeds || [])];
  if (!baseUrl) { // 홈페이지 미확보 시 검색으로 확보 — 확인된 곳이 없으면 읽지 않는다
    const hp = await findHomepage(name, {}).catch(() => null);
    const pickC = (hp && hp.proposed) || null;
    baseUrl = pickC ? pickC.url : null;
    // 검색결과가 가리킨 실제 내용 페이지를 씨앗으로 함께 넘김
    if (pickC && pickC.origLink) seedList.push(pickC.origLink);
  }
  if (!baseUrl) return { data: null, source: 'heuristic', reason: '홈페이지 미확보 — 아래에 주소를 직접 입력하면 분석합니다' };
  const g = await gatherSiteText(baseUrl, name, seedList);
  if (!g || (!g.text && !(g.ocrCands || []).length)) return { data: null, source: 'heuristic', reason: '페이지를 열 수 없음(주소 오류·접속 차단) — 다른 주소로 다시 시도해 보세요', base: baseUrl };
  const T = g.text;
  const arrOrNull = (a) => (a && a.length ? a : null);
  const business_type = arrOrNull(['OEM', 'ODM', 'OGM', 'OBM'].filter((k) => new RegExp(`\\b${k}\\b`, 'i').test(T)));
  // 인증은 '보유'로 판정된 것만 사실 필드에 넣는다. 언급뿐인 것은 아래 탭에 별도 표시한다.
  const certAll = CERT_PATTERNS.filter((c) => c.re.test(T)).map((c) => {
    const ev = pickSentences(T, c.re, { cap: 1 })[0] || null;
    if (ev && /^[A-Za-z][\w -]{0,20}$/.test(ev) && !/\s/.test(ev)) return { label: c.label, grp: c.grp, evidence: `그림 파일명 「${ev}」`, level: 'mention', why: '그림 이름에서만 확인' };
    return { label: c.label, grp: c.grp, evidence: ev ? ev.slice(0, 110) : null, ...certOwnership(ev) };
  });
  const quality_certifications = arrOrNull(certAll.filter((c) => c.level === 'own').map((c) => c.label));
  const product_categories = arrOrNull(PROD_CATS.filter(([, re]) => re.test(T)).map(([l]) => l));
  const export_markets = arrOrNull(EXPORT_MKTS.filter((c) => new RegExp(`수출[^\\n]{0,40}${c}|${c}[^\\n]{0,10}수출|${c}\\s*(진출|법인|현지)`, 'i').test(T) || (/(수출|해외|글로벌|export)/i.test(T) && new RegExp(`\\b${c}\\b`).test(T))));
  // 집계·채용 사이트 문구가 섞여 들어오면 사실이 아닌 문장이 필드에 박히므로 걸러낸다
  const JUNK = /(공장찾기|위세브|기업정보|기업분석|신용등급|매출액순위|채용|구인|연봉|복리후생|근무환경|자동등록방지|보안절차|전화번호정보없음|정보없음|무단수집)/;
  const clean = (arr) => (arr || []).filter((s) => !JUNK.test(s));
  // 문장을 통째로 담으면 보도자료 서술이 설비·생산품으로 둔갑한다(유스케어팜: '가교 히아루론산
  // 제조 기술을 화장품에 적용한…' 문장이 설비로 잡혔다). 실제 설비어가 든 문장만 남긴다.
  const hasEquipTerm = (str) => EQUIP_LEX.some((l) => new RegExp(l.re.source, 'i').test(str));
  const equipment = arrOrNull(clean(pickSentences(T, EQUIP_RE, { cap: 10 })).filter(hasEquipTerm).slice(0, 6));
  const production_items = arrOrNull(clean(pickSentences(T, /(출시|납품|수상|대표\s*제품|주요\s*제품|베스트셀러|히트\s*상품|개발\s*완료|런칭)/i, { cap: 8 }))
    // 제품명·제형이 실제로 들어간 문장만 — 홍보 서술은 제외
    .filter((x) => PROD_CATS.some(([, re]) => re.test(x)) || /(브랜드|제품|라인업|시리즈)/.test(x)).slice(0, 4));
  const production_sites = arrOrNull(clean(pickSentences(T, /(제\s*\d\s*공장|본사\s*공장|생산\s*(공장|사업장|시설)|제조소).{0,60}(시|군|구|도)\b|(경기|서울|인천|부산|대구|대전|울산|세종|충청|충북|충남|전라|전북|전남|경상|경북|경남|강원|제주)[^\n]{0,40}(공장|제조소|생산\s*(시설|기지|사업장))/, { cap: 3 })));
  const rnd = /(기업부설연구소|부설\s*연구소|R\s*&?\s*D\s*(센터|연구소)|연구개발\s*(센터|본부)|기술연구원)/i.test(T);
  const rnd_centers = rnd ? ['기업부설연구소·R&D 조직 언급(홈페이지 게재)'] : null;
  const capa = extractCapaSnippets(T);
  const notable = arrOrNull([...(capa || []), ...pickSentences(T, /(글로벌\s*브랜드|유명\s*브랜드|대기업\s*납품|OEM\s*파트너|특허\s*\d|수출\s*\d)/i, { cap: 2 })].slice(0, 5));
  // 주소는 도로명+번지에서 끊는다(뒤에 붙는 설명문이 딸려오는 문제 방지: "…59입니다. 화장품제조업")
  //  "남동동로138번길 59" 처럼 번길이 낀 도로명도 끝까지 잡되, 그 뒤 설명문("…입니다. 화장품제조업")은 버린다
  const addrM = T.match(/((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)[^\n,]{2,40}?(?:로|길)\s?\d+(?:번길\s?\d+)?(?:-\d+)?)/);
  const phoneM = T.match(/(0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4})/);
  // 키워드는 홈페이지 본문 우선, 본문이 빈약할 때만 검색 스니펫으로 보완(출처를 구분해 표기)
  const kwSource = T.replace(/\s/g, '').length >= 300 ? T : `${T}\n${g.webText || ''}`;
  const keywords = extractKeywords(kwSource);
  // 설비 추정 — 이미지 파일명/alt + 본문 문구를 설비 지식베이스와 대조(OCR 대체)
  const inf = inferEquipment(g.html, T);
  const equipment_inferred = (inf.items.length || inf.vendors.length || inf.capacities.length)
    ? { items: inf.items, vendors: inf.vendors, capacities: inf.capacities, imageCount: inf.imageCount }
    : null;

  // ── 탭 데이터 ── 인증 / 설비 / 생산CAPA / 기타
  const assets = imageAssets(g.html || '');
  // ① 인증 — 그룹별로 묶고 근거 문장을 함께
  const certDetail = certAll;
  // ② 설비 — 충전/제조/포장/부대. 본문·이미지 단서를 각각 확인해 신뢰도 부여
  const fillEquip = FILL_EQUIP.map((e) => {
    const inTextHit = e.text.test(T);
    const hits = assets.filter((a) => e.asset.test(`${a.file} ${a.alt}`)).slice(0, 2);
    if (!inTextHit && !hits.length) return null;
    const ev = [];
    if (inTextHit) { const s = pickSentences(T, e.text, { cap: 1 }); ev.push(s[0] ? `본문: ${s[0].slice(0, 70)}` : '본문 언급'); }
    hits.forEach((h) => ev.push(`이미지: ${(h.alt || h.file).slice(0, 45)}`));
    return {
      label: e.label, grp: e.grp,
      confidence: inTextHit && hits.length ? 'high' : (inTextHit ? 'mid' : 'low'),
      basis: inTextHit && hits.length ? '본문+이미지' : (inTextHit ? '본문' : '이미지'),
      evidence: ev.slice(0, 3),
    };
  }).filter(Boolean);
  // ③ 생산 CAPA — 수치 표현을 종류별로
  const capaItems = extractCapa(T);
  // ④ 사이트에 실제 표기된 설비·인증 용어를 그대로 회수(카테고리 라벨보다 구체적)
  const equipTerms = extractLexicon(T, EQUIP_LEX);
  const certTerms = extractLexicon(T, CERT_LEX);
  // ⑤ 용어·인증·수치가 어느 페이지(또는 PDF)에서 나왔는지 — 화면의 출처 표시와 교차 확인에 쓴다
  const termSrc = {};
  const kOf = (t) => String(t).toLowerCase().replace(/\s/g, '');
  const note = (key, kind, u) => { const a = termSrc[key] || (termSrc[key] = []); if (!a.some((x) => x.kind === kind && x.u === u)) a.push({ kind, u }); };
  (g.pageTexts || []).forEach((pg) => {
    [...extractLexicon(pg.t, EQUIP_LEX), ...extractLexicon(pg.t, CERT_LEX)].forEach((grp) => grp.terms.forEach((t) => note(kOf(t), pg.kind, pg.u)));
    CERT_PATTERNS.forEach((c) => { if (c.re.test(pg.t)) note(kOf(c.label), pg.kind, pg.u); });
  });
  const pageHas = (needle) => { const n = String(needle || '').replace(/\s+/g, ' ').slice(0, 40); if (!n) return null; const pg = (g.pageTexts || []).find((x) => x.t.replace(/\s+/g, ' ').includes(n)); return pg ? pg.u : null; };
  certDetail.forEach((c) => { c.page = (termSrc[kOf(c.label)] || [])[0] ? termSrc[kOf(c.label)][0].u : pageHas(c.evidence); });
  capaItems.forEach((c) => { c.page = pageHas(c.value) || pageHas(c.context); });
  const termPages = {};
  Object.entries(termSrc).forEach(([k, a]) => { termPages[k] = a[0].u; });
  const tabs = {
    cert: certDetail.length ? certDetail : null,
    certTerms: certTerms.length ? certTerms : null,
    equip: fillEquip.length ? fillEquip : null,
    equipTerms: equipTerms.length ? equipTerms : null,
    capa: capaItems.length ? capaItems : null,
  };
  const data = {
    company_name: name || null, business_type, product_categories, production_items,
    quality_certifications, production_sites, equipment, rnd_centers, export_markets,
    hq_address: addrM ? addrM[1].trim() : null, phone: phoneM ? phoneM[1] : null, notable,
    keywords: keywords.length ? keywords : null, equipment_inferred, tabs, termSrc, termPages, founded: foundFromPages(g.pageTexts, name),
  };
  const any = Object.entries(data).some(([k, v]) => k !== 'company_name' && v != null && (!Array.isArray(v) || v.length));
  return {
    data: any ? data : null, source: 'heuristic', pages: g.pages, base: baseUrl, ocrCands: g.ocrCands || [],
    harvest: { webFallback: !!g.webFallback, thin: !!g.thin, chars: g.text.length, siteType: g.siteType, via: g.via, pdfFound: g.pdfFound, pdfMiss: g.pdfMiss || [],
      pdfs: (g.pageTexts || []).filter((x) => x.kind === 'pdf').map((x) => ({ u: x.u, name: x.name })) },
    reason: any ? null : '페이지에서 의미 있는 텍스트를 찾지 못했습니다(이미지 전용 사이트 가능)',
  };
}
// LLM 비값 위에 휴리스틱으로 공백 채우기(둘 다 있으면 병합)
function mergeDeep(primary, secondary) {
  if (!primary) return secondary;
  if (!secondary) return primary;
  const out = { ...secondary };
  for (const [k, v] of Object.entries(primary)) {
    const empty = v == null || (Array.isArray(v) && !v.length) || v === '';
    if (!empty) out[k] = v;
  }
  return out;
}

// ── 도메인 ↔ 상호 유사도 (로마자 표기 흔들림 흡수) ──
// 국내 화장품사 도메인은 상호의 로마자 축약형인 경우가 많다(바이오코스텍 → biocostec).
// 엄격한 로마자 변환으로는 매칭이 안 되므로(baio≠bio, koseu≠cos) '자음 골격'으로 비교한다.
const HAN_CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const HAN_JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const HAN_JONG = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
function hangulToLatin(s) {
  let out = '';
  for (const ch of String(s || '')) {
    const c = ch.charCodeAt(0) - 0xac00;
    // 모음 자리에 'a'를 박아 넣던 것을 실제 모음으로 옮긴다. 옛 방식은 '아이큐어'처럼
    // 초성이 전부 ㅇ(무음)인 상호를 골격 한 글자로 뭉개 버려 비교 자체가 불가능했다.
    if (c >= 0 && c < 11172) out += HAN_CHO[Math.floor(c / 588)] + HAN_JUNG[Math.floor((c % 588) / 28)] + HAN_JONG[c % 28];
    else out += ch;
  }
  return out.toLowerCase();
}
// ── 자음 골격 ──
// 한글 표기와 회사가 고른 영문 표기는 같은 소리를 다르게 적는다. 한 갈래로 모을 수 없는
// 대응은 갈래를 나눠 전부 만들어 두고, 어느 하나라도 맞으면 같은 이름으로 본다.
//   ㅅ ↔ c(셀랩=cellab) · th(제니스=zenith)   ㄹ ↔ r/l(초성r·종성l이지만 같은 소리)
//   받침은 소리가 중화된다(랩→p인데 영문은 lab) → b/d/g와 p/t/k를 같은 것으로 본다
function skeletonForms(s) {
  const base = String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const forms = new Set();
  for (const th of ['t', 's']) {
    for (const c of ['k', 's']) {
      const v = base
        .replace(/ph|f/g, 'p').replace(/th/g, th).replace(/ch/g, 'c')
        .replace(/x/g, 'ks').replace(/q/g, 'k').replace(/c/g, c).replace(/z/g, 'j')
        .replace(/b/g, 'p').replace(/d/g, 't').replace(/g/g, 'k')
        .replace(/[aeiouwy]/g, '')
        .replace(/r/g, 'l')
        .replace(/(.)\1+/g, '$1');
      if (v.length >= 2) forms.add(v);
    }
  }
  return forms;
}
// 두 골격의 최장 공통 연속부분 길이
function lcsLen(a, b) {
  let best = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      let k = 0;
      while (i + k < a.length && j + k < b.length && a[i + k] === b[j + k]) k++;
      if (k > best) best = k;
    }
  }
  return best;
}
// '코스메틱'처럼 업계가 다 쓰는 말은 떼고 견준다 — 윈즈'코스메틱'과 '코스모닝'(업계 신문)이 앞 글자만으로 닮은 도메인이 됐다
const DOM_KO = /코스메틱스?|코스메딕|화장품|코리아|인터내셔널|바이오|뷰티|컴퍼니|그룹/g, DOM_EN = /cosmetics?|korea|international|beauty|bio|company|group/g;
function domainAffinity(korName, host) {
  const dom = String(host || '').toLowerCase().replace(/^www\./, '').split('.')[0], name = stripCorp(korName).replace(/\s/g, '');
  const domCore = dom.replace(DOM_EN, ''), full = (a, b) => [...a].some((x) => [...b].some((y) => Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))));
  if (domCore.replace(/[^a-z]/g, '').length >= 2 && full(skeletonForms(hangulToLatin(name)), skeletonForms(dom))) return true;
  const A = skeletonForms(hangulToLatin(name.replace(DOM_KO, '')).replace(DOM_EN, ''));
  const B = skeletonForms(domCore);
  for (const a of A) {
    for (const b of B) {
      if (a.length < 3 || b.length < 3) continue;
      if (a.includes(b) || b.includes(a)) return true;
      // 상호 일부만 딴 도메인(한국콜마 → kolmar)도 인정: 공통부분 3자 이상 + 짧은 쪽의 7할 이상
      const n = lcsLen(a, b);
      if (n >= 3 && n >= Math.min(a.length, b.length) * 0.7) return true;
    }
  }
  return false;
}

// ── 대표번호 · 대표메일 ──
// 확정된 홈페이지 본문과 채용사이트(기업정보·공고)에서 읽는다. 채용사이트 고객센터(15xx 등)와
// 사이트 자체 메일(help@saramin…)은 회사 연락처가 아니라서 버린다. 팩스는 '전화/TEL' 표시가 없어 걸리지 않는다.
const CONTACT_TEL_RE = /(?:대표\s*(?:전화|번호)|전화\s*(?:번호)?|연락처|TEL|Tel|T\s*[.:)]|☎|📞)\s*[:.)]?\s*(0\d{1,2}[-.)\s]?\d{3,4}[-.\s]?\d{4})(?!\d)/;
const CONTACT_MAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const CONTACT_MAIL_JUNK = /(saramin|jobkorea|incruit|catch\.co|albamon|work\.go|worknet|jobplanet|wanted|peoplenjob|superookie|example\.|sentry|wixpress|imweb\.me$|cafe24\.com$|godo\.co|domain\.|yourmail|email\.com$|\.(png|jpe?g|gif|webp|svg)$|noreply|no-reply|webmaster@)/i;
function fmtTel(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (!/^0/.test(d) || d.length < 9 || d.length > 11) return null;
  if (d.startsWith('02')) return d.length === 9 ? `02-${d.slice(2, 5)}-${d.slice(5)}` : `02-${d.slice(2, 6)}-${d.slice(6)}`;
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}
function extContacts(text, html) {
  const T = String(text || '').replace(/\s+/g, ' ');
  const H = String(html || '');
  const telLink = H.match(/href=["']tel:([0-9+\-\s().]{8,20})["']/i);
  let tel = telLink ? fmtTel(telLink[1].replace(/^\+?82/, '0')) : null;
  if (!tel) { const m = T.match(CONTACT_TEL_RE); if (m) tel = fmtTel(m[1]); }
  const mailLink = H.match(/href=["']mailto:([^"'?\s]+)/i);
  const mails = [...(mailLink ? [decodeURIComponent(mailLink[1])] : []), ...(T.match(CONTACT_MAIL_RE) || [])]
    .map((e) => e.replace(/[.,;:]+$/, '').toLowerCase()).filter((e) => !CONTACT_MAIL_JUNK.test(e));
  return { tel, email: mails[0] || null };
}

// ── 채용사이트 연락처 중 이 업체 것만 ──
// 공고에는 채용 대행사·담당자 개인의 메일과 휴대폰이 적힌다(한국콜마 공고의 다른 회사 메일과 010 번호).
// 회사 도메인(홈페이지와 같은 이름이거나 상호를 딴 주소) 메일만 회사 것으로 보고, 전화는 그 메일이 함께 적힌
// 공고의 유선번호만 홈페이지 찾기의 단서로 쓴다. 화면의 대표번호로는 쓰지 않는다(contactOf).
const FREE_MAIL_RE = /^(gmail|naver|daum|hanmail|kakao|nate|hotmail|outlook|live|yahoo|icloud|korea|paran|empas|dreamwiz|lycos|chol|hanafos)\.(com|net|co\.kr)$/;
const hostLabel = (h) => { const p = String(h || '').toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#:].*$/, '').split('.').filter(Boolean); if (p.length < 2) return ''; const n = p.length > 2 && /^(co|or|ne|go|re|pe|ac)$/.test(p[p.length - 2]) ? 3 : 2; return p[p.length - n] || ''; };
function ownHireContacts(contacts, name, hosts) {
  const tels = (contacts && contacts.tels) || [], emails = (contacts && contacts.emails) || [];
  const mine = new Set((hosts || []).map(hostLabel).filter(Boolean));
  const own = (v) => { const d = String(v || '').split('@')[1] || ''; return !!d && !FREE_MAIL_RE.test(d) && (mine.has(hostLabel(d)) || domainAffinity(name, `${hostLabel(d)}.com`)); };
  // 회사 도메인이라도 담당자 개인 메일은 대표 연락처가 아니다 — 부서·대표 계정만
  const role = (v) => { const l = String(v || '').split('@')[0].toLowerCase(), d = hostLabel(String(v || '').split('@')[1] || ''); return l === d || /^(info|contact|hr|hrd|hrm|recruit|recruiting|career|job|jobs|insa|admin|sales|webmaster|help|cs|master|office|support|biz|marketing|mail|company|center|ask|qna)\d{0,3}$/.test(l); };
  const good = emails.filter((x) => own(x.v) && role(x.v)), ok = new Set(good.map((x) => x.link));
  return { emails: good, tels: tels.filter((x) => ok.has(x.link) && !/^01/.test(x.v)) };
}

// ── 업체 소재 시·군 ──
// 본점 주소 하나만 보던 탓에, 금융위에 없는 업체(개인·소규모 법인)나 본점과 공장이 다른 업체는
// '양주시 미스킨' 같은 지역+상호 검색을 아예 하지 않았다. 공장등록·식약처·의약품안전나라·
// 국민연금·채용공고 근무지 주소를 모두 받아 시·군(광역시는 구)을 뽑는다.
function addrRegions(addrs) {
  const out = [];
  (addrs || []).forEach((a) => {
    const s = String(a || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return;
    const p = nbAddrParts(s);
    let sgg = p.sgg || (s.match(/(?:^|\s)([가-힣]{1,5}(?:시|군))(?=\s|$)/) || [])[1] || '';
    if (/(특별시|광역시|특별자치시|특별자치도)$/.test(sgg)) sgg = '';
    if (!sgg && p.sido === '세종') sgg = '세종시';
    if (sgg && !out.includes(sgg)) out.push(sgg);
  });
  return out;
}
// '양주시' → '양주'. 기사·웹문서는 '양주 소재', '양주의' 식으로 시·군을 떼고 쓰는 일이 많다.
const regionShort = (r) => (String(r || '').length >= 3 ? String(r).replace(/(시|군)$/, '') : String(r || ''));

// ── 상호가 '그 회사 이름으로' 나왔는가 ──
// '미스킨'은 '코미스킨'·'아이미스킨랩'·'픽미스킨'에도 들어 있다. 글자가 포함됐는지만 보면 남의 회사
// 기사가 그대로 섞인다. 앞 글자가 한글이면(코|미스킨) 다른 상호의 일부로, 뒤에 조사·회사 표지가
// 아닌 한글이 붙으면(미스킨|랩) 역시 다른 상호로 본다.
const NAME_TAIL_OK = /^(?:은|는|이|가|을|를|의|에|와|과|도|만|로|으로|에서|에게|측|이다|입니다|대표|회장|사장|공장|본사|화장품|코스메틱|주식회사|㈜|\(주\))/;
function nameHits(text, nm) {
  const key = stripCorp(nm).replace(/\s/g, '');
  if (key.length < 2) return { exact: 0, similar: [] };
  const T = String(text || '').replace(/<\/?b>/g, '');
  // 상호 글자 사이 공백 허용('미 스킨'은 드물지만 '한국 콜마'는 흔하다)
  const re = new RegExp(key.split('').map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s?'), 'g');
  let exact = 0; const similar = new Set();
  for (const m of T.matchAll(re)) {
    const before = T.slice(Math.max(0, m.index - 6), m.index);
    const after = T.slice(m.index + m[0].length, m.index + m[0].length + 6);
    const headCorp = /(\(주\)|㈜|주식회사)\s?$/.test(before);
    const prevHan = /[가-힣A-Za-z0-9]$/.test(before) && !headCorp;
    const nextHan = /^[가-힣A-Za-z0-9]/.test(after) && !NAME_TAIL_OK.test(after);
    if (prevHan || nextHan) {
      const w = ((before.match(/[가-힣A-Za-z0-9]*$/) || [''])[0] + m[0] + (after.match(/^[가-힣A-Za-z0-9]*/) || [''])[0]).slice(0, 14);
      similar.add(w);
    } else exact++;
  }
  return { exact, similar: [...similar] };
}
// ── 뉴스·웹문서가 이 업체 이야기인가 ──
// ctx: { name, regions[], rep, bzno, hosts[], tels[] }
// 상호가 정확히 나오고(다른 상호의 일부가 아니고) 업체를 가리키는 근거(지역·대표자·사업자번호·
// 홈페이지·전화)가 하나라도 있으면 '관련'. 상호만 있으면 화장품 문맥이 있을 때 '관련 가능',
// 상호가 다른 회사 이름의 일부로만 나오거나 아예 없으면 '무관'으로 거른다.
function relevanceOf(text, ctx) {
  const T = String(text || '').replace(/<\/?b>/g, '');
  const flat = T.replace(/\s/g, '');
  const h = nameHits(T, ctx.name);
  if (!h.exact) {
    return { level: 'off', why: h.similar.length ? `다른 상호(${h.similar.slice(0, 2).join('·')})` : '업체명 없음' };
  }
  const ev = [];
  const regions = ctx.regions || [];
  const rHit = regions.find((r) => flat.includes(r) || flat.includes(regionShort(r)));
  if (rHit) ev.push(`소재지(${regionShort(rHit)})`);
  const rep = String(ctx.rep || '').replace(/\s/g, '');
  if (rep.length >= 2 && flat.includes(rep)) ev.push('대표자');
  const bz = String(ctx.bzno || '').replace(/\D/g, '');
  if (bz.length === 10 && flat.replace(/-/g, '').includes(bz)) ev.push('사업자번호');
  if ((ctx.hosts || []).some((x) => x && T.toLowerCase().includes(x))) ev.push('홈페이지');
  if ((ctx.tels || []).some((x) => x && T.replace(/\D/g, '').includes(x))) ev.push('전화');
  const cos = /화장품|코스메틱|cosmetic|OEM|ODM|제조|스킨케어|기초화장|색조|뷰티/i.test(T);
  // 다른 상호가 같은 글에 함께 나오면(코미스킨·미스킨 나란히) 근거가 있어도 한 번 더 본다
  const mixed = h.similar.length ? ` · 비슷한 상호 ${h.similar.slice(0, 2).join('·')} 함께 언급` : '';
  if (ev.length) return { level: 'rel', why: ev.join('·') + mixed, ev };
  if (cos) {
    // 네 글자 이상 상호는 화장품 문맥만으로도 같은 회사일 공산이 크다. 짧은 상호(미스킨)는 아니다.
    const longName = stripCorp(ctx.name).replace(/\s/g, '').length >= 4;
    return longName ? { level: 'rel', why: `상호·화장품 문맥${mixed}`, ev: ['상호'] }
      : { level: 'maybe', why: `상호·화장품 문맥만(지역·대표자 미확인)${mixed}` };
  }
  return { level: 'off', why: '화장품·업체 근거 없음(동명 다른 뜻일 수 있음)' };
}
// 리포트에서 관련성 판정 맥락을 만든다(뉴스·웹 언급과 홈페이지 추적이 같이 쓴다)
function relCtxOf(name, o) {
  const tels = (o.tels || []).map((t) => String(t || '').replace(/\D/g, '')).filter((t) => t.length >= 9);
  const hosts = (o.hosts || []).map((x) => { try { return new URL(/^https?:/i.test(x) ? x : `https://${x}`).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } }).filter(Boolean);
  return { name, regions: addrRegions(o.addrs), rep: o.rep || '', bzno: o.bzno || '', hosts, tels };
}

// '공장/제조소 소재지' 값 → 주소 목록. 제조소가 여럿이면 '제조소 1 · 주소' 줄이 이어진다.
const siteLines = (v) => String(v || '').split(/\n|\s+\/\s+/).map((x) => x.replace(/^제조소\s*\d+\s*·\s*/, '').trim()).filter(Boolean);
const firstSite = (v) => siteLines(v)[0] || '';
// 리포트가 아는 업체 주소 전부 — 본점·공장/제조소·연금 사업장·선정 공장·의약품안전나라 제조소·채용 근무지
function reportAddrs(report) {
  const b = (report && report.basic) || [];
  const m = (report && report.meta) || {};
  const v = (k) => { const f = b.find((x) => x.key === k); return f && f.value ? String(f.value) : ''; };
  return [...new Set([v('본점주소'), ...siteLines(v('공장/제조소 소재지')), v('사업장 주소 (연금기준)'),
    m.visit_addr, m.site && m.site.addr, ...((m.mfds_sites || []).map((x) => x && x.addr)),
    ...(((report && report.hiring && report.hiring.workAddrs) || []))]
    .map((a) => String(a || '').trim()).filter(Boolean))];
}

// ── 이 업체의 홈페이지라고 말할 수 있는가 ──
// 점수 합이 아니라 '무엇이 맞았는가'로 정한다. 사업자번호가 있거나, 상호가 본문에 있으면서 대표자·주소·전화·등록 출처·
// 도메인·사이트 이름 가운데 하나가 더 맞아야 한다. 상호만 나온 곳(기사·명단·집계)은 홈페이지로 쓰지 않는다.
const HP_REG = ['지역등록', '공장등록부', '채용사이트'];
function hpSure(c, name) {
  if (!c) return false; if (c.user) return true;
  if (c.kind || hpSkipReason(c.host || domainOf(c.url))) return false;
  const M = new Set(c.matches || []), any = (...k) => k.some((x) => M.has(x)), dom = M.has('도메인') && (!name || domainAffinity(name, c.host || domainOf(c.url)));
  return any('사업자번호') || (any('상호') && (dom || any('대표자', '주소', '대표번호', '사이트 이름', ...HP_REG)))
    || (any('대표번호') && (dom || any(...HP_REG))) || (any('대표자') && any('주소'));
}
// 확정은 못 해도 사람이 골라 볼 만한 후보 — 이름이나 등록 출처가 실제로 맞은 곳만
const hpMaybe = (c, name) => !!c && !c.kind && !hpSkipReason(c.host || domainOf(c.url))
  && ((c.matches || []).some((k) => ['상호', '사이트 이름', '대표번호', '사업자번호', ...HP_REG].includes(k)) || ((c.matches || []).includes('도메인') && domainAffinity(name || '', c.host || domainOf(c.url))));
// 신문·기업정보 집계 사이트 — 도메인 목록에 없어도 본문의 표시로 알아본다
function hpKindOf(text, c, bz) {
  const n = (L) => L.filter((re) => re.test(text)).length;
  if (n([/인터넷\s*신문/, /발행인/, /편집인/, /기사\s*제보/, /신문사업|정기간행물/, /청소년\s*보호\s*책임자/]) >= 2) return '언론';
  if (n([/사업자(등록)?번호\s*(조회|검색)/, /기업\s*정보\s*(조회|검색|서비스)/, /기업\s*신용/, /(업체|기업)\s*검색/, /재무\s*정보\s*(조회|제공)/]) >= 2) return '사업자정보집계';
  const link = String((c && c.origLink) || '');
  if (bz && link.replace(/\D/g, '').includes(bz) || /기업정보|기업신용|신용분석|사업자번호/.test((c && c.title) || '')) return '사업자정보집계';
  return null;
}
// 저장된 옛 리포트까지 같은 기준으로 다시 본다. 확인되지 않은 사이트를 읽은 결과(설비·인증·연혁)는 통째로 버린다
function hpGuard(report) {
  const h = report._homepage, nm = (report.meta || {}).vendor_name || '', S = report._siteDeep;
  if (h && h.proposed && !hpSure(h.proposed, nm)) { h.proposed = null; h.reason = '확인된 홈페이지가 없습니다'; }
  if (h && !h.proposed && /근접한 후보|유력한 후보/.test(h.reason || '')) h.reason = '확인된 홈페이지가 없습니다';
  if (h && h.auto && !hpSure(h.auto, nm)) h.auto = null;
  const p = h && h.proposed;
  if (S && !S.loading && h !== undefined && !(h && h.wait) && S.base && !(p && domainOf(p.url) === domainOf(S.base))) delete report._siteDeep;
}

async function findHomepage(nm, corp, hpHints) {
  if (!getProxy()) return null;
  // 본점 주소만 보던 것을 확장 — 공장·제조소·연금·채용 근무지 주소를 모두 지역 단서로 쓴다
  const allAddrs = [corp && corp.addr, ...((corp && corp.addrs) || [])].filter(Boolean);
  const regions = addrRegions(allAddrs);
  const knownTels = ((corp && corp.tels) || []).map((t) => String(t || '').replace(/\D/g, '')).filter((t) => t.length >= 9);
  // 공장등록부에 홈페이지가 있으면 그게 공식 확정 — 웹검색보다 신뢰
  // 공장등록부에 적힌 주소는 유력한 후보지만 그대로 확정하면 안 된다. 신고 당시 주소라
  //   도메인이 팔려 엉뚱한 사이트가 되어 있거나, 그룹사 대표 사이트가 적혀 있기도 한다.
  //   실제로 '일치 여부' 칸이 비어 있던 건 이 경로가 대조를 통째로 건너뛰었기 때문이다.
  //   후보 목록의 맨 앞에 넣어 다른 후보와 똑같이 페이지를 열어 대조한다.
  const fctHp = corp && corp.factoryHomepage ? String(corp.factoryHomepage).trim() : '';
  const seen = new Set(); const cands = [];
  const skipped = {};                       // 어떤 유형이 몇 건 걸러졌는지 — 못 찾은 이유 설명용
  const addCand = (link, title, via) => {
    let host;
    try { host = new URL(link).hostname.replace(/^www\./, ''); } catch { return; }
    const why = hpSkipReason(host);
    if (why) { skipped[why] = (skipped[why] || 0) + 1; return; }
    if (seen.has(host)) {
      // 지역+상호 검색에서 다시 나온 후보는 표시만 해 둔다(줄 세울 때 앞으로)
      if (via === 'region') { const c = cands.find((x) => x.host === host); if (c) c.regionQ = true; }
      return;
    }
    seen.add(host);
    // url은 후보 '시작점'일 뿐 — fetchPageSmart가 https/http·www 변형을 시도해 실제 열리는 주소를 찾는다.
    cands.push({ url: `https://${host}`, host, origLink: link, title: String(title || '').replace(/<\/?b>/g, ''),
      via: via === 'region' ? 'web' : via, regionQ: via === 'region' });
  };

  // ⓪ 공장등록부에 적힌 주소 — 가장 유력한 출발점이라 맨 앞에 둔다(대조는 똑같이 받는다)
  if (fctHp && /^https?:\/\//i.test(fctHp)) addCand(fctHp, '', 'factory');
  // ⓪-2 채용사이트 기업정보에 적힌 홈페이지 — 사람인·잡코리아는 기업이 직접 등록한 주소다.
  //   네이버 웹문서가 못 잡는 소규모 사이트(아임웹·모두·카페24 등)가 여기서 자주 나온다.
  (hpHints || []).forEach((u) => addCand(u, '', 'hire'));

  // ① 네이버 지역검색 — 사업자 등록정보 기반이라 link가 곧 그 업체의 홈페이지다.
  //    웹문서 검색보다 정확한데 지금까지 쓰지 않고 있었다(프록시에는 이미 열려 있었다).
  let localHit = null;
  const nkLocal = stripCorp(nm).replace(/\s/g, '');
  // 상호만으로 찾으면 전국의 동명 업소가 섞여 5건 안에 안 들어온다 — 소재 시·군을 붙인 질의도 던진다
  const localQs = [nm, ...regions.slice(0, 2).map((r) => `${regionShort(r)} ${stripCorp(nm)}`)];
  for (const lq of localQs) {
    try {
      const lo = await proxyOnlyGet('naverLocal', { query: lq, display: '5' });
      const lit = (lo && lo.items) || [];
      for (const it of lit) {
        const t = String(it.title || '').replace(/<\/?b>/g, '').replace(/\s/g, '');
        if (nkLocal && !t.includes(nkLocal) && !nkLocal.includes(t)) continue;      // 동명 타업소 배제
        // 상호가 다른 상호의 일부로만 맞는 업소(코미스킨)는 버린다
        if (!nameHits(it.title, nm).exact) continue;
        const la = it.roadAddress || it.address || '';
        if (regions.length && la && !regions.some((r) => la.includes(regionShort(r)))) continue;   // 다른 지역 동명 업소
        if (it.link) { addCand(it.link, it.title, 'local'); if (!localHit) localHit = { link: it.link, addr: la }; }
      }
    } catch { /* 지역검색 실패는 치명적이지 않다 — 웹문서로 계속 */ }
  }

  // ② 웹문서 다각도 검색 — 한 질의로는 후보가 3~4건뿐이고 그마저 노이즈인 경우가 많다.
  //    상호 단독·업종·홈페이지·소재지 조합으로 넓힌다.
  const qs = [`${nm} 화장품`, `${nm} OEM ODM`, `${nm} 홈페이지`, `"${nm}"`, `${nm} 제조`,
    // 소규모 업체는 자기 도메인 없이 빌더에 얹는 경우가 많아, 회사소개·공식 표현으로도 훑는다
    `${nm} 회사소개`, `${nm} 공식홈페이지`];
  // 지역+상호 — '양주시 미스킨'처럼 사람이 실제로 찾는 방식. 상호가 짧고 흔할수록 이 질의가 결정적이다.
  const regionQs = regions.slice(0, 3).flatMap((r) => [`${r} ${stripCorp(nm)}`, `${stripCorp(nm)} ${regionShort(r)} 화장품`]);
  const webs = await mapLimit([...regionQs, ...qs], 3, async (q) => {
    try { return { q, r: await proxyOnlyGet('naverWeb', { query: q, display: '20' }) }; } catch { return { q, r: null }; }
  });
  let webErr = null;
  if (webs.every((w) => !w.r)) webErr = '네이버 웹문서 검색 실패';
  webs.forEach((w) => ((w.r && w.r.items) || []).forEach((it) => addCand(it.link, it.title, regionQs.includes(w.q) ? 'region' : 'web')));

  if (!cands.length) {
    const why = Object.entries(skipped).map(([k, v]) => `${k} ${v}건`).join(' · ');
    return { proposed: null, candidates: [], err: webErr,
      reason: why ? `검색결과가 모두 제외 대상이었습니다 (${why}) — 자체 홈페이지가 없는 업체일 수 있습니다` : '검색결과 없음' };
  }
  // ── 대조할 후보 고르기 ──
  // 여태 '먼저 도착한 순서'로 12개를 잘랐다. 웹문서 질의 8개가 각 20건을 주니 호스트가
  // 12개를 넘기기 일쑤인데, 그러면 뒤쪽 질의에서 나온 진짜 홈페이지가 열어 보지도 못하고
  // 잘려 나간다. 페이지를 열기 전에도 알 수 있는 단서로 먼저 줄을 세우고 자른다.
  const nameForRank = stripCorp(nm).replace(/\s/g, '');
  const VIA_RANK = { factory: 0, hire: 1, local: 2, web: 3 };   // 출처 자체가 근거인 것부터
  // 지역+상호 질의에서 나온 후보는 웹문서라도 공식 등록 다음 순서로 — '양주시 미스킨'에서 나온
  //   miskinvenus.com이 '미스킨 화장품'류 질의의 다른 미스킨들에 밀려 12개 밖으로 잘리던 문제
  const preScore = (c) => (domainAffinity(nm, c.host) ? 2 : 0)
    + (nameForRank && String(c.title || '').replace(/\s/g, '').includes(nameForRank) ? 1 : 0)
    + (c.regionQ ? 2 : 0);
  cands.sort((a, b) => (VIA_RANK[a.via] ?? 9) - (VIA_RANK[b.via] ?? 9) || preScore(b) - preScore(a));
  // 대조 비용 상한 — 다만 도메인이 상호와 닮았거나 지역+상호 질의에서 나온 후보는 상한 밖이어도 연다
  const head = cands.slice(0, 12);
  const extra = cands.slice(12).filter((c) => c.regionQ || domainAffinity(nm, c.host)).slice(0, 6);
  cands.splice(0, cands.length, ...head, ...extra);

  const nameCore = stripCorp(nm).replace(/\s/g, '');
  const rep = corp && corp.rep ? String(corp.rep).replace(/\s/g, '') : '';
  const bz = corp && corp.bzno ? String(corp.bzno).replace(/\D/g, '') : '';
  const bzFmt = bz.length === 10 ? `${bz.slice(0, 3)}-${bz.slice(3, 5)}-${bz.slice(5)}` : '';
  // 주소 대조도 본점 주소 하나가 아니라 공장·제조소·연금 주소 전부로(시·도 이름처럼 흔한 토막은 뺀다)
  const addrCores = [...new Set(allAddrs.flatMap((a) => hpAddrCores(a)))]
    .filter((a) => !/(특별시|광역시|특별자치시|특별자치도|도)$/.test(a) || /(로|길)$/.test(a));

  // 근거별 가중치 — 사업자번호가 가장 확실하고, 도메인·제목은 페이지 본문을 못 읽어도 얻을 수 있는 단서.
  // 지역등록: 네이버 지역검색은 사업자 등록정보 기반이라 사업자번호에 준하는 근거로 본다.
  // 지역: 본문에 소재 시·군이 나옴(주소 번지까지는 못 맞춰도 같은 고장의 같은 상호)
  const W = { 사업자번호: 4, '사이트 이름': 3, 지역등록: 4, 대표번호: 4, 공장등록부: 3, 채용사이트: 3, 상호: 3, 대표자: 3, 주소: 2, 도메인: 2, 제목: 2, 지역: 1, 업종: 1 };
  // 답이 없는 후보 하나(주소 변형마다 수 초씩)가 전체를 「찾는 중」에 묶어 두지 않게 한다 — 최대 40초,
  // 본문에서 확실한 근거가 나온 곳이 있으면 나머지는 3초만 더 기다린다
  let found; const enough = new Promise((r) => { found = () => setTimeout(r, 3000); setTimeout(r, 40000); });
  const scored = await Promise.all(cands.map(async (c) => {
    const load = (u) => Promise.race([fetchPageSmart(u), enough.then(() => ({ html: '', url: u, err: '응답 없음' }))]);
    // https/http · www 변형을 시도(국내 중소사 홈페이지는 http·www 전용이 흔함)
    let got = await load(c.url), deepUsed = false;
    // 루트가 프레임셋/스플래시라 내용이 빈약하면 검색결과가 가리킨 실제 내용 페이지도 시도
    if (c.origLink && c.origLink !== c.url) {
      const thin = !got.html || htmlToText(got.html).replace(/\s/g, '').length < 200;
      if (thin) { const deep = await load(c.origLink); if (deep.html) { got = deep; deepUsed = true; } }
    }
    const rawHtml = String(got.html || '');
    const url = got.url || c.url;                 // 실제 열린 주소로 갱신
    // ★ 본문만 보지 않는다 — meta·임베드 JSON·이미지 alt까지 훑어야 SPA·이미지형 사이트에서도 잡힌다
    const rawText = rawHtml ? harvestFromHtml(rawHtml, url).text : '';
    const text = rawText.replace(/\s/g, '');
    const title = String(c.title || '').replace(/\s/g, '');
    const m = [];
    // 상호는 '다른 상호의 일부'가 아닌 자리에 나와야 한다(코미스킨 사이트에서 '미스킨' 글자를 근거로 삼지 않게)
    if (nameCore && text.includes(nameCore) && nameHits(rawText, nm).exact) m.push('상호');
    if (rep && text.includes(rep)) m.push('대표자');
    if (bz && (text.includes(bz) || (bzFmt && text.includes(bzFmt)))) m.push('사업자번호');
    if (addrCores.length && addrCores.some((a) => text.includes(a))) m.push('주소');
    else if (regions.length && regions.some((r) => text.includes(r))) m.push('지역');
    if (knownTels.length && knownTels.some((t) => text.replace(/\D/g, '').includes(t))) m.push('대표번호');
    // 대문의 <title>·사이트 이름에 상호가 있으면 그 회사 사이트다(기사·명단 제목과 달리 대문에만 본다)
    if (!deepUsed && nameCore) {
      const st = [(rawHtml.match(/<title[^>]*>([\s\S]{0,200}?)<\/title>/i) || [])[1], (rawHtml.match(/property=["']og:(?:site_name|title)["'][^>]*content=["']([^"']{0,200})/i) || [])[1]].filter(Boolean).join(' | ');
      if (st.replace(/\s/g, '').includes(nameCore) && nameHits(st, nm).exact) m.push('사이트 이름');
    }
    // 페이지를 못 읽어도 판단할 수 있는 단서 두 가지
    if (nameCore && title.includes(nameCore) && nameHits(c.title, nm).exact) m.push('제목');
    if (domainAffinity(nm, c.host)) m.push('도메인');
    if (c.via === 'local') m.push('지역등록');     // 네이버 지역검색이 이 업체 홈페이지로 등록한 주소
    if (c.via === 'factory') m.push('공장등록부');  // 공장등록 신고서에 적힌 주소
    if (c.via === 'hire') m.push('채용사이트');     // 기업이 채용사이트에 등록한 주소
    // 화장품 제조 문맥 — 동명 타업종 사이트를 걸러내는 보조 신호
    if (/화장품|코스메틱|cosmetic|OEM|ODM|제조/i.test(text) || /화장품|코스메틱|cosmetic/i.test(title)) m.push('업종');
    const score = m.reduce((s, k) => s + (W[k] || 1), 0);
    // 본문을 실제로 읽어 확인한 근거와, 페이지를 안 열고도 알 수 있는 근거(제목·도메인·등록)는
    // 무게가 다르다. 둘을 갈라 둬야 '본문에 상호가 없는데 확정된' 상황을 잡아낼 수 있다.
    const BODY = new Set(['상호', '사이트 이름', '대표자', '사업자번호', '주소', '대표번호']);
    const bodyHits = m.filter((k) => BODY.has(k));
    if (score >= 9 && bodyHits.some((k) => k !== '상호')) found();
    return { ...c, url, matches: m, score, bodyHits, kind: hpKindOf(rawText, c, bz) || undefined, chars: text.length, html: rawHtml };
  }));
  scored.sort((a, b) => b.score - a.score);
  // 4점 이상 = 강한 근거 1개 + 보조, 또는 보조 근거 2~3개. (예: 제목+도메인+업종 = 5)
  // 다만 본문 대조가 0건이면 확정하지 않는다. (주)셀랩 조회에서 icellab.com 이 제목(2)+
  // 지역등록(4) = 6점으로 확정됐는데, 정작 그 페이지 어디에도 상호가 없었다. 상호가 비슷한
  // 다른 회사이거나 자바스크립트로 그려지는 사이트인데, 어느 쪽인지 모른 채 확정한 셈이다.
  const proposed = scored.find((c) => c.score >= 4 && c.bodyHits.length && hpSure(c, nm)) || null;
  const may = scored.filter((c) => hpMaybe(c, nm));
  const reason = proposed ? null : may.length
    ? `확인된 홈페이지가 없습니다. 상호가 비슷한 곳은 ${may.length}곳 있지만 대표자·주소·사업자번호가 맞는 곳이 없습니다`
    : `확인된 홈페이지가 없습니다. 검색에 나온 ${scored.length}곳은 신문·기업정보·명단 등으로 이 업체의 사이트가 아닙니다`;
  // 확정 사이트에서만 인증·생산능력 추출(오매칭 사이트 정보 방지). 이미 받은 HTML 재사용.
  if (proposed) { try { proposed.extract = await extractSiteInfo(proposed.url, proposed.html); } catch { /* 무시 */ } }
  // 대표번호·대표메일 — 확정 사이트에서만(남의 사이트 연락처를 붙이지 않게)
  if (proposed) { try { proposed.contact = extContacts(htmlToText(proposed.html), proposed.html); } catch { /* 무시 */ } }
  scored.forEach((c) => { delete c.html; }); // 원문 HTML은 저장 용량 커서 제거
  return { proposed, candidates: scored, reason, skipped, tried: cands.length };
}

// 레코드/문자열에서 사업자등록번호 추출 — 대시형 우선, 없으면 10자리.
function findBznoIn(rec) {
  if (!rec) return null;
  for (const [k, v] of Object.entries(rec)) {
    if (!/사업자|BIZR|BZNO|BSNM|CORP_?NO|business|regist.*no/i.test(k)) continue;
    const m = String(v == null ? '' : v).match(/(\d{3})-?(\d{2})-?(\d{5})/);
    if (m) return m[1] + m[2] + m[3];
  }
  for (const v of Object.values(rec)) {
    const s = String(v == null ? '' : v);
    if (/\d{3}-\d{2}-\d{5}/.test(s)) { const m = s.match(/(\d{3})-(\d{2})-(\d{5})/); if (m) return m[1] + m[2] + m[3]; }
  }
  return null;
}

// 비공식 사업자정보 집계 사이트(marketbz·bizno 등) 보강은 공식 data.go.kr 자료만 쓰기로 하면서
// 조회 코드와 리포트의 보강 분기를 모두 걷어냈다. 되살릴 일이 생기면 git 이력에 있다.

// 카카오 이동거리 — 한국콜마(기준점)→방문지.
//  1순위: 카카오모빌리티 길찾기(실측). 이용신청 안 돼 있으면 실패 → 2순위.
//  2순위: 카카오맵 Local API로 양 지점 정확 좌표 → 하버사인×도로계수로 추정(모빌리티 불필요).
// 좌표 변환(주소검색)까지 실패하면 throw → 상태 패널에 사유 표시(키·재배포 확인).
const KOLMAR_ADDR = '세종특별자치시 전의면 산단길 22-17'; // 한국콜마 기준점
let _kolmarCoord = null; // 세션 내 캐시(기준점 좌표는 고정)
// ── 주소 품질 ──
// 식약처 제조업 레코드는 주소가 여러 칸(기본·상세)으로 나뉘어 올 때가 있다. 첫 칸만 집으면
// '세종특별자치시' 한 단어가 방문 주소가 되고, 그 좌표(시 중심점)로 방문거리 38km가 계산됐다
// (실제 한국콜마 공장은 기준점에서 몇 km 거리). 주소 칸을 모두 모아 이어 붙인다.
function joinAddrFields(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const parts = [];
  Object.entries(rec).forEach(([k, v]) => {
    if (!/ADDR|ADRES|주소|소재지|LOCP|SITE/i.test(k) || /ZIP|POST|우편|TEL|FAX/i.test(k)) return;
    const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (!t || parts.some((p) => p.includes(t))) return;
    for (let i = parts.length - 1; i >= 0; i--) if (t.includes(parts[i])) parts.splice(i, 1);   // 더 긴 쪽이 이긴다
    parts.push(t);
  });
  if (!parts.length) return null;
  // 시·도로 시작하는 칸을 앞에 — 기본주소 + 상세주소 순서가 되게
  // '전동면'이 '전'(전북·전남)으로 시작한다고 시·도로 오인하지 않게 시·도 이름을 온전히 적는다
  const SIDO_HEAD = /^(서울|부산|대구|인천|광주광역|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/;
  parts.sort((a, b) => (SIDO_HEAD.test(b) ? 1 : 0) - (SIDO_HEAD.test(a) ? 1 : 0));
  return parts.join(' ');
}
// 방문지로 쓸 만한 주소인가 — 시·도 이름만 있거나 번지 숫자가 없으면 좌표가 시·동 중심으로 떨어진다
// 도로 이름에 숫자가 낀 경우('제약공단1길 27', '평천로73번길 14')도 번지까지 있는 주소다
const isFullAddr = (a) => { const t = String(a || '').trim(); return t.length >= 8 && /\d/.test(t) && /[가-힣][가-힣0-9]*(로|길|동|리|가)\s*\d|[가-힣]+(로|길)\d/.test(t); };
const pickFullAddr = (...cands) => cands.find(isFullAddr) || cands.find((a) => a && String(a).trim()) || null;
// 주소 첫 토큰 → 시·도. '충청북도'와 '충북', '전북특별자치도'를 같은 값으로 모은다.
const NB_SIDO = [['서울', '서울'], ['부산', '부산'], ['대구', '대구'], ['인천', '인천'], ['광주', '광주'],
  ['대전', '대전'], ['울산', '울산'], ['세종', '세종'], ['경기', '경기'], ['강원', '강원'],
  ['충북', '충북'], ['충청북', '충북'], ['충남', '충남'], ['충청남', '충남'], ['전북', '전북'], ['전라북', '전북'],
  ['전남', '전남'], ['전라남', '전남'], ['경북', '경북'], ['경상북', '경북'], ['경남', '경남'], ['경상남', '경남'],
  ['제주', '제주']];
function nbSido(addr) {
  const t = String(addr || '').trim().split(/\s+/)[0] || '';
  for (const [k, v] of NB_SIDO) if (t.startsWith(k)) return v;
  return null;
}
// 글자 주소 → { sido, sgg(시·군·구 첫 토큰), emd(읍·면·동) }.
// '청주시 흥덕구'처럼 시 아래 구가 붙으면 시까지를 같은 시·군으로 본다. 세종은 시·군·구가 없다.
function nbAddrParts(addr) {
  const toks = String(addr || '').replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(Boolean);
  const sido = nbSido(addr);
  if (!sido) return { sido: null, sgg: '', emd: '' };
  let i = 1, sgg = '';
  if (toks[i] && /(시|군|구)$/.test(toks[i]) && !/^\d/.test(toks[i])) {
    sgg = toks[i]; i++;
    if (toks[i] && /구$/.test(toks[i]) && /시$/.test(sgg)) i++;
  }
  let emd = '';
  for (let j = i; j < Math.min(toks.length, i + 2); j++) {
    if (/(읍|면|동|가)$/.test(toks[j]) && !/(로|길)$/.test(toks[j]) && !/^\d/.test(toks[j])) { emd = toks[j]; break; }
  }
  return { sido, sgg, emd };
}

async function kakaoGeocode(addr, opts = {}) {
  const data = await proxyOnlyGet('kakaoGeocode', { query: addr }); // 실패 시 proxyErrMsg 전파(401 등)
  const docs = (data && data.documents) || [];
  // 번지까지 맞은 결과(ROAD_ADDR·REGION_ADDR)를 먼저 쓴다. 시·동까지만 맞은 결과는 그 지역의
  // 중심점이라, 거리를 재면 틀린다 — exact면 아예 받지 않는다.
  const doc = docs.find((d) => d.address_type === 'ROAD_ADDR' || d.address_type === 'REGION_ADDR')
    || (opts.exact ? null : docs[0]);
  if (!doc) return null;
  const lng = Number(doc.x), lat = Number(doc.y);
  return (isFinite(lng) && isFinite(lat)) ? { lng, lat } : null;
}
// 지저분한 주소(괄호·"834층" 같은 상세)를 점진적으로 단순화하며 좌표변환 시도
async function kakaoGeocodeFlex(addr, opts = {}) {
  const base = String(addr || '');
  const noParen = base.replace(/\([^)]*\)/g, '').replace(/\s{2,}/g, ' ').trim();
  const noDetail = noParen.replace(/[\s,·]*\d*\s*(층|호|호실)\D*$/, '').trim();
  for (const a of [...new Set([base, noParen, noDetail])]) {
    if (!a) continue;
    const r = await kakaoGeocode(a, opts).catch(() => null);
    if (r) return r;
  }
  return null;
}
// ── 건축물대장 — 공장 면적 ──
// 주소 → 카카오 주소검색으로 법정동코드(b_code)·지번(본번/부번)·산 여부를 얻고 →
// 건축물대장 표제부(동별)와 총괄표제부(대지 전체)를 함께 부른다.
// 공장등록이 없는 임대·소규모 공장도 건물만 있으면 나온다.
const bldPad4 = (v) => (String(v == null ? '' : v).replace(/\D/g, '') || '0').padStart(4, '0').slice(-4);
function bldAddrVariants(a) {
  const out = [];
  const push = (x) => { x = String(x || '').replace(/\s+/g, ' ').replace(/[,\s]+$/, '').trim(); if (x && !out.includes(x)) out.push(x); };
  const base = String(a || '').replace(/\s+/g, ' ').trim();
  push(base);
  const noParen = base.replace(/\([^)]*\)/g, ' ').replace(/외\s*\d+\s*필지/g, ' ');
  const road = noParen.match(/^(.*?\S(?:로|길)\s*\d+(?:-\d+)?)(?=\D|$)/); if (road) push(road[1]);
  const lot = noParen.match(/^(.*?\S(?:동|리|가)\s*(?:산\s*)?\d+(?:-\d+)?)(?=\D|$)/); if (lot) push(lot[1]);
  return out.slice(0, 3);
}
async function bldAddrKey(addr) {
  for (const q of bldAddrVariants(addr)) {
    let docs = [];
    try { docs = ((await proxyOnlyGet('kakaoGeocode', { query: q })) || {}).documents || []; } catch (e) { if (/401|403|KEY|키/.test(e.message)) throw e; }
    // 번지까지 맞은 결과만 — 동 단위 결과의 법정동코드로 부르면 엉뚱한 번지의 건물이 나온다
    const d = docs.find((x) => (x.address_type === 'ROAD_ADDR' || x.address_type === 'REGION_ADDR') && x.address && x.address.b_code && x.address.main_address_no);
    if (!d) continue;
    const a = d.address;
    const ra = d.road_address || null;
    return { sigunguCd: String(a.b_code).slice(0, 5), bjdongCd: String(a.b_code).slice(5, 10),
      platGbCd: a.mountain_yn === 'Y' ? '1' : '0', bun: bldPad4(a.main_address_no), ji: bldPad4(a.sub_address_no),
      jibun: a.address_name, road: ra ? ra.address_name : '',
      // 도로명 + 건물번호 — 대장의 새주소(newPlatPlc)와 맞대 보는 두 번째 열쇠
      roadName: ra && ra.road_name ? ra.road_name : '', bldNo: ra && ra.main_building_no ? String(ra.main_building_no) : '',
      bldSub: ra && ra.sub_building_no && ra.sub_building_no !== '0' ? String(ra.sub_building_no) : '' };
  }
  return null;
}
const bldNum = (v) => { const n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n > 0 ? n : 0; };
// 대장 항목이 이 주소의 건물인가 — 새주소(도로명+건물번호) 또는 건물명에 상호가 들어 있으면 같은 건물로 본다
const bldCompact = (s) => String(s || '').replace(/\s+/g, '');
function bldItemMatches(x, k, name) {
  if (k.roadName && k.bldNo) {
    const want = bldCompact(`${k.roadName}${k.bldNo}${k.bldSub ? `-${k.bldSub}` : ''}`);
    const got = bldCompact(x.newPlatPlc);
    const at = got.indexOf(want);
    if (at >= 0 && !/[\d-]/.test(got.charAt(at + want.length))) return true;
  }
  const key = bldCompact(stripCorp(name || ''));
  return key.length >= 2 && bldCompact(`${x.bldNm || ''}${x.dongNm || ''}`).includes(key);
}
// ── 오피스형 건물 입주 호실 면적(전유부) ──
// 지식산업센터 입주사는 건물 전체 면적이 업체 크기가 아니다. 주소의 호수로 전유부를 불러 호실 면적을 더한다.
// 호 이름은 건물마다 형식이 달라(블루텍: '공존618') 첫 쪽에서 앞글자를 배운 뒤 정확한 이름으로 다시 부른다.
async function bldUnitArea(B, units) {
  const P = (B.parts && B.parts[0]) || B;
  const m = String(P.key || '').match(/^(\d{5})(\d{5})-(\d)-(\d{4})(?:-(\d{4}))?$/);
  if (!m) throw new Error('건축물대장 지번 키 없음');
  const base = { sigunguCd: m[1], bjdongCd: m[2], platGbCd: m[3], bun: m[4], ...(m[5] ? { ji: m[5] } : {}) };
  const items = (d) => listOf(d, ['response.body.items.item', 'body.items.item', 'body.items']).filter((x) => x && typeof x === 'object');
  // 건축HUB가 가끔 한 번씩 실패한다 — 첫 쪽은 잠깐 쉬었다 한 번 더
  let first;
  try { first = items(await proxyGet('bldExpos', { ...base, rows: '100' })); }
  catch { await new Promise((r) => setTimeout(r, 1200)); first = items(await proxyGet('bldExpos', { ...base, rows: '100' })); }
  if (!first.length) throw new Error('이 지번에 전유부(호실 대장)가 없습니다');
  const tail = (h) => (String(h || '').match(/(\d{2,5})\s*호?$/) || [])[1] || '';
  const prefixes = [...new Set(first.map((x) => String(x.hoNm || '').replace(/\d{2,5}\s*호?$/, '')).filter(Boolean))].slice(0, 3);
  const rows = [], missing = [];
  // 같은 번호가 여러 구역에 있을 수 있다(블루텍: 공존618=공장, 미플존618=기숙사) — 이름별로 모아 공장 용도를 고른다
  const isFac = (x) => /공장|제조/.test(`${x.etcPurps || ''} ${x.mainPurpsCdNm || ''}`) && !/지원시설|기숙사|근린/.test(x.etcPurps || '');
  await mapLimit(units, 2, async (u) => {
    const got = first.filter((x) => tail(x.hoNm) === u);
    for (const nm of [...prefixes.map((p) => `${p}${u}`), `${u}호`]) {
      try { got.push(...items(await proxyGet('bldExpos', { ...base, hoNm: nm, rows: '100' })).filter((x) => tail(x.hoNm) === u)); } catch { /* 다음 이름 */ }
    }
    const groups = new Map();
    got.forEach((x) => { const k = String(x.hoNm || ''); const arr = groups.get(k) || []; if (!arr.some((y) => y.exposPubuseGbCdNm === x.exposPubuseGbCdNm && y.area === x.area && y.etcPurps === x.etcPurps)) arr.push(x); groups.set(k, arr); });
    if (!groups.size) { missing.push(u); return; }
    const exclOf = (arr) => arr.filter((x) => x.exposPubuseGbCdNm === '전유').reduce((a, x) => a + (bldNum(x.area) || 0), 0);
    const hit = [...groups.values()].sort((a, b) => (b.some(isFac) - a.some(isFac)) || (exclOf(b) - exclOf(a)))[0];
    const sum = (gb) => hit.filter((x) => String(x.exposPubuseGbCdNm || '') === gb).reduce((a, x) => a + (bldNum(x.area) || 0), 0);
    const ex = hit.find((x) => x.exposPubuseGbCdNm === '전유') || hit[0];
    rows.push({ ho: `${u}호`, name: ex.hoNm, flr: ex.flrNoNm || '', purpose: ex.etcPurps || ex.mainPurpsCdNm || '', excl: sum('전유'), common: sum('공용'),
      alt: groups.size > 1 ? [...groups.keys()].filter((k) => k !== ex.hoNm) : [] });
  });
  if (!rows.length) throw new Error(`전유부에서 ${units.join('·')}호를 찾지 못했습니다`);
  rows.sort((a, b) => units.indexOf(a.ho.replace('호', '')) - units.indexOf(b.ho.replace('호', '')));
  return { rows, missing, excl: rows.reduce((a, r) => a + r.excl, 0), common: rows.reduce((a, r) => a + r.common, 0) };
}
// 호수 없이 층만 적힌 입주 — 층별개요에서 그 층의 바닥면적을 더한다
async function bldFloorArea(B, fl) {
  const m = String(((B.parts && B.parts[0]) || B).key || '').match(/^(\d{5})(\d{5})-(\d)-(\d{4})(?:-(\d{4}))?$/);
  if (!m) throw new Error('건축물대장 지번 키 없음');
  const q = { sigunguCd: m[1], bjdongCd: m[2], platGbCd: m[3], bun: m[4], ...(m[5] ? { ji: m[5] } : {}), rows: '200' };
  const get = async () => listOf(await proxyGet('bldFlr', q), ['response.body.items.item', 'body.items.item', 'body.items']).filter((x) => x && typeof x === 'object');
  let all; try { all = await get(); } catch { await new Promise((r) => setTimeout(r, 1200)); all = await get(); }
  const L = all.filter((x) => !/부속/.test(x.mainAtchGbCdNm || '') && !/옥탑/.test(x.flrGbCdNm || ''));
  const rows = fl.map((n) => { const Z = L.filter((x) => (/지하/.test(x.flrGbCdNm || '') ? -1 : 1) * (Number(x.flrNo) || 0) === n);
    return { ho: floorNm(n), name: floorNm(n), flr: floorNm(n), purpose: [...new Set(Z.map((x) => String(x.etcPurps || x.mainPurpsCdNm || '').trim()).filter(Boolean))].slice(0, 3).join(', '), excl: Z.reduce((a, x) => a + (bldNum(x.area) || 0), 0), common: 0 }; });
  const got = rows.filter((r) => r.excl > 0);
  if (!got.length) throw new Error('건축물대장 층별개요에 이 층의 면적이 없습니다');
  return { rows: got, missing: rows.filter((r) => !r.excl).map((r) => r.ho), excl: got.reduce((a, r) => a + r.excl, 0), common: 0, floor: true };
}
// 같은 건물(도로명+건물번호)을 가리키는 주소 글만 — 본점이 다른 빌딩의 호실이어도 공장 몫으로 섞지 않는다
const bldRoadKey = (s) => { const m = String(s || '').match(/([가-힣A-Za-z0-9]+(?:로|길))\s*(\d+(?:-\d+)?)/); return m ? `${m[1]}${m[2]}` : ''; };
function unitTextsFor(siteAddr, texts) {
  const k = bldRoadKey(siteAddr);
  return texts.filter(Boolean).filter((t) => !k || bldRoadKey(t) === k);
}
async function bldAttachUnit(B, siteAddr, texts) {
  if (!B || !B.arch || typeof unitTenantOf !== 'function') return B;
  const U = unitTenantOf(unitTextsFor(siteAddr, texts), B);
  if (U && U.units.length) {
    try { U.area = await bldUnitArea(B, U.units); } catch (e) { U.area = { err: e.message }; }
  } else if (U && U.fl) {
    try { U.area = await bldFloorArea(B, U.fl); } catch (e) { U.area = { err: e.message }; }
  }
  B.unit = U || null;
  return B;
}
// 저장된 리포트 등 — 리포트에 남은 주소 글로 다시 판단(호실 면적은 다시 부르지 않는다)
function reportUnitTexts(report) {
  const M = report.meta || {};
  const all = [...(report.basic || []), ...(report.capacity || [])];
  const v = (k) => { const x = all.find((y) => y.key === k); return x && x.value; };
  return [...(M.mfds_sites || []).map((x) => `${x.addr} ${x.detail || ''}`), ...((M.site && M.site.cands) || []).map((c) => c.addr),
    v('공장/제조소 소재지'), ...(((M.workforce && M.workforce.sites) || []).map((x) => x.addr))];
}

// 주소 → 건축물대장. 열쇠는 법정동코드(b_code 10자리) + 산 여부 + 본번·부번.
// 도로명주소가 가리키는 대표 지번에 건물이 안 걸린 경우가 있다(셀랩: 윤보선로 291 → 신남리 731-20엔
// 대장 없음). 공장 건물은 같은 본번의 다른 부번에 등재돼 있는 일이 흔하므로, 1차가 비면
// 본번만으로 다시 부르고 그 가운데 새주소(도로명+건물번호)나 건물명이 맞는 것만 받는다.
// 남의 건물을 섞지 않으려고, 2차에서 아무것도 안 맞으면 받지 않는다.
async function bldAreaLookup(addr, opts = {}) {
  if (!getProxy()) throw new Error('프록시 미설정');
  if (!addr) throw new Error('공장 주소 없음');
  const k = await bldAddrKey(addr);
  if (!k) throw new Error(`주소를 지번(법정동·번지)으로 바꾸지 못했습니다 — ${addr}`);
  // 후보 주소 여러 개가 같은 필지로 모이면(도로명·지번·카카오 장소) 한 번만 부른다
  if (opts.seen) {
    const sig = `${k.sigunguCd}${k.bjdongCd}-${k.platGbCd}-${k.bun}-${k.ji}`;
    if (opts.seen.has(sig)) { const e = new Error('같은 필지'); e.dup = true; throw e; }
    opts.seen.add(sig);
  }
  const base ={ sigunguCd: k.sigunguCd, bjdongCd: k.bjdongCd, platGbCd: k.platGbCd, bun: k.bun, rows: '100' };
  const items = (d) => listOf(d, ['response.body.items.item', 'body.items.item', 'body.items']).filter((x) => x && typeof x === 'object');
  const fetchLot = async (params) => {
    const [t, r] = await Promise.allSettled([proxyGet('bldTitle', params), proxyGet('bldRecap', params)]);
    if (t.status === 'rejected' && r.status === 'rejected') throw new Error(`건축물대장 조회 실패 — ${t.reason && t.reason.message || t.reason}`);
    return { rawT: t.status === 'fulfilled' ? items(t.value) : [], rawR: r.status === 'fulfilled' ? items(r.value) : [] };
  };
  let { rawT, rawR } = await fetchLot({ ...base, ji: k.ji });
  let matchedBy = 'lot';
  if (!rawT.length && !rawR.length) {
    const wide = await fetchLot(base).catch(() => ({ rawT: [], rawR: [] }));
    const hitT = wide.rawT.filter((x) => bldItemMatches(x, k, opts.name));
    const hitR = wide.rawR.filter((x) => bldItemMatches(x, k, opts.name));
    // 맞은 건물이 선 필지(대지위치)를 찾고, 그 필지의 동은 모두 받는다 — 새주소가 비어 있는
    // 창고·부속동도 같은 공장 면적이다. 남의 필지는 섞지 않는다.
    const lots = new Set([...hitT, ...hitR].map((x) => bldCompact(x.platPlc)).filter(Boolean));
    rawT = lots.size ? wide.rawT.filter((x) => lots.has(bldCompact(x.platPlc))) : hitT;
    rawR = lots.size ? wide.rawR.filter((x) => lots.has(bldCompact(x.platPlc))) : hitR;
    matchedBy = 'road';
  }
  const titles = rawT.map((x) => ({
    name: x.bldNm || '', dong: x.dongNm || '', purpose: x.mainPurpsCdNm || '', etc: x.etcPurps || '',
    arch: bldNum(x.archArea), tot: bldNum(x.totArea), plat: bldNum(x.platArea),
    floors: Number(x.grndFlrCnt) || null, under: Number(x.ugrndFlrCnt) || null,
    apr: String(x.useAprDay || '').trim(), kind: x.mainAtchGbCdNm || '', regKind: x.regstrKindCdNm || '', strct: x.strctCdNm || '',
    lot: String(x.platPlc || '').replace(/\s*번지\s*$/, '').trim() }));
  const recap = rawR[0] || null;
  if (!titles.length && !recap) {
    throw new Error(`건축물대장에 이 지번(${k.jibun})의 건물이 없습니다`
      + (k.roadName ? ` — 같은 본번(${Number(k.bun)}번지)의 다른 부번에서도 「${k.roadName} ${k.bldNo}」 건물을 찾지 못했습니다` : '')
      + ' · 신축·미등재이거나 공장이 다른 필지에 있을 수 있습니다');
  }
  // 실제로 맞은 대장상 지번 — 2차로 찾았으면 조회 지번과 다르다
  const lotHit = (recap && String(recap.platPlc || '').replace(/\s*번지\s*$/, '').trim()) || (titles.find((x) => x.lot) || {}).lot || '';
  // 2차에서 새주소가 아니라 건물명(상호)으로만 맞았으면 그렇게 적는다
  if (matchedBy === 'road' && !rawT.concat(rawR).some((x) => bldItemMatches(x, k, null))) matchedBy = 'name';
  const sum = (arr, f) => arr.reduce((a, x) => a + x[f], 0);
  const isFactory = (x) => /공장|제조/.test(`${x.purpose} ${x.etc}`);
  const fac = titles.filter(isFactory);
  // 총괄표제부가 있으면 대지 전체 합계를 쓰고, 없으면 동별을 더한다
  const arch = recap && bldNum(recap.archArea) ? bldNum(recap.archArea) : sum(titles, 'arch');
  const tot = recap && bldNum(recap.totArea) ? bldNum(recap.totArea) : sum(titles, 'tot');
  const plat = (recap && bldNum(recap.platArea)) || Math.max(0, ...titles.map((x) => x.plat));
  const aprs = (fac.length ? fac : titles).map((x) => x.apr).filter((x) => /^\d{8}$/.test(x)).sort();
  return {
    jibun: matchedBy === 'lot' ? k.jibun : (lotHit || k.jibun), keyJibun: k.jibun, matchedBy,
    key: `${k.sigunguCd}${k.bjdongCd}-${k.platGbCd}-${k.bun}${matchedBy === 'lot' ? `-${k.ji}` : ''}`,
    road: k.road, arch, tot, plat,
    factoryArch: sum(fac, 'arch'), factoryTot: sum(fac, 'tot'),
    bldgCount: titles.length, factoryCount: fac.length,
    purposes: [...new Set(titles.map((x) => x.purpose).filter(Boolean))],
    // 지식산업센터 등 — 면적이 건물 전체다. 일반/집합 구분은 regstrGbCdNm(예전엔 표제부 종류를 잘못 봤다)
    collective: rawT.concat(rawR).some((x) => /집합/.test(`${x.regstrGbCdNm || ''}`)) || titles.some((x) => /지식산업센터|아파트형/.test(`${x.purpose} ${x.etc}`)),
    firstApr: aprs[0] || null,
    bldgs: titles.filter((x, i) => i < 40 || WW_RE.test(`${x.name} ${x.dong} ${x.purpose} ${x.etc}`)),   // 폐수처리 동은 40동을 넘어도 남긴다
    src: recap ? '총괄표제부+표제부' : '표제부',
  };
}
// 비교 기준 — 한국콜마 세종 기준점(산단길 22-17) 한 곳의 건축물대장 건평.
// 예전에는 노장공단길 23·덕고개길 12-11까지 세 주소를 더했는데, 기준점은 방문거리와 같은
// 산단길 22-17 하나로 맞춘다(사용자 요청). 여러 주소를 다시 더하려면 아래 배열에 넣으면 된다.
// (참고: 예전 합산 대상이었던 주소들)
//   산단공 공장등록 소재지(노장공단길 23) · 금융위 본점 주소(덕고개길 12-11)
// 같은 지번은 한 번만 센다. 결과는 30일간 저장해 둔다(자주 바뀌지 않는다).
//   산단공 공장등록 소재지 '세종특별자치시 전동면 노장공단길 23' · 금융위 본점 '세종특별자치시 전의면 덕고개길 12-11'
const KOLMAR_BLD_ADDRS = [KOLMAR_ADDR];
const REF_BLD_KEY = 'vs_ref_bld2';
try { localStorage.removeItem('vs_ref_bld'); } catch { /* 옛 단일 지번 캐시 */ }
// 저장해 둔 기준값을 바로 읽는다(3D 비교 같은 동기 화면용). 없으면 null — 그때는 refBldArea()가 채운다
function refBldCached() {
  try { const c = JSON.parse(localStorage.getItem(REF_BLD_KEY) || 'null'); return c && c.data && c.data.arch ? c.data : null; } catch { return null; }
}
async function refBldArea() {
  const sig = KOLMAR_BLD_ADDRS.join('|');
  try {
    const c = JSON.parse(localStorage.getItem(REF_BLD_KEY) || 'null');
    if (c && c.sig === sig && Date.now() - c.at < 30 * 864e5 && c.data) return c.data;
  } catch { /* 없음 */ }
  const got = await mapLimit(KOLMAR_BLD_ADDRS, 2, (addr) => bldAreaLookup(addr).then((d) => ({ addr, d })).catch((e) => ({ addr, err: e.message })));
  const seen = new Set(); const ok = [];
  got.forEach((g) => { if (g.d && g.d.arch && !seen.has(g.d.jibun)) { seen.add(g.d.jibun); ok.push(g); } });
  if (!ok.length) throw new Error(got.map((g) => g.err).filter(Boolean)[0] || '한국콜마 건축물대장 조회 실패');
  const sum = (k) => ok.reduce((a2, g) => a2 + (g.d[k] || 0), 0);
  const data = {
    arch: sum('arch'), tot: sum('tot'), plat: sum('plat'), factoryArch: sum('factoryArch'),
    bldgs: ok.flatMap((g) => g.d.bldgs || []),
    parts: ok.map((g) => ({ addr: g.addr, jibun: g.d.jibun, arch: g.d.arch, tot: g.d.tot })),
    failed: got.filter((g) => g.err).map((g) => ({ addr: g.addr, err: g.err })),
    jibun: ok.map((g) => g.d.jibun).join(' · '),
  };
  try { localStorage.setItem(REF_BLD_KEY, JSON.stringify({ sig, at: Date.now(), data })); } catch {}
  return data;
}

// ── 실제 공장 소재지 선정 ──
// 한 회사의 주소가 기록마다 다르다. 셀랩을 예로 들면
//   식약처 제조업 허가: '충청남도 아산시'(시·군까지만) · 금융위 본점: 아산시 둔포면 윤보선로 291
//   국민연금 사업장: 서울 서초구(사무소) · 카카오맵 등록 장소: 아산시 둔포면 윤보선로 291
// 제조소 주소는 허가 기록(산단공 공장등록 > 식약처 제조업)이 법적 근거라 그 시·도·시·군을
// '공장 지역'으로 삼는다. 그 지역 밖 주소(서울 사무소 등)는 후보에서 뺀다. 지역 안 주소 가운데
// 번지까지 있는 것을, 허가 기록 > 카카오맵 등록 장소 > 본점 > 연금 순으로, 다른 기록과 같은
// 읍·면·동이면 가산해 고른다. 고른 주소는 건축물대장 열쇠(법정동코드+지번)로 이어진다.
const SITE_SRC = { factory: '공장등록(산단공)', maker: '제조업 허가(식약처)', place: '카카오맵 등록 장소', hq: '본점(금융위 등기)', nps: '연금 사업장' };
// 의약품안전나라 제조소(ned)는 '화장품을 만드는 곳'으로 받은 허가 주소라 가장 앞세운다.
// 산단공 공장등록은 그 법인이 가진 아무 공장이어도 올라온다 — 리더스코스메틱은 공장등록이
// 골판지상자 공장(안산 505호)이었고 화장품 제조소는 안성이었다. 그래서 공장등록보다 위에 둔다.
const SITE_W = { ned: 12, factory: 9, maker: 5, place: 4, hq: 2, nps: 1 };
const siteRegion = (p) => (p && p.sido ? [p.sido, p.sgg, p.emd].filter(Boolean).join(' ') : '');
const sameArea = (a, p) => !!(a && a.sido && p && p.sido === a.sido && (!a.sgg || !p.sgg || a.sgg === p.sgg));
// 카카오맵에서 상호로 등록 장소 찾기 — 공장 지역을 알면 그 시·군 안의 것만 받는다
async function kakaoPlaceOf(name, area) {
  const nm = stripCorp(name);
  if (bldCompact(nm).length < 2) return null;
  const q = area && area.sgg ? `${area.sgg.replace(/(시|군|구)$/, '')} ${nm}` : nm;
  let docs = [];
  try { docs = ((await proxyOnlyGet('kakaoKeyword', { query: q, size: '10' })) || {}).documents || []; } catch { return null; }
  const key = bldCompact(nm);
  const hits = docs.filter((d) => bldCompact(stripCorp(d.place_name)).includes(key)
    && (!area || sameArea(area, nbAddrParts(d.address_name || d.road_address_name))));
  // 같은 이름의 카페·매장보다 화장품·제조 업종을 먼저
  hits.sort((a, b) => (/화장품|제조|공장|산업/.test(b.category_name || '') ? 1 : 0) - (/화장품|제조|공장|산업/.test(a.category_name || '') ? 1 : 0));
  const d = hits[0];
  if (!d) return null;
  return { addr: d.road_address_name || d.address_name, jibun: d.address_name || '', place: d.place_name, category: d.category_name || '', url: d.place_url || '' };
}
async function pickFactorySite({ name, fAddr, mAddr, mAddrs, nedAddrs, hqAddr, npsAddr }) {
  const makers = (mAddrs && mAddrs.length ? mAddrs : [mAddr]).filter(Boolean);
  const ned = new Set(nedAddrs || []);
  const cands = [['factory', fAddr], ...makers.map((a) => ['maker', a]), ['hq', hqAddr], ['nps', npsAddr]]
    .filter(([, a]) => a && String(a).trim())
    .map(([src, addr]) => ({ src, addr: String(addr).trim() }));
  cands.forEach((c) => { c.p = nbAddrParts(c.addr); c.full = isFullAddr(c.addr); if (c.src === 'maker' && ned.has(c.addr)) c.ned = true; });
  // 제조소가 여러 시·군에 있으면(코스맥스: 화성·평택) 그 지역들이 모두 공장 지역이다.
  // 화장품 제조소(ned)가 있으면 그 지역을 기준으로 삼는다 — 공장등록이 다른 업종 공장일 수 있다.
  const anchorsAll = cands.filter((c) => (c.src === 'factory' || c.src === 'maker') && c.p.sido);
  const anchors = anchorsAll.some((c) => c.ned) ? anchorsAll.filter((c) => c.ned) : anchorsAll;
  const anchorC = anchors[0] || null;
  const area = anchorC ? anchorC.p : null;
  const inAnyArea = (p) => anchors.some((a) => sameArea(a.p, p));
  const place = await kakaoPlaceOf(name, area).catch(() => null);
  if (place && place.addr) {
    const c = { src: 'place', addr: place.addr, jibun: place.jibun, place, p: nbAddrParts(place.addr), full: isFullAddr(place.addr) || isFullAddr(place.jibun) };
    cands.push(c);
  }
  cands.forEach((c) => {
    c.inArea = area ? inAnyArea(c.p) : null;
    c.agree = cands.filter((o) => o !== c && o.p.sido && o.p.sido === c.p.sido && o.p.sgg === c.p.sgg && (!c.p.emd || !o.p.emd || o.p.emd === c.p.emd)).map((o) => o.src);
    c.score = (c.full ? 20 : 0) + (c.inArea === false ? -100 : 0) + (c.ned ? SITE_W.ned : SITE_W[c.src]) + c.agree.length * 2;
  });
  const ranked = cands.slice().sort((a, b) => b.score - a.score);
  // 공장 지역 밖 주소는 번지가 있어도 고르지 않는다 — 지역 안 주소가 시·군까지만 있으면 그것을 쓴다
  const pick = ranked.find((c) => c.full && c.inArea !== false) || ranked.find((c) => c.inArea !== false) || ranked[0] || null;
  if (!pick) return null;
  const why = [];
  if (area) {
    const regs = [...new Set(anchors.map((a) => siteRegion({ sido: a.p.sido, sgg: a.p.sgg })))];
    why.push(`허가 기록상 공장 지역 ${regs.join('·')} (${anchorC.ned ? '제조업 허가(의약품안전나라)' : SITE_SRC[anchorC.src]})`);
  }
  if (pick.ned) why.push('화장품 제조업 허가에 적힌 제조소 주소');
  else if (pick.src === 'factory' && cands.some((c) => c.ned && c.full)) why.push('공장등록 주소 — 화장품 제조소와 다를 수 있습니다');
  const nMk = cands.filter((c) => c.src === 'maker' && c.full).length;
  if (nMk > 1) why.push(`식약처 등록 제조소 ${nMk}곳 중 하나 — 나머지는 '공장 면적' 탭에서 합산할 수 있습니다`);
  if (pick.agree.length) why.push(`${[...new Set(pick.agree.map((s) => SITE_SRC[s]))].join('·')}와 같은 지역`);
  if (!pick.full) why.push('번지까지 있는 주소가 없어 시·군 단위로만 확인');
  return {
    addr: pick.addr, src: pick.src, label: pick.ned ? '제조업 허가(의약품안전나라)' : SITE_SRC[pick.src], why: why.join(' · '),
    area: area ? siteRegion({ sido: area.sido, sgg: area.sgg }) : null,
    place: place || null,
    cands: ranked.map((c) => ({ src: c.src, label: c.ned ? '제조업 허가(의약품안전나라)' : SITE_SRC[c.src], addr: c.addr, full: c.full,
      state: c === pick ? 'pick' : c.inArea === false ? 'out' : !c.full ? 'partial' : 'alt' })),
  };
}
// 선정 주소로 건축물대장을 찾고, 비면 공장 지역 안의 다른 번지 주소로 이어서 찾는다
async function bldAreaForSite(site, name) {
  if (!site) throw new Error('공장 주소 없음');
  const tries = [site.addr, ...site.cands.filter((c) => c.state === 'alt' && c.full).map((c) => c.addr)];
  if (site.place && site.place.jibun) tries.push(site.place.jibun);
  const seen = new Set(); const lots = new Set(); let firstErr = null;
  for (const a of tries) {
    const k = bldCompact(String(a).replace(/\([^)]*\)/g, ''));
    if (!a || seen.has(k)) continue;
    seen.add(k);
    try { return { ...(await bldAreaLookup(a, { name, seen: lots })), queried: a }; } catch (e) {
      if (e.dup) continue;
      if (/프록시|활용신청|NOT_REGISTERED|401|403/.test(e.message)) throw e;
      if (!firstErr) firstErr = e;
    }
  }
  throw firstErr || new Error('건축물대장 조회 실패');
}

// ── 여러 필지 합산 · 사용자가 고친 면적 주소 ──
// 공장이 여러 필지에 걸쳐 있으면 필지마다 대장이 따로 있다. 필지별 결과를 같은 지번은 한 번만 세어
// 더하고, 필지별 내역(parts)을 남겨 '공장 면적' 탭에서 하나씩 보이고 뺄 수 있게 한다.
function bldCombine(list, extra = {}) {
  const seen = new Set();
  const ps = list.filter((p) => p && p.jibun && !seen.has(p.jibun) && seen.add(p.jibun));
  if (!ps.length) return null;
  const s = (k) => ps.reduce((a, p) => a + (p[k] || 0), 0);
  const p0 = ps[0];
  return {
    ...p0,
    arch: s('arch'), tot: s('tot'), plat: s('plat'), factoryArch: s('factoryArch'), factoryTot: s('factoryTot'),
    bldgCount: s('bldgCount'), factoryCount: s('factoryCount'),
    purposes: [...new Set(ps.flatMap((p) => p.purposes || []))],
    collective: ps.some((p) => p.collective),
    firstApr: ps.map((p) => p.firstApr).filter(Boolean).sort()[0] || null,
    bldgs: ps.flatMap((p) => (p.bldgs || []).map((b) => ({ ...b, lotOf: p.jibun }))),
    jibun: ps.map((p) => p.jibun).join(' · '),
    parts: ps.map((p) => ({ queried: p.queried, jibun: p.jibun, keyJibun: p.keyJibun, matchedBy: p.matchedBy, key: p.key, road: p.road,
      arch: p.arch, tot: p.tot, plat: p.plat, factoryArch: p.factoryArch, factoryTot: p.factoryTot,
      bldgCount: p.bldgCount, factoryCount: p.factoryCount, purposes: p.purposes, collective: p.collective, firstApr: p.firstApr,
      bldgs: p.bldgs, src: p.src })),
    ...extra,
  };
}
// 업체별로 고친 면적 주소 { addr, lots:[추가 필지 주소] } — 다음 조회에도 그대로 쓴다
const AREA_OV_KEY = 'vs_area_addr';
const areaOvId = (name) => bldCompact(stripCorp(name || ''));
function areaOvGet(name) {
  try { const all = JSON.parse(localStorage.getItem(AREA_OV_KEY) || '{}'); return all[areaOvId(name)] || null; } catch { return null; }
}
function areaOvSet(name, v) {
  try {
    const all = JSON.parse(localStorage.getItem(AREA_OV_KEY) || '{}');
    if (v && (v.addr || (v.lots && v.lots.length))) all[areaOvId(name)] = v; else delete all[areaOvId(name)];
    localStorage.setItem(AREA_OV_KEY, JSON.stringify(all));
  } catch { /* 저장 차단 — 이번 화면에서만 적용 */ }
}
// 본 필지 결과(main) + 추가 필지 주소들 → 필지별 조회 후 합산. 추가 필지가 안 잡히면 사유를 남긴다.
async function bldWithLots(main, lots, name, extra = {}) {
  const got = lots.length
    ? await mapLimit(lots, 2, (a) => bldAreaLookup(a, { name }).then((d) => ({ ...d, queried: a })).catch((e) => ({ err: e.message, queried: a })))
    : [];
  return bldCombine([main, ...got.filter((g) => !g.err)], {
    ...extra, lots: lots.slice(),
    failedLots: got.filter((g) => g.err).map((g) => ({ addr: g.queried, err: g.err })),
  });
}

async function kakaoTravel(destAddr) {
  if (!getProxy()) throw new Error('프록시 미설정');
  if (!destAddr) throw new Error('방문 주소 없음');
  if (!_kolmarCoord) _kolmarCoord = await kakaoGeocode(KOLMAR_ADDR); // 실패(401 등) 시 여기서 throw
  if (!_kolmarCoord) throw new Error('기준점(한국콜마) 좌표 변환 실패');
  const dest = await kakaoGeocodeFlex(destAddr, { exact: true });
  if (!dest) throw new Error(`방문지 주소가 번지까지 확인되지 않아 거리를 재지 않았습니다: ${destAddr}`);

  // 1순위: 모빌리티 실측
  try {
    const dir = await proxyOnlyGet('kakaoDirections', {
      origin: `${_kolmarCoord.lng},${_kolmarCoord.lat}`,
      destination: `${dest.lng},${dest.lat}`,
    });
    const route = dir && dir.routes && dir.routes[0];
    if (route && (route.result_code == null || route.result_code === 0) && route.summary) {
      // 카카오는 통행료·택시요금도 함께 준다. 여태 거리·시간만 쓰고 버렸는데, 왕복 통행료는
      // 방문 품의를 올릴 때 바로 필요한 숫자다.
      const toll = route.summary.fare && isFinite(Number(route.summary.fare.toll))
        ? Number(route.summary.fare.toll) : null;
      return { km: Math.round(route.summary.distance / 1000), min: Math.round(route.summary.duration / 60),
        toll: toll && toll > 0 ? toll : null, method: 'navi', dest, destAddr };
    }
  } catch { /* 모빌리티 미이용 → 좌표 기반 추정으로 폴백 */ }

  // 2순위: 정확 좌표 하버사인 × 도로우회계수(1.3), 평균 62km/h
  const straight = haversineKm(_kolmarCoord.lat, _kolmarCoord.lng, dest.lat, dest.lng);
  if (straight < 1.5) return { km: 0, min: 0, same: true, method: 'coord', dest, destAddr };
  const km = Math.round(straight * 1.3);
  return { km, min: Math.round((km / 62) * 60), method: 'coord', dest, destAddr };
}

// 응답에서 아이템 배열 추출 (공통 중첩 경로들 시도)
function itemsOf(data) {
  const paths = [
    (d) => d && d.response && d.response.body && d.response.body.items && d.response.body.items.item,
    (d) => d && d.body && d.body.items,
    (d) => d && d.items,
  ];
  for (const p of paths) {
    const v = p(data);
    if (v != null) return Array.isArray(v) ? v : [v].filter(Boolean);
  }
  return [];
}

// 레코드에서 키 패턴에 맞는 첫 값 추출(식약처 필드명이 API마다 달라 견고 추출)
function pickByKey(rec, re) {
  for (const [k, v] of Object.entries(rec || {})) {
    if (v == null || String(v).trim() === '') continue;
    if (re.test(k)) return String(v).trim();
  }
  return null;
}
// 식약처 화장품제조업(CsmtcsMfcrtrInfoService02 — 2026-12 01 폐기, 02로 이전) — 제조소(공장) 한 곳당 한 건, 전체 약 3.3만 건.
// 실제 응답을 진단 워크플로우(diag-mfds)로 확인했다(2026-10):
//   항목 = INDUTY · ENTP_SEQ · ENTP_NAME · ENTP_PERMIT_DATE · FACTORY_ADDR · BIZRNO
//   FACTORY_ADDR는 '경기도 평택시'처럼 시·군·구까지만 준다 — 도로명·번지는 공개 API에 없다.
//   상호 필터는 entp_name만 먹는다. bssh_nm·entpName 등은 무시되고 무필터 500건이 와서 시간만 잡아먹었다.
// 번지까지 있는 제조소 주소는 의약품안전나라 업체정보(nedrugMaker)에서 따로 받는다.
// 주의: numOfRows 최대 500(초과 시 전체 호출 거부).
const MAKER_NAME_PARAMS = ['entp_name'];
// ── 의약품안전나라 화장품제조업 업체정보 ──
// 공개 API에 없는 '번지까지 있는 제조소 주소'와 업허가번호가 여기 있다(사용자가 보는 그 화면).
//   목록: /pbp/CCBBA01/getList?cobCode=V(화장품제조)&entpName=상호 → 업체명·업종·허가일자·주소(제조소 전부를 한 줄로)
//   상세: getItem?…&entpSeq= → 업허가번호와 공장정보 표(제조소 한 곳당 한 줄)
// 화면을 읽는 것이라 구조가 바뀌면 조용히 빈 값이 된다 — 그때는 공개 API 값으로 물러선다.
const NEDRUG = 'https://nedrug.mfds.go.kr';
const nedTxt = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function nedrugListRows(html) {
  return [...String(html || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => {
    const tr = m[1];
    const href = (tr.match(/href=["']([^"']*getItem[^"']*)["']/i) || [])[1];
    if (!href) return null;
    const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => nedTxt(x[1]));
    // 순번 · 업체명 · 업종 · 허가일자 · 주소
    return { href: href.replace(/&amp;/g, '&'), name: tds[1] || '', induty: tds[2] || '', date: tds[3] || '', addr: tds[4] || '',
      seq: (href.match(/entpSeq=(\d+)/) || [])[1] || '' };
  }).filter(Boolean);
}
// 식약처 행정처분(화장품) — 의약품안전나라 「행정처분정보」 목록을 업체명으로 받아, 이름이 같은 업체의 처분만 남긴다.
// 공개 기간(공개종료일자)이 지난 처분은 목록에서 빠지므로 '지금 공개 중인 처분'이다.
async function adminLookup(name) {
  const key = stripCorp(name || '').replace(/\s/g, '');
  if (key.length < 2) return { items: [], q: name };
  const url = `${NEDRUG}/pbp/CCBAO01/getList?searchYn=true&page=1&limit=50&searchTypeCode=C&entpName=${encodeURIComponent(stripCorp(name).trim())}`;
  const r = await proxyOnlyGet('fetchPage', { url });
  const html = String((r && r.text) || '');
  if (!/행정처분/.test(html)) throw new Error('의약품안전나라 응답 없음');
  const items = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => {
    const tr = m[1].replace(/<span class="s-th">[\s\S]*?<\/span>/gi, '');
    const href = (tr.match(/href=["']([^"']*dispsApplySeq=\d+[^"']*)["']/i) || [])[1];
    if (!href) return null;
    const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => nedTxt(x[1]));
    return { name: tds[1] || '', item: tds[2] || '', disp: tds[3] || '', date: tds[4] || '', end: tds[5] || '', link: `${NEDRUG}${href.replace(/&amp;/g, '&')}` };
  }).filter((x) => x && stripCorp(x.name).replace(/\s/g, '') === key);
  return { items, q: name, url };
}
// 법원 회생·파산 공고 — 매일 모아 둔 data/court/insolvency.json(법인회생·법인파산)에서 채무자명이 같은 사건을 찾는다.
// 공고에는 사업자번호가 없어 상호로만 맞춘다(괄호 속 영문 표기·법인격은 떼고 비교).
let _courtP = null;
const courtNorm = (v) => stripCorp(String(v || '').replace(/\([^)]*\)/g, '')).replace(/\s/g, '');
async function courtLookup(name) {
  if (!_courtP) _courtP = fetch(`data/court/insolvency.json?v=${BUILD}-${new Date().toISOString().slice(0, 10)}`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const d = await _courtP;
  if (!d) throw new Error('회생·파산 공고 자료 없음');
  const key = courtNorm(name);
  const hits = key.length >= 2 ? (d.rows || []).filter((x) => courtNorm(x.n) === key) : [];
  return { hits, at: d.at, cases: d.cases, courts: d.courts };
}
function nedrugDetail(html) {
  const h = String(html || '');
  const t = nedTxt(h);
  const permitNo = (t.match(/업허가번호\s*([0-9A-Za-z-]+)/) || [])[1] || null;
  // 공장정보 표 — '공장정보' 뒤의 행들. 머리줄(th)은 건너뛴다.
  const at = h.search(/공장정보/);
  const seg = at >= 0 ? h.slice(at, at + 20000) : '';
  const factories = [...seg.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => nedTxt(x[1])))
    .filter((tds) => tds.length >= 2 && /(시|군|구|도)\s/.test(tds[1]))
    .map((tds) => ({ name: tds[0] && tds[0] !== 'N/A' ? tds[0] : '', addr: tds[1] }));
  return { permitNo, factories };
}
// '경기도 화성시 만세구 향남읍 제약공단1길 27 , 2길 46, 경기도 평택시 청북읍 고렴산단로 51, 1동, 2동, …'
// 처럼 한 줄에 여러 제조소가 이어진 주소를 곳별로 나눈다. 쉼표 뒤가
//   시·도로 시작 → 새 주소 / '2길 46'처럼 길 번호만 → 앞 주소의 도로 이름을 이어 새 주소 /
//   '○○로 12' → 앞 주소의 읍·면·동까지 붙여 새 주소 / 그 밖('1동', '2층') → 앞 주소의 상세
function splitSiteAddrs(str) {
  const SIDO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/;
  const out = [];
  String(str || '').split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean).forEach((tok) => {
    const prev = out[out.length - 1];
    if (SIDO.test(tok) || !prev) { out.push({ base: tok, detail: [] }); return; }
    const road = prev.base.match(/^(.*?\s)([가-힣A-Za-z0-9]+?)(\d+)(번?길)\s*\d/);         // 제약공단1길 27 → 앞부분·도로 이름
    if (/^\d+번?길\s*\d/.test(tok) && road) { out.push({ base: `${road[1]}${road[2]}${tok}`, detail: [] }); return; }
    const region = prev.base.match(/^(.*?(?:읍|면|동|가)\s)/) || prev.base.match(/^(.*?(?:시|군|구)\s)/);
    if (/^[가-힣A-Za-z0-9]+(?:로|길)\s*\d/.test(tok) && region) { out.push({ base: `${region[1]}${tok}`, detail: [] }); return; }
    prev.detail.push(tok);
  });
  // 도로명 번호 뒤의 동·층('1동 1층 일부')은 주소가 아니라 상세다 — 좌표·건축물대장은 번호까지로 찾는다
  return out.map((o) => {
    const base = o.base.replace(/\s+/g, ' ').trim();
    const m = base.match(/^(.*?(?:로|길)\s*\d+(?:-\d+)?)(?:\s+(.+))?$/);
    return m ? { addr: m[1], detail: [m[2], ...o.detail].filter(Boolean).join(', ') } : { addr: base, detail: o.detail.join(', ') };
  });
}
// 이름이 같은 업체가 둘 이상일 수 있다(이시스코스메틱 김포 · (주)이시스코스메틱 시흥) — 법인격을 떼면 같아져
// 예전에는 첫 줄의 주소를 썼다. 식약처 업체 일련번호(entpSeq) → 허가일 → 사업자번호(제조업 명단) 순으로 이 업체 줄을 고른다.
async function nedrugSeqHint(hint, name) {
  const h = { ...(hint || {}) };
  if (h.seq) return h;
  const bz = String(h.bz || '').replace(/\D/g, '');
  if (bz.length === 10 && typeof nbLedger === 'function') {
    const led = await nbLedger().catch(() => null);
    const mine = (led || []).filter((r) => r.bz === bz);
    const key = stripCorp(name).replace(/\s/g, '');
    const hit = mine.find((r) => stripCorp(r.n).replace(/\s/g, '') === key) || (mine.length === 1 ? mine[0] : null);
    if (hit) { h.seq = hit.id; h.pdate = h.pdate || hit.p; }
  }
  return h;
}
async function nedrugMakerRaw(name, hint0) {
  const hint = await nedrugSeqHint(hint0, name);
  const key = stripCorp(name).replace(/\s/g, '');
  if (key.length < 2) return null;
  const listUrl = `${NEDRUG}/pbp/CCBBA01/getList?searchYn=true&page=1&limit=50&cobCode=V&entpName=${encodeURIComponent(stripCorp(name))}`;
  const lr = await proxyOnlyGet('fetchPage', { url: listUrl });
  const rows = nedrugListRows(lr && lr.text);
  const nk = (s) => stripCorp(s).replace(/\s/g, '');
  const exact = rows.filter((r) => nk(r.name) === key);
  // 예전에는 결과가 한 줄이면 이름이 달라도(화인글로벌 → 화인글로벌랩) 그 업체로 봤다 — 같은 상호만
  const d8 = (v) => String(v || '').replace(/\D/g, '').slice(0, 8);
  const bySeq = hint.seq ? rows.find((r) => r.seq === String(hint.seq)) : null;
  const byDate = !bySeq && hint.pdate ? exact.filter((r) => d8(r.date) === d8(hint.pdate)) : [];
  const hit = bySeq || (byDate.length === 1 ? byDate[0] : null) || (exact.length === 1 ? exact[0] : null);
  // 같은 이름이 여럿인데 어느 업체인지 가리지 못하면 남의 주소를 쓰지 않는다
  if (!hit) return { found: false, ambiguous: exact.length > 1, rows: rows.map((r) => r.name), url: listUrl };
  let det = { permitNo: null, factories: [] };
  try { const d = await proxyOnlyGet('fetchPage', { url: `${NEDRUG}${hit.href}` }); det = nedrugDetail(d && d.text); } catch { /* 목록 주소로 */ }
  // 공장정보 표가 있으면 그 줄들을, 없으면 목록의 한 줄 주소를 나눠 쓴다. 표의 한 줄에도 여러 곳이 이어질 수 있어 다시 나눈다.
  const src = det.factories.length ? det.factories.map((f) => f.addr) : [hit.addr];
  const seen = new Set();
  const sites = src.flatMap(splitSiteAddrs).filter((x) => x.addr && !seen.has(x.addr) && seen.add(x.addr));
  return { found: true, name: hit.name, induty: hit.induty, permitDate: hit.date, permitNo: det.permitNo, addrLine: hit.addr,
    sites, entpSeq: hit.seq, url: `${NEDRUG}${hit.href}`, others: exact.length > 1 ? exact.length - 1 : 0, by: bySeq ? 'seq' : byDate.length === 1 ? 'date' : 'name' };
}
const nedrugMaker = (name, hint) => memoAsync(`ned|${stripCorp(name)}|${(hint && (hint.seq || hint.bz || hint.pdate)) || ''}`, 600000, () => nedrugMakerRaw(name, hint));

// 후보 추천(mfdsCandidates)과 리포트 조립(finishLive)이 같은 상호로 연달아 부른다 — 10분간 한 벌로
const makerLookup = (nm) => memoAsync(`maker|${nm}`, 600000, () => makerLookupRaw(nm));
async function makerLookupRaw(nm) {
  const settled = await Promise.allSettled(
    MAKER_NAME_PARAMS.map((p) => proxyOnlyGet('maker', { [p]: nm, numOfRows: '500' })),
  );
  const merged = [];
  const seen = new Set();
  const sale = [];                   // 같은 응답의 책임판매업 기록 — 이 회사가 브랜드(책임판매) 허가도 가졌는지
  let anyOk = false, lastErr = '';
  for (const s of settled) {
    if (s.status !== 'fulfilled') { lastErr = String(s.reason && s.reason.message || s.reason); continue; }
    anyOk = true;
    listOf(s.value, ['response.body.items.item', 'body.items', 'items']).map((r) => (r && r.item && typeof r.item === 'object' ? r.item : r))
      .filter((r) => r && /책임판매/.test(String(r.INDUTY || ''))).forEach((r) => { if (sale.length < 50) sale.push(r); });
    // 항목이 { item: {...} }로 한 겹 싸여 오는 응답도 있다 — 벗겨서 쓴다
    // 이 API에는 제조업 말고 책임판매업(2.8만 건)·맞춤형판매업도 섞여 온다(진단 2026-10: 화장품제조 4,318 ·
    // 화장품책임판매 28,374 · 맞춤형화장품판매 234). 업종이 '제조'가 아니면 제조업 등록으로 보지 않는다.
    const list = listOf(s.value, ['response.body.items.item', 'body.items', 'items']).map((r) => (r && r.item && typeof r.item === 'object' ? r.item : r))
      .filter((r) => !r || r.INDUTY == null || (/제조/.test(String(r.INDUTY)) && !/판매/.test(String(r.INDUTY))));
    for (const r of list) {
      const sig = JSON.stringify(r);
      if (seen.has(sig)) continue;      // 후보키 간 중복 제거
      seen.add(sig);
      merged.push(r);
      if (merged.length >= 4000) break; // 안전 상한
    }
    if (merged.length >= 4000) break;
  }
  if (!anyOk) throw new Error(lastErr || '식약처 제조업 조회 실패');
  // 상호 키가 하나도 안 먹으면 위 응답은 '무필터 첫 500건'이라, 명단 뒤쪽(최근 허가 업체)은
  // 영영 안 걸린다(에스제이바이오: 2026-03 허가 → 제조업 미등록으로 보임). 이 업체가 안 보이면
  // 식약처 명단 전체(근처 업체 탭과 같은 세션 캐시)에서 다시 찾는다.
  let register = null;
  if (!matchByNameApp(nm, merged) && typeof nbMfdsAll === 'function') {
    try {
      const all = await nbMfdsAll();
      const key = nbNorm(nm);
      const hits = key.length >= 2 ? all.list.filter((x) => x.key && (x.key === key || (key.length >= 3 && x.key.includes(key)))) : [];
      // 공개 API 응답에 없고 주간 명단에만 있는 업체는 raw가 없다. 예전에는 여기서 그냥 버려
      // 제조업 등록이 '없음'으로 나왔다(대전 (주)에이텍: 명단에는 있는데 리포트에선 미등록).
      // 명단이 가진 값(상호·주소·사업자번호·허가일)으로 레코드를 만들어 넣는다.
      hits.forEach((x) => {
        merged.unshift(x.raw || {
          INDUTY: '화장품제조업', ENTP_NAME: x.nm, FACTORY_ADDR: x.addr || '',
          BIZRNO: x.bz || '', ENTP_PERMIT_DATE: x.pdate || '', _fromLedger: true,
        });
      });
      register = { searched: true, total: all.total, size: all.list.length, full: all.full, hits: hits.length };
    } catch (e) { register = { searched: false, err: e && e.message ? e.message : String(e) }; }
  }
  return { items: merged, register, sale };
}

// 주소의 시·도 + 시·군·구만 뽑는다 — 같은 상호를 가른 기준은 결국 '어느 동네 회사인가'다
function regionKeyOf(addr) {
  const m = String(addr || '').match(/^\s*([가-힣]+(?:특별자치시|특별자치도|특별시|광역시|도))\s*([가-힣]+[시군구])?/);
  if (!m) return '';
  const sido = m[1].replace(/(특별자치시|특별자치도|특별시|광역시|도)$/, '').slice(0, 2);
  return `${sido}|${m[2] || ''}`;
}
// 금융위 법인 후보를 보여 줄 때는 식약처 화장품제조업 등록업체를 반드시 함께 올린다.
// 예전에는 금융위에 동명 법인이 둘 이상이면 식약처를 아예 묻지 않아, 금융위에 없는 제조사는
// 고를 방법이 없었다((주)에이텍: 금융위 4곳 모두 다른 회사, 실제 제조사는 대전 — 조회 불가).
// 주간 수집 명단(제조업 전체, 정적 파일)에서 바로 후보를 만든다 — 공개 API를 수십 쪽 넘기는 것보다
// 훨씬 빠르다(후보 단계 9초 → 1초 안팎). 명단을 못 읽으면 null → 예전 방식으로.
// 업종·지역 일반어를 뗀 상호의 핵심 — '모나미화장품'·'모나미코스메틱' → '모나미', '콜마한국'·'한국콜마' → '콜마'
// 업체를 가르는 고유한 부분만 남겨 표기 차이(화장품↔코스메틱, 앞뒤 바뀐 한국)를 흡수한다.
const NAME_GENERIC = /화장품|코스메틱스|코스메틱|코스메디칼|코스메슈티컬|cosmetics?|뷰티|beauty|한국|코리아|korea|인터내셔널|international|글로벌|global|주식회사|\(주\)|㈜/gi;
function nameCore(s) { return String(s || '').replace(NAME_GENERIC, '').replace(/[\s·.,&()\-]/g, '').toLowerCase(); }
window.nameCore = nameCore;
async function ledgerCandidates(name) {
  if (typeof nbLedger !== 'function') return null;
  let led = await nbLedger().catch(() => null);
  if (!led || !led.length) return null;
  // 주간 명단 뒤에 들어온 업체 — 대시보드 「최신 자료 조회(현시점)」로 찾은 신규를 후보 명단에 더한다
  const liveAdd = (typeof mkState !== 'undefined' && mkState.live && mkState.live.added) || [];
  if (liveAdd.length) led = [...led, ...liveAdd.map((r) => ({ n: r.n, a: r.a, bz: r.bz || null, p: r.p, live: true }))];
  const key = nbNorm(name);
  if (key.length < 2) return [];
  const kc = nameCore(key);
  const seen = new Set(), out = [];
  led.forEach((r) => {
    const k = nbNorm(r.n);
    if (!k) return;
    let score = 0, why = '';
    if (k === key) { score = 1; why = '입력한 이름과 같음'; }
    else if (k.includes(key)) { score = 0.9 - Math.min(0.2, (k.length - key.length) * 0.03); why = `입력한 「${stripCorp(name).trim()}」을 이름에 포함`; }
    else if (key.length >= 3 && k.length >= 2 && key.includes(k)) { score = 0.75; why = '입력한 이름의 일부와 같음'; }
    else if (kc.length >= 2 && nameCore(k) === kc) { score = 0.86; why = `업종·지역 표기를 뺀 이름 「${kc}」이 같음`; }
    else if (kc.length >= 2 && nameCore(k).includes(kc)) { score = 0.8 - Math.min(0.15, (nameCore(k).length - kc.length) * 0.03); why = `업종·지역 표기를 뺀 「${kc}」을 이름에 포함`; }
    else {
      const sim = nameSimilarity(key, k);
      if (sim >= 0.66) { score = sim * 0.85; why = `표기 유사 ${Math.round(sim * 100)}%`; }
    }
    if (!score) return;
    const dk = r.bz ? `bz|${r.bz}` : `${k}|${String(r.ad || r.a || '').replace(/\s/g, '').slice(0, 12)}`;
    if (seen.has(dk)) return;
    seen.add(dk);
    out.push({ corpNm: r.n, addr: r.ad || r.a || '', bzno: r.bz || null, seq: r.id || null,
      pdate: fmtDate(String(r.p || '').replace(/\D/g, '')) || null, mfds: true, ledger: true,
      _exact: score === 1, _score: score, st: r.st || null, _why: `${r.live ? `${why} · 주간 집계 이후 신규(현시점 대조)` : why}${r.st ? ` · 의약품안전나라 「${r.st}」 표시 업체` : ''}` });
  });
  return out.sort((a2, b2) => b2._score - a2._score).slice(0, 12);
}
async function withMfdsCands(fsc, name) {
  let mf = [];
  try { mf = (await ledgerCandidates(name)) || await mfdsCandidates(name); } catch { return fsc; }
  if (!mf.length) return fsc;
  const nk = (v) => stripCorp(v || '').replace(/\s/g, '');
  const bz = (v) => String(v || '').replace(/\D/g, '');
  const same = (a, b) => (bz(a.bzno) && bz(a.bzno) === bz(b.bzno))
    || (nk(a.corpNm) === nk(b.corpNm) && !!regionKeyOf(a.addr) && regionKeyOf(a.addr) === regionKeyOf(b.addr));
  // 같은 회사면 '식약처 등록' 표시를 금융위 후보에 얹고, 없는 제조사는 후보로 추가한다
  const out = fsc.map((c) => {
    const hit = mf.find((m) => same(m, c));
    return hit ? { ...c, mfds: true, lcns: c.lcns || hit.lcns, addr: c.addr || hit.addr, bzno: c.bzno || hit.bzno } : c;
  });
  const extra = mf.filter((m) => !out.some((c) => same(m, c)));
  // 찾는 건 화장품 제조사다 — 제조업 허가가 확인된 업체를 앞에 세운다
  return [...out, ...extra].sort((a, b) => (b.mfds ? 1 : 0) - (a.mfds ? 1 : 0));
}

// 식약처 화장품제조업 등록업체 기준 후보 — 상호명으로 조회해 등록 업체명(중복제거) 목록화
async function mfdsCandidates(name) {
  let list = [];
  try { list = listOf(await makerLookup(name), ['items']); } catch { return []; }
  // 상호 실제 포함 레코드만(무필터 응답 노이즈 제거) — 후보가 남의 회사로 오염되지 않도록
  const nk = stripCorp(name).replace(/\s/g, '');
  if (nk.length >= 2) list = list.filter((r) => Object.values(r).some((v) => stripCorp(String(v == null ? '' : v)).replace(/\s/g, '').includes(nk)));
  const seen = new Set(); const out = [];
  for (const r of list) {
    // 공개 API의 업체명 칸은 ENTP_NAME이다 — 예전 정규식(_NM$)에 걸리지 않아 후보가 늘 0건이었다
    const nm = pickByKey(r, /BSSH_NM|CMPNY_NM|ENTRPS_?NM|ENTP_?NAME|MANF|업체|회사|제조사/i)
      || pickByKey(r, /_NM$|_NAME$/i);
    if (!nm) continue;
    const key = stripCorp(nm).replace(/\s/g, '');
    const addr0 = pickByKey(r, /ADDR|SITE|LOCP|소재지|주소/i);
    // 같은 상호라도 주소가 다르면 다른 회사다 — 상호만으로 묶으면 대전 업체가 판교 업체에 먹힌다
    const bz0 = String(findBznoIn(r) || '').replace(/\D/g, '');
    const dk = bz0.length === 10 ? `bz|${bz0}` : `${key}|${String(addr0 || '').replace(/\s/g, '').slice(0, 12)}`;
    if (key.length < 2 || seen.has(dk)) continue;
    seen.add(dk);
    out.push({
      corpNm: nm,
      rep: pickByKey(r, /PRSNL|PRSDNT|RPRSNTV|REPRE|대표/i),
      addr: addr0,
      // 허가'번호'만 — PERMIT_DATE(허가일)까지 집어 '허가 20121123'처럼 보이던 것을 가른다
      lcns: pickByKey(r, /LCNS_?NO|PRMISN_?NO|허가번호/i),
      pdate: fmtDate(String(pickByKey(r, /PERMIT_?DATE|PRMISN_?DE|허가일/i) || '').replace(/\D/g, '')) || null,
      // 사업자번호가 있으면 국세청·국민연금·보험·대기까지 정확히 이 회사로 조회할 수 있다
      bzno: (findBznoIn(r) || '') || null,
      mfds: true,
    });
    if (out.length >= 12) break;
  }
  // 공개 API에 없으면(최근 허가 등) 의약품안전나라 업체 검색으로 후보를 만든다
  if (!out.length) {
    try {
      const url = `${NEDRUG}/pbp/CCBBA01/getList?searchYn=true&page=1&limit=50&cobCode=V&entpName=${encodeURIComponent(stripCorp(name))}`;
      const r = await proxyOnlyGet('fetchPage', { url });
      nedrugListRows(r && r.text).filter((x) => stripCorp(x.name).replace(/\s/g, '').includes(nk)).slice(0, 12)
        .forEach((x) => out.push({ corpNm: x.name, rep: null, addr: x.addr, lcns: null, mfds: true, nedrug: true }));
    } catch { /* 의약품안전나라도 못 읽으면 후보 없음 */ }
  }
  return out;
}
// 식약처 후보 선택 시: 정확한 등록업체명으로 금융위 재조회(법인 매칭되면 법인/재무 확보) → 없으면 상호명 조회
// 금융위 법인을 사업자번호로 특정한다 — '(주)' 붙인/뗀 이름으로 100건씩 받아 합친 뒤 사업자번호가 같은 것.
// 상호 검색 첫 30건에 안 들어 법인번호(재무 조회 열쇠)를 놓치던 상장사(코스맥스)를 잡는다.
async function fscByBz(corpNm, bzno) {
  const bz = String(bzno || '').replace(/\D/g, '');
  if (bz.length !== 10 || !corpNm) return { pick: null, all: [] };
  const qs = [...new Set([corpNm, stripCorp(corpNm)].filter((q) => q && q.length >= 2))];
  const got = await mapLimit(qs, 2, (q) => proxyGet('corp', { name: q, rows: '100' }).then((d) => window.mapCorpCandidates(d)).catch(() => []));
  const seen = new Set(), all = got.flat().filter((x) => { const k = x.crno || x.bzno || x.corpNm; if (seen.has(k)) return false; seen.add(k); return true; });
  return { pick: all.find((x) => String(x.bzno || '').replace(/\D/g, '') === bz) || null, all };
}
async function finishLiveMfds(name, cand) {
  const nk = (s) => stripCorp(s || '').replace(/\s/g, '');
  // 후보 화면을 거치지 않고 불려도(다시 조회·자동 선택) 조회 근거가 비지 않게
  if (!cand._lookup) {
    cand._lookup = { typed: name, via: 'ledger', matched: cand.corpNm, bzno: cand.bzno || null, why: cand._why || null,
      basis: `식약처 화장품 제조업 허가 명단의 「${cand.corpNm}」${cand.bzno ? `(사업자 ${cand.bzno})` : ''}${cand.pdate ? ` · ${cand.pdate} 허가` : ''}` };
  }
  const bz = String(cand.bzno || '').replace(/\D/g, '');
  try {
    // '코스맥스(주)'처럼 법인격을 붙여 부르면 금융위가 엉뚱한 30건만 줘서 상장사도 놓쳤다(법인번호 미상 → 재무 없음).
    // 붙인 이름·뗀 이름으로 100건씩 받아 합치고, 사업자번호가 같은 법인을 먼저 고른다.
    const F = bz ? await fscByBz(cand.corpNm, bz) : { pick: null, all: window.mapCorpCandidates(await proxyGet('corp', { name: cand.corpNm, rows: '100' })) };
    const cc = F.all;
    // 사업자번호를 알고 있으면 번호가 다른 법인은 이름이 같아도 남의 회사다 — 후보에서 뺀다.
    // (2026-12 유엔에이: 명단의 684-87-03709 신설 법인이 금융위에 아직 없어, 이름이 같은 아산의 폐업 법인
    //  312-86-63260을 '동명이 하나뿐'이라며 골라 사업자 상태가 폐업자로 나왔다)
    const dgB = (v) => String(v || '').replace(/\D/g, '');
    const mine = cc.filter((x) => nk(x.corpNm) === nk(cand.corpNm) && !(bz.length === 10 && dgB(x.bzno).length === 10 && dgB(x.bzno) !== bz));
    // 동명 법인이 여럿일 때 아무거나 집으면 남의 회사 재무가 붙는다.
    // ① 사업자번호가 같은 법인 ② (번호가 빈 법인 중) 같은 시·군의 법인 ③ 동명이 하나뿐일 때만 그것.
    const pick = F.pick
      || (regionKeyOf(cand.addr) ? mine.find((x) => regionKeyOf(x.addr) === regionKeyOf(cand.addr)) : null)
      // 번호를 아는데 같은 번호의 법인이 없으면 '동명 하나뿐'으로 고르지 않는다 — 아래 번호 기반 조회로 간다
      || (bz.length !== 10 && mine.length === 1 ? mine[0] : null);
    if (pick) return await finishLive(cand.corpNm, { ...pick, bzno: pick.bzno || bz || null, _lookup: cand._lookup || null, seq: cand.seq || null, pdate: cand.pdate || null });
  } catch { /* 금융위 재조회 실패 → 상호·사업자번호 기반 */ }
  // 금융위에 없거나 특정 못 해도, 식약처가 준 사업자번호가 있으면 국세청·국민연금·보험까지 간다
  return await finishLive(cand.corpNm, { corpNm: cand.corpNm, bzno: bz || null, addr: cand.addr || null, _lookup: cand._lookup || null });
}

// 1단계: 기준정보(동명업체 후보) 조회 → {candidates} 또는 {report}
//  금융위 법인 후보 우선 → 없으면 식약처 등록업체 기준 후보 추천 → 그래도 없으면 상호명 조회
async function liveLookup(name) {
  // ── 사업자등록번호 입력/병기 지원 ── "143-81-19635" 또는 "코스맥스 143-81-19635"처럼
  //    번호가 섞이면 금융위 corp를 bzno로 직접 조회(동명 계열사 중 정확한 법인 특정 → 신뢰성↑)
  const bnoM = String(name).match(/(\d{3})-?(\d{2})-?(\d{5})/) || String(name).match(/(?<!\d)(\d{10})(?!\d)/);
  const bno = bnoM ? bnoM[0].replace(/\D/g, '') : null;
  const nameOnly = bno ? String(name).replace(bnoM[0], '').replace(/[\s,]+/g, ' ').trim() : String(name);
  const tryCorp = async (q, extra) => { try { return window.mapCorpCandidates(await proxyGet('corp', { ...(q ? { name: q } : {}), ...(extra || {}) })); } catch { return []; } };
  if (bno) {
    // (1) 금융위 corp를 bzno 파라미터로 직접 조회(지원 시 정확) …
    // 번호로 불러도 상류가 번호를 무시하고 아무 법인이나 줄 수 있다 — 번호가 실제로 같은 법인만 남긴다
    const sameBz = (c) => String(c.bzno || '').replace(/\D/g, '') === bno;
    const anchorL = { typed: name, via: 'bzno', matched: nameOnly || bno, bzno: bno, why: '입력한 사업자번호' };
    let byBno = (await tryCorp(null, { bzno: bno })).filter(sameBz);
    // (2) …미지원/0건이면 상호로 후보를 받아 bzno가 일치하는 법인을 선별(병기 조회 = 신뢰성↑).
    //     동명 계열사(코스맥스(주) vs 코스맥스엔비티) 중 요청한 사업자번호의 법인만 특정.
    if (!byBno.length && nameOnly) {
      const byName = await tryCorp(nameOnly);
      const exact = byName.filter((c) => String(c.bzno || '').replace(/\D/g, '') === bno);
      if (exact.length) byBno = exact;
      else if (byName.length) {
        // 금융위에 이 번호가 없어도 식약처 제조업 명단(주간 + 현시점 신규)에 같은 번호가 있으면 그 업체로 바로 간다
        const ledHit = ((await ledgerCandidates(nameOnly).catch(() => null)) || []).find((c) => String(c.bzno || '').replace(/\D/g, '') === bno);
        if (ledHit) return { report: await finishLiveMfds(nameOnly, ledHit) };
        // bzno가 후보에 없으면(금융위 미수록) 상호 후보를 그대로 제시 — 사용자가 선택
        // 이름이 같아도 번호가 다른 법인은 남의 회사 — 번호가 빈 법인 하나일 때만 그 법인으로, 아니면 번호로 조회한다
        const noBz = byName.filter((c) => !String(c.bzno || '').replace(/\D/g, ''));
        if (byName.length === 1 && noBz.length === 1) return { report: await finishLive(nameOnly, { ...noBz[0], bzno: bno, _lookup: anchorL }) };
        if (byName.every((c) => !sameBz(c))) return { report: await finishLive(nameOnly, { corpNm: nameOnly, bzno: bno, _lookup: anchorL }) };
        return { candidates: await withMfdsCands(byName, nameOnly), name: `${nameOnly} (사업자 ${bno})`, source: 'fsc' };
      }
    }
    if (byBno.length === 1) return { report: await finishLive(nameOnly || byBno[0].corpNm, { ...byBno[0], bzno: bno, _lookup: anchorL }) };
    if (byBno.length >= 2) {
      const hit = nameOnly ? matchByNameApp(nameOnly, byBno) : null;
      if (hit) return { report: await finishLive(nameOnly, { ...hit, bzno: bno, _lookup: anchorL }) };
      return { candidates: await withMfdsCands(byBno, nameOnly || bno), name: nameOnly || bno, source: 'fsc' };
    }
    // 금융위 법인 0건 → 사업자번호로 국세청·국민연금·식약처·집계까지 최대 조회(개인/소규모 대응)
    return { report: await finishLive(nameOnly || bno, { corpNm: nameOnly || bno, bzno: bno, _lookup: anchorL }) };
  }

  // ── 상호 조회 ── '(주)'를 빼고 치면 금융위가 0건을 주거나 엉뚱한 법인 하나만 주는 일이 잦다.
  // 그래서 법인 형태를 붙인 표기까지 처음부터 함께 불러 후보를 합친다.
  const typedCore = stripCorp(name).replace(/\s/g, '');
  const corpQs = [name];
  if (!/\(주\)|㈜|주식회사|유한회사|\(유\)/.test(name)) corpQs.push(`(주)${name}`, `주식회사 ${name}`, `${name} 주식회사`);
  const corpGot = await mapLimit(corpQs, 4, (q) => tryCorp(q));
  const pool = new Map();
  corpGot.forEach((list) => (list || []).forEach((c) => {
    const k = String(c.crno || c.bzno || c.corpNm);
    if (!pool.has(k)) pool.set(k, c);
  }));
  // 친 이름과 얼마나 닮았는지 — 법인격(주식회사·(주))은 떼고 본다
  const simOf = (c) => {
    const core = stripCorp(c.corpNm || '').replace(/\s/g, '');
    if (!core || !typedCore) return 0;
    if (core === typedCore) return 1;
    // 친 이름을 그대로 품고 있으면(리더스코스메틱 → 리더스코스메틱홀딩스) 길이 차만큼 낮춘다
    if (core.includes(typedCore)) return Math.max(0.8, typedCore.length / core.length);
    return nameSimilarity(typedCore, core);
  };
  let cands = [...pool.values()].map((c) => ({ ...c, _sim: simOf(c) })).sort((a2, b2) => b2._sim - a2._sim);
  const exact = cands.filter((c) => c._sim >= 0.995);

  // ★ 찾는 대상은 화장품 제조업 허가 업체다 — 금융위 법인 목록이 아니라 식약처 제조업 명단을 기준으로 고른다.
  //   예전에는 금융위에 같은 이름 법인이 하나 있으면 그대로 조회해, '(주)화인글로벌'(평택·폐업·제조업 허가 없음)이
  //   나오고 정작 제조업체 '(주)화인글로벌랩'은 추천조차 안 됐다.
  const dg = (v) => String(v || '').replace(/\D/g, '');
  const ledC = await ledgerCandidates(name).catch(() => null);
  if (ledC) {
    const exactL = ledC.filter((c) => c._exact);
    const nkeyL = (v) => stripCorp(v || '').replace(/\s/g, '');
    const fscOf = (l) => cands.find((c) => dg(c.bzno).length === 10 && dg(c.bzno) === dg(l.bzno));
    // 명단에 없는 금융위 법인 — 같은 이름이어도 화장품 제조업 허가가 없다. 참고로만 아래에 둔다
    const noLic = cands.filter((c) => c._sim >= 0.62 && !ledC.some((l) => dg(l.bzno).length === 10 && dg(l.bzno) === dg(c.bzno)))
      .map((c) => ({ ...c, noLicense: true }));
    if (exactL.length === 1) {
      const one = exactL[0];
      const alts = ledC.filter((c) => c !== one).slice(0, 5).map((c) => c.corpNm);
      const lookup = { typed: name, via: 'ledger', matched: one.corpNm, bzno: one.bzno, why: one._why,
        basis: `식약처 화장품 제조업 허가 명단의 「${one.corpNm}」${one.bzno ? `(사업자 ${one.bzno})` : ''}${one.pdate ? ` · ${one.pdate} 허가` : ''}`, alts };
      // 금융위 후보 첫 30건에 없으면 사업자번호로 한 번 더 찾는다 — 없으면 법인번호가 비어 재무를 못 부른다
      const f = fscOf(one) || (await fscByBz(one.corpNm, one.bzno).catch(() => ({}))).pick;
      // 비슷한 이름이 더 있거나, 사업자번호의 지금 법인명이 명단 이름과 다르면 바로 조회하지 않고 고르게 한다.
      // 한국콜마: 명단의 「한국콜마(주)」 사업자번호가 분할 뒤 「한국콜마홀딩스(주)」 것이라 지주사 리포트가 바로 나왔다.
      const renamed = !!(f && nkeyL(f.corpNm) !== nkeyL(one.corpNm));
      const others = ledC.filter((c) => c !== one), fscSim = noLic.filter((c) => !f || dg(c.bzno) !== dg(f.bzno));
      // 이름이 정말 가까운 것(이름을 품거나 80% 이상 같음)이 있을 때만 멈춘다 — 71% 정도의 먼 이름까지 묻지 않는다
      const close = [...others.filter((c) => (c._score || 0) >= 0.8), ...fscSim.filter((c) => (c._sim || 0) >= 0.8)];
      if (!renamed && !close.length) {
        return { report: await finishLive(one.corpNm, f ? { ...f, _lookup: lookup } : { corpNm: one.corpNm, bzno: one.bzno, addr: one.addr, _lookup: lookup }) };
      }
      // 분할·사명 변경 — 명단 이름과 똑같은 「지금 법인」이 따로 있으면 그쪽이 실제 제조사다.
      // 한국콜마: 명단 「한국콜마(주)」(307-81-02816)는 분할 뒤 한국콜마홀딩스 번호이고, 제조는 새 한국콜마(주)(307-81-38444)가 한다.
      const succ = renamed ? fscSim.find((c) => nkeyL(c.corpNm) === nkeyL(one.corpNm) && dg(c.bzno) !== dg(one.bzno)) : null;
      if (succ) {
        const sLookup = { typed: name, via: 'ledger-succ', matched: succ.corpNm, bzno: succ.bzno || null, prevBz: one.bzno || null, prevNm: f.corpNm,
          why: `식약처 명단 이름과 같은 지금 법인 — 명단에는 분할 전 사업자번호(${one.bzno})로 올라 있음`,
          basis: `식약처 화장품 제조업 허가 명단의 「${one.corpNm}」${one.pdate ? `(${one.pdate} 허가)` : ''} — 명단의 사업자번호 ${one.bzno}는 지금 「${f.corpNm}」 번호라, 같은 이름의 지금 법인 「${succ.corpNm}」(사업자 ${succ.bzno})로 조회`,
          alts: [f.corpNm] };
        const sc = { ...succ, noLicense: false, licSucc: true, pdate: one.pdate, addr: succ.addr || one.addr, _lookup: sLookup,
          _why: `식약처 제조업 허가 명단의 「${one.corpNm}」과 같은 이름의 지금 법인 — 분할로 사업자번호가 바뀐 것으로 보임` };
        const oldC = { ...f, noLicense: true, _why: `식약처 명단에 남은 옛 사업자번호(${one.bzno})의 지금 법인 — 지주사·존속법인일 수 있음` };
        return { candidates: [sc, oldC, ...others, ...fscSim.filter((c) => c !== succ)], name, source: 'ledger', similar: false, pick: true };
      }
      const oneC = { ...one, _why: renamed ? `${one._why} · 이 사업자번호의 지금 법인명은 「${f.corpNm}」 — 분할·사명 변경 여부 확인` : one._why };
      return { candidates: [oneC, ...others, ...fscSim], name, source: 'ledger', similar: false, pick: true };
    }
    // 주간 명단에 이름이 딱 맞는 업체가 없으면, 명단 반영 전 신규 허가일 수 있다 — 식약처 공개 API·의약품안전나라를 한 번 더 본다.
    // 예전에는 비슷한 이름이 하나라도 있으면 거기서 멈춰, 이번 주 허가 업체(제이티코스)는 후보에도 안 나왔다.
    const mf = !exactL.length ? await mfdsCandidates(name).catch(() => []) : [];
    const nkey = (v) => stripCorp(v || '').replace(/\s/g, '');
    const fresh = mf.filter((m) => !ledC.some((l) => (dg(l.bzno).length === 10 && dg(l.bzno) === dg(m.bzno)) || nkey(l.corpNm) === nkey(m.corpNm)))
      .map((m) => ({ ...m, _why: '주간 명단 반영 전 — 식약처 공개 API에서 확인', _exact: nkey(m.corpNm) === nkey(name) }));
    const freshExact = fresh.filter((m) => m._exact);
    if (freshExact.length === 1) {
      const one = freshExact[0];
      one._lookup = { typed: name, via: 'mfds', matched: one.corpNm, bzno: one.bzno || null, why: one._why,
        basis: `식약처 화장품 제조업 공개 API의 「${one.corpNm}」${one.bzno ? `(사업자 ${one.bzno})` : ''}${one.pdate ? ` · ${one.pdate} 허가` : ''} — 주간 명단 반영 전` };
      return { report: await finishLiveMfds(name, one) };
    }
    if (ledC.length || fresh.length) return { candidates: [...fresh, ...ledC, ...noLic], name, source: 'ledger', similar: !exactL.length && !freshExact.length };
    // 명단에 비슷한 이름도 없다 — 최근 허가일 수 있어 식약처·의약품안전나라를 한 번 더 본다
    if (mf.length) return { candidates: [...mf.map((c) => ({ ...c, _why: '의약품안전나라 화장품 제조업 검색' })), ...noLic], name, source: 'ledger', similar: true };
    return { candidates: noLic, name, source: 'none', similar: true };
  }

  // 이름이 그대로 맞는 법인이 하나면 바로 조회 — 여럿이면 고르게 한다
  if (exact.length === 1) {
    // 이름이 하나뿐이어도 식약처에 같은 이름의 '다른 사업자' 제조사가 있으면 고르게 한다.
    // 같은 회사의 제조소 기록(사업자번호가 같거나, 번호가 없는데 상호가 같은 것)은 후보로 세지 않는다.
    const withM = await withMfdsCands(exact, name);
    const fbz = String(exact[0].bzno || '').replace(/\D/g, '');
    const nk = (v) => stripCorp(v || '').replace(/\s/g, '');
    const others = withM.filter((c) => c !== exact[0] && c.mfds && !(c.crno && c.crno === exact[0].crno)
      && String(c.bzno || '').replace(/\D/g, '').length === 10 && String(c.bzno).replace(/\D/g, '') !== fbz
      && nk(c.corpNm) === nk(exact[0].corpNm));
    if (!others.length) return { report: await finishLive(name, withM.find((c) => c.crno === exact[0].crno) || exact[0]) };
    return { candidates: withM, name, source: 'fsc' };
  }
  if (exact.length >= 2) return { candidates: await withMfdsCands(exact, name), name, source: 'fsc' };

  // 이름이 딱 맞는 법인이 없다 — 식약처 등록업체와 묶어 '고르게' 한다.
  // 예전에는 후보가 하나뿐이면 이름이 달라도 그대로 조회해 엉뚱한 회사 리포트가 나왔다.
  const mfdsC = await mfdsCandidates(name);
  const mfdsExact = mfdsC.filter((c) => stripCorp(c.corpNm || '').replace(/\s/g, '') === typedCore);
  if (mfdsExact.length === 1 && !cands.length) return { report: await finishLiveMfds(name, mfdsExact[0]) };
  // 금융위 쪽은 '닮은 이름'만 남긴다(전혀 다른 회사 배제)
  const near = cands.filter((c) => c._sim >= 0.62);
  const merged = [...near, ...mfdsC.filter((m) => !near.some((c) => stripCorp(c.corpNm || '').replace(/\s/g, '') === stripCorp(m.corpNm || '').replace(/\s/g, '')))];
  if (merged.length === 1 && (merged[0]._sim >= 0.95 || mfdsExact.length === 1)) {
    const one = merged[0];
    return one.mfds ? { report: await finishLiveMfds(name, one) } : { report: await finishLive(one.corpNm, one), similarUsed: { typed: name, picked: one.corpNm } };
  }
  if (merged.length) return { candidates: merged, name, source: near.length ? 'fsc' : 'mfds', similar: true };

  // ── 유사 상호 추천 ──
  // 정확히 같은 이름이 없다고 바로 포기하지 않는다. 표기를 조금 다르게 쳤을 뿐인 경우가 많다.
  // 앞 두세 글자로 후보를 넓게 받아, 표기 흔들림을 접은 유사도로 골라 제시한다.
  const core = typedCore;
  if (core.length >= 3) {
    const seedPool = new Map();
    const seeds = [...new Set([core.slice(0, 2), core.slice(0, 3), core.slice(0, 4)])].filter((x) => x.length >= 2);
    const got = await mapLimit(seeds, 3, (q) => tryCorp(q));
    got.forEach((list) => (list || []).forEach((c) => {
      const k = String(c.crno || c.bzno || c.corpNm);
      if (!seedPool.has(k)) seedPool.set(k, c);
    }));
    const near = [...seedPool.values()]
      .map((c) => ({ ...c, _sim: nameSimilarity(core, c.corpNm || '') }))
      .filter((c) => c._sim >= 0.8)                       // 표기 흔들림 수준까지만 — 다른 회사는 배제
      .sort((a, b) => b._sim - a._sim)
      .slice(0, 8);
    if (near.length === 1 && near[0]._sim >= 0.95) {
      return { report: await finishLive(near[0].corpNm, near[0]), similarUsed: { typed: name, picked: near[0].corpNm } };
    }
    if (near.length) return { candidates: near, name, source: 'fsc', similar: true };
  }

  // 식약처에도 후보 없음 → 상호명 기반으로 나머지 소스 최대한 조회
  return { report: await finishLive(name, { corpNm: name }) };
}

// ── 상호 유사도 ──
// 같은 회사를 사람마다 다르게 적는다. (주)다산씨엔텍을 다산씨앤텍·다산씨엔택으로 치는 식이다.
// 대부분 한글 표기 흔들림이라, 자모로 분해해 헷갈리는 소리끼리 같은 값으로 접은 뒤 비교한다.
//   모음  ㅐ·ㅒ·ㅔ·ㅖ → 하나로 (씨엔텍 = 씨앤텍, 텍 = 택)
//         ㅙ·ㅚ·ㅞ → 하나로 (왜·외·웨)
//         ㅢ → ㅣ (의 = 이)
//   초성  된소리를 예사소리로 (ㅆ→ㅅ 씨 = 시, ㄲ→ㄱ, ㄸ→ㄷ, ㅃ→ㅂ, ㅉ→ㅈ)
//   받침  ㄲ·ㅋ → ㄱ, ㅆ → ㅅ
const V_FOLD = { 3: 1, 5: 1, 7: 1, 10: 11, 15: 11, 19: 20 };
const C_FOLD = { 1: 0, 4: 3, 8: 7, 10: 9, 13: 12 };
const T_FOLD = { 2: 1, 24: 1, 20: 19 };
function hangulFold(str) {
  let out = '';
  for (const ch of String(str || '').toLowerCase()) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c >= 0 && c < 11172) {
      let cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28;
      cho = C_FOLD[cho] ?? cho; jung = V_FOLD[jung] ?? jung; jong = T_FOLD[jong] ?? jong;
      out += `${cho},${jung},${jong}|`;
    } else if (/[a-z0-9]/.test(ch)) {
      out += `${ch}|`;
    }
    // 공백·기호는 버린다 — 띄어쓰기 차이로 다른 회사가 되지 않게
  }
  return out;
}
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}
// 0~1. 1이면 표기 흔들림까지 감안해 같은 이름.
function nameSimilarity(a, b) {
  const A = hangulFold(stripCorp(a)).split('|').filter(Boolean);
  const B = hangulFold(stripCorp(b)).split('|').filter(Boolean);
  if (!A.length || !B.length) return 0;
  const d = levenshtein(A, B);
  return 1 - d / Math.max(A.length, B.length);
}

// 법인 접두/접미어 제거 — 식약처/국민연금은 순수 상호로 조회해야 매칭됨
function stripCorp(s) {
  return String(s || '').replace(/\(주\)|\(유\)|\(재\)|\(사\)|㈜|주식회사|유한회사/g, '').trim();
}
// 목록에서 상호가 실제 일치하는 레코드만 반환(불일치 시 null — 남의 회사 데이터 오염 방지). samples.js와 동일 로직.
function matchByNameApp(name, list, all) {
  const key = stripCorp(name).replace(/\s/g, '');
  if (key.length < 2 || !Array.isArray(list)) return all ? [] : null;
  // 예전에는 '값이 검색어를 품으면' 같은 회사로 봤다. 그래서 '(주)화인글로벌'(평택, 폐업) 리포트에
  // '(주)화인글로벌랩'(인천)의 제조업 허가·CGMP·공장이 붙었다. 이제 법인격·공백을 뗀 상호가 같거나,
  // 뒤에 지점 표기 괄호만 붙은 경우('인코스(인천지점)')만 같은 회사로 본다.
  const same = (v) => {
    const gn = stripCorp(String(v == null ? '' : v)).replace(/\s/g, '');
    return gn === key || (gn.startsWith(key) && /^\([^)]*\)$/.test(gn.slice(key.length)));
  };
  if (all) return list.filter((it) => it && Object.values(it).some(same));
  return list.find((it) => it && Object.values(it).some(same)) || null;
}
// 사업자번호를 아는 회사면 레코드의 사업자번호가 다를 때 버린다 — 상호가 같아도 남의 회사다
// bzno — 사업자번호 하나, 또는 [지금 번호, 옛 번호…](분할·사명 변경으로 공공 명단에 옛 번호가 남은 경우)
// 한국콜마: 식약처 CGMP·제조업 명단의 「한국콜마(주)」가 분할 전 번호(307-81-02816)라, 지금 번호(307-81-38444)로만
// 대조하면 같은 회사를 '남의 회사'로 버려 CGMP 「미등재」가 나왔다.
function matchFirm(name, bzno, list) {
  if (!Array.isArray(list)) return null;
  const bzs = (Array.isArray(bzno) ? bzno : [bzno]).map((x) => String(x || '').replace(/\D/g, '')).filter((x) => x.length === 10);
  const bzOf = (r) => String(findBznoIn(r) || '').replace(/\D/g, '');
  const pick = (r) => r;
  if (bzs.length) {
    const byBz = list.find((r) => r && bzs.includes(bzOf(r)));
    if (byBz) return pick(byBz);
  }
  // 같은 상호 줄을 모두 본다 — 첫 줄만 보고 버리면 뒤의 맞는 줄(다른 제조소)을 놓친다
  const hits = matchByNameApp(name, list, true);
  if (!hits.length) return null;
  if (!bzs.length) return pick(hits[0]);
  const ok = hits.find((h) => { const hb = bzOf(h); return hb.length !== 10 || bzs.includes(hb) || isBranchOf(hb, bzs); });
  return ok ? pick(ok) : null;
}
// 지점 사업자번호(가운데 85) — 본점과 앞 3자리가 같으면 같은 회사의 지점으로 본다
function isBranchOf(hb, bzs) { return hb.slice(3, 5) === '85' && bzs.some((b) => b.slice(0, 3) === hb.slice(0, 3)); }
// 상호는 같은데 사업자번호가 다른 줄 — 남의 회사일 수도, 분할·사명 변경일 수도 있다. 버리지 말고 「확인 필요」로 알린다
function sameNameOtherBz(name, bzno, list) {
  if (!Array.isArray(list)) return [];
  const bzs = (Array.isArray(bzno) ? bzno : [bzno]).map((x) => String(x || '').replace(/\D/g, '')).filter((x) => x.length === 10);
  if (!bzs.length) return [];
  return matchByNameApp(name, list, true).filter((h) => { const hb = String(findBznoIn(h) || '').replace(/\D/g, ''); return hb.length === 10 && !bzs.includes(hb) && !isBranchOf(hb, bzs); });
}
window.sameNameOtherBz = sameNameOtherBz;
window.matchFirm = matchFirm;

// NPS(B552015) 응답 파서 — resultType=json이면 서버가 500 크래시 → XML로 받아 파싱.
// (혹시 JSON이면 그대로 파싱) 반환: item 객체 배열.
// 국민연금 2단계(V2·JSON): 사업장 검색 → 첫 건 seq로 상세조회(가입자수 jnngpCnt는 상세에만 있음)
// 사업자등록번호(bzowrRgstNo) 우선, 0건이면 상호명(wkplNm)으로 폴백.
async function npsLookup(nm, bzno) {
  // ── 국민연금 사업장 API의 구조(2026-10 실측, 인코스) ──
  // ① 사업자번호는 앞 6자리만 공개('884860****'). 10자리 검색은 0건, 6자리 검색은 무관한 회사 734곳.
  // ② 상호 검색은 '포함' 검색 — '인코스'에 인코스모·자인코스텍·관악구 다른 (주)인코스 등 207곳.
  // ③ 같은 사업장이 '월마다 한 줄씩' 온다(dataCrtYm 202608, 202607 …). 이걸 사업장 여러 곳으로 보고
  //    더하면 한 사업장의 12개월 치가 합산된다(인코스 27명 → 311명 사고).
  // 그래서: 상호 검색 → 앞 6자리·상호 일치만 → 사업장(상호+주소+법정동)별로 묶어 최신 월 1줄 → 탈퇴 사업장 제외.
  // 어느 사업장을 이 회사로 볼지는 주소·적용일을 제조소·보험 사업장과 대조하는 리포트 조립 단계(samples.js)에서 정한다.
  const digits = bzno ? String(bzno).replace(/\D/g, '') : '';
  const bz6 = digits.length >= 10 ? digits.slice(0, 6) : '';
  const key = stripCorp(nm).replace(/\s/g, '');
  let items = [];
  try {
    items = itemsOf(await proxyGet('npsSearch', { name: nm, rows: '100' }));
    for (let pg = 2; pg <= 3 && items.length === (pg - 1) * 100; pg++) {
      try { items = items.concat(itemsOf(await proxyGet('npsSearch', { name: nm, rows: '100', page: String(pg) }))); } catch { break; }
    }
  } catch (e) { throw e; }
  const searched = items.length;
  // 상호: 법인격·공백을 떼고 같거나, '(인천지점)'처럼 괄호 지점 표기만 붙은 것
  const nameOk = (w) => { const n = stripCorp(w).replace(/\s/g, ''); return n === key || (n.startsWith(key) && /^\(.*\)$/.test(n.slice(key.length))); };
  items = items.filter((it) => nameOk(it.wkplNm) && (!bz6 || String(it.bzowrRgstNo || '').replace(/\D/g, '').slice(0, 6) === bz6));
  // 사업장별로 묶기 — 월별 중복 제거, 최신 월만
  const groups = new Map();
  items.forEach((it) => {
    const g = [String(it.wkplNm || '').replace(/\s/g, ''), it.wkplRoadNmDtlAddr || it.wkplRoadNmDetAddr || '', it.ldongAddrMgplSgguCd || '', it.ldongAddrMgplSgguEmdCd || ''].join('|');
    const arr = groups.get(g) || []; arr.push(it); groups.set(g, arr);
  });
  let sites = [...groups.values()].map((arr) => {
    arr.sort((a, b) => String(b.dataCrtYm || '').localeCompare(String(a.dataCrtYm || '')));
    return { latest: arr[0], months: arr };
  });
  const quit = (it) => String(it.wkplJnngStcd || '') === '2';
  const dropped = sites.filter((x) => quit(x.latest)).length;
  sites = sites.filter((x) => !quit(x.latest)).slice(0, 8);
  if (!sites.length) return { sites: [], searched, matched: 0, dropped, bz6: !!bz6, count: 0, total: null };
  // 가입자수는 상세에만 있다 — 사업장별 최신 월 상세
  const det = await mapLimit(sites, 4, (x) => proxyGet('npsDetail', { seq: x.latest.seq, ym: x.latest.dataCrtYm }).then((d) => itemsOf(d)[0] || null).catch(() => null));
  const num = (v) => { const n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : null; };
  const ymd = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length >= 8 && !/^0001/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null; };
  const out = sites.map((x, i) => {
    const d = det[i] || {};
    return {
      name: x.latest.wkplNm || '', addr: x.latest.wkplRoadNmDtlAddr || x.latest.wkplRoadNmDetAddr || d.wkplRoadNmDtlAddr || '',
      ym: x.latest.dataCrtYm || null, cnt: num(d.jnngpCnt ?? d.subscrCnt), adpt: ymd(d.adptDt), ind: d.vldtVlKrnNm || null,
      notice: num(d.crrmmNtcAmt), seq: x.latest.seq, months: x.months.map((m) => ({ ym: m.dataCrtYm, seq: m.seq })),
    };
  });
  // 인원 추이 — 가장 큰 사업장의 최근 월별 가입자(최대 12개월). 같은 사업장이 월마다 오는 구조를 그대로 쓴다.
  const top = out.reduce((a, b) => ((b.cnt || 0) > (a.cnt || 0) ? b : a), out[0]);
  let trend = null;
  if (top && top.months.length > 1) {
    const ms = top.months.slice(0, 12);
    const cs = await mapLimit(ms, 4, (m) => (m.seq === top.seq ? Promise.resolve(top.cnt)
      : proxyGet('npsDetail', { seq: m.seq, ym: m.ym }).then((d) => num((itemsOf(d)[0] || {}).jnngpCnt)).catch(() => null)));
    trend = ms.map((m, i) => ({ ym: m.ym, cnt: cs[i] })).filter((t) => t.cnt != null).reverse();
  }
  return { sites: out, searched, matched: items.length, dropped, bz6: !!bz6, trend, trendSite: top ? top.name + ' ' + top.addr : null,
    count: out.length, total: out.reduce((a, x) => a + (x.cnt || 0), 0) || null };
}

// 주소 대조 키 — 도로명+건물번호('가정로37번길 29' → '가정로37번길29').
// 시·구 표기가 기관마다 다르다(인천 서구 ↔ 서해구, '인천' ↔ '인천광역시') — 도로명과 번호만 맞으면 같은 곳으로 본다.
function roadKeyOf(addr) {
  const m = String(addr || '').match(/([가-힣A-Za-z0-9]+(?:로|길))\s*(\d+(?:-\d+)?)(?![\d가-힣])/);
  return m ? `${m[1]}${m[2]}` : '';
}
// 같은 주소의 사람이 읽는 표기 — 조회용 LIKE 값('가정로37번길 29')
function roadTextOf(addr) {
  const m = String(addr || '').match(/([가-힣A-Za-z0-9]+(?:로|길))\s*(\d+(?:-\d+)?)(?![\d가-힣])/);
  return m ? `${m[1]} ${m[2]}` : '';
}
window.roadKeyOf = roadKeyOf;

// ── 근로복지공단 고용·산재보험 가입 사업장 ──
// 사업자번호 10자리로 정확히 그 회사의 보험 사업장만 온다(국민연금처럼 앞 6자리 혼입이 없다).
// 큰 회사는 고용보험을 본사 한 곳에 몰아 신고하고 산재보험은 공장별로 나누는 경우가 많아(코스맥스)
// 두 보험을 사업장 단위로 합쳐 둘 다 보여 준다.
async function insureLookup(bzno) {
  const b = String(bzno || '').replace(/\D/g, '');
  if (b.length !== 10) throw new Error('사업자번호 없음');
  const [sj, gy] = await Promise.allSettled(['1', '2'].map((fg) =>
    proxyGet('insure', { bz: b, fg, rows: '50' }).then(itemsOf)));
  if (sj.status === 'rejected' && gy.status === 'rejected') throw sj.reason;
  const t = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const dt = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length >= 6 ? `${d.slice(0, 4)}-${d.slice(4, 6)}${d.length >= 8 ? '-' + d.slice(6, 8) : ''}` : null; };
  const map = new Map();
  const put = (it, kind) => {
    const nm = t(it.saeopjangNm), addr = t(it.addr);
    const key = `${nm.replace(/\s/g, '')}|${roadKeyOf(addr) || addr.replace(/\s/g, '')}`;
    const s = map.get(key) || { name: nm, addr, gy: null, sj: null };
    s[kind] = { cnt: Number(it.sangsiInwonCnt) || 0, ind: t(it.gyEopjongNm || it.sjEopjongNm) || null, est: dt(it.seongripDt) };
    map.set(key, s);
  };
  if (sj.status === 'fulfilled') sj.value.forEach((it) => put(it, 'sj'));
  if (gy.status === 'fulfilled') gy.value.forEach((it) => put(it, 'gy'));
  const sites = [...map.values()];
  const sum = (k) => sites.reduce((a, s) => a + (s[k] ? s[k].cnt : 0), 0);
  return { bzno: b, sites, gyTotal: gy.status === 'fulfilled' ? sum('gy') : null, sjTotal: sj.status === 'fulfilled' ? sum('sj') : null };
}

// ── 대기오염물질 배출시설 설치 신고(지자체 인허가) ──
// 공장 신고 건은 사업자번호가 비었거나 지점 번호인 경우가 많다(리더스코스메틱 안성공장: 빈칸).
// 사업자번호 · 상호 · 제조소 주소마다 따로 찾아 합치고, 그중 이 회사 것만 남긴다.
async function airLookup(bzno, nm, siteAddrs) {
  const b = String(bzno || '').replace(/\D/g, '');
  const key = stripCorp(nm).replace(/\s/g, '');
  const roads = [...new Set((siteAddrs || []).map(roadTextOf).filter(Boolean))].slice(0, 3);
  const qs = [];
  if (b.length === 10) qs.push({ bzEq: b });
  if (key.length >= 2) qs.push({ nameLike: stripCorp(nm).trim() });
  roads.forEach((r) => qs.push({ roadLike: r }));
  if (!qs.length) throw new Error('조회 키 없음');
  const got = await Promise.allSettled(qs.map((q) => proxyGet('air', { ...q, rows: '50' }).then(itemsOf)));
  if (got.every((g) => g.status === 'rejected')) throw got[0].reason;
  const seen = new Map();
  got.forEach((g) => { if (g.status === 'fulfilled') g.value.forEach((r) => { const k = r.MNG_NO || `${r.BPLC_NM}|${r.ROAD_NM_ADDR}|${r.LCPMT_YMD}`; if (!seen.has(k)) seen.set(k, r); }); });
  const siteKeys = new Set((siteAddrs || []).map(roadKeyOf).filter(Boolean));
  const rows = [];
  for (const r of seen.values()) {
    const rb = String(r.BRNO || '').replace(/\D/g, '');
    const rn = stripCorp(r.BPLC_NM).replace(/\s/g, '');
    const nameEq = !!key && rn === key;
    const nameHas = !!key && rn.includes(key);
    const atSite = siteKeys.has(roadKeyOf(r.ROAD_NM_ADDR)) || siteKeys.has(roadKeyOf(r.LOTNO_ADDR));
    // 사업자번호 일치 · 같은 상호(번호 없음/지점 번호) · 제조소 주소 + 상호 포함 — 상호만 같은 남의 회사(다른 본점 번호)는 뺀다
    const branch = rb.length === 10 && rb.slice(3, 5) === '85';
    const mine = (b && rb === b)
      || (nameEq && (!rb || !b || branch || atSite))
      || (atSite && nameHas);
    if (!mine) continue;
    rows.push({
      name: r.BPLC_NM || '', bzno: rb || null, kind: r.BTP_NM || null, biz: r.BZSTAT_SE_NM || null, product: r.PRMN_PRDT_NM || null,
      status: r.DTL_SALS_STTS_NM || null, permit: r.LCPMT_YMD || null, closed: r.CLSBIZ_YMD || null,
      days: Number(r.EMSN_FCLT_ANL_OPRTNG_DAY_CNT) || null, hours: Number(r.EMSN_FCLT_WRK_HR) || null,
      addr: r.ROAD_NM_ADDR || r.LOTNO_ADDR || '', lot: r.LOTNO_ADDR || '', mng: r.MNG_NO || null,
    });
  }
  return { rows, queried: qs.length };
}

// ── 폐수배출사업장(전국폐수배출사업장표준데이터) ──
// 매주 GitHub Actions(water.yml)가 만든 data/water/latest.json 색인에서 찾는다(배출량·종별 칸은 원자료에 없다).
// 사업자번호가 없어 상호와 제조소 주소로 대조한다. 도로명 '산단로 24'는 여러 도시에 있으므로
// 주소 대조는 시군구가 같을 때만 인정한다. 자료를 낸 시군구가 일부뿐이라(2026-11: 32곳) 제조소 지역이
// 제공 목록에 있는지도 함께 돌려준다 — '신고 없음'과 '그 지역 자료 없음'은 다른 말이다.
// 2026-11 검토: 표준데이터에 배출량·허가/신고 구분·허가일이 없고 32개 시군구만 있어 판단 근거로 쓰기 어렵다.
// 배출량(수질TMS·전국오염원조사)을 붙일 때까지 화면과 조회에서 뺀다 — 코드는 남겨 두고 이 값만 켜면 다시 나온다.
const WATER_ON = false;
window.WATER_ON = WATER_ON;
let _waterP = null;
function lotKeyOf(addr) {
  const m = String(addr || '').match(/([가-힣0-9]+(?:동|리|가))\s*(산\s?)?(\d+(?:-\d+)?)(?![\d])/);
  return m ? `${m[1]}${m[2] ? '산' : ''}${m[3]}` : '';
}
async function waterLookup(nm, addrs) {
  if (!_waterP) _waterP = fetch(`data/water/latest.json?v=${BUILD}-${new Date().toISOString().slice(0, 10)}`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`색인 HTTP ${r.status}`)))).catch((e) => { _waterP = null; throw e; });
  const D = await _waterP;
  const key = stripCorp(nm).replace(/\s/g, '');
  const sites = [...new Set((addrs || []).filter(Boolean).map(String))].map((t) => ({ t, road: roadKeyOf(t), lot: lotKeyOf(t) }));
  // 기관명 '경기도 평택시' · '대구광역시 북구' — 끝 두 토큰이 모두 주소에 있어야 같은 지역
  //   구 이름(북구·강서구)은 여러 도시에 있어 시·도 앞 두 글자까지 본다. 시·군은 이름만 본다
  //   (도 이름이 바뀐 곳 — 전북특별자치도·전남광주통합특별시 — 은 옛 주소 표기와 앞 글자가 달라서)
  const inArea = (inst, t) => {
    const p = String(inst || '').split(/\s+/).filter(Boolean); const last = p[p.length - 1];
    if (!last || !t.includes(last)) return false;
    return !/구$/.test(last) || p.length < 2 || t.includes(p[0].slice(0, 2));
  };
  const covered = sites.length ? D.inst.filter((x) => sites.some((s) => inArea(x, s.t))) : [];
  const rows = [];
  for (const r of D.rows) {
    const [name, road, lot, ti, ii, ymd] = r;
    const inst = D.inst[ii];
    const rn = stripCorp(name).replace(/\s/g, '').replace(/\(.*?\)|제?\d+공장$|공장$/g, '');
    const nameEq = !!key && rn === key;   // 앞부분만 같은 다른 회사(○○홀딩스)는 넣지 않는다
    const hit = sites.find((s) => inArea(inst, s.t) && ((s.road && s.road === roadKeyOf(road)) || (s.lot && s.lot === lotKeyOf(lot))));
    if (!hit && !nameEq) continue;
    rows.push({ name, addr: road || lot, lot, kind: D.tp[ti] || '', inst, ymd: ymd || null, atSite: !!hit, nameEq, site: hit ? hit.t : null });
  }
  rows.sort((a, b) => (b.atSite - a.atSite) || (b.nameEq - a.nameEq));
  return { rows, covered, builtAt: D.builtAt, total: D.total, instN: D.inst.length, siteN: sites.length };
}
window.waterLookup = waterLookup;

// ── 금융위 재무 조회 (최신 연도 확보 강화) ──
// 한 페이지만 받으면 레코드가 많은 법인은 최신 회계연도가 잘려 옛 자료만 남는다.
// ① 여러 페이지를 모아 받고 ② 그래도 최신이 오래됐으면 최근 연도를 bizYear로 직접 조회해 보완.
async function financeLookup(crno) {
  const all = [];
  const paths = ['response.body.items.item', 'body.items'];
  const yearOf = (r) => Number(r && (r.bizYear || r.biz_year)) || 0;
  // ① 페이지 수집(최대 3페이지 × 500건)
  let firstErr = null;
  for (let page = 1; page <= 3; page++) {
    let d;
    try { d = await proxyGet('finance', { crno, rows: '500', page: String(page) }); }
    catch (e) { if (page === 1) firstErr = e; break; }
    const list = listOf(d, paths);
    all.push(...list);
    if (list.length < 500) break;         // 마지막 페이지
  }
  if (!all.length && firstErr) throw firstErr;
  // ② 최신 연도가 2년 이상 뒤처지면 최근 연도를 직접 지정해 재조회(누락 회수)
  const nowY = new Date().getFullYear();
  let maxY = all.reduce((m, r) => Math.max(m, yearOf(r)), 0);
  // 왜 최신 연도를 못 얻었는지 화면에서 판단할 수 있도록 시도 결과를 기록(실패를 조용히 삼키지 않음)
  const diag = { summaryYears: [...new Set(all.map(yearOf).filter(Boolean))].sort((a, b) => b - a), probe: null, acct: null };
  if (maxY && maxY < nowY - 1) {
    const probes = [];
    for (let y = nowY - 1; y > maxY && probes.length < 6; y--) probes.push(y);
    const got = await Promise.allSettled(probes.map((y) =>
      proxyGet('finance', { crno, year: String(y), rows: '100' })));
    let hit = 0, err = null;
    got.forEach((g, i) => {
      if (g.status === 'fulfilled') { const rows = listOf(g.value, paths); hit += rows.length; all.push(...rows); }
      else if (!err) err = `${probes[i]}년: ${String(g.reason && g.reason.message || g.reason).slice(0, 60)}`;
    });
    diag.probe = { years: probes, rows: hit, err };
  }
  // ③ 요약재무에 최근 연도가 없으면, 같은 서비스의 재무상태표·손익계산서(계정과목 단위)로 보완.
  //    요약재무제표는 미수록이어도 계정 단위 자료는 있는 경우가 있어 최신 연도를 살릴 수 있다.
  maxY = all.reduce((m, r) => Math.max(m, yearOf(r)), 0);
  if (!maxY || maxY < nowY - 1) {
    const wants = [];
    for (let y = nowY - 1; y > Math.max(maxY, nowY - 6); y--) wants.push(y);
    const got = await Promise.allSettled(wants.flatMap((y) => [
      proxyGet('financeBs', { crno, year: String(y), rows: '200' }).then((d) => ({ y, kind: 'bs', d })),
      proxyGet('financeIs', { crno, year: String(y), rows: '200' }).then((d) => ({ y, kind: 'is', d })),
    ]));
    const byYear = new Map();
    let acctRows = 0, acctErr = null;
    got.forEach((g) => {
      if (g.status !== 'fulfilled') {
        if (!acctErr) acctErr = String(g.reason && g.reason.message || g.reason).slice(0, 80);
        return;
      }
      const { y, d } = g.value;
      const rows = listOf(d, paths);
      acctRows += rows.length;
      if (!rows.length) return;
      const rec = byYear.get(y) || { bizYear: String(y), _fromAccounts: true };
      // 계정명·금액 필드명이 확정적이지 않아 키 패턴으로 견고하게 추출
      for (const r of rows) {
        let nm = null, amt = null;
        for (const [k, v] of Object.entries(r)) {
          if (v == null || v === '') continue;
          if (nm == null && /(acit|acnt|acct|계정|item).*(nm|name|명)?/i.test(k) && /[가-힣]/.test(String(v))) nm = String(v);
          if (amt == null && /(crtm|thqr|당기|amt|amount)/i.test(k) && /^-?[\d,.]+$/.test(String(v).trim())) amt = String(v).replace(/,/g, '');
        }
        if (!nm || amt == null) continue;
        const n = nm.replace(/\s/g, '');
        if (/^매출액$|^수익\(매출액\)$|^영업수익$/.test(n) && rec.enpSaleAmt == null) rec.enpSaleAmt = amt;
        else if (/^영업이익/.test(n) && rec.enpBzopPft == null) rec.enpBzopPft = amt;
        else if (/^자산총계$/.test(n) && rec.enpTastAmt == null) rec.enpTastAmt = amt;
        else if (/^부채총계$/.test(n) && rec.enpTdbtAmt == null) rec.enpTdbtAmt = amt;
        else if (/^자본금$/.test(n) && rec.enpCptlAmt == null) rec.enpCptlAmt = amt;
        // 당기순이익도 계정과목에 있다. 여태 안 읽어서, 공시가 있는 업체인데도 순이익만은
        // 채용사이트 값(등급 C)으로 표시됐다.
        else if (/^당기순이익/.test(n) && rec.enpCrtmNpf == null) rec.enpCrtmNpf = amt;
      }
      byYear.set(y, rec);
    });
    // 값이 하나라도 채워진 연도만 채택
    let adopted = 0;
    for (const rec of byYear.values()) {
      if (rec.enpSaleAmt != null || rec.enpTastAmt != null || rec.enpBzopPft != null) { all.push(rec); adopted++; }
    }
    diag.acct = { years: wants, rows: acctRows, adopted, err: acctErr };
  }
  if (!all.length) throw new Error('재무 레코드 없음');
  return { body: { items: all }, _diag: diag }; // assembleLiveReport의 listOf가 읽는 형태 + 진단
}

// ── 국세청 사업자등록 진위확인 ──
// 상태조회(휴·폐업)와 달리 "사업자번호 + 개업일 + 대표자명"이 등록증과 일치하는지 검증한다.
// 금융위 기업기본정보의 대표자·설립일이 국세청 원부와 맞는지 확인 = 실체 검증의 핵심 근거.
async function ntsValidate(bzno, repNm, startDt) {
  const b = String(bzno || '').replace(/\D/g, '');
  const d = String(startDt || '').replace(/\D/g, '').slice(0, 8);
  const p = String(repNm || '').trim();
  if (b.length !== 10 || d.length !== 8 || !p) return null;      // 3요소 다 있어야 검증 가능
  let res;
  try { res = await proxyOnlyGet('ntsValidate', { b_no: b, start_dt: d, p_nm: p }); }
  catch (e) { return { ok: false, err: e && e.message ? e.message : String(e) }; }
  const it = res && Array.isArray(res.data) ? res.data[0] : null;
  if (!it) return { ok: false, err: '응답 없음' };
  // valid: '01' 일치 / '02' 확인 불가(불일치)
  return {
    ok: true, valid: it.valid === '01',
    code: it.valid || null,
    msg: (it.valid_msg || '').trim() || null,
    checked: { bzno: b, rep: p, startDt: d },
  };
}

// ── 웹 사업자정보(bizwiki) ──
// 국세청·공정위 자료를 옮겨 적은 집계 페이지. 공식 API에 대표자·법인등록번호가 없는 소규모 법인(어니프 등)도
// 사업자번호 하나로 대표자·법인등록번호·주소가 나온다. 사업자번호가 본문에 있는지 확인한 뒤에만 쓴다.
// (bizdang은 서버 요청을 막아 검색 요약문으로만 읽는다)
async function bizWebLookup(bzno) {
  const b = String(bzno || '').replace(/\D/g, '');
  if (b.length !== 10) return null;
  const link = `https://bizwiki.co.kr/biz/${b}`;
  const p = await proxyOnlyGet('fetchPage', { url: link });
  const t = htmlToText((p && p.text) || '').replace(/\s+/g, ' ');
  if (!t.includes(`${b.slice(0, 3)}-${b.slice(3, 5)}-${b.slice(5)}`) && !t.includes(b)) return null;
  const pick = (re) => { const m = t.match(re); return m ? m : null; };
  const rep = pick(/대표자\s+([가-힣]{2,4}(?:\s*[,/·]\s*[가-힣]{2,4}){0,2})\s+(?:사업자번호|법인등록번호|회사주소)/);
  const crno = pick(/법인등록번호\s+(\d{6})-?(\d{7})/);
  const open = pick(/(?:개업일|개업일자|사업\s*개시일)\s*[:：]?\s*((?:19|20)\d{2})[.\-년\s]+(\d{1,2})[.\-월\s]+(\d{1,2})/);
  const addr = pick(/회사주소\s+(.+?)\s+(?:광고|사업정보|납세자상태)/);
  const ecom = pick(/통신판매번호\s+(\d{4}-[가-힣]+-\d+)/);
  return {
    src: 'bizwiki.co.kr', link,
    rep: rep ? rep[1].replace(/\s+/g, '') : null,
    crno: crno ? crno[1] + crno[2] : null,
    openDt: open ? `${open[1]}-${open[2].padStart(2, '0')}-${open[3].padStart(2, '0')}` : null,
    addr: addr ? addr[1] : null, ecom: ecom ? ecom[1] : null,
  };
}
// 웹 문구에서 개업일(정확한 날짜)과 사업자등록 시점(월)을 읽는다 — 검색 요약문·사업자정보 페이지 공용
function webOpenFacts(texts) {
  let openDt = null, regYm = null;
  for (const raw of texts || []) {
    const t = String(raw || '').replace(/\s+/g, ' ');
    if (!openDt) { const m = t.match(/(?:개업일|개업일자|사업\s*개시일)\s*(?:은|는|:|：)?\s*((?:19|20)\d{2})[.\-년\s]+(\d{1,2})[.\-월\s]+(\d{1,2})/); if (m) openDt = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; }
    if (!regYm) { const m = t.match(/((?:19|20)\d{2})년\s*(\d{1,2})월에?\s*(?:사업자\s*등록|개업)/); if (m) regYm = `${m[1]}-${m[2].padStart(2, '0')}`; }
  }
  return { openDt, regYm: regYm || (openDt ? openDt.slice(0, 7) : null) };
}

// ── 채용공고 추적 (다개년) ──
// 왜 필요한가: 이 시스템의 대상은 대부분 뉴스도 홈페이지도 없는 영세 제조업체다. 그런 업체도
//   사람은 뽑기 때문에, 채용공고는 거의 유일하게 꾸준히 남는 활동 흔적이다.
// 무엇을 읽어내는가:
//   · 같은 직종이 짧은 주기로 반복 → 충원이 안 되거나 이탈이 잦다(이직 신호)
//   · 최근 공고가 급증하고 직종이 넓어짐 → 증설·라인 신설 가능성
//   · 채용 사이트가 공개하는 사원수(기준일 포함)를 연금 가입자수와 대조 → 인력 증감 확인
// 한계(반드시 함께 표시): 마감된 공고는 사이트에서 내려가 검색에 잡히지 않는다. 따라서
//   '수집된 범위 안에서의' 빈도이며 과거일수록 적게 잡히는 편향이 있다. 공고 건수는 채용
//   인원이 아니며 같은 자리를 반복 게시한 것일 수도 있다. 그래서 결과는 전부 추정으로 낸다.

const HIRE_HOSTS = /(jobkorea|saramin|incruit|albamon|alba\.co\.kr|work24|worknet|jobplanet|wanted\.co\.kr|catch\.co\.kr|kosmes|jobaba|hrd\.go\.kr|superpass|rocketpunch)/i;
const HIRE_WORDS = /(채용|구인|모집|경력직|신입|입사지원|리크루트|일자리)/;
// 화장품 제조 현장 기준 직종 분류 — 어느 직종이 반복되는지가 해석의 핵심이다
const HIRE_ROLES = [
  ['생산·제조', /(생산|제조|충전|충포장|포장|현장직|오퍼레이터|조색|칭량|믹싱|반제품|라인)/],
  ['품질(QC·QA)', /(품질|\bQC\b|\bQA\b|시험|검사|미생물|분석)/i],
  ['연구개발', /(연구|R&D|개발|처방|제형|연구소)/i],
  ['설비·공무', /(공무|설비|보전|기계|전기|시설|유틸리티)/],
  ['물류·자재', /(물류|자재|구매|입출고|창고|지게차|배송)/],
  ['영업·해외', /(영업|수출|해외|무역|마케팅|\bMD\b)/i],
  ['사무·관리', /(경리|회계|총무|인사|사무|재무|관리직)/],
];
function hireRole(text) {
  const s = String(text || '');
  for (const [label, re] of HIRE_ROLES) if (re.test(s)) return label;
  return '기타·불명';
}
// 공고 텍스트에서 연·월을 뽑는다.
// 채용 사이트 제목에는 "2026년 유스케어팜 채용", "2026년 진행 중인 공고 확인하기"처럼
// 검색 노출용으로 '현재 연도'가 박혀 있다. 공고 시점이 아니라 페이지를 언제 보든 올해가 붙는다.
// 유스케어팜 조회에서 10건 중 8건이 이 문구였고, 그 탓에 전부 최근 12개월로 집계돼
// "최근 10건 vs 직전 0건 → 증설 급증"이라는 없는 신호가 만들어졌다.
// 그래서 근거가 분명한 두 가지만 인정한다.
//   ① 등록·게시·마감처럼 날짜 라벨이 붙은 것   ② 연·월·일이 모두 있는 완전한 날짜
// 맨연도(2026년)는 버린다. 두 자리 연도도 오탐이 많아 쓰지 않는다.
const HIRE_DATE_LABEL = /(등록|게시|작성|수정|마감|접수|모집|공고|시작|종료)\s*(?:일자|일|기간)?\s*[:：~\-]?\s*(20\d{2})\s*[.\-/년]\s*(\d{1,2})?/g;
const HIRE_DATE_FULL = /(20\d{2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})/g;
function hireDates(text) {
  const out = new Set();
  const s = String(text || '');
  const maxY = new Date().getFullYear() + 1;
  const take = (y, mo) => {
    y = Number(y);
    if (y < 2000 || y > maxY) return;                                // 사업자번호 등 숫자 오탐 차단
    const m = mo ? Math.min(12, Math.max(1, Number(mo))) : null;
    out.add(m ? `${y}-${String(m).padStart(2, '0')}` : String(y));
  };
  // 라벨형: (1)라벨 (2)연 (3)월  /  완전일자형: (1)연 (2)월 (3)일 — 그룹 위치가 달라 따로 읽는다
  let m;
  const rl = new RegExp(HIRE_DATE_LABEL.source, 'g');
  while ((m = rl.exec(s))) take(m[2], m[3]);
  const rf = new RegExp(HIRE_DATE_FULL.source, 'g');
  while ((m = rf.exec(s))) take(m[1], m[2]);
  return [...out];
}

// 채용 사이트 기업정보 페이지에서 '사원수 43명 (2025.12.31)' 같은 값을 뽑는다.
// 연금 가입자수와 시점이 다른 두 번째 인력 관측치라, 증감 방향을 볼 수 있다.
function hireHeadcount(text) {
  const s = String(text || '').replace(/\s+/g, ' ');
  // 사이트마다 표기가 달라(사원수·직원수·종업원수·임직원수) 모두 받는다
  // 기준일은 '43명 (2025.09)'처럼 숫자 바로 뒤에 붙는다. 사이에 글자가 끼는 걸 허용했더니
  // '사원수: 44명, 설립: 2017.03.08'에서 설립일을 사원수 기준일로 읽었다(잡플래닛).
  // 8년 묵은 날짜가 현재 인원의 기준일로 찍히면 인력 증감 판단이 통째로 어긋난다.
  // 공백과 괄호만 사이에 둔다.
  const m = s.match(/(?:사원수|직원수|종업원수|임직원수|총\s?인원)[^0-9]{0,10}([0-9,]{1,7})\s*명(?:[\s(]{0,3}(20\d{2})[.\-/년]\s*(\d{1,2})?)?/);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  if (!isFinite(n) || n <= 0 || n > 100000) return null;
  return { count: n, asOf: m[2] ? `${m[2]}${m[3] ? '-' + String(m[3]).padStart(2, '0') : ''}` : null };
}

// ── 채용 사이트 '기업정보'에서 뽑을 항목 ──
// 처음에는 기업개요·평판·채용조건까지 넓게 뽑았는데, 실제 결과를 보니 대부분 쓸모가 없었다.
//   · 설립일·대표자·주소·업종은 이미 금융위·국세청에서 A등급으로 받는다. 채용 사이트 값은
//     같은 걸 더 낮은 신뢰도로 한 번 더 적을 뿐이고, 자본금은 5,000만원 vs 공시 1억으로 갈렸다.
//   · 리뷰 1건짜리 평점, 모집분야·급여·마감일은 공고 1건의 조건이지 업체의 속성이 아니다.
// 남기는 건 공시에 없으면서 업체 규모를 가늠하게 해 주는 인력·급여뿐이다. 재무는 extFinance가
// 따로 다룬다. 값은 사이트가 자체 수집한 것이므로 공식 자료와 같은 칸에 두지 않는다.
const EXT_PROFILE_FIELDS = [
  // [카테고리, 항목, 정규식(1그룹=값), 읽을 페이지 성격(null=전부)]
  ['인력·급여', '평균연봉', /평균\s*연봉\s*:?\s*([0-9,]{2,9}\s*(?:만원|만|원))/, 'company'],
  ['인력·급여', '신입초봉', /(?:신입\s*)?초봉\s*:?\s*([0-9,]{2,9}\s*(?:만원|만|원))/, 'company'],
  ['인력·급여', '평균근속', /평균\s*근속(?:연수|년수)?\s*:?\s*([0-9.]{1,4}\s*년)/, 'company'],
  // 공시에 없거나(신용등급·평판) 공시보다 최신인(진행 중 공고) 값만 더한다
  ['기업 평가', '신용등급', /신용\s*등급\s*:?\s*([가-힣]{2,3}|[A-D][A-D+\-]{0,3})(?:\s*(20\d{2}\.\d{2}))?/, null],
  ['기업 평가', '기업형태', /기업\s*형태\s*:?\s*(코스피|코스닥|코넥스|대기업|중견기업|중소기업|외국계|공기업|스타트업)/, null],
  ['기업 평가', '업력', /업력\s*:?\s*(\d{1,3}\s*년차)/, null],
  ['채용 활동', '진행 중 공고', /진행\s*중(?:인)?\s*(?:채용\s*)?공고\s*(\d{1,4}\s*건)/, null],
  ['평판', '기업리뷰', /기업\s*리뷰\s*(\d[\d,]{0,6}\s*건)/, null],
  ['평판', '면접후기', /면접\s*(?:후기|정보)\s*(\d[\d,]{0,6}\s*건)/, null],
];
// 값이 라벨만 다시 잡히거나 통째로 문장이 딸려 오는 걸 막는다
const PROFILE_JUNK = /(로그인|회원가입|채용정보|더보기|검색|바로가기|자세히|https?:\/\/[^\s]*(?:jobkorea|saramin|incruit|catch)|^[.\-·,\s]*$)/;
// 값 앞에 딸려 오는 부스러기를 떼어 낸다.
// 실제 수집분에서 근무지가 '주소 : 경기 부천시', 급여가 '조건 : 월급 250만원'으로 나왔다 —
// 사이트가 라벨을 두 겹으로 쓴 것이라 앞의 '○○ :'는 값이 아니다.
function cleanProfileValue(v, atEnd) {
  let s = String(v).replace(/\s+/g, ' ')
    .replace(/^[\s.,\-·|;:]+/, '')
    .replace(/^[가-힣]{1,4}\s*[:：]\s*/, '')
    .replace(/[\s.,\-·|;:]+$/, '')
    .trim();
  // 검색 스니펫은 문장 중간에서 잘린다. 끝이 한 글자짜리 토막이면 잘린 조각이라 보고 버린다
  // ('경기 부천시 수…' → '경기 부천시').
  if (atEnd) s = s.replace(/\s[가-힣]$/, '');
  return s.trim();
}
// 채용사이트 기업정보에 기업이 직접 등록한 홈페이지 주소.
// 프로필 항목에서는 뺐지만(공시로 알 수 있는 값이라) 홈페이지 추적에는 이만한 단서가 없다.
// 네이버 웹문서가 못 잡는 소규모 사이트(아임웹·모두·카페24)가 여기서 자주 나온다.
const HP_HINT_RE = /(?:홈페이지|회사\s*홈페이지|웹사이트|사이트\s*주소|home\s*page)\s*:?\s*((?:https?:\/\/)?[a-z0-9][a-z0-9.-]{3,60}\.[a-z]{2,10}(?:\/[^\s"'<>]{0,40})?)/i;
function extHomepageHint(text) {
  const m = String(text || '').replace(/\s+/g, ' ').match(HP_HINT_RE);
  if (!m) return null;
  let u = m[1].replace(/[).,]+$/, '');
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  let host;
  try { host = new URL(u).hostname.replace(/^www\./, ''); } catch { return null; }
  // 채용사이트 자기 도메인이나 포털이 잡히면 홈페이지가 아니다
  if (hpSkipReason(host)) return null;
  return u;
}
// 채용공고의 근무지주소 — '사람이 실제로 출근하는 곳'이라 등기·신고 주소와 성격이 다르다.
// 회사가 직접 올린 값이라 등기보다 최신인 경우가 많아, 주소 대조의 네 번째 출처로 쓴다.
const WORK_ADDR_RE = /(?:근무지\s*주소|근무\s*지역|근무지|근무\s*장소)\s*[:：]?\s*((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)[가-힣0-9\s()\-·]{4,40}?)(?:\s*[·|]|\s*지도|\s*$)/;
function extWorkAddr(text) {
  const m = String(text || '').replace(/\s+/g, ' ').match(WORK_ADDR_RE);
  if (!m) return null;
  const v = m[1].replace(/\s+/g, ' ').replace(/[\s,·|-]+$/, '').trim();
  // 시·군·구까지는 있어야 대조에 쓸 수 있다
  return /(시|군|구)\s|(시|군|구)$/.test(v) && v.length >= 6 ? v : null;
}
function extProfile(text, host, link, kind) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const out = [];
  for (const [cat, key, re, want] of EXT_PROFILE_FIELDS) {
    // 공고 페이지의 '모집인원'을 사원수로 오해하는 식의 혼선을 막으려고 페이지 성격을 가린다
    if (want && kind && want !== kind) continue;
    const m = t.match(re);
    if (!m || !m[1]) continue;
    const v = cleanProfileValue(m[2] ? `${m[1]} (${m[2]})` : m[1], m.index + m[0].length >= t.length - 1);
    if (!v || v.length < 1 || v.length > 50 || PROFILE_JUNK.test(v)) continue;
    out.push({ cat, key, value: v, host, link });
  }
  return out;
}
// 같은 항목을 여러 사이트가 다르게 적는다. 하나만 남기지 않고 전부 보여 준다 — 어긋난다는 사실
// 자체가 확인해야 할 항목이기 때문이다. 대표값은 최다 득표로 고른다.
function reconcileProfile(rows) {
  const groups = new Map();
  (rows || []).forEach((r) => {
    const k = `${r.cat}|${r.key}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  });
  const out = [];
  for (const [, list] of groups) {
    const perHost = new Map();
    list.forEach((r) => { if (!perHost.has(r.host)) perHost.set(r.host, r); });
    const uniq = [...perHost.values()];
    const votes = new Map();
    uniq.forEach((r) => votes.set(r.value, (votes.get(r.value) || 0) + 1));
    const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0][0];
    out.push({
      cat: uniq[0].cat, key: uniq[0].key, value: best,
      sources: uniq.map((r) => ({ host: String(r.host || '').replace(/^www\./, ''), value: r.value, link: r.link })),
      agree: votes.size === 1,
    });
  }
  return out.sort((a, b) => EXT_PROFILE_FIELDS.findIndex((f) => f[1] === a.key) - EXT_PROFILE_FIELDS.findIndex((f) => f[1] === b.key));
}

// 채용 사이트 기업정보에는 매출·자본총계·순이익이 실려 있다(인크루트·잡코리아·캐치 등).
// 금융위 재무가 몇 년 전에서 끊긴 업체의 '그 이후'를 가늠할 수 있는 몇 안 되는 무료 단서다.
// 다만 공시가 아니라 사이트가 자체 수집·표기한 값이라 공식 자료와 같은 칸에 두면 안 된다.
// 뽑아 오되 출처를 '외부사이트자료'로 못 박아 구분한다.
const EXT_FIN_KEYS = [
  // '매출'만으로 잡으면 영업이익 설명문("매출총액에서 원가…를 뺀 금액")에 걸려
  // 영업이익 숫자를 매출액으로 가져간다. 실제로 셀랩메드에서 그렇게 어긋났다.
  ['매출액', /(매출액|매출(?!총액))/],
  ['영업이익', /영업\s*이익/],
  ['당기순이익', /(?:당기\s*)?순이익/],
  ['자본금', /자본금/],
  ['자본총계', /자본\s*총계/],
  ['자산총계', /자산\s*총계/],
];
// 어느 항목 라벨이든 하나 — 한 항목의 값 구간이 다음 항목까지 넘어가지 않게 경계로 쓴다.
// 다산씨엔텍에서 당기순이익이 20억으로 나왔는데 매출 68억·영업이익 3억짜리 회사에서
// 순이익률 29%는 나올 수 없다. 순이익 칸이 비어 있어 그 다음 항목(자본금)의 값을 끌어온 것이다.
const FIN_LABEL_ANY = new RegExp(EXT_FIN_KEYS.map(([, re]) => `(?:${re.source})`).join('|'), 'g');
// "44억", "4,400백만", "4,400,000,000원" → 억 단위 숫자
// 음수 표기가 사이트마다 다르다. 이시스코스메틱 조회에서 사람인은 107억, 잡코리아는 -107억으로
// 같은 값의 부호가 갈렸다. 사람인이 마이너스를 '△'로 쓰는데 우리가 '-'만 봤기 때문이다.
// 회계 표기에서 음수는 -, △, ▲, ▽, ( ) 다섯 가지로 나타난다. 전부 음수로 읽는다.
const NEG_HEAD = /^[-−–—△▲▽▼(]/;
function extAmountEok(str) {
  const raw = String(str || '').replace(/\s/g, '');
  const neg = NEG_HEAD.test(raw);
  const s = raw.replace(/^[-−–—△▲▽▼(]+/, '').replace(/\)+$/, '');
  const sign = neg ? -1 : 1;
  // 억은 소수 한 자리까지 살린다. 사람인은 '68.1억 / 100.7억'처럼 적는데 정수로 반올림하면
  // 매출 100.7억이 101억이 되고, 외감 기준선(100억)을 넘었는지 같은 판단이 흐려진다.
  // '1조5,264억'·'2조' — 조 단위를 빼먹으면 매출 1조 5천억이 5천억으로 적힌다(코스맥스 실제 사례)
  let m = s.match(/^([\d,.]+)조(?:([\d,.]+)억)?/);
  if (m) return Math.round((Number(m[1].replace(/,/g, '')) * 10000 + (m[2] ? Number(m[2].replace(/,/g, '')) : 0)) * 10) / 10 * sign;
  m = s.match(/^([\d,.]+)억/);
  if (m) return Math.round(Number(m[1].replace(/,/g, '')) * 10) / 10 * sign;
  m = s.match(/^([\d,]+)백만/);
  if (m) return Math.round(Number(m[1].replace(/,/g, '')) / 100) * sign;
  m = s.match(/^([\d,]{6,})원?/);
  if (m) { const n = Number(m[1].replace(/,/g, '')); if (n >= 1e6) return Math.round(n / 1e8) * sign; }
  return null;
}
// 페이지 안에서 '재무표가 있을 법한 구간'만 잘라 낸다.
// 기업정보 페이지에는 설립일·사원수 기준일·리뷰 작성일처럼 연·월이 붙은 숫자가 곳곳에 있다.
// 페이지 전체를 훑으면 그런 날짜가 결산 머리글로 오인된다(씨앤티드림: 사원수 기준일 2017.04과
// 설립일 2011.09가 머리글로 잡혀 매출액에 -1억이 실렸다). 재무 문맥 안에서만 읽는다.
const FIN_ANCHOR = /(재무\s*(?:정보|현황|제표|지표|상태)|매출액|영업\s*이익|자산\s*총계|자본\s*총계|손익\s*계산)/g;
function financeSections(t) {
  const spans = [];
  let m;
  const re = new RegExp(FIN_ANCHOR.source, 'g');
  while ((m = re.exec(t))) {
    const s = Math.max(0, m.index - 120), e = Math.min(t.length, m.index + 600);
    const last = spans[spans.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);   // 겹치면 합친다
    else spans.push([s, e]);
  }
  return spans;
}
// 인크루트 기업 본문의 재무현황 그래프 — <div id="sale_amt" data-categories="2021, 2022, 2025" data-series_data="2468, 2161, 2989">
// (단위 백만원). 글자로 바꾸면 속성이 지워져 숫자를 통째로 놓쳤다. HTML에서 바로 읽는다.
const INCRUIT_FIN = { sale_amt: '매출액', profit: '당기순이익', capital: '자본총계', op_profit: '영업이익', asset: '자산총계' };
function extFinanceChartHtml(html, host, link) {
  const out = [];
  for (const m of String(html || '').matchAll(/id=["']([a-z_]+)["'][^>]*?data-categories=["']([^"']+)["'][^>]*?data-series_data=["']([^"']+)["']/gi)) {
    const key = INCRUIT_FIN[m[1]];
    if (!key) continue;
    const ys = m[2].split(',').map((x) => Number(x.trim()));
    const vs = m[3].split(',').map((x) => Number(String(x).replace(/[^\d.-]/g, '')));
    ys.forEach((y, i) => { if (y >= 2005 && y <= new Date().getFullYear() && isFinite(vs[i])) out.push({ key, eok: Math.round((vs[i] / 100) * 10) / 10, years: [y], host, link }); });
  }
  return out;
}
// 항목 이름이 먼저 한 줄로 늘어서고 값이 해마다 가로로 이어지는 표 — 인크루트 기업정보가 이 모양이다.
//   "결산 년도 자본총계 매출액 순이익 2025 8,529억 4,591만원 ↑ 1조 1,927억 5,236만원 ↑ 1,142억 7,138만원 ↓ 2024 …"
// 항목 이름 '뒤'의 첫 금액을 읽는 일반 규칙으로는 마지막 이름(순이익)이 첫 칸(자본총계) 값을 가져간다.
// 한국콜마에서 2025년 순이익이 1,142억이 아니라 자본총계 8,529억으로 실렸다. 칸 순서대로 짝지어 읽고 그 구간은 지운다.
const FIN_ROW_LAB = '(?:당기\\s*순이익|순이익|영업\\s*이익|매출액|자본\\s*총계|자산\\s*총계|자본금)';
const FIN_ROW_MON = '(?:[-−–△▲▽▼(]?\\s?\\d[\\d,.]*\\s*(?:조(?:\\s*\\d[\\d,.]*\\s*억)?(?:\\s*\\d[\\d,.]*\\s*만)?|억(?:\\s*\\d[\\d,.]*\\s*만)?|백만|만)\\s*원?\\)?|-(?=\\s))';
function extFinanceRows(full) {
  const rows = [];
  const head = new RegExp(`${FIN_ROW_LAB}(?:[\\s|·/]+${FIN_ROW_LAB})+(?:[\\s|]*(?:결산일|단위\\s*[:：]\\s*\\S+))*[\\s|]+(?=20\\d{2}(?!\\d)|${FIN_ROW_MON})`, 'g');
  let out = '', at = 0, h;
  while ((h = head.exec(full))) {
    const keys = h[0].match(new RegExp(FIN_ROW_LAB, 'g')).map((l) => (EXT_FIN_KEYS.find(([, re]) => re.test(l)) || [])[0]);
    const cells = `((?:${FIN_ROW_MON}\\s*[↑↓]?[\\s|]*){${keys.length}})`;
    const yearFirst = new RegExp(`^\\s*(20\\d{2})(?:\\s*년|[.\\-/]\\s*\\d{1,2}(?:[.\\-/]\\s*\\d{1,2})?)?[\\s|]+${cells}`);
    const yearLast = new RegExp(`^\\s*${cells}(20\\d{2})[.\\-/]\\s*\\d{1,2}(?:[.\\-/]\\s*\\d{1,2})?`);   // 한 줄 요약 — 값 뒤에 결산일
    let pos = h.index + h[0].length, n = 0;
    for (;;) {
      const rest = full.slice(pos);
      const a = rest.match(yearFirst), b = a ? null : rest.match(yearLast), m = a || b;
      if (!m) break;
      const vals = (a ? a[2] : b[1]).match(new RegExp(FIN_ROW_MON, 'g')) || [], year = Number(a ? a[1] : b[2]);
      if (vals.length !== keys.length) break;
      vals.forEach((v, i) => { const eok = v === '-' ? null : extAmountEok(v); if (keys[i] && eok != null && isFinite(eok) && !(keys[i] === '매출액' && eok < 0)) rows.push({ key: keys[i], eok, year }); });
      pos += m[0].length; n++;
    }
    if (!n) continue;
    out += `${full.slice(at, h.index)} `; at = pos; head.lastIndex = pos;
  }
  return { rows, text: out + full.slice(at) };
}
// 순이익 칸에 자본총계가 들어온 사이트 값을 뺀다 — 같은 해 자본총계와 1% 안에서 같은 순이익이 두 해 이상 이어지거나,
// 다른 사이트의 같은 해 순이익과 어긋나면 칸을 잘못 읽은 것이다.
function dropEquityAsProfit(rows, dropped) {
  const near = (a, b) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.01);
  const yearsOf = (r) => (r.years && r.years.length ? r.years : []);
  const eq = rows.filter((r) => r.key === '자본총계'), ni = rows.filter((r) => r.key === '당기순이익');
  const isEq = (r) => yearsOf(r).some((y) => eq.some((e) => yearsOf(e).includes(y) && near(r.eok, e.eok)));
  const bad = new Set();
  [...new Set(ni.map((r) => r.host))].forEach((h) => {
    const hit = ni.filter((r) => r.host === h && isEq(r));
    const clash = hit.some((r) => ni.some((o) => o !== r && !isEq(o) && yearsOf(o).some((y) => yearsOf(r).includes(y))));
    if (new Set(hit.flatMap(yearsOf)).size >= 2 || clash) hit.forEach((r) => bad.add(r));
  });
  bad.forEach((r) => dropped && dropped.push(`${yearsOf(r).join('·')} 당기순이익 ${r.eok}억 (${r.host}) — 같은 해 자본총계와 같은 값`));
  return rows.filter((r) => !bad.has(r));
}
// 이 문제가 고쳐지기 전에 저장·내보낸 리포트 — 자본총계가 들어간 순이익 줄을 비운다(다시 조회하면 바른 값이 온다)
function repairExtProfit(report) {
  const F = report.finance || [];
  const num = (f) => Number(String((f && f.value) || '').replace(/[^\d.-]/g, ''));
  const yearOf = (k) => (String(k).match(/— (\d{2})년 외부사이트자료/) || [])[1];
  const bad = F.filter((f) => /^당기순이익 — /.test(f.key) && f.value && yearOf(f.key)).filter((f) => {
    const e = F.find((x) => x.key === `자본총계 — ${yearOf(f.key)}년 외부사이트자료`);
    return e && e.value && num(e) && Math.abs(num(e) - num(f)) <= Math.max(1, num(e) * 0.01);
  });
  if (bad.length < 2) return;
  const keys = new Set(bad.map((f) => f.key));
  report.finance = F.filter((f) => !keys.has(f.key));
  report.crosscheck = (report.crosscheck || []).filter((x) => !keys.has(x.key));
  (report.finance_history || []).forEach((r) => { if (r.srcOf && r.srcOf.netIncome === 'ext' && keys.has(`당기순이익 — ${String(r.year).slice(2)}년 외부사이트자료`)) { r.netIncome = null; delete r.srcOf.netIncome; } });
}
function extFinance(text, host, link) {
  // 사람인 재무 탭은 항목마다 '○○ Information <설명문> 닫기' 툴팁을 본문에 그대로 깔아 둔다.
  // 그 설명문에 다른 항목 이름이 섞여 있어(영업이익 설명에 '매출총액', 당기순이익 설명에
  // '영업이익'), 라벨이 설명문에 걸리면 옆 항목 숫자를 제 것으로 읽는다. 먼저 도려낸다.
  const cleaned = String(text || '').replace(/\s+/g, ' ')
    .replace(/Information\s.{0,200}?닫기/g, ' ');
  const { rows: tableRows, text: full } = extFinanceRows(cleaned);
  const out = [];
  // 같은 항목 라벨이 한 페이지에 여러 번 나온다. 사람인 재무 탭은 페이지 제목에도
  // '매출액 68억 1,834만원 영업이익, 자본금 …'이 있어, 첫 출현에서 멈추면 연도 없는 값
  // 하나만 얻고 정작 아래의 4개년 표를 못 본다. 모든 출현을 훑어 후보로 모은 뒤,
  // 연도가 붙은 후보가 하나라도 있으면 그쪽만 채택한다.
  const cands = [];
  const nowY = new Date().getFullYear();
  const inRange = (y) => y >= 2010 && y <= nowY;
  tableRows.filter((r) => inRange(r.year)).forEach((r) => cands.push({ key: r.key, eok: r.eok, years: [r.year], host, link }));
  // 음수 표기(△·▲·괄호)까지 포함해 금액을 잡는다
  const AMT = /((?:[-−–—△▲▽▼(])?(?:[0-9][0-9,.]*\s*조\s*(?:[0-9][0-9,.]*\s*억)?|[0-9][0-9,.]*\s*(?:억|백만|원))\)?)/g;

  for (const [s0, e0] of financeSections(full)) {
    const t = full.slice(s0, e0);

    // ── 결산 연도 머리글 찾기 ──
    // 채용 사이트 재무표는 "2025.12 2024.12 2023.12" 처럼 연도를 한 줄에 늘어놓고
    // 그 아래 항목별로 값을 나열한다. 머리글을 찾아 값과 순서대로 짝지운다.
    // 단, 결산 머리글은 반드시 '연속된 연도'이고 한 방향으로만 간다. 2017·2011·2025처럼
    // 띄엄띄엄하거나 오르내리는 조합은 표 머리글이 아니라 딴 날짜가 섞인 것이므로 버린다.
    const YR = /(20\d{2})\s*[.\-/년]\s*(?:0?[1-9]|1[0-2])\b/g;
    const yrHits = [...t.matchAll(YR)].map((m) => ({ y: Number(m[1]), at: m.index })).filter((x) => inRange(x.y));
    let header = [];
    for (let a = 0; a < yrHits.length; a++) {
      const run = [yrHits[a]];
      for (let b = a + 1; b < yrHits.length && yrHits[b].at - run[run.length - 1].at < 40; b++) run.push(yrHits[b]);
      // 뒤에서부터 줄여 가며 '연속·단조'를 만족하는 가장 긴 조각을 취한다
      for (let len = run.length; len >= 2; len--) {
        const ys = run.slice(0, len).map((x) => x.y);
        const uniq = new Set(ys);
        if (uniq.size !== len) continue;                                   // 같은 해 중복 = 머리글 아님
        if (Math.max(...ys) - Math.min(...ys) !== len - 1) continue;        // 연속이어야 한다
        const asc = ys.every((v, i) => i === 0 || v > ys[i - 1]);
        const desc = ys.every((v, i) => i === 0 || v < ys[i - 1]);
        if (!asc && !desc) continue;                                        // 오르내리면 머리글 아님
        if (len > header.length) header = run.slice(0, len);
        break;
      }
    }
    const headYears = header.length >= 2 ? header.map((x) => x.y) : null;
    const headAt = header.length ? header[0].at : -1;

    for (const [key, re] of EXT_FIN_KEYS) {
      const lab = new RegExp(re.source, 'gi');
      let lm;
      while ((lm = lab.exec(t))) {
        // ── 이 항목의 값 구간 ──
        // 다음 재무 항목 라벨이 나오면 거기서 끊는다. 넘어가면 옆 항목 값을 제 것으로 읽는다.
        const after = lm.index + lm[0].length;
        let end = Math.min(t.length, after + 220);
        FIN_LABEL_ANY.lastIndex = after;
        const nx = FIN_LABEL_ANY.exec(t);
        if (nx && nx.index > after && nx.index < end) end = nx.index;
        const win = t.slice(after, end);
        if (!win) continue;

        // ── ① 연도와 금액이 번갈아 나오는 표 ──
        // 사람인 재무 탭은 머리글 없이 '매출액 2025.12 68억 2024.12 55억 …' 식으로 늘어놓는다.
        // 연도가 라벨 뒤에 오기 때문에 머리글로 인정되지 않아, 지금까지 첫 해 하나만 읽고
        // 나머지 연도를 통째로 잃었다(다산씨엔텍: 22~25년 표에서 25년 한 해만 실렸다).
        // 연도는 '2025년 기준'처럼 붙기도 하고 '2022 97.6억'처럼 맨숫자로만 오기도 한다.
        // 사람인 재무 탭 원문이 정확히 후자였다 —
        //   "2025년 기준 68.1억 동종업계 상위 20% 2022 97.6억 2023 99.4억 2024 100.7억"
        // 점이나 '년'을 요구하는 바람에 맨연도 세 해를 통째로 놓쳤다. 맨연도도 받되,
        // 금액·비율·인원 단위가 바로 뒤에 붙은 숫자(2022억, 20%)는 연도가 아니므로 뺀다.
        const YRT = /(?:^|[^\d,.])(20\d{2})(?:\s*[.\-/년]\s*(?:0?[1-9]|1[0-2])?)?(?![\d,.])(?!\s*(?:억|원|백만|만|%|명|건|위|개|배))/g;
        const yts = [...win.matchAll(YRT)]
          .map((m) => ({ y: Number(m[1]), at: m.index + m[0].indexOf(m[1]), end: m.index + m[0].length }))
          .filter((x) => inRange(x.y));
        const ats = [...win.matchAll(AMT)].map((m) => ({ s: m[1], at: m.index, end: m.index + m[0].length }));
        let paired = 0;
        if (yts.length && ats.length) {
          const usedY = new Set();
          ats.forEach((am) => {
            // 연도는 값 '앞'에 온다 — "2025년 기준 3.2억 2022 5.1억 2023 4.8억".
            // 거리만 재면 3.2억이 바로 뒤의 2022에 붙어 표 전체가 한 칸씩 밀린다(실제로
            // 영업이익이 그렇게 어긋났다). 앞에 있는 연도를 먼저 찾고, 없을 때만 뒤를 본다
            // ('매출액 68억 (2025.12)'처럼 뒤에 붙는 표기도 있기 때문).
            let best = null, bd = Infinity;
            yts.forEach((yt, i) => {
              if (yt.end > am.at) return;                 // 값보다 뒤에 있는 연도는 이번엔 제외
              const d = am.at - yt.end;
              if (d >= 0 && d < bd && d <= 30) { bd = d; best = i; }
            });
            if (best == null) {
              yts.forEach((yt, i) => {
                if (yt.at < am.end) return;
                const d = yt.at - am.end;
                if (d >= 0 && d < bd && d <= 25) { bd = d; best = i; }
              });
            }
            if (best == null || usedY.has(best)) return;
            const eok = extAmountEok(am.s);
            if (eok == null || !isFinite(eok)) return;
            if (key === '매출액' && eok < 0) return;
            usedY.add(best);
            cands.push({ key, eok, years: [yts[best].y], host, link });
            paired++;
          });
        }
        if (paired) continue;                              // 짝이 맞았으면 여기서 끝

        // ── ② 머리글이 위에 따로 있는 표 ──
        const useHead = headYears && headAt < lm.index;
        const amts = ats.slice(0, useHead ? headYears.length : 1);
        if (!amts.length) continue;
        amts.forEach((am, idx) => {
          const eok = extAmountEok(am.s);
          if (eok == null || !isFinite(eok)) return;
          if (key === '매출액' && eok < 0) return;          // 매출이 음수인 회사는 없다 — 열이 어긋난 것
          let years = null;
          if (useHead && amts.length === headYears.length) years = [headYears[idx]];
          else {
            // ── ③ 값 주변의 결산 표기 하나 ──
            // 한 금액이 여러 해에 동시에 속할 수는 없으므로 후보 중 '가장 가까운' 하나만 쓴다.
            const at = after + am.at;
            const from = Math.max(0, at - 60);
            const around = t.slice(from, at + 60);
            const yrCands = [...around.matchAll(/(20\d{2})\s*(?:[.\-/]\s*(?:0?[1-9]|1[0-2])\b|년\s*(?:0?[1-9]|1[0-2])\s*월|년\s*(?:기준|말|결산))/g)]
              .map((m) => ({ y: Number(m[1]), at: from + m.index, lead: around.slice(Math.max(0, m.index - 14), m.index) }))
              // 설립일·사원수 기준일·공고 등록일에 붙은 연도는 결산 연도가 아니다
              .filter((c) => inRange(c.y) && !/(설립|창립|사원수|직원수|종업원수|임직원수|기준|등록|작성|수정|마감|입사|가입)/.test(c.lead));
            yrCands.sort((a2, b2) => Math.abs(a2.at - at) - Math.abs(b2.at - at));
            years = yrCands.length ? [yrCands[0].y] : null;
          }
          cands.push({ key, eok, years, host, link });
        });
      }
    }
  }
  // 항목별로 연도가 붙은 후보가 있으면 그것만 쓴다. 연도 없는 값은 공시와 대조도,
  // 추이 반영도 안 되므로 다른 후보가 있는 한 굳이 남길 이유가 없다.
  for (const [key] of EXT_FIN_KEYS) {
    const mine = cands.filter((c) => c.key === key);
    if (!mine.length) continue;
    const dated = mine.filter((c) => c.years && c.years.length);
    out.push(...(dated.length ? dated : [mine[0]]));
  }
  // 같은 구간이 여러 앵커에 걸쳐 두 번 읽힐 수 있다 — 항목·연도·값이 같으면 1건으로
  const seen = new Set();
  return out.filter((r) => {
    const k = `${r.key}|${(r.years || []).join(',')}|${r.eok}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// 채용 사이트는 재무를 별도 탭에 둔다. 기업정보 본문에는 '재무정보'라는 글자만 있고
// 숫자는 다른 주소에 있다(한웅메디칼 조회에서 사람인 본문 3,148자를 받고도 재무가 0건이었다).
// 회사 페이지 주소에서 재무 탭 주소를 만들어 함께 연다.
function financeTabUrls(link) {
  const u = String(link || '');
  const out = [];
  let m;
  // csn은 경로(/csn/XXX)로도 쿼리(?csn=XXX)로도 온다. 앞의 [^?]*가 물음표를 못 넘어가
  // '?csn=' 형태에서는 재무 탭 주소가 아예 만들어지지 않았다 — 사람인 기업정보 대표 주소가
  // 바로 그 형태다(zf_user/company-info/view?csn=…). 다산씨엔텍에서 재무 탭이 열린 건
  // 우연히 다른 경로형 주소가 같이 잡혔기 때문이고, 그 주소가 없는 업체는 통째로 놓쳤다.
  // 쿼리형은 &·# 앞까지, 경로형은 다음 / 앞까지가 csn이다. 한 규칙으로 묶으면 경로형에서
  // 뒤 세그먼트(/company_nm/…)까지 csn에 딸려 들어간다. base64라 '/'가 값에 들어갈 수 있어
  // 두 형태를 따로 읽는다.
  const csn = (u.match(/saramin\.co\.kr\/\S*?[?&]csn=([^&#\s]+)/i)
    || u.match(/saramin\.co\.kr\/\S*?\/csn\/([^/?#\s]+)/i) || [])[1];
  if (csn) {
    out.push(`https://m.saramin.co.kr/job-search/company-info-view/finance?csn=${csn}`);
    out.push(`https://www.saramin.co.kr/zf_user/company-info/view-financial-summary/csn/${csn}`);
  }
  if ((m = u.match(/jobkorea\.co\.kr\/company\/(\d+)/i))) {
    out.push(`https://www.jobkorea.co.kr/company/${m[1]}/Finance`);
  }
  if ((m = u.match(/catch\.co\.kr\/Comp\/[A-Za-z]+\/(\d+)/i))) {
    out.push(`https://www.catch.co.kr/Comp/CompFinance/${m[1]}`);
  }
  // 인크루트 재무현황은 기업 본문(/companies/번호)에 그래프 데이터로 들어 있다 — '/finance' 주소는 빈 페이지였다
  if ((m = u.match(/incruit\.com\/compan(?:y|ies)\/(\d+)/i))) {
    out.push(`https://www.incruit.com/companies/${m[1]}`);
  }
  return out;
}

function reconcileExtFin(rows) {
  const groups = new Map();
  (rows || []).forEach((r) => {
    const ys = (r.years && r.years.length) ? r.years : [null];
    ys.forEach((y) => {
      const k = `${r.key}|${y || ''}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push({ ...r, year: y });
    });
  });
  const out = [];
  for (const [, list] of groups) {
    // 같은 사이트가 여러 번 잡히면 1건으로
    const perHost = new Map();
    list.forEach((r) => { if (!perHost.has(r.host) || r.from === 'page') perHost.set(r.host, r); });
    const uniq = [...perHost.values()];
    // 값별 득표
    const votes = new Map();
    uniq.forEach((r) => { votes.set(r.eok, (votes.get(r.eok) || 0) + 1); });
    const best = [...votes.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    const vals = uniq.map((r) => r.eok);
    const min = Math.min(...vals), max = Math.max(...vals);
    out.push({
      key: uniq[0].key, year: uniq[0].year, eok: best,
      sources: uniq.map((r) => ({ host: String(r.host || '').replace(/^www\./, ''), eok: r.eok, link: r.link })),
      agree: max - min < 1,
      spread: max - min < 1 ? null : { min, max },
    });
  }
  // 연도 있는 것 먼저, 그 안에서 최신순
  return out.sort((a, b) => (b.year || 0) - (a.year || 0) || a.key.localeCompare(b.key));
}

// ── 채용 사이트 목록 직접 수집 ──
// 네이버 검색으로 잡히는 '채용 사이트 결과'의 대부분은 공고가 아니라 기업정보·연봉·자소서 페이지였다
// (2026-11 진단: 한국콜마 15건 중 실제 공고 4건, 날짜 확인 2건). 그래서 사이트의 공고 목록을 직접 읽는다.
//   · 사람인 기업 채용 탭 — 진행 중 + 「마감된 공고」 목록(지난 공고의 거의 유일한 공개 출처)
//   · 사람인 검색 · 인크루트 검색(공고번호 앞 6자리 = 등록일) · 잡코리아 검색 · 알바천국 검색(등록일·마감일)
// 이 회사 이름으로 낸 공고와, 다른 회사(파견·도급·구내식당 업체)가 이 회사 사업장 이름을 걸고 낸 공고를 나눈다.
// 고용24는 화면이 스크립트로 그려져 읽을 수 없고, 알바몬은 구조가 바뀌기 쉬워 넣지 않았다.
const hbTxt = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const hbPick = (s, re) => { const m = String(s || '').match(re); return m ? hbTxt(m[1]) : ''; };
const hbAll = (s, re) => [...String(s || '').matchAll(re)].map((m) => hbTxt(m[1]).replace(/[,\s]+$/, '')).filter(Boolean);
// 제목의 '26년 11월'·'2025년 3월' — 기업 공고 제목에 흔한, 공고 시점의 확실한 표기
function hbYmTitle(t) {
  const s = String(t || '');
  const m = s.match(/(?:^|[^\d])(20\d{2}|\d{2})\s*년\s*(\d{1,2})\s*월/);
  if (!m) return null;
  const y = m[1].length === 2 ? 2000 + Number(m[1]) : Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12 || y < 2015 || y > new Date().getFullYear() + 1) return null;
  return `${y}-${String(mo).padStart(2, '0')}`;
}
const hbKey = (s) => stripCorp(s).replace(/\([^)]*\)|\s/g, '').replace(/[-_]?(본사|본점|지점|\d?공장)$/, '');
function hbBelong(company, title, key) {
  const c = hbKey(company);
  if (c && c === key) return 'mine';
  // 이름이 이 회사로 시작하는 다른 회사(코스맥스 → 코스맥스펫·코스맥스네오·코스맥스비티아이)는 계열사다.
  // 제목이 '코스맥스(주) …'·'[코스맥스] …'처럼 이 회사 이름을 정확히 내건 경우만(모회사 계정으로 대신 올린 공고) 이 회사로 본다.
  if (c && key && c.startsWith(key)) {
    const re = new RegExp(`^\\[?\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(\\(주\\)|㈜|주식회사|\\]|\\s(?![가-힣]{2,}㈜))`);
    return re.test(String(title || '').trim()) ? 'mine' : null;
  }
  // 다른 회사가 낸 공고인데 제목에 이 회사 이름(사업장)이 있다 — 파견·도급·구내식당 등 협력사 공고
  if (key && stripCorp(title).replace(/\s/g, '').includes(key)) return 'partner';
  return null;
}
function hbSaraminItems(html, part) {
  return String(html || '').split(/<div id="rec-/).slice(1).map((b) => ({
    rec: Number((b.match(/^(\d+)/) || [])[1]) || null,
    title: hbPick(b, /title="([^"]+)"/),
    sectors: hbAll((b.match(/class="job_sector">([\s\S]*?)<\/span>\s*<\/div>/) || [])[1] || '', /<span>([\s\S]*?)<\/span>/g),
    region: hbPick(b, /class="work_place">([\s\S]*?)<\/p>/),
    career: hbPick(b, /class="career">([\s\S]*?)<\/p>/),
    deadline: hbPick(b, /class="date">([\s\S]*?)<\/span>/),
    part,
  })).filter((x) => x.title);
}
function hbParseSaraminCompany(html) {
  const h = String(html || '');
  const cut = h.search(/<!--\s*마감된 채용 정보\s*-->|id="company_info_recruit_info_close"/);
  const ing = hbSaraminItems(cut >= 0 ? h.slice(0, cut) : h, 'open');
  const closed = cut >= 0 ? hbSaraminItems(h.slice(cut), 'closed') : [];
  const closedTotal = Number((h.slice(Math.max(0, cut)).match(/마감된 공고\s*<span class="count"><strong class="num">(\d+)/) || [])[1]) || null;
  return { ing, closed, closedTotal };
}
function hbParseSaraminSearch(html) {
  return String(html || '').split(/<div class="item_recruit"/).slice(1).map((b) => {
    const cond = (b.match(/class="job_condition">([\s\S]*?)<\/div>/) || [])[1] || '';
    const day = hbPick(b, /class="job_day">([\s\S]*?)<\/span>/);
    const dm = day.match(/(\d{2})\/(\d{2})\/(\d{2})/);
    return {
      rec: Number((b.match(/value="(\d+)"/) || [])[1]) || null,
      title: hbPick(b, /title="([^"]+)"/),
      company: hbPick(b, /class="corp_name">\s*<a[^>]*>([\s\S]*?)<\/a>/),
      csn: (b.match(/csn=([A-Za-z0-9%=]+)/) || [])[1] || null,
      deadline: hbPick(b, /class="date">([\s\S]*?)<\/span>/),
      conds: hbAll(cond, /<span[^>]*>([\s\S]*?)<\/span>/g),
      sectors: hbAll((b.match(/class="job_sector">([\s\S]*?)<\/div>/) || [])[1] || '', /<a[^>]*>([\s\S]*?)<\/a>/g),
      regDate: dm ? `20${dm[1]}-${dm[2]}-${dm[3]}` : null,
    };
  }).filter((x) => x.title);
}
function hbParseIncruit(html) {
  return String(html || '').split(/<ul class="c_row"/).slice(1).map((b) => {
    const no = (b.match(/jobno="(\d{6,})"/) || [])[1] || '';
    const mid = (b.match(/class="cell_mid">([\s\S]*?)<div class="cell_last">/) || [])[1] || '';
    const last = (b.match(/class="cell_last">([\s\S]*?)<\/li>/) || [])[1] || '';
    const d = no.slice(0, 6);
    return {
      no, title: hbPick(mid, /class="cl_top">\s*<a[^>]*>([\s\S]*?)<\/a>/),
      company: hbPick(b, /class="cpname"[^>]*>([\s\S]*?)<\/a>/),
      conds: hbAll((mid.match(/class="cl_md">([\s\S]*?)<\/div>/) || [])[1] || '', /<span>([\s\S]*?)<\/span>/g),
      sectors: hbAll((mid.match(/class="cl_btm">([\s\S]*?)<\/div>/) || [])[1] || '', /<span>([\s\S]*?)<\/span>/g),
      deadline: hbAll(last, /<span>([\s\S]*?)<\/span>/g)[0] || '',
      regDate: /^\d{6}$/.test(d) && Number(d.slice(2, 4)) >= 1 && Number(d.slice(2, 4)) <= 12 ? `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4, 6)}` : null,
      link: no ? `https://job.incruit.com/jobdb_info/jobpost.asp?job=${no}` : '',
    };
  }).filter((x) => x.title);
}
function hbParseJobkorea(html) {
  return String(html || '').split(/<span class="truncate font-semibold text-typo-b1-18[^"]*">/).slice(1).map((seg) => {
    const s = seg.slice(0, 4000);
    const id = (s.match(/GI_Read\/(\d+)/) || [])[1] || '';
    return {
      title: hbTxt(seg.split('</span>')[0]),
      company: hbPick(s, /text-gray700 text-typo-b2-16">([\s\S]*?)<\/span>/),
      conds: hbAll(s, /text-gray900 text-typo-b4-14">([\s\S]*?)<\/span>/g).filter((x) => x !== 'My 검색'),
      deadline: (hbTxt(s).match(/~\s?\d{1,2}\/\d{1,2}(?:\([^)]\))?|상시채용|채용시\s?마감/) || [''])[0],
      today: /오늘 뜬|오늘 등록/.test(hbTxt(s)),
      link: id ? `https://www.jobkorea.co.kr/Recruit/GI_Read/${id}` : '',
    };
  }).filter((x) => x.title && x.link);
}
function hbParseAlba(html) {
  return String(html || '').split(/<li class="job-list__row/).slice(1).map((b) => {
    const comp = (b.match(/class="job-list__company">([\s\S]*?)<span class="job-list__area">([\s\S]*?)<\/span>/) || []);
    const reg = (b.match(/class="job-list__col regDate">\s*(\d{4})\.(\d{2})\.(\d{2})/) || []);
    const id = (b.match(/adid=(\d+)/) || [])[1] || '';
    return {
      title: hbPick(b, /class="job-list__subject">([\s\S]*?)<\/span>\s*<\/p>/),
      company: hbTxt(comp[1] || ''), region: hbTxt(comp[2] || ''),
      deadline: hbPick(b, /class="job-list__deadline">([\s\S]*?)<\/span>/),
      pay: hbPick(b, /class="job-list__col pay">([\s\S]*?)<\/div>/),
      regDate: reg[1] ? `${reg[1]}-${reg[2]}-${reg[3]}` : null,
      link: id ? `https://www.alba.co.kr/job/Detail?adid=${id}` : '',
    };
  }).filter((x) => x.title);
}
async function hireBoards(nm, csnHintP) {
  const q = stripCorp(nm).trim();
  const key = hbKey(nm);
  const k = encodeURIComponent(q);
  const get = async (u) => { try { const r = await proxyOnlyGet('fetchPage', { url: u }); return { html: (r && r.text) || '', status: r && r.status }; } catch (e) { return { html: '', err: (e && e.message) || String(e) }; } };
  const [sr, ic, jk, al] = await Promise.all([
    get(`https://www.saramin.co.kr/zf_user/search/recruit?searchword=${k}&recruitPageCount=20`),
    get(`https://search.incruit.com/list/search.asp?col=job&kw=${k}&psize=60`),
    get(`https://www.jobkorea.co.kr/Search/?stext=${k}&tabType=recruit`),
    get(`https://www.alba.co.kr/search/Search.asp?WsSrchWord=${k}`),
  ]);
  const out = [], diag = [];
  const push = (site, x, extra) => {
    const belong = hbBelong(x.company, x.title, key);
    if (!belong) return 0;
    out.push({ site, title: x.title, company: x.company || q, belong, ym: hbYmTitle(x.title) || (x.regDate ? x.regDate.slice(0, 7) : null),
      regDate: x.regDate || null, deadline: x.deadline || '', region: x.region || '', conds: x.conds || [], sectors: x.sectors || [], link: x.link || '', pay: x.pay || '', ...extra });
    return 1;
  };
  // 사람인 — 검색 목록에서 이 회사의 csn을 얻어 기업 채용 탭(진행 + 마감)을 연다
  const srItems = hbParseSaraminSearch(sr.html);
  let csn = null, srN = 0;
  srItems.forEach((x) => { if (hbBelong(x.company, x.title, key) === 'mine' && x.csn && !csn) csn = x.csn; });
  // 사람인 검색 목록은 600KB를 넘어 프록시가 잘라 낸다 — 이 회사 csn은 네이버 검색에 잡힌 사람인 기업정보 링크에서도 얻는다
  const csnHint = csn ? null : await Promise.resolve(csnHintP).catch(() => null);
  let comp = null;
  if (csn) { const c = await get(`https://www.saramin.co.kr/zf_user/company-info/view-inner-recruit?csn=${csn}`); comp = hbParseSaraminCompany(c.html); }
  const recSeen = new Set();
  if (!comp && csnHint) { csn = csnHint; const c = await get(`https://www.saramin.co.kr/zf_user/company-info/view-inner-recruit?csn=${csn}`); comp = hbParseSaraminCompany(c.html); }
  if (comp) {
    [...comp.ing, ...comp.closed].forEach((x) => {
      if (!x.rec || recSeen.has(x.rec)) return; recSeen.add(x.rec);
      out.push({ site: '사람인', title: x.title, company: q, belong: 'mine', ym: hbYmTitle(x.title), regDate: null, deadline: x.deadline, region: x.region,
        conds: [x.career].filter(Boolean), sectors: x.sectors, link: `https://www.saramin.co.kr/zf_user/jobs/relay/view?rec_idx=${x.rec}`, rec: x.rec, status: x.part });
      srN++;
    });
  }
  srItems.forEach((x) => { if (x.rec && recSeen.has(x.rec)) return; if (x.rec) recSeen.add(x.rec); srN += push('사람인', { ...x, conds: x.conds, link: x.rec ? `https://www.saramin.co.kr/zf_user/jobs/relay/view?rec_idx=${x.rec}` : '' }, { rec: x.rec, status: 'open' }); });
  diag.push({ site: '사람인', ok: !!sr.html, n: srN, why: sr.html ? (csn ? `기업 채용 탭 진행 ${comp ? comp.ing.length : 0} · 마감 ${comp ? comp.closed.length : 0}${comp && comp.closedTotal ? `/${comp.closedTotal}` : ''}건` : '검색 목록만(기업 채용 탭 못 찾음)') : (sr.err || `HTTP ${sr.status}`) });
  const icItems = hbParseIncruit(ic.html);
  diag.push({ site: '인크루트', ok: !!ic.html, n: icItems.reduce((a, x) => a + push('인크루트', x, { status: 'open' }), 0), why: ic.html ? `목록 ${icItems.length}건 중 일치` : (ic.err || `HTTP ${ic.status}`) });
  const jkItems = hbParseJobkorea(jk.html);
  diag.push({ site: '잡코리아', ok: !!jk.html, n: jkItems.reduce((a, x) => a + push('잡코리아', { ...x, regDate: x.today ? new Date().toISOString().slice(0, 10) : null }, { status: 'open' }), 0), why: jk.html ? `목록 ${jkItems.length}건 중 일치` : (jk.err || `HTTP ${jk.status}`) });
  const alItems = hbParseAlba(al.html);
  diag.push({ site: '알바천국', ok: !!al.html, n: alItems.reduce((a, x) => a + push('알바천국', x, { status: 'open', alba: true }), 0), why: al.html ? `목록 ${alItems.length}건 중 일치` : (al.err || `HTTP ${al.status}`) });
  // 사람인 공고번호는 시간 순으로 커진다 — 날짜를 모르는 마감 공고는 날짜가 확인된 가까운 공고번호로 시점을 가늠한다
  const anchors = out.filter((x) => x.rec && x.ym).map((x) => [x.rec, x.ym]).sort((a, b) => a[0] - b[0]);
  if (anchors.length) out.forEach((x) => {
    if (!x.rec || x.ym) return;
    const lo = [...anchors].reverse().find((a) => a[0] <= x.rec), hi = anchors.find((a) => a[0] >= x.rec);
    const pick = lo && hi ? (x.rec - lo[0] <= hi[0] - x.rec ? lo : hi) : (lo || hi);
    if (pick && (!lo || !hi ? Math.abs(pick[0] - x.rec) < 400000 : true)) { x.ym = pick[1]; x.ymEst = true; }
  });
  return { posts: out, diag, csn };
}
window.hireBoards = hireBoards;

// ── 부서·직책 단위 채용 분석 ──
// 공고 건수는 같은 공고를 여러 사이트에 올린 만큼 부풀어 있다. 같은 제목(회사명·연월·'수시채용' 등을 뺀 핵심어)이
// 두 달 안에 다시 보이면 한 번의 채용(채용 건)으로 묶은 뒤, 부서별·직책별로 몇 번, 얼마 간격으로 다시 뽑았는지 본다.
// 화장품 제조사 기준 부서 — 한 공고가 여러 부서를 모집하면(경력사원 수시채용(생산, 전략구매)) 모두에 센다
const HIRE_DEPTS = [
  ['생산', /(생산직|생산\s*(?:신입|사원|인력|오퍼|보조)|제조(?!기술|업)|충전|충포장|포장|오퍼레이터|기계조작|설비\s?OP|조색|칭량|믹싱|제조가공|현장직|생산(?!관리|기술|설계|·공정))/i],
  ['생산관리·공정기술', /(생산관리|공정|제조기술|생산기술|생산설계)/],
  ['품질(QC·QA)', /(품질|\bQC\b|\bQA\b|시험분석|미생물|검사원)/i],
  ['연구개발', /(연구|R&D|처방|제형|기술연구원)/i],
  ['RA·인허가', /(\bRA\b|인허가|허가\s?담당|안전성\s?평가|변리사|특허)/i],
  ['설비·공무', /(공무|설비(?!\s?OP)|보전|전기\s?기사|유틸리티|시설\s?관리)/i],
  ['구매·자재·물류', /(구매|자재|물류|입출고|창고|지게차|SCM)/i],
  ['영업·마케팅', /(영업|마케팅|해외|수출|무역|\bMD\b|\bBM\b|브랜드\s?매니저|상품기획)/i],
  ['디자인', /(디자인|디자이너)/],
  ['경영지원', /(인사|총무|회계|재무|경리|법무|컴플|전략기획|경영기획|\bIT\b|전산)/i],
];
const HIRE_CORE = ['생산', '품질(QC·QA)', '연구개발'];
const HIRE_NOTJOB = /(인체적용시험|참여자\s*모집|임상\s*시험|체험단|패널\s*모집|모니터\s*요원)/;
const HIRE_FAC = /(구내식당|조리원|조리사|미화|청소|경비원|보안요원|셔틀)/;
function hireLevel(t) {
  const s = String(t || '');
  const emp = /파견|도급|아웃소싱/.test(s) ? '파견·도급' : /아르바이트|알바|단기\s?알바|일용/.test(s) ? '아르바이트'
    : /단기\s?계약|계약직|기간제|대체\s?인력|육아휴직\s?대체/.test(s) ? '계약직' : /인턴/.test(s) ? '인턴' : /정규직|공채|공개채용/.test(s) ? '정규직' : '';
  const lvl = /팀장|파트장|그룹장|책임|관리자|매니저급|과장|차장|부장/.test(s) ? '관리자급' : /전임직/.test(s) ? '전임직'
    : /신입\s*[·/]\s*경력|경력\s*[·/]\s*신입|신입\/경력|경력\/신입/.test(s) ? '신입·경력' : /경력/.test(s) ? '경력' : /신입/.test(s) ? '신입' : '';
  return { emp, lvl };
}
function hireNorm(t) {
  return stripCorp(t).replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, ' ')
    .replace(/(20)?\d{2}\s*년\s*\d{1,2}\s*월|20\d{2}\s*년?|상반기|하반기|하계|동계/g, ' ')
    .replace(/수시|채용|모집|공고|구인|신입사원|경력사원|신입|경력|사원|담당자?|및|를|을|합니다|모십니다|[/·,~!\-|:]/g, ' ')
    .replace(/\s+/g, '').slice(0, 30);
}
function analyzeHireDepts(posts) {
  const now = new Date();
  const curYm = now.getFullYear() * 12 + now.getMonth();
  const ymN = (ym) => (ym ? Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 : null);
  const items = (posts || []).map((p) => {
    const b = p.board || {};
    const text = `${p.title} ${(b.sectors || []).join(' ')} ${(b.conds || []).join(' ')} ${b.site && b.sectors ? '' : String(p.desc || '').slice(0, 200)}`;
    const ym = b.ym || (p.dates && p.dates.length ? [...p.dates].map((d) => (d.length >= 7 ? d.slice(0, 7) : null)).filter(Boolean).sort().pop() || null : null) || hbYmTitle(p.title);
    return { p, b, text, ym, n: ymN(ym), norm: hireNorm(p.title), site: b.site || (String(p.host || '').replace(/^www\.|^m\.|^job\./, '')), open: b.status === 'open', partner: b.belong === 'partner' };
  }).filter((x) => x.norm.length >= 2);
  const notJob = items.filter((x) => HIRE_NOTJOB.test(x.text)).length;
  // 같은 공고 묶기 — 핵심어가 같고 두 달 이내(날짜 모르면 핵심어만)
  const openings = [];
  items.filter((x) => !HIRE_NOTJOB.test(x.text)).sort((a, b) => (a.n ?? 1e9) - (b.n ?? 1e9)).forEach((x) => {
    const o = openings.find((y) => y.norm === x.norm && y.partner === x.partner && (x.n == null || y.n == null || Math.abs(x.n - y.n) <= 2));
    if (o) { o.sites.add(x.site); o.posts.push(x.p); if (x.open) o.open = true; if (o.n == null && x.n != null) { o.n = x.n; o.ym = x.ym; } if (x.b.ymEst === false || (o.ymEst && x.ym && !x.b.ymEst)) o.ymEst = false; o.text += ` ${x.text}`; return; }
    openings.push({ title: x.p.title, norm: x.norm, n: x.n, ym: x.ym, ymEst: !!x.b.ymEst, sites: new Set([x.site]), posts: [x.p], open: x.open, partner: x.partner, text: x.text, alba: !!x.b.alba });
  });
  openings.forEach((o) => {
    const lv = hireLevel(o.text);
    o.emp = o.alba && !lv.emp ? '아르바이트' : lv.emp; o.lvl = lv.lvl;
    o.fac = HIRE_FAC.test(o.text);
    o.depts = o.fac ? ['시설지원'] : HIRE_DEPTS.filter(([, re]) => re.test(o.text)).map(([d]) => d);
    if (!o.depts.length) o.depts = ['기타·불명'];
    if (o.n != null && curYm - o.n <= 1) o.recent = true;
  });
  // 부서별
  const names = [...HIRE_DEPTS.map(([d]) => d), '시설지원', '기타·불명'];
  const dept = names.map((d) => {
    const os = openings.filter((o) => o.depts.includes(d));
    const own = os.filter((o) => !o.partner), ext = os.filter((o) => o.partner);
    const ms = [...new Set(own.filter((o) => o.n != null).map((o) => o.n))].sort((a, b) => a - b);
    const gaps = ms.slice(1).map((m, i) => m - ms[i]);
    const med = gaps.length ? [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)] : null;
    const last = ms.length ? ms[ms.length - 1] : null;
    const empC = {}; own.forEach((o) => { if (o.emp) empC[o.emp] = (empC[o.emp] || 0) + 1; });
    const temp = own.filter((o) => /계약직|파견|아르바이트/.test(o.emp)).length;
    const openNow = own.some((o) => o.open || o.recent);
    const status = [];
    if (openNow) status.push(['now', '지금 충원 중']);
    if (own.length >= 3 && med != null && med <= 6) status.push(['repeat', `반복 충원 · 평균 ${med}개월`]);
    else if (own.length >= 3 && med != null && med >= 9) status.push(['periodic', '정기 채용']);
    if (ext.length) status.push(['ext', `외부 인력 공고 ${ext.length}`]);
    if (own.length >= 2 && temp / own.length >= 0.5) status.push(['temp', '비정규 위주']);
    return { dept: d, own: own.length, ext: ext.length, months: ms, med, last, lastYm: last != null ? `${Math.floor(last / 12)}-${String(last % 12 + 1).padStart(2, '0')}` : null,
      // 대표 공고는 그 부서만 뽑은 공고를 앞세운다(여러 부서를 한꺼번에 뽑는 공채 제목은 부서를 설명하지 못한다)
      since: last != null ? curYm - last : null, emp: empC, temp, openNow, status, sample: [...own].sort((x, y) => (x.depts.length === 1) - (y.depts.length === 1) || (x.n ?? 0) - (y.n ?? 0)).slice(-3).map((o) => o.title) };   // 화면은 마지막(= 가장 최근 단독 공고)을 쓴다
  }).filter((d) => d.own || d.ext);
  // 같은 직책 반복 — 부서 + 직급 + 고용형태가 같은 채용이 다시 나온 경우
  const posMap = new Map();
  openings.filter((o) => !o.partner && o.n != null).forEach((o) => o.depts.forEach((d) => {
    if (d === '기타·불명') return;
    const k = `${d}|${o.lvl || '직급 미상'}|${o.emp || '형태 미상'}`;
    if (!posMap.has(k)) posMap.set(k, []);
    posMap.get(k).push(o);
  }));
  const repeats = [...posMap.entries()].map(([k, os]) => {
    const ms = [...new Set(os.map((o) => o.n))].sort((a, b) => a - b);
    if (ms.length < 2) return null;
    const gaps = ms.slice(1).map((m, i) => m - ms[i]);
    const [d, lvl, emp] = k.split('|');
    return { dept: d, lvl, emp, times: ms.length, minGap: Math.min(...gaps), avgGap: Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length),
      yms: ms.map((m) => `${Math.floor(m / 12)}-${String(m % 12 + 1).padStart(2, '0')}`), titles: os.map((o) => o.title).slice(-4) };
  }).filter(Boolean).sort((a, b) => a.avgGap - b.avgGap || b.times - a.times);
  // 해석
  const findings = [];
  const nowD = dept.filter((d) => d.openNow && d.dept !== '기타·불명');
  if (nowD.length) findings.push({ k: 'now', t: `지금 채우는 부서: ${nowD.map((d) => d.dept).join(' · ')}`, d: '최근 2개월 안에 올렸거나 진행 중인 공고가 있는 부서입니다 — 해당 부서의 결원·증원 사유와 충원 완료 시점을 물어보세요.' });
  const weak = dept.filter((d) => d.status.some(([s]) => s === 'repeat'));
  const posWeak = repeats.filter((r) => r.avgGap <= 6);
  if (weak.length || posWeak.length) findings.push({ k: 'weak', t: `반복 충원(취약): ${[...new Set([...weak.map((d) => d.dept), ...posWeak.map((r) => `${r.dept}(${r.lvl}·${r.emp})`)])].join(' · ')}`,
    d: '같은 부서·직책을 짧은 간격으로 다시 뽑고 있습니다 — 이탈이 잦거나(업무 강도·처우) 사람을 못 구하는(입지) 자리입니다. 해당 인원의 근속연수와 최근 1년 퇴사 인원을 확인하세요.' });
  const tempD = dept.filter((d) => d.dept !== '시설지원' && (d.status.some(([s]) => s === 'temp') || (d.ext && d.ext >= Math.max(1, d.own))));
  if (tempD.length) findings.push({ k: 'temp', t: `비정규·외부 인력으로 메우는 부서: ${tempD.map((d) => d.dept).join(' · ')}`, d: '계약직·아르바이트·파견(도급) 공고 비중이 큽니다 — 숙련 인력 비율과 라인별 정규직 반장 배치를 확인하세요. 품질 편차의 원인이 되는 경우가 많습니다.' });
  const gapCore = HIRE_CORE.filter((c) => !dept.some((d) => d.dept === c && d.own));
  if (openings.filter((o) => !o.partner).length >= 4 && gapCore.length) findings.push({ k: 'gap', t: `3년간 공고가 없는 핵심 부서: ${gapCore.join(' · ')}`, d: '인원이 안정적이거나, 소수가 겸직하거나, 외부(위탁 시험·외주 생산)에 맡기는 경우입니다 — 해당 기능의 담당 인원수와 수행 방식을 직접 확인하세요.' });
  const sites = {}; items.forEach((x) => { sites[x.site] = (sites[x.site] || 0) + 1; });
  return { openings: openings.length, ownOpenings: openings.filter((o) => !o.partner).length, extOpenings: openings.filter((o) => o.partner).length, posts: items.length, notJob,
    dated: openings.filter((o) => o.n != null).length, est: openings.filter((o) => o.ymEst).length, dept, repeats: repeats.slice(0, 8), findings, sites,
    ext: openings.filter((o) => o.partner).map((o) => ({ title: o.title, company: (o.posts[0].board || {}).company || '', ym: o.ym })).slice(0, 8) };
}

async function hiringTrace(nm) {
  if (!getProxy() || !nm) return null;
  let csnResolve; const csnP = new Promise((r) => { csnResolve = r; });
  const boardsP = hireBoards(nm, csnP).catch((e) => ({ posts: [], diag: [{ site: '채용 사이트 목록', ok: false, why: (e && e.message) || String(e) }] }));
  // ① 다각도 검색 — 한 질의로는 사이트별로 누락이 커서 여러 각도로 훑는다.
  //    연도 키워드를 섞어 과거 공고가 조금이라도 더 잡히게 한다(마감분은 상당수 사라진다).
  const y = new Date().getFullYear();
  const queries = [
    `${nm} 채용`, `${nm} 채용공고`, `${nm} 구인`,
    `${nm} 잡코리아`, `${nm} 사람인`, `${nm} 워크넷`,
    `${nm} 생산직 채용`, `${nm} 경력 채용`,
    `${nm} ${y} 채용`, `${nm} ${y - 1} 채용`, `${nm} ${y - 2} 채용`,
  ];
  const got = await mapLimit(queries, 4, async (q) => {
    try { return await proxyOnlyGet('naverWeb', { query: q, display: '30' }); } catch { return null; }
  });

  // ② 채용 사이트 결과만 남기고 링크 기준 중복 제거
  const seen = new Set();
  const posts = [];
  const affil = new Set();
  const strip = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/gi, ' ').trim();
  const key = stripCorp(nm).replace(/\s/g, '');
  got.forEach((d) => {
    const items = (d && Array.isArray(d.items)) ? d.items : [];
    items.forEach((it) => {
      const link = String(it.link || it.originallink || '');
      const title = strip(it.title), desc = strip(it.description);
      const blob = `${title} ${desc}`;
      if (!HIRE_HOSTS.test(link) || !HIRE_WORDS.test(blob)) return;
      // 상호가 실제로 들어간 결과만 — 동종 업체 공고가 섞이면 전부 무의미해진다
      if (!stripCorp(blob).replace(/\s/g, '').includes(key)) return;
      // 제목의 회사 이름이 상호보다 긴 다른 회사면(코스맥스 → 코스맥스엔비티·코스맥스바이오·코스맥스그룹) 계열·동명 회사다 — 빼고 따로 적는다
      const tk = String(title).split(/[\s[\]|·:,–\-]+/).map((w) => stripCorp(w).replace(/[()]/g, '')).find((w) => w.includes(key)) || '';
      if (tk && tk !== key && tk.length > key.length) { affil.add(tk); return; }
      const id = link.replace(/[?#].*$/, '');
      if (seen.has(id)) return;
      seen.add(id);
      posts.push({ title, desc, link, host: (link.match(/^https?:\/\/([^/]+)/) || [])[1] || '', role: hireRole(blob), dates: hireDates(blob) });
    });
  });

  // 사람인 기업정보 링크의 csn — 채용 사이트 목록 수집(hireBoards)이 기업 채용 탭(마감 공고)을 여는 데 쓴다
  { const sp = posts.find((p) => /saramin/.test(p.link) && /csn=/.test(p.link) && stripCorp(p.title).replace(/\s/g, '').startsWith(key));
    csnResolve(sp ? (sp.link.match(/csn=([A-Za-z0-9%=]+)/) || [])[1] : null); }
  // ③ 검색 스니펫 먼저 훑는다.
  //    인크루트 스니펫에는 "사원수 8명 · 매출 44억"이 그대로 실려 오는데, 지금까지 재무만 보고
  //    사원수는 페이지에서만 찾았다. 그래서 눈앞에 있는 값을 놓쳤다(heads가 빈 채로 나왔다).
  const heads = [];
  const extFin = [];
  const extProf = [];
  const hpHints = [];
  const workAddrs = [];
  posts.forEach((p) => {
    const blob = `${p.title} ${p.desc}`;
    const hc = hireHeadcount(blob);
    if (hc) heads.push({ ...hc, host: p.host, link: p.link, from: 'snippet' });
    extFin.push(...extFinance(blob, p.host, p.link));
    extProf.push(...extProfile(blob, p.host, p.link, null));
    const hh = extHomepageHint(blob);
    if (hh) hpHints.push(hh);
    const wa = extWorkAddr(blob);
    if (wa) workAddrs.push(wa);
  });

  // ④ 페이지를 직접 연다. 두 가지를 노린다.
  //    (가) 기업정보 페이지 — 사원수·재무의 정확한 값과 기준연도
  //    (나) 공고·공고목록 페이지 — 스니펫에 없는 등록일·수정일(연도 미상 공고를 되살린다)
  const isCompanyPage = (u) => /\/company\/\d+|\/companies\/\d+|Co_Read|company-info|Comp\/Comp|\/company\/[^/]+$/i.test(u);
  const targets = [];
  // 같은 사이트의 같은 성격 페이지를 여러 번 여는 건 낭비다. 이시스코스메틱 조회에서
  // 20칸 중 16칸을 중복이 먹었다(사람인 7회 전부 타임아웃, 잡플래닛 5회 모두 빈 응답 58자).
  // 그 바람에 정작 숫자가 있는 재무 탭이 뒤로 밀렸다. 호스트·성격별로 상한을 둔다.
  const perHost = new Map();
  const pushT = (p, kind) => {
    if (targets.length >= 20) return;
    if (targets.some((t) => t.link === p.link)) return;
    const k = `${p.host}|${kind}`;
    const n = perHost.get(k) || 0;
    if (n >= (kind === 'finance' ? 2 : 1)) return;      // 회사·공고는 호스트당 1개, 재무 탭은 2개까지
    perHost.set(k, n + 1);
    targets.push({ ...p, kind });
  };
  // 재무 탭을 먼저 넣는다 — 숫자는 거기에만 있다.
  // 그중에서도 사람인을 맨 앞에 둔다. 여러 업체를 돌려 보면 매출·영업이익·당기순이익·자본금을
  // 연도별로 다 주는 곳은 사람인 재무 탭이 사실상 유일하다. 20칸이 다른 사이트로 차서
  // 사람인이 뒤로 밀리면 재무를 통째로 못 얻는다.
  const compPosts = posts.filter((p) => isCompanyPage(p.link))
    .sort((a, b) => (/saramin/i.test(b.link) ? 1 : 0) - (/saramin/i.test(a.link) ? 1 : 0));
  const finSeen = new Set();
  compPosts.forEach((p) => financeTabUrls(p.link).forEach((u) => {
    if (finSeen.has(u)) return; finSeen.add(u);
    pushT({ ...p, link: u }, 'finance');
  }));
  compPosts.forEach((p) => pushT(p, 'company'));
  posts.filter((p) => !p.dates.length && !isCompanyPage(p.link)).forEach((p) => pushT(p, 'post'));

  // 접속 결과를 남긴다 — 지금까지 실패를 조용히 삼켜, 값이 안 나온 게 차단 때문인지
  // 페이지에 정보가 없어서인지 구분할 수 없었다.
  const extDiag = [];
  const contacts = { tels: [], emails: [] };
  const pages = await mapLimit(targets, 3, async (p) => {
    try {
      const r = await proxyOnlyGet('fetchPage', { url: p.link });
      const text = (r && r.text) || '';
      return { ...p, text, status: r && r.status };
    } catch (e) { return { ...p, text: '', err: (e && e.message) || String(e) }; }
  });
  pages.forEach((pg) => {
    if (!pg) return;
    if (!pg.text) { extDiag.push({ host: pg.host, kind: pg.kind, ok: false, why: pg.err || `본문 없음(HTTP ${pg.status || '?'})` }); return; }
    const txt = htmlToText(pg.text);
    const found = [];
    // 사원수는 기업정보·재무 탭에서만 읽는다. 공고 페이지에도 '50명'처럼 숫자가 있지만 그건
    // 모집인원이다. 이시스코스메틱 조회에서 공고 페이지의 50명이 실제 사원수 19명과 맞서
    // '인력 수치 불일치' 경고를 만들어 냈다 — 애초에 같은 항목이 아니었다.
    if (pg.kind === 'company' || pg.kind === 'finance') {
      const hc = hireHeadcount(txt);
      if (hc) { heads.push({ ...hc, host: pg.host, link: pg.link, from: 'page' }); found.push('사원수'); }
    }
    const fin = [...extFinance(txt, pg.host, pg.link), ...extFinanceChartHtml(pg.text, pg.host, pg.link)];
    if (fin.length) { extFin.push(...fin); found.push(`재무 ${fin.length}`); }
    const prof = extProfile(txt, pg.host, pg.link, pg.kind === 'finance' ? 'company' : pg.kind);
    if (prof.length) { extProf.push(...prof); found.push(`정보 ${prof.length}`); }
    const hh = extHomepageHint(txt);
    if (hh) { hpHints.push(hh); found.push('홈페이지'); }
    const wa = extWorkAddr(txt);
    if (wa) { workAddrs.push(wa); found.push('근무지'); }
    // 연락처 — 기업정보·공고 페이지에서(재무 탭은 숫자표라 건너뛴다)
    if (pg.kind !== 'finance') {
      const ct = extContacts(txt, pg.text);
      if (ct.tel) { contacts.tels.push({ v: ct.tel, host: pg.host, link: pg.link }); found.push('전화'); }
      if (ct.email) { contacts.emails.push({ v: ct.email, host: pg.host, link: pg.link }); found.push('메일'); }
    }
    // 페이지에서 찾은 날짜를 해당 공고에 돌려준다 — 스니펫에 없던 등록일이 여기 있다.
    // 단 기업정보 페이지는 공고가 아니다. 거기 있는 날짜는 설립일·사원수 기준일이라
    // 공고 시점으로 세면 안 된다(씨앤티드림: 설립 2011.09과 기준일 2017.04이 공고 날짜로
    // 들어가 없는 연도 분포를 만들었다). 공고 페이지에서만 가져온다.
    if (pg.kind === 'post') {
      const ds = hireDates(txt);
      if (ds.length) {
        const tgt = posts.find((x) => x.link === pg.link);
        if (tgt && !tgt.dates.length) { tgt.dates = ds.slice(0, 3); tgt.dateFrom = 'page'; found.push(`날짜 ${ds[0]}`); }
      }
    }
    // 재무 탭 원문은 값을 뽑았든 못 뽑았든 남긴다.
    // 사이트마다 표기가 달라 실제 문구를 봐야 패턴을 맞출 수 있는데, 지금까지 '0건일 때만'
    // 남기다 보니 일부만 뽑힌 경우(다산씨엔텍: 4개년 표에서 1개년만)는 원인을 볼 수가 없었다.
    // 재무를 한 건이라도 뽑았거나 재무 탭이면 원문을 남긴다. 여태 '재무 탭이거나 0건일 때'만
    // 남겨서, 잡코리아 회사 페이지가 재무 9건을 잘못 뽑아도 원문을 볼 수가 없었다.
    let sample = null;
    {
      const at = txt.search(/(매출액|매출|자본금|자본총계|당기순이익|재무정보)/);
      if (at >= 0) sample = txt.slice(at, at + (fin.length || pg.kind === 'finance' ? 480 : 160)).replace(/\s+/g, ' ').trim();
    }
    extDiag.push({
      host: pg.host, kind: pg.kind, ok: true, chars: txt.length,
      found: found.length ? found.join('·') : '해당 정보 없음',
      ...(sample ? { finSample: sample } : {}),
    });
  });
  // 사이트마다 수집 시점과 출처가 달라 같은 항목도 값이 갈린다. 한 곳만 남기고 버리면
  // 어느 값이 맞는지 판단할 근거가 사라진다. 항목·연도별로 모아 서로 대조한다.
  const dropped = [];
  let finRows = reconcileExtFin(dropEquityAsProfit(extFin, dropped));
  // ── 산술로 말이 안 되는 값은 싣지 않는다 ──
  // 셀랩메드에서 매출 60.5·72.9·69.9억에 영업이익이 -60·-72·-69억으로 나왔다. 해마다
  // 매출의 거울상이다 — 표의 열이 한 칸 어긋나 매출 숫자를 영업이익 칸에서 읽은 것이다.
  // 한 해만 보면 '큰 영업손실'과 구분이 안 되지만, 여러 해가 나란히 매출과 같으면 파싱 사고다.
  // 당기순이익이 매출을 넘는 것도 마찬가지로 자본총계·자산총계가 섞인 흔적이다.
  {
    const revBy = new Map();
    finRows.forEach((r) => { if (r.key === '매출액' && r.year) revBy.set(r.year, Math.abs(r.eok)); });
    const near = (a2, b2) => b2 > 0 && Math.abs(Math.abs(a2) - b2) <= b2 * 0.05;
    const mirrorYears = finRows.filter((r) => r.key === '영업이익' && r.year && near(r.eok, revBy.get(r.year))).length;
    const opBroken = mirrorYears >= 2;      // 두 해 이상 겹치면 우연이 아니다
    finRows = finRows.filter((r) => {
      const rev = r.year ? revBy.get(r.year) : null;
      if (r.key === '영업이익' && opBroken) {
        dropped.push(`${r.year} 영업이익 ${r.eok}억 — 매출과 같은 값이 ${mirrorYears}개년 반복(열 어긋남)`);
        return false;
      }
      if (rev && r.key === '당기순이익' && Math.abs(r.eok) > rev) {
        dropped.push(`${r.year} 당기순이익 ${r.eok}억 — 같은 해 매출 ${rev}억보다 큼(자본·자산 혼입 의심)`);
        return false;
      }
      return true;
    });
  }
  if (dropped.length) extDiag.push({ host: '—', kind: 'sanity', ok: true, found: `비정상 값 ${dropped.length}건 제외`, dropped });
  // 사원수는 기준일이 있는 값을 우선한다(페이지 > 스니펫)
  heads.sort((a, b) => (b.asOf ? 1 : 0) - (a.asOf ? 1 : 0) || (b.from === 'page' ? 1 : 0) - (a.from === 'page' ? 1 : 0));
  // ── 공고 목록 합치기 ──
  // 검색 결과 가운데 기업정보·연봉·자소서·'진행 중인 공고 N건' 같은 페이지는 공고가 아니다(정보 추출에만 썼다).
  // 다만 그런 페이지의 요약문에 공고 제목이 '; '로 나열돼 오는 경우가 있어 그 제목만 살린다.
  const boards = await boardsP;
  const HOSTN = { 사람인: 'saramin.co.kr', 인크루트: 'incruit.com', 잡코리아: 'jobkorea.co.kr', 알바천국: 'alba.co.kr' };
  const siteOf = (h) => (/saramin/.test(h) ? '사람인' : /incruit/.test(h) ? '인크루트' : /jobkorea/.test(h) ? '잡코리아' : /alba\.co/.test(h) ? '알바천국' : /albamon/.test(h) ? '알바몬' : /catch/.test(h) ? '캐치' : /jobplanet/.test(h) ? '잡플래닛' : /work24|worknet/.test(h) ? '고용24' : String(h || '').replace(/^www\.|^m\./, ''));
  const NOTPOST = /(기업정보|연봉|자소서|자기소개서|기업\s?리뷰|면접\s?후기|직무리포트|채용\s*현황|진행\s*중(?:인)?\s*(?:채용)?\s*공고|최신\s*채용정보|채용정보\s*$|-\s*인크루트$|평균\s*연봉|통계|^\(?주?\)?[^\s]*\s*-\s*인크루트)/;
  const final = [];
  const seenN = new Set();
  const add = (p) => { const k = `${hireNorm(p.title)}|${(p.dates && p.dates[0]) || ''}`; if (seenN.has(k)) return; seenN.add(k); final.push(p); };
  const affilKeys = [...affil].map((a2) => a2.replace(/\s/g, ''));
  ((boards && boards.posts) || []).filter((x) => !(x.belong === 'partner' && affilKeys.some((a2) => stripCorp(x.title).replace(/\s/g, '').includes(a2)))).forEach((x) => add({
    title: x.title, link: x.link, host: HOSTN[x.site] || '', role: hireRole(`${x.title} ${(x.sectors || []).join(' ')}`), dates: x.ym ? [x.ym] : [],
    desc: [x.belong === 'partner' ? `${x.company}(협력사)` : '', x.region, ...(x.conds || []), (x.sectors || []).join(', '), x.deadline].filter(Boolean).join(' · '), board: x,
  }));
  posts.forEach((p) => {
    // 회사 이름·연도·'채용'만 있는 제목('2026년 한국콜마 채용', '(주)에바스코스메틱')은 공고가 아니라 회사 채용 페이지다
    const bare = hireNorm(p.title).replace(key, '').length < 2;
    if (NOTPOST.test(p.title) || bare) {
      (String(p.desc).match(/\[[^\]]{2,20}\][^;·[]{4,70}?(?:채용|모집)/g) || []).filter((t) => stripCorp(t).replace(/\s/g, '').includes(key)).forEach((t) => {
        const ym = hbYmTitle(t);
        add({ title: t.trim(), desc: '', link: p.link, host: p.host, role: hireRole(t), dates: ym ? [ym] : [], board: { site: siteOf(p.host), belong: 'mine', ym, status: /진행\s*중/.test(p.title) ? 'open' : null, fromSnippet: true } });
      });
      return;
    }
    const ym = hbYmTitle(p.title);
    add({ ...p, dates: ym && !p.dates.includes(ym) ? [ym, ...p.dates] : p.dates, board: { site: siteOf(p.host), belong: 'mine', ym: ym || null } });
  });
  ((boards && boards.diag) || []).forEach((d) => extDiag.push({ host: d.site, kind: 'board', ok: d.ok, found: d.ok ? `공고 ${d.n || 0}건 · ${d.why}` : undefined, why: d.ok ? undefined : d.why }));
  return { posts: final, rawPostN: posts.length, boardN: ((boards && boards.posts) || []).length, heads, extFin: finRows, extProfile: reconcileProfile(extProf),
    hpHints: [...new Set(hpHints)], workAddrs: [...new Set(workAddrs)], extDiag, contacts, affil: [...affil].slice(0, 10) };
}
// 공고 조건 요약 — 공고 설명의 '근무형태·경력·급여'를 모아 이 회사가 어떤 사람을 어떤 조건으로 뽑는지 본다
function hireTerms(posts) {
  const T = { type: {}, career: {}, pay: [], payTalk: 0, n: 0 };
  (posts || []).forEach((p) => {
    const t = `${p.title} ${p.desc}`.replace(/\s+/g, ' ');
    let hit = false;
    const ty = t.match(/(정규직|계약직|파견직|인턴|아르바이트|프리랜서|병역특례)/g);
    if (ty) { new Set(ty).forEach((x) => { T.type[x] = (T.type[x] || 0) + 1; }); hit = true; }
    const ca = t.match(/경력\s*[:：]?\s*(신입\s*[·/·]\s*경력|경력\s*무관|경력\s*\(?년수무관\)?|신입|경력\s*\d+\s*년\s*(?:이상|↑)?)/);
    if (ca) { const k = /무관|년수무관/.test(ca[1]) ? '경력 무관' : /신입\s*[·/·]\s*경력/.test(ca[1]) ? '신입·경력' : /신입/.test(ca[1]) ? '신입' : '경력'; T.career[k] = (T.career[k] || 0) + 1; hit = true; }
    const pay = t.match(/(월급?|연봉|시급)\s*[:：]?\s*([\d,]{2,7})\s*만?\s*원/);
    if (pay) { const v = Number(pay[2].replace(/,/g, '')); const unit = pay[1].startsWith('월') ? '월' : pay[1]; if (v) T.pay.push({ unit, v: unit === '시급' ? v : (v > 100000 ? Math.round(v / 10000) : v) }); hit = true; }
    if (/면접\s*후\s*결정|회사\s*내규/.test(t)) { T.payTalk++; hit = true; }
    if (hit) T.n++;
  });
  return T.n ? T : null;
}

// 수집된 공고를 연도·직종으로 집계하고 신호를 판정한다. 전부 '추정'이며 근거를 함께 남긴다.
function analyzeHiring(posts, heads, npsCount, npsAsOf, extDiag, extProfile, hpHints, workAddrs) {
  // 최근 3개년(올해 포함)만 본다 — 그보다 오래된 공고는 지금 인력 상황을 말해 주지 않는다. 날짜를 모르는 공고는 남긴다.
  { const minY = new Date().getFullYear() - 2;
    posts = (posts || []).filter((p) => !p.dates || !p.dates.length || p.dates.some((d) => Number(String(d).slice(0, 4)) >= minY)); }
  if (!posts || !posts.length) return { ok: false, reason: '채용 사이트에서 이 업체 공고를 찾지 못했습니다', posts: [], heads: heads || [], extProfile: extProfile || [], hpHints: hpHints || [], workAddrs: workAddrs || [] };
  const now = new Date();
  const curY = now.getFullYear();
  const ym = (s) => (String(s).length >= 7 ? String(s) : `${s}-06`);          // 연도만 있으면 연중으로 근사
  const monthsAgo = (s) => {
    const [yy, mm] = ym(s).split('-').map(Number);
    return (curY - yy) * 12 + (now.getMonth() + 1 - mm);
  };
  // 공고 1건에 여러 날짜가 있으면 가장 최근 것을 그 공고의 시점으로 본다(등록일보다 마감일이 뒤)
  const dated = [], undated = [];
  posts.forEach((p) => {
    if (!p.dates.length) { undated.push(p); return; }
    const best = p.dates.map(ym).sort().pop();
    dated.push({ ...p, at: best, age: monthsAgo(best) });
  });

  const byYear = {}, byRole = {};
  dated.forEach((p) => { const yy = p.at.slice(0, 4); byYear[yy] = (byYear[yy] || 0) + 1; });
  posts.forEach((p) => { byRole[p.role] = (byRole[p.role] || 0) + 1; });

  const recent = dated.filter((p) => p.age <= 12).length;                     // 최근 12개월
  const prior = dated.filter((p) => p.age > 12 && p.age <= 24).length;        // 직전 12개월
  const spanYears = Object.keys(byYear).length;
  const signals = [];

  // ㉠ 최근 급증 + 직종 확장 → 증설·라인 신설 의심
  const recentRoles = new Set(dated.filter((p) => p.age <= 12).map((p) => p.role));
  const oldRoles = new Set(dated.filter((p) => p.age > 12).map((p) => p.role));
  const newRoles = [...recentRoles].filter((r) => !oldRoles.has(r) && r !== '기타·불명');
  // 채용 사이트 목록은 진행 중 공고가 많고 지난 공고는 일부만 보여 최근 쪽으로 쏠린다 — 1년 넘은 공고가 3건 이상 확인될 때만 비교한다
  const olderN = dated.filter((p) => p.age > 12).length;
  if (olderN >= 3 && recent >= 3 && recent >= prior * 2) {
    signals.push({
      kind: 'expand', level: newRoles.length ? 'high' : 'mid',
      title: '최근 채용 급증 — 증설·증원 가능성',
      detail: `최근 12개월 ${recent}건 vs 직전 12개월 ${prior}건`
        + (newRoles.length ? ` · 이전에 없던 직종이 새로 등장(${newRoles.join('·')})` : '')
        + `. 설비 증설이나 신규 라인 가동을 준비 중일 수 있습니다.`,
      ask: '최근 1년 내 증설·라인 신설 계획이 있었는지, 현재 가동 라인 수와 교대 운영 형태를 확인하세요.',
    });
  }
  // 부서·직책 분석(같은 공고의 여러 사이트 게시를 한 번으로 묶은 '채용 건' 기준)
  const depts = analyzeHireDepts(posts);
  // ㉡ 같은 직종 반복 → 이탈이 잦거나 충원이 안 됨 — 부서·직책 분석이 있으면 그쪽 판정으로 대신한다(사이트 중복 게시로 부풀지 않게)
  if (!depts.dept.length) Object.entries(byRole).forEach(([role, n]) => {
    if (role === '기타·불명' || n < 3) return;
    const rd = dated.filter((p) => p.role === role);
    if (rd.length < 3) return;
    const span = Math.max(1, Math.max(...rd.map((p) => p.age)) - Math.min(...rd.map((p) => p.age)));
    const cycle = Math.round(span / Math.max(1, rd.length - 1));              // 평균 재공고 주기(개월)
    if (cycle <= 6) {
      signals.push({
        kind: 'churn', level: cycle <= 3 ? 'high' : 'mid',
        title: `${role} 반복 공고 — 이탈·충원난 신호`,
        detail: `${rd.length}건이 평균 ${cycle}개월 주기로 반복 게시됐습니다. 같은 자리를 계속 다시 뽑고 있다는 뜻일 수 있습니다.`,
        ask: `${role} 인력의 평균 근속연수와 최근 1년 퇴사 인원을 물어보세요. 반복 공고는 이직률이 높거나(현장 부담) 채용이 안 되는(입지·처우) 두 가지로 갈립니다.`,
      });
    }
  });
  // ㉢ 채용 강도 — 재직자수 대비 연평균 공고 건수(회전율의 거친 대용치)
  let intensity = null;
  const emp = Number(npsCount);
  if (isFinite(emp) && emp > 0 && dated.length >= 3 && spanYears >= 2) {
    const perYear = dated.length / spanYears;
    const r = perYear / emp;
    const band = r >= 0.5 ? '매우 높음' : r >= 0.25 ? '높음' : r >= 0.1 ? '보통' : '낮음';
    intensity = { perYear: Math.round(perYear * 10) / 10, ratio: Math.round(r * 100), band, emp };
    if (r >= 0.25) {
      signals.push({
        kind: 'churn', level: r >= 0.5 ? 'high' : 'mid',
        title: `채용 강도 ${band}`,
        detail: `재직자 ${emp}명 대비 연평균 공고 ${intensity.perYear}건(${intensity.ratio}%). 상시 충원 성격이 강합니다.`,
        ask: '연간 퇴사 인원과 생산직 근속 분포를 확인하세요. 성장에 따른 증원인지, 이탈에 따른 충원인지는 근속연수로 갈립니다.',
      });
    }
  }
  // ㉣ 사원수 관측치 대조 — 채용사이트 공시 사원수 vs 연금 가입자수
  let headTrend = null;
  const hAll = (heads || []).filter((x) => x && x.count);
  // 사이트마다 값이 다르다(한웅메디칼: 사람인 54 · 잡코리아 57 · 원티드 49).
  // 한 곳만 쓰면 왜 그 값인지 알 수 없으므로 전부 남기고, 대표는 기준일 있는 값 우선.
  const h = [...hAll].sort((a, b) => String(b.asOf || '').localeCompare(String(a.asOf || '')))[0];
  if (h && isFinite(emp) && emp > 0) {
    const counts = hAll.map((x) => x.count);
    const diff = emp - h.count;
    headTrend = {
      site: h, nps: { count: emp, asOf: npsAsOf || null }, diff,
      sites: hAll.map((x) => ({ host: String(x.host || '').replace(/^www\./, ''), count: x.count, asOf: x.asOf || null })),
      spread: counts.length > 1 ? { min: Math.min(...counts), max: Math.max(...counts) } : null,
    };
    if (Math.abs(diff) >= Math.max(3, h.count * 0.1)) {
      // 기준일이 없으면 언제 값인지 알 수 없어 증감으로 단정할 수 없다. 불일치로만 알린다.
      // 증감이라고 말하려면 두 값이 '언제 것인지' 알아야 하고, 서로 견줄 만큼 가까워야 한다.
      // 씨앤티드림에서 잡코리아의 2017년 19명과 2025년 연금 14명을 비교해 '인력 감소 확인'을
      // 냈는데, 8년 차이 나는 두 시점이라 감소인지 알 수 없다. 게다가 잡플래닛은 6명이었다.
      // 기준일이 3년 넘게 지났거나 사이트끼리 2배 이상 벌어지면 불일치로만 알린다.
      const ageY = h.asOf ? (curY - Number(String(h.asOf).slice(0, 4))) : null;
      const stale = ageY == null || ageY > 3;
      const cs = headTrend.sites.map((v) => v.count);
      const wide = cs.length > 1 && Math.max(...cs) >= Math.min(...cs) * 2;
      const solid = !stale && !wide;
      const why = stale
        ? (h.asOf ? ` — 채용 사이트 값이 ${h.asOf} 기준이라 연금 시점과 ${ageY}년 차이가 납니다. 증감으로 볼 수 없습니다.`
          : ' — 채용 사이트 값이 언제 것인지 표기돼 있지 않아 증감으로 볼 수 없습니다.')
        : wide ? ` — 사이트끼리 ${Math.min(...cs)}~${Math.max(...cs)}명으로 벌어져 어느 값이 맞는지 알 수 없습니다.` : '';
      signals.push({
        kind: solid ? (diff > 0 ? 'expand' : 'shrink') : 'churn', level: solid ? 'mid' : 'low',
        title: solid ? (diff > 0 ? '인력 증가 확인' : '인력 감소 확인') : '인력 수치 불일치',
        detail: (hAll.length > 1
          ? `채용사이트 ${hAll.length}곳 표기 — ${headTrend.sites.map((v) => `${v.host} ${v.count}명${v.asOf ? `(${v.asOf})` : ''}`).join(' / ')}`
          : `${h.host} 표기 사원수 ${h.count}명${h.asOf ? `(${h.asOf} 기준)` : '(기준일 미상)'}`)
          + ` ↔ 국민연금 가입자 ${emp}명${npsAsOf ? `(${npsAsOf} 기준)` : ''} · 차이 ${diff > 0 ? '+' : ''}${diff}명`
          + why,
        ask: solid
          ? (diff > 0 ? '증원 사유(수주 증가·증설)와 신규 인력의 배치 라인을 확인하세요.' : '감소 사유(수주 축소·자동화·외주 전환)를 확인하세요.')
          : '현재 상시 근무 인원을 직접 확인하세요. 국민연금 가입자수가 가장 최신이며, 채용 사이트 표기는 갱신이 늦거나 오래된 신고값 그대로인 경우가 많습니다.',
      });
    }
  }

  return {
    ok: true, posts, heads: heads || [], extDiag: extDiag || null, extProfile: extProfile || [], terms: hireTerms(posts),
    hpHints: hpHints || [], workAddrs: workAddrs || [], byYear, byRole,
    dated: dated.length, undated: undated.length,
    recent, prior, spanYears, intensity, headTrend,
    depts,
    signals: [...signals, ...depts.findings.filter((f) => f.k !== 'now').map((f) => ({
      kind: f.k === 'weak' || f.k === 'temp' ? 'churn' : 'gap', level: f.k === 'weak' ? 'high' : f.k === 'temp' ? 'mid' : 'low',
      title: f.t, detail: f.k === 'weak' ? depts.repeats.filter((r) => r.avgGap <= 6).slice(0, 3).map((r) => `${r.dept}(${r.lvl}·${r.emp}) ${r.times}회 · 평균 ${r.avgGap}개월 간격(${r.yms.join(', ')})`).join(' / ') || f.d : f.d,
      ask: f.d }))].sort((a, b) => (b.level === 'high' ? 1 : 0) - (a.level === 'high' ? 1 : 0)),
  };
}

// 회수·판매중지는 업체명으로 조회하는 파라미터가 없어 목록을 받아 프론트에서 거른다.
// 그런데 지금까지 1페이지만 받았다(page 파라미터를 매핑조차 안 해 뒀다). 이 API는 전체를
// 한 번에 주지 않으므로, 받은 범위 밖의 이력은 '없음'으로 보였다 — 어느 업체를 조회해도
// 0건이던 이유다. totalCount를 보고 필요한 만큼 더 받고, 얼마나 훑었는지를 함께 남긴다.
const RECALL_PAGE = 500;
const RECALL_MAX_PAGES = 6;                   // 3,000건 상한 — 호출 시간과 맞바꾼 현실적 한계
async function recallLookup() {
  const first = await proxyGet('recall', { rows: String(RECALL_PAGE), page: '1' });
  const pick = (d) => {
    for (const path of ['response.body.items.item', 'body.items.item', 'body.items', 'items']) {
      let cur = d, ok = true;
      for (const seg of path.split('.')) { if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg]; else { ok = false; break; } }
      if (ok && cur != null) return Array.isArray(cur) ? cur : [cur].filter(Boolean);
    }
    return [];
  };
  const totalOf = (d) => {
    for (const path of ['response.body.totalCount', 'body.totalCount', 'totalCount']) {
      let cur = d, ok = true;
      for (const seg of path.split('.')) { if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg]; else { ok = false; break; } }
      if (ok && cur != null && isFinite(Number(cur))) return Number(cur);
    }
    return null;
  };
  const items = pick(first);
  const total = totalOf(first);
  const pages = total != null ? Math.min(RECALL_MAX_PAGES, Math.ceil(total / RECALL_PAGE)) : 1;
  if (pages > 1) {
    const rest = await mapLimit(
      Array.from({ length: pages - 1 }, (_, i) => i + 2), 3,
      async (pg) => { try { return pick(await proxyGet('recall', { rows: String(RECALL_PAGE), page: String(pg) })); } catch { return []; } });
    rest.forEach((arr) => items.push(...arr));
  }
  return { items, total, scanned: items.length, pages };
}

// 공장등록대장은 기본·용지·시설·생산 오퍼레이션으로 나뉜다. 여태 '생산정보'만 불러서
// 주요생산품·종업원수까지만 얻고 건축면적은 통째로 놓쳤다(마움코스메틱 조회에서 면적 D등급).
// 나머지 오퍼레이션을 함께 불러 면적이 실린 쪽을 쓴다. 어느 오퍼레이션이 답했는지도 남겨
// 둔다 — 산단공이 오퍼레이션 이름을 바꾸면 그 사실이 바로 드러나야 한다.
// 실제 응답을 받아 보니 생산정보에는 면적이 없는 게 확실해졌다. 응답 항목은 이게 전부다.
//   fctryManageNo · cmpnyNm · rnAdres · rprsntvNm · cvplChrgOrgnztNm · cmpnyTelno ·
//   cmpnyFxnum · allEmplyCo · frstFctryRegistDe · rprsntvIndutyCode · indutyCodes ·
//   indutyNm · mainProductCn · hmpadr · irsttNm
// 그리고 상호(cmpnyNm)로 부른 상세 오퍼레이션 셋이 모두 HTTP 400을 냈다. 400은 '그런
// 오퍼레이션이 없다'가 아니라 '요청이 잘못됐다'는 뜻이다 — 공장 상세는 상호가 아니라
// 공장관리번호(fctryManageNo)로 찾는 게 자연스럽고, 그 번호는 생산정보 응답에 들어 있다.
// 그래서 관리번호를 먼저 얻은 뒤 그것을 키로 상세를 부른다. 키가 문제가 아닐 수도 있으므로
// 상호로도 한 번 더 시도하고, 실패하면 상류가 보낸 오류 본문을 그대로 남긴다.
// ※ 여기서 산단공 '용지·시설·기본' 오퍼레이션 셋(getFctryLand/Fclty/BassService_v2)을 불러
//   면적을 찾으려 했는데, 이 이름들은 추정이었고 매번 HTTP 400으로 실패했다(조회 1회당 헛요청 6건).
//   받을 수 있는 생산정보에는 면적 항목이 아예 없다. 면적은 건축물대장(bldAreaLookup)으로 옮겼다.

// factoryWithDetail은 응답을 { prod, detail, manageNo }로 감싸 준다. 여기서 감싼 채로 목록을 찾으면
// 늘 빈 배열이 된다 — 실제로 그래서 공장 주소가 방문 주소로 한 번도 쓰이지 않았고(방문거리·면적이
// 본점 주소 기준으로 계산됨), 공장 레코드에서 사업자번호를 되찾는 보완도 죽어 있었다.
const factoryProd = (d) => (d && d.prod ? d.prod : d);
// 산단공 공장등록 생산정보(주소·대표자·전화·종업원수·생산품). 면적은 여기 없다.
async function factoryWithDetail(nm) {
  const prod = await proxyGet('factory', { name: nm, rows: '30' });
  let items = [];
  for (const path of ['response.body.items.item', 'body.items.item', 'body.items', 'items']) {
    let cur = prod, ok = true;
    for (const seg of path.split('.')) { if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg]; else { ok = false; break; } }
    if (ok && cur != null) { items = Array.isArray(cur) ? cur : [cur].filter(Boolean); break; }
  }
  const mn = (items.find((x) => x && x.fctryManageNo) || {}).fctryManageNo || null;
  return { prod, detail: [], manageNo: mn };
}

// 2단계: 선택된 업체의 재무·식약처·국민연금·제조업 병렬 조회 → 진단 포함 조립
// 느린 소스 하나(산단공은 19초 타임아웃까지 가곤 한다) 때문에 리포트 전체가 묶이지 않게,
// 이 시간 안에 온 자료로 먼저 그리고 나머지는 도착하는 대로 채운다. 늦은 자료도 이 시간을 넘기면 포기한다.
const LIVE_SOFT_MS = 5000;
// 방문지 단계가 산단공을 기다리는 한도 — 넘기면 식약처·본점 주소로 먼저 구하고, 공장 주소가 늦게 오면 다시 구한다
const LIVE_ADDR_MS = 3000;
const LIVE_LATE_MAX_MS = 45000;
// ── 조회 진행 상황 ── 로딩 화면에서 '무엇을 기다리는지' 보이게 한다(소스별 완료·실패)
const liveProg = { stage: 'corp', keys: [], st: {}, t0: 0 };
function liveProgReset() { liveProg.stage = 'corp'; liveProg.keys = []; liveProg.st = {}; liveProg.t0 = Date.now(); liveProgPaint(); }
function liveProgStart(keys) { liveProg.stage = 'src'; liveProg.keys = keys; liveProg.st = {}; liveProg.t0 = Date.now(); liveProgPaint(); }
function liveProgMark(k, ok) { if (!liveProg.st[k]) { liveProg.st[k] = ok ? 'ok' : 'fail'; liveProgPaint(); } }
// 조회 진행 — 4단계(업체 확인 · 공공자료 · 웹 자료 · 판정) + 받은 기관 수 막대 + 기관별 상태 + 근거 단단함 미터.
// 뼈대는 한 번만 그리고 그 뒤로는 값만 바꾼다 — 매초 통째로 다시 그리면 스피너·막대 움직임이 끊긴다.
const LP_WEB = new Set(['naverNews', 'cgmpNews', 'oemTrace', 'hiring', 'bizWeb']);
const LP_STEPS = ['업체 확인', '공공자료', '웹 자료', '판정'];
function liveProgHtml() {
  const keys = liveProg.keys;
  return `<div class="lp-steps" style="--s:0"><span class="lp-fill"></span>${LP_STEPS.map((t, i) => `<div class="lp-st"><i>${i + 1}</i>${t}</div>`).join('')}</div>`
    + `<div class="lp-pb"><div class="lp-top"><b data-lp-now aria-live="polite">업체를 찾는 중</b><span class="lp-cnt" data-lp-cnt></span></div>`
    + `<div class="lp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${keys.length || 1}" aria-valuenow="0"><i></i></div>`
    + `<small class="lp-sec" data-lp-sec>금융위 법인 · 식약처 제조업 명단에서 업체를 찾는 중</small></div>`
    + (keys.length ? '<ul class="lp-list">' + keys.map((k) => `<li class="wait" data-k="${esc(k)}"><span class="lp-dot" aria-hidden="true"></span>${esc(LIVE_SRC_NAME[k] || k)}</li>`).join('') + '</ul>'
      + '<div class="lp-meter"><div class="lp-mh"><b>근거 단단함</b><span data-lp-off>공식 자료 0곳</span></div><div class="lp-segs" data-lv="0"><i></i><i></i><i></i><i></i></div><span class="lp-lv" data-lp-lv>자료를 받는 중</span></div>' : '');
}
function liveProgUpdate(b) {
  const keys = liveProg.keys, st = liveProg.st;
  const done = keys.filter((k) => st[k]).length, n = keys.length;
  const offKeys = keys.filter((k) => !LP_WEB.has(k));
  const offDone = offKeys.every((k) => st[k]);
  const step = liveProg.stage === 'corp' || !n ? 0 : done === n ? 3 : offDone ? 2 : 1;
  const steps = b.querySelector('.lp-steps');
  if (steps) { steps.style.setProperty('--s', String(step / 3)); steps.querySelectorAll('.lp-st').forEach((x, i) => { x.classList.toggle('done', i < step); x.classList.toggle('on', i === step); }); }
  const now = b.querySelector('[data-lp-now]'); if (now) now.textContent = ['업체를 찾는 중', '공공자료 받는 중', '웹 자료 확인 중', '판정 정리 중'][step];
  if (!n) return;
  const sec = Math.round((Date.now() - liveProg.t0) / 1000);
  b.querySelector('[data-lp-cnt]').textContent = `${done} / ${n}`;
  const bar = b.querySelector('.lp-bar'); bar.setAttribute('aria-valuenow', String(done)); bar.querySelector('i').style.width = `${Math.round((done / n) * 100)}%`;
  b.querySelector('[data-lp-sec]').textContent = `${sec}초 · 5초가 지나면 받은 자료로 먼저 보여 주고 나머지는 도착하는 대로 채웁니다`;
  b.querySelectorAll('.lp-list li').forEach((li) => { const v = st[li.dataset.k]; li.className = v || 'wait'; });
  const off = offKeys.filter((k) => st[k] === 'ok').length;
  const lv = !off ? 0 : off >= 8 ? 4 : off >= 6 ? 3 : off >= 3 ? 2 : 1;
  b.querySelector('.lp-segs').dataset.lv = String(lv);
  b.querySelector('[data-lp-off]').textContent = `공식 자료 ${off}곳`;
  const lvEl = b.querySelector('[data-lp-lv]');
  lvEl.textContent = ['자료를 받는 중', '근거가 아직 적어요', '보통이에요', '근거가 충분해요', '근거가 아주 단단해요'][lv];
  lvEl.dataset.lv = String(lv);
}
function liveProgPaint() {
  document.querySelectorAll('[data-ld-prog]').forEach((b) => {
    const sig = `${liveProg.stage}|${liveProg.keys.join(',')}`;
    if (b.dataset.sig !== sig) { b.innerHTML = liveProgHtml(); b.dataset.sig = sig; }
    liveProgUpdate(b);
  });
}
// 경과 시간 표시를 1초마다 갱신(로딩 화면이 떠 있을 때만)
setInterval(() => { if (liveProg.stage === 'src' && document.querySelector('[data-ld-prog]')) liveProgPaint(); }, 1000);

// ── 기능성화장품 보고품목 ── 2026-12 새 API(FtnltCosmRptPrdlstInfoService01)는 품목 조회에 업체 필터가 없어
// 매주 전체를 받아 사업자번호별로 묶은 색인(data/rpt/앞두자리.json, rpt.yml)을 읽는다.
// 리포트 조립(samples.js)이 예전 응답 모양을 그대로 쓰도록 품목명·보고일·기능성·제형(품목명에서 추정)을 옛 이름으로 돌려준다.
const RPT_FORMS = [['선크림', /선\s*(크림|로션|스틱|스프레이|밀크|젤|에센스|쿠션)|sun/i], ['쿠션·파운데이션', /쿠션|파운데이션|비비|BB|CC|컨실러/i], ['마스크·팩', /마스크|팩/],
  ['크림', /크림/], ['로션·에멀전', /로션|에멀[젼전]|밀크/], ['에센스·세럼·앰플', /에센스|세럼|앰플|앰풀/], ['토너·스킨', /토너|스킨|미스트/], ['클렌징', /클렌|폼|워시/], ['오일·밤', /오일|밤\b|balm/i], ['젤', /젤|겔/], ['헤어', /샴푸|트리트먼트|헤어|토닉/], ['염모', /염모|컬러|새치/]];
const rptShards = new Map();
async function rptIndexLookup(bzno, nm, corp) {
  const bzs = [...new Set([bzno, corp && corp._lookup && corp._lookup.prevBz].map((v) => String(v || '').replace(/\D/g, '')).filter((v) => v.length === 10))];
  if (!bzs.length) throw new Error('사업자번호 없음 — 보고품목 색인은 사업자번호로 찾습니다');
  const items = [];
  let firmName = '';
  for (const bz of bzs) {
    const k = bz.slice(0, 2);
    if (!rptShards.has(k)) rptShards.set(k, fetch(`data/rpt/${k}.json?v=${BUILD}-${new Date().toISOString().slice(0, 10)}`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => { rptShards.delete(k); return null; }));
    const sh = await rptShards.get(k);
    if (sh === null) throw new Error('보고품목 색인을 읽지 못했습니다');
    const o = sh && sh[bz];
    if (!o) continue;
    firmName = firmName || o.n;
    o.i.forEach(([n, d, fx, mf]) => items.push({ ITEM_NAME: n, REPORT_DAY: d, ENTP_NAME: o.n, EFFECT: fx || '', MANUF_NAME: mf || '',
      DOSAGE_FORM: (RPT_FORMS.find(([, re]) => re.test(n)) || [])[0] || '' }));
  }
  // 업체명이 리포트 상호와 달라도 사업자번호가 같으면 같은 회사다 — 조립 단계의 상호 필터를 통과하도록 상호를 함께 싣는다
  items.forEach((x) => { x.VENDOR = nm; });
  return { body: { items, totalCount: items.length }, __rptIndex: { name: firmName, bz: bzs } };
}

async function finishLive(name, corp) {
  // ── 업체 특정 안전장치 ── 조회 근거(식약처 명단 등)가 정한 사업자번호와 넘어온 법인의 번호가 다르면
  // 그 법인은 이름만 같은 다른 회사다. 금융위 값(법인번호·대표·본점·재무)을 버리고 근거 번호로만 조회한다.
  // 어느 경로로 들어오든 남의 회사 국세청 상태(폐업자 등)·재무가 이 업체에 붙지 않게 한다.
  {
    const dgB = (v) => String(v || '').replace(/\D/g, '');
    const L = corp && corp._lookup;
    const anchor = L && !L.prevBz ? dgB(L.bzno) : '';
    const got = dgB(corp && corp.bzno);
    if (anchor.length === 10 && got.length === 10 && got !== anchor) {
      const skipped = `금융위의 동명 법인 「${corp.corpNm || ''}」(사업자 ${got}${corp.crno ? ` · 법인 ${corp.crno}` : ''})은 사업자번호가 달라 다른 회사로 보고 쓰지 않았습니다`;
      corp = { corpNm: (L && L.matched) || corp.corpNm, bzno: anchor, addr: null, _lookup: { ...L, why: [L.why, skipped].filter(Boolean).join(' · '), fscSkipped: { bz: got, crno: corp.crno || null } }, seq: corp.seq || null, pdate: corp.pdate || null };
    }
  }
  const nm = stripCorp(corp.corpNm || name);
  // 웹 사업자정보 — 법인등록번호·대표자·개업일이 공식 자료에 없을 때의 보강(재무·진위확인이 이 값을 기다린다)
  const bizWebP = corp.bzno ? bizWebLookup(corp.bzno).catch(() => null) : Promise.resolve(null);
  const calls = {
    bizWeb: bizWebP.then((w) => { if (!w) throw new Error('웹 사업자정보 없음'); return w; }),
    finance: corp.crno ? financeLookup(corp.crno)
      : bizWebP.then((w) => (w && w.crno ? financeLookup(w.crno) : Promise.reject(new Error('법인등록번호 없음')))),
    rpt: rptIndexLookup(corp.bzno, nm, corp),
    nps: npsLookup(nm, corp.bzno),
    maker: makerLookup(nm),
    // 의약품안전나라 업체정보 — 번지까지 있는 제조소 주소(공개 API는 시·군까지만)·업허가번호
    nedrug: nedrugMaker(corp.corpNm || name, { seq: corp.seq, bz: corp.bzno, pdate: corp.pdate }),
    // CGMP 적합업소·회수 목록 — 실시간 우선, 느리거나 실패하면 7일 이내 저장본(liveFirstList)
    gmp: liveFirstList('vs_c_gmp', () => proxyGet('gmp', { rows: '500' })),
    // 공장 상세(면적)는 생산정보가 주는 공장관리번호를 키로 써야 해서 순서를 지킨다
    factory: factoryWithDetail(nm),
    recall: liveFirstList('vs_c_recall', recallLookup),
    nts: corp.bzno ? proxyOnlyGet('ntsStatus', { b_no: String(corp.bzno).replace(/\D/g, '') }) : Promise.reject(new Error('사업자번호 없음')),
    naverNews: proxyOnlyGet('naverNews', { query: nm, display: '30', sort: 'date' }),
    // CGMP 취득 시기 — 명단 API에 판정일이 없어 인증 기사로 가늠한다(정확도순이라 오래된 기사도 잡힌다)
    cgmpNews: proxyOnlyGet('naverNews', { query: `${nm} CGMP`, display: '30', sort: 'sim' }),
    // 제조원 역추적 — 이 업체를 '제조원/제조사'로 표기한 웹문서(납품 브랜드·제품 추정)
    oemTrace: proxyOnlyGet('naverWeb', { query: `${nm} 제조원`, display: '10' }),
    // 채용공고 추적 — 뉴스도 홈페이지도 없는 영세업체의 거의 유일한 활동 흔적
    hiring: hiringTrace(nm),
    // 식약처 행정처분(화장품) · 법원 회생·파산 공고 — 공식 위험 신호
    admin: adminLookup(corp.corpNm || name),
    court: courtLookup(corp.corpNm || name),
    // 국세청 진위확인 — 사업자번호·대표자·개업일 3요소 대조(상태조회와 동일 서비스)
    // 금융위에 대표자·설립일이 없으면 웹 사업자정보·검색 요약문의 대표자·개업일(정확한 날짜일 때만)로 대조한다
    ntsVal: corp.rep && corp.estbDt ? ntsValidate(corp.bzno, corp.rep, corp.estbDt)
      : null,
    // 고용·산재보험 — 사업자번호 정확 조회(사업장별 상시인원·업종·성립일)
    insure: corp.bzno ? insureLookup(corp.bzno) : Promise.reject(new Error('사업자번호 없음')),
  };
  if (!calls.ntsVal) {
    calls.ntsVal = Promise.all([bizWebP, Promise.resolve(calls.oemTrace).catch(() => null)]).then(([w, oem]) => {
      const items = (oem && oem.items) || [];
      const f = webOpenFacts([...items.map((it) => `${it.title || ''} ${it.description || ''}`.replace(/<\/?b>/g, '')), w && w.openDt ? `개업일 ${w.openDt}` : '']);
      const rep = corp.rep || (w && w.rep) || null;
      const dt = f.openDt || corp.estbDt || null;
      return ntsValidate(corp.bzno, rep, dt).then((v) => (v ? { ...v, via: { rep: corp.rep ? '금융위' : 'bizwiki.co.kr', dt: f.openDt ? '웹 사업자정보 개업일' : '금융위 설립일' } } : v));
    });
  }
  // 대기배출시설 — 의약품안전나라 제조소 주소로도 찾아야 해서 그 결과를 기다렸다가 부른다
  calls.air = Promise.resolve(calls.nedrug).catch(() => null)
    .then((ned) => { const ad = ned && ned.found ? ned.sites.map((x) => x.addr) : [];
      // 행정안전부 API가 가끔 응답이 늦다 — 한 번은 다시 부른다(실패하면 실재성 근거에 「다시 조회」가 남는다)
      return airLookup(corp.bzno, nm, ad).catch(() => airLookup(corp.bzno, nm, ad)); });
  const keys = Object.keys(calls);
  const res = {};
  const settleOf = {};
  liveProgStart(keys);
  keys.forEach((k) => {
    settleOf[k] = Promise.resolve(calls[k]).then(
      // 보완 단계가 이미 더 나은 값(사업자번호로 다시 부른 국민연금 등)을 넣어 뒀으면 덮지 않는다
      (v) => { if (!(k in res)) res[k] = { ok: true, data: v }; liveProgMark(k, v != null); },
      (e) => { if (!(k in res)) res[k] = { ok: false, err: String(e && e.message || e) }; liveProgMark(k, false); });
  });
  const allDone = Promise.all(keys.map((k) => settleOf[k]));
  const soft = new Promise((r) => setTimeout(r, LIVE_SOFT_MS));

  // 방문지·면적 단계는 주소를 주는 소스(식약처 제조업·산단공·국민연금)만 기다린다.
  // 뉴스·채용·재무가 끝나길 기다릴 이유가 없고, 산단공이 19초 타임아웃으로 묶여도 기준 시간이 지나면 진행한다.
  const addrWait = new Promise((r) => setTimeout(r, LIVE_ADDR_MS));
  await Promise.race([Promise.all([settleOf.maker, settleOf.nps, Promise.race([settleOf.factory, addrWait]), Promise.race([settleOf.nedrug, addrWait])]), soft]);
  await liveBackfill(res, corp, name, nm);
  let siteSig = await liveSiteStage(res, corp, name);
  await Promise.race([allDone, soft]);

  // 기준 시간 안에 못 온 소스는 '불러오는 중'으로 먼저 그리고, 도착하면 다시 조립해 자동으로 바꿔 그린다(render가 _late를 본다)
  const pending = keys.filter((k) => !res[k]);
  const snap = { ...res };
  pending.forEach((k) => { snap[k] = { ok: false, err: '불러오는 중 — 도착하면 자동으로 채웁니다', pending: true }; });
  const report = window.assembleLiveReport(corp.corpNm || name, corp, snap);
  if (pending.length) {
    const late = Promise.race([allDone, new Promise((r) => setTimeout(r, LIVE_LATE_MAX_MS))]).then(async () => {
      keys.forEach((k) => { if (!res[k]) res[k] = { ok: false, err: '타임아웃(응답 지연)' }; });
      await liveBackfill(res, corp, name, nm);
      // 늦게 온 자료로 방문지 후보가 바뀌었으면(산단공 공장 주소 등) 방문거리·면적을 다시 구한다
      if (liveSiteInputs(res, corp, name).sig !== siteSig) siteSig = await liveSiteStage(res, corp, name);
      return window.assembleLiveReport(corp.corpNm || name, corp, res);
    }).catch(() => null);
    Object.defineProperty(report, '_late', { value: late, enumerable: false });
    Object.defineProperty(report, '_pendingKeys', { value: pending, enumerable: false });
  }
  return report;
}

// 1차에서 확보한 사업자번호로 막혔던 소스(국세청·국민연금)를 다시 부른다. 늦게 온 자료로 한 번 더 돌려도 된다.
async function liveBackfill(res, corp, name, nm) {
  // ── 2차 보완 — 1차에서 확보한 사업자번호로 막혔던 소스 재조회(서로 보완해 채우기) ──
  if (!corp.bzno) {
    const mkR = res.maker && res.maker.ok ? listOf(res.maker.data, ['response.body.items.item', 'body.items', 'items']) : [];
    const fcR = res.factory && res.factory.ok ? listOf(factoryProd(res.factory.data), ['response.body.items.item', 'body.items', 'items']) : [];
    // ★ 상호 일치 레코드에서만 사업자번호 추출 — maker/factory API가 상호 필터링을 안 하므로
    //    전체를 훑으면 '남의 회사' 사업자번호를 잡아 국세청 재조회가 오염됨(할루시네이션 방지).
    const bzFrom = (list) => { const r = matchByNameApp(name, list); return r ? findBznoIn(r) : null; };
    // 집계(법인) 번호를 앞에 — 국세청 등록 확률이 높음. 식약처 제조업 번호는 그 다음.
    const cands = [bzFrom(mkR), bzFrom(fcR)]
      .map((b) => b ? String(b).replace(/\D/g, '') : null).filter((b) => b && b.length === 10);
    const uniqBz = [...new Set(cands)];
    // 국세청 사업자상태 — 후보 번호들로 재조회, 실제 상태값 나오는 번호 채택. 실패 사유는 표면화.
    const ntsStatusOf = (d) => { const it = d && Array.isArray(d.data) ? d.data[0] : null; return it && it.b_stt ? String(it.b_stt).trim() : ''; };
    if (uniqBz.length && (!res.nts || !res.nts.ok || !ntsStatusOf(res.nts.data))) {
      const errs = [];
      for (const b of uniqBz) {
        try {
          const d = await proxyOnlyGet('ntsStatus', { b_no: b });
          if (!res.nts || !res.nts.ok || ntsStatusOf(d)) res.nts = { ok: true, data: d };
          if (ntsStatusOf(d)) break;
        } catch (e) { errs.push(`${b}→${e && e.message ? e.message : e}`); }
      }
      // 전부 실패했으면 원래의 "사업자번호 없음" 대신 실제 사유 노출
      if ((!res.nts || !res.nts.ok) && errs.length) res.nts = { ok: false, err: `국세청 재조회 실패 (${errs.join(' / ')})` };
    }
    // 국민연금 — 상호검색 결과가 약하면(합산 미확보) 사업자번호로 정확 재조회
    if (uniqBz[0] && (!res.nps || !res.nps.ok || !(res.nps.data && res.nps.data.bz6))) {   // 앞 6자리로 다시 걸러야 동명 회사가 빠진다
      try { const npsBz = await npsLookup(nm, uniqBz[0]); if (npsBz && npsBz.count) res.nps = { ok: true, data: npsBz }; } catch { /* 유지 */ }
    }
    // 고용·산재보험·대기배출 — 사업자번호가 있어야 정확히 찾는다
    if (uniqBz[0] && (!res.insure || !res.insure.ok)) {
      try { res.insure = { ok: true, data: await insureLookup(uniqBz[0]) }; } catch { /* 유지 */ }
    }
    if (uniqBz[0] && res.air && res.air.ok && res.air.data && !res.air.data.bzTried) {
      try {
        const ned = res.nedrug && res.nedrug.ok && res.nedrug.data && res.nedrug.data.found ? res.nedrug.data.sites.map((x) => x.addr) : [];
        const a = await airLookup(uniqBz[0], nm, ned); a.bzTried = true; res.air = { ok: true, data: a };
      } catch { /* 유지 */ }
    }
  }
}

// 이 회사로 볼 사업자번호들 — 지금 번호 + (분할·사명 변경으로 공공 명단에 남은) 옛 번호
function corpBzSet(corp) {
  const out = [];
  const add = (v) => { const d = String(v || '').replace(/\D/g, ''); if (d.length === 10 && !out.includes(d)) out.push(d); };
  if (corp) { add(corp.bzno); if (corp._lookup && corp._lookup.prevBz) add(corp._lookup.prevBz); }
  return out;
}
window.corpBzSet = corpBzSet;
// 방문지 후보 주소 — 산단공 공장 · 식약처 제조소 · 연금 사업장. sig가 바뀌면 방문지 단계를 다시 돈다.
function liveSiteInputs(res, corp, name) {
  const fList = res.factory && res.factory.ok ? listOf(factoryProd(res.factory.data), ['response.body.items.item', 'body.items', 'items']) : [];
  const bzSet = corpBzSet(corp);
  const fHit = matchFirm(name, bzSet, fList);   // 같은 회사만(한 건뿐이라고 남의 공장을 쓰지 않는다)
  const fAddr = fHit ? (fHit.rnAdres ?? fHit.lnmAdres ?? fHit.lotNoAddr ?? fHit.roadNmAddr ?? fHit.adres ?? fHit.ADRES ?? fHit.fctryAddr ?? null) : null;
  const mList = res.maker && res.maker.ok ? listOf(res.maker.data, ['response.body.items.item', 'body.items', 'items']) : [];
  const looksAddr = (v) => /[가-힣]{2,}(시|군|구|읍|면)\s|[가-힣]+(로|길)\s?\d/.test(String(v || ''));
  const mkHit = matchFirm(name, bzSet, mList); // 같은 회사만(남의 회사 주소 오염 방지)
  const mAddr = mkHit ? (joinAddrFields(mkHit) || Object.values(mkHit).find(looksAddr) || null) : null;
  // 제조소가 여러 곳이면 공개 API에 곳마다 한 건씩 온다 — 같은 회사(사업자번호·상호) 건을 모두 모은다
  const sameCo = mkHit ? mList.filter((r) => r === mkHit || (mkHit.BIZRNO && r.BIZRNO === mkHit.BIZRNO) || (mkHit.ENTP_NAME && r.ENTP_NAME === mkHit.ENTP_NAME)) : [];
  const apiAddrs = [...new Set(sameCo.map((r) => joinAddrFields(r)).filter(Boolean))];
  // 의약품안전나라 — 번지까지 있는 제조소 주소. 있으면 이쪽을 앞세운다
  const ned = res.nedrug && res.nedrug.ok && res.nedrug.data && res.nedrug.data.found ? res.nedrug.data : null;
  const nedAddrs = ned ? ned.sites.map((x) => x.addr) : [];
  const mAddrs = [...new Set([...nedAddrs, ...apiAddrs])];
  const npsS = res.nps && res.nps.ok && res.nps.data && res.nps.data.sites ? res.nps.data.sites : [];
  const npsAddr = npsS.length ? (npsS.reduce((a, b) => ((b.cnt || 0) > (a.cnt || 0) ? b : a)).addr || null) : null;
  return { fAddr, mAddr: mAddrs[0] || mAddr, mAddrs, nedAddrs, npsAddr, sig: [fAddr, mAddrs.join(';'), npsAddr].join('|') };
}
// 실제 공장 소재지 선정 → 카카오 방문거리 + 건축물대장 면적. res.site · res.kakao · res.bld를 채운다.
async function liveSiteStage(res, corp, name) {
  const { fAddr, mAddr, mAddrs, nedAddrs, npsAddr, sig } = liveSiteInputs(res, corp, name);
  // 선정이 실패해도(카카오 오류 등) 예전 순서(공장 > 제조소 > 본점)로 방문지를 정한다.
  const site = await pickFactorySite({ name: corp.corpNm || name, fAddr, mAddr, mAddrs, nedAddrs, hqAddr: corp.addr, npsAddr }).catch(() => null);
  res.site = site ? { ok: true, data: site } : { ok: false, err: '공장 소재지 후보 주소 없음' };
  const visitAddr = site ? site.addr : pickFullAddr(fAddr, mAddr, corp.addr);
  // 방문 거리와 공장 면적(건축물대장)은 같은 주소로 부르므로 함께 돌린다
  // 사용자가 '공장 면적' 탭에서 주소를 고쳐 둔 업체는 그 주소(와 추가 필지)로 면적을 찾는다
  const areaOv = areaOvGet(corp.corpNm || name);
  const bldQueried = areaOv && areaOv.addr ? areaOv.addr : visitAddr;
  const bnm = corp.corpNm || name;
  const mainJob = areaOv && areaOv.addr ? bldAreaLookup(areaOv.addr, { name: bnm }).then((d) => ({ ...d, queried: areaOv.addr }))
    : site ? bldAreaForSite(site, bnm)
      : bldAreaLookup(visitAddr, { name: bnm }).then((d) => ({ ...d, queried: visitAddr }));
  const bldJob = mainJob.then((main) => bldWithLots(main, (areaOv && areaOv.lots) || [], bnm, { edited: !!(areaOv && areaOv.addr) }));
  const [trR, bldR] = await Promise.allSettled([kakaoTravel(visitAddr), bldJob]);
  const travel = trR.status === 'fulfilled' ? trR.value : null;
  const kakaoErr = trR.status === 'rejected' ? (trR.reason && trR.reason.message ? trR.reason.message : String(trR.reason)) : null;
  res.kakao = travel
    ? { ok: true, data: travel }
    : { ok: false, err: `${kakaoErr || '실패'} — 추정치 대체` };
  res.bld = bldR.status === 'fulfilled'
    ? { ok: true, data: { queried: bldQueried, ...bldR.value } }
    : { ok: false, err: bldR.reason && bldR.reason.message ? bldR.reason.message : String(bldR.reason), queried: bldQueried };
  // 오피스형 건물 입주(주소에 호수 · 지식산업센터)면 건물 전체 대신 호실 면적을 붙인다
  if (res.bld.ok) {
    const nedS = res.nedrug && res.nedrug.ok && res.nedrug.data && res.nedrug.data.found ? res.nedrug.data.sites : [];
    await bldAttachUnit(res.bld.data, bldQueried, [fAddr, ...mAddrs, ...nedS.map((x) => `${x.addr} ${x.detail || ''}`),
      ...((site && site.cands) || []).map((c) => c.addr), (res.nedrug && res.nedrug.data && res.nedrug.data.addrLine) || '']).catch(() => {});
  }
  // 폐수배출사업장 — 선정된 공장 주소와 제조소·공장등록 주소로 대조(정적 색인이라 빠르다)
  //   화면의 폐수 칸은 꺼 두었지만(WATER_ON), 「제조 여부 근거」에는 등재된 경우에 한해 쓴다
  try {
    const wd = await waterLookup(bnm, [site && site.addr, fAddr, ...mAddrs, ...nedAddrs, ...((site && site.cands) || []).map((c) => c.addr)]);
    res.waterEv = { ok: true, data: { rows: wd.rows.filter((r) => r.atSite).slice(0, 3), covered: wd.covered.length > 0, instN: wd.instN } };
    if (WATER_ON) res.water = { ok: true, data: wd };
  } catch (e) { if (WATER_ON) res.water = { ok: false, err: e && e.message ? e.message : String(e) }; }

  return sig;
}

// 동명업체 선택 UI — source: 'fsc'(금융위 법인) | 'mfds'(식약처 등록업체 기준)
function renderCandidates(name, cands, source, similar) {
  const root = $('#report');
  root.classList.remove('hidden');
  root.innerHTML = '';
  const isMfds = source === 'mfds' || source === 'ledger';
  const mixed = !isMfds && cands.some((c) => c.mfds);
  const box = el('div', 'candbox');
  const lic = cands.filter((c) => !c.noLicense), noLic = cands.filter((c) => c.noLicense);
  if (source === 'ledger' || source === 'none') {
    // 화장품 제조업 허가 명단 기준 — 허가 업체를 위에, 허가가 없는 동명 법인은 접어서 참고로
    box.appendChild(el('div', 'candhead', source === 'none'
      ? `「${esc(name)}」와 비슷한 <b>화장품 제조업 허가 업체를 찾지 못했습니다</b>`
        + `<span class="candsub">식약처 화장품 제조업 명단(4천여 곳)과 의약품안전나라에서 찾았습니다. 아래는 제조업 허가가 없는 법인이라 참고로만 보세요</span>`
      : `「${esc(name)}」${similar ? '와 <b>비슷한 이름의 화장품 제조업체</b>' : ' 화장품 제조업체'} <b>${lic.length}곳</b>${noLic.length ? ` · 비슷한 이름의 법인 ${noLic.length}곳` : ''} — 조회할 업체를 고르세요`
        + `<span class="candsub">식약처 화장품 제조업 허가 명단 기준 · 업체마다 후보가 된 이유를 적었습니다</span>`));
  } else {
  const headSrc = isMfds ? '식약처 화장품제조업 등록업체 기준'
    : mixed ? '금융위 법인 + 식약처 화장품제조업 등록업체 · 제조업 허가가 확인된 업체를 위에 올렸습니다'
      : '금융위 법인 기준';
  // 유사 추천은 '같은 이름을 못 찾았다'는 사실을 먼저 알려야 한다 — 정확 일치로 오해하면 안 된다
  box.appendChild(el('div', 'candhead',
    similar
      ? `「${esc(name)}」와 <b>정확히 같은 상호를 찾지 못했습니다</b> — 표기가 비슷한 업체 <b>${cands.length}건</b>`
        + `<span class="candsub">${esc(headSrc)} · 한글 표기 차이(ㅐ↔ㅔ, 된소리, 띄어쓰기)를 감안해 골랐습니다. 대표자·주소로 같은 회사인지 확인하세요</span>`
      : `「${esc(name)}」 ${isMfds ? '식약처 등록업체' : '동명·유사 업체'} <b>${cands.length}건</b> — 조회할 업체를 선택하세요`
        + `<span class="candsub">${esc(headSrc)}${isMfds ? ' · 금융위 법인 미검색이라 식약처 등록명으로 추천' : ''}</span>`));
  }
  const card0 = (c) => {
    const card = el('button', 'cand');
    const meta = [
      c.rep ? '대표 ' + esc(c.rep) : '',
      c.bzno ? '사업자 ' + esc(c.bzno) : '',
      c.lcns ? '허가 ' + esc(c.lcns) : '',
      c.pdate ? esc(c.pdate) + ' 허가' : '',
      c.addr ? esc(c.addr) : '',
    ].filter(Boolean).join(' · ');
    const tag = (c.mfds ? '<span class="cand-tag">화장품 제조업 허가</span>' : c.licSucc ? '<span class="cand-tag">화장품 제조업 허가 · 명단 이름 일치</span>' : '')
      + (c.noLicense ? '<span class="cand-nolic">제조업 허가 없음</span>' : '')
      + (c._why ? `<span class="cand-sim">${esc(c._why)}</span>` : c._sim != null ? `<span class="cand-sim">표기 유사 ${Math.round(c._sim * 100)}%</span>` : '');
    card.innerHTML = `<div class="cn">${esc(c.corpNm || '(상호미상)')}${tag}</div><div class="cm">${meta || '추가정보 없음'}</div>`;
    // 이 업체를 왜 조회하는지 — 리포트 맨 위에 그대로 적는다
    c._lookup = c._lookup || {
      typed: name, via: c.mfds ? 'ledger' : 'fsc', matched: c.corpNm, bzno: c.bzno || null, why: c._why || null,
      basis: c.mfds ? `식약처 화장품 제조업 허가 명단의 「${c.corpNm}」${c.bzno ? `(사업자 ${c.bzno})` : ''}${c.pdate ? ` · ${c.pdate} 허가` : ''}`
        : `금융위 법인 「${c.corpNm}」${c.noLicense ? ' — 화장품 제조업 허가 명단에는 없음' : ''}`,
      alts: cands.filter((x) => x !== c && x.mfds).slice(0, 5).map((x) => x.corpNm),
    };
    card.addEventListener('click', async () => {
      liveProgReset();
      // 04 카드 펼치기 — 고른 카드가 사라지지 않고 그 자리에서 위로 올라가 조회 머리말이 된다(다른 후보는 걷힌다)
      const r0 = card.getBoundingClientRect();
      const head = card.cloneNode(true);
      head.className = 'cand cand-sel'; head.setAttribute('aria-disabled', 'true'); head.tabIndex = -1;
      head.insertAdjacentHTML('beforeend', '<div class="cand-load"><i></i>이 업체로 조회 중</div>');
      root.innerHTML = loadingHtml(`「${esc(c.corpNm || name)}」 나머지 카테고리 조회 중…`);
      root.prepend(head);
      mountTrend(root);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && head.animate) {
        const r1 = head.getBoundingClientRect();
        head.animate([{ transform: `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)`, width: `${r0.width}px` }, { transform: 'none', width: `${r1.width}px` }],
          { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
        [...root.children].filter((x) => x !== head).forEach((x) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
          { duration: 320, delay: 200, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }));
      }
      try { render(await (c.mfds ? finishLiveMfds(name, c) : finishLive(name, { ...c, _lookup: c._lookup }))); }
      catch (e) { root.innerHTML = `<div class="empty">조회 실패: ${esc(e.message)}</div>`; }
    });
    return card;
  };
  if (source === 'ledger' || source === 'none') {
    lic.forEach((c) => box.appendChild(card0(c)));
    if (noLic.length) {
      const d = el('details', 'cand-nolic-box');
      d.open = source === 'none' || noLic.length <= 6;
      d.innerHTML = `<summary>화장품 제조업 허가 명단에 없는 동명·유사 법인 ${noLic.length}곳 <small>금융위 법인 · 참고용</small></summary>`;
      noLic.forEach((c) => d.appendChild(card0(c)));
      box.appendChild(d);
    }
  } else cands.forEach((c) => box.appendChild(card0(c)));
  root.appendChild(box);
  root.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setProxyUI() {
  const btn = $('#proxyBtn');
  if (!btn) return;
  const on = isConnected();
  // 연결된 상태는 작은 점 하나로 — 일반 사용자에게 '프록시'라는 말은 의미가 없다
  btn.innerHTML = on ? '<i class="pdot" aria-hidden="true"></i>실데이터' : ic('plug') + '실데이터 연결';
  btn.title = on ? '공공데이터 실시간 조회 연결됨 (눌러서 설정 변경)' : '공공데이터 실시간 조회를 연결합니다 — 연결 전에는 예시 데이터만 보입니다';
  btn.classList.toggle('on', on);
}

function downloadJSON() {
  if (!currentReport) return;
  const m = currentReport.meta;
  const safe = (m.vendor_id || m.vendor_name).replace(/[^\w가-힣-]/g, '_');
  const blob = new Blob([JSON.stringify(currentReport, null, 2)], { type: 'application/json' });
  const a = el('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${safe}_v${m.version}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// CGMP 적합업소 여부 → 해당 행 음영 (품질인증 체크리스트에 CGMP 보유 시)
function isCgmpField(fld) {
  if (Array.isArray(fld.checklist)) return fld.checklist.some((c) => /cgmp/i.test(c.label) && c.ok);
  const v = String(fld.value || '');
  return /cgmp/i.test(v) && /(적합|유효|인증)/.test(v);
}

// 체크리스트 값 렌더 (품질인증 / PLT 거래여부) — ☑/☐ 칩
function checklistHtml(list) {
  return '<span class="cklist">' + list.map((c) =>
    `<span class="ck ${c.ok ? 'on' : 'off'}">${ic(c.ok ? 'sqck' : 'sq')}${esc(c.label)}</span>`).join('') + '</span>';
}

// 3열 압축 행: [등급+항목] | [값] | [출처(우측 소형)]
// 설명문을 읽기 좋게 자른다. 원문은 '★ 핵심 … ※ 단서 … ▣ 보완' 식으로 여러 문단이 한 줄에
// 이어 붙어 있어, 통째로 뿌리면 문단이 흐른다. 표식 앞에서 끊어 줄로 나눈다.
// 자료 기준 시점 — '2026.09 기준 · 2개월 전'. 조회 때 원부를 읽는 값은 표시하지 않는다(늘 지금 값).
function fieldAge(fld) {
  if (!fld || fld.value == null) return null;
  const mAgo = (d) => { const t = Date.parse(d); return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / (30.44 * 864e5))) : null; };
  const ago = (m) => (m == null ? '' : m < 1 ? '이번 달' : m < 12 ? `${m}개월 전` : `${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}개월` : ''} 전`);
  const r = fld.ref;
  if (r && r.k === 'month') { const m = mAgo(`${r.d}-15`); return { t: `${r.d.replace('-', '.')} 기준 · ${ago(m)}`, old: m != null && m >= 6, tip: r.l }; }
  if (r && r.k === 'reg') { const m = mAgo(r.d); return { t: `${r.d.slice(0, 4)}년 신고 · ${ago(m)}`, old: m != null && m >= 60, tip: r.l }; }
  const fy = String(fld.as_of || '').match(/^(\d{4})-12$/);
  if (fy && /재무/.test(String(fld.source || ''))) { const m = mAgo(`${fy[1]}-12-31`); return { t: `${fy[1]} 회계연도 · ${ago(m)}`, old: m != null && m >= 24, tip: '재무제표 기준 연도' }; }
  if (isWebSource(fld)) return { t: '갱신일 미상', old: false, tip: '웹·집계 사이트 값 — 언제 기준인지 알 수 없습니다' };
  return null;
}
const WEB_SRC_RE = /웹|사업자정보|채용|홈페이지|검색|기업정보|bizwiki|bizdang|카카오맵 등록|블로그/;
const isWebSource = (fld) => fld && fld.grade !== 'A' && WEB_SRC_RE.test(String(fld.source || ''));
function noteLines(note) {
  return String(note || '').split(/\s*(?=[★※▣])/).map((s) => s.trim()).filter(Boolean);
}
// 3열 압축 행: [등급+항목] | [값] | [출처(우측 소형)]
function fieldRow(fld) {
  const isGap = fld.data_gap || fld.value == null;
  // 아직 도착하지 않은 기관의 칸 — '해당 없음' 대신 빛이 지나가는 빈 칸을 둔다(도착하면 그 자리에 채워진다)
  const pending = isGap && /^불러오는 중/.test(String(fld.note || ''));
  const row = el('div', 'field' + (isCgmpField(fld) ? ' cgmp' : '') + (pending ? ' pending' : ''));

  const k = el('div', 'k');
  k.appendChild(el('span', 'ktxt', esc(fld.key)));
  k.insertAdjacentHTML('beforeend', relDots(fld.grade));
  row.appendChild(k);

  const stale = fld.fresh === false ? ' <span class="stale">' + ic('tri') + '기간초과</span>' : '';
  // 설명은 예전에 title 툴팁이었다. 네 문장짜리 주석이 마우스만 올려도 화면을 덮었고,
  // 휴대폰에서는 아예 볼 방법이 없었다. 눌러서 펴는 방식으로 바꾼다.
  // 출처·기준일·설명은 「!」 안으로 — 화면에서는 값만 보이게 줄인다(인쇄에는 출처 열이 그대로 나간다)
  const hasInfo = !!(fld.note || fld.source);
  const info = hasInfo ? ` <button type="button" class="ninfo" aria-expanded="false" aria-label="출처·설명 보기">!</button>` : '';
  // 대표자 교차 확인 — 출처가 2곳 이상이면 값 옆에 판정 칩, 누르면 출처별 대조표(다르면 처음부터 펼침)
  const rc = !pending && fld.cross && fld.cross.rows && fld.cross.rows.length >= 2 ? fld.cross : null;
  const rcLab = rc ? { ok: `${rc.rows.length}곳 일치`, part: '공동대표?', diff: '출처 간 상이' }[rc.verdict] : '';
  const rcChip = rc ? ` <button type="button" class="rc-chip ${rc.verdict === 'ok' ? 'ok' : 'warn'}" aria-expanded="${rc.verdict !== 'ok'}">${rcLab}</button>` : '';
  // 공식 원부가 아닌 웹·집계 사이트에서 채운 값은 값 옆에 표시한다 — 등급 점만으로는 놓치기 쉽다
  const webTag = !isGap && !pending && isWebSource(fld) ? ' <span class="ftag web" title="공식 자료에 없어 웹·집계 사이트에서 보강한 값">웹 보강</span>' : '';
  const ag = !isGap && !pending ? fieldAge(fld) : null;
  const ageTag = ag ? ` <span class="fage${ag.old ? ' old' : ''}" title="${esc(ag.tip || '')}">${esc(ag.t)}</span>` : '';
  const valHtml = Array.isArray(fld.checklist)
    ? checklistHtml(fld.checklist) + info
    : pending ? '<span class="skel-v" aria-label="불러오는 중"></span>'
      : (isGap ? '해당 없음' : esc(fld.value)) + stale + ageTag + webTag + rcChip + info;
  row.appendChild(el('div', 'v' + (isGap && !fld.checklist && !pending ? ' gap' : ''), valHtml));
  // 판단을 바꾸는 경고(⚠ 문장)는 「!」 안에 숨기지 않고 값 아래에 바로 보인다
  const warns = !pending && !isGap ? (String(fld.note || '').match(/⚠[^⚠★※▣]*?(?:[.。](?=\s|$)|$)/g) || []).map((x) => x.trim()).filter(Boolean) : [];
  if (warns.length) row.appendChild(el('div', 'fwarn', warns.map((w) => `<p>${noteMark(w)}</p>`).join('')));

  const src = el('div', 'src');
  src.innerHTML = esc(fld.source || '—') + (fld.as_of ? `<br><span class="asof">${esc(fld.as_of)}</span>` : '');
  row.appendChild(src);

  if (rc) {
    const ST = { base: ['info', '기준'], ok: ['ok', '일치'], part: ['warn', '일부'], diff: ['warn', '다름'] };
    const box = el('div', 'rc-box', '<div class="rc-kv">' + rc.rows.map((r) => `<span class="k">${esc(r.src)}</span>`
      + `<span class="v">${esc(r.val)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>`
      + `<span class="rc-st ${ST[r.st][0]}">${ST[r.st][1]}</span>`).join('') + '</div>'
      + `<p class="rc-msg ${rc.verdict === 'ok' ? 'ok' : 'warn'}">${rc.verdict === 'ok' ? '' : `<b>${rc.verdict === 'diff' ? '대표 변경 가능성' : '공동대표 가능성'}</b> — `}${esc(rc.msg)}</p>`);
    box.hidden = rc.verdict === 'ok';
    row.appendChild(box);
    row.querySelector('.rc-chip').addEventListener('click', (e) => {
      e.preventDefault();
      box.hidden = !box.hidden;
      e.currentTarget.setAttribute('aria-expanded', String(!box.hidden));
    });
  }
  if (hasInfo && !pending) {
    const srcLine = fld.source ? `<p class="fsrc">출처 <b>${esc(fld.source)}</b>${fld.as_of ? ` · 기준 ${esc(fld.as_of)}` : ''}</p>` : '';
    const nt = el('div', 'fnote', srcLine + noteLines(fld.note).map((s) => `<p>${noteMark(s)}</p>`).join(''));
    nt.hidden = true;
    row.appendChild(nt);
    row.querySelector('.ninfo').addEventListener('click', (e) => {
      e.preventDefault();
      nt.hidden = !nt.hidden;
      e.currentTarget.setAttribute('aria-expanded', String(!nt.hidden));
    });
  }
  return row;
}

// ── 생산 제품군 ──
// 일반 화장품은 품목 신고 의무가 없어 업체별 공식 제품 목록이 없다. 이미 받은 자료를 제품군별로 모아
// 근거 등급(실제 생산 / 신고·판매 / 추정)을 붙인다. 등급은 그 제품군에 붙은 근거 중 가장 강한 것이다.
const PL_CATS = [
  ['sun', '선케어', /선\s?(크림|스틱|블록|로션|쿠션|밀크|젤|스프레이|에센스|세럼|케어)|썬|자외선|SPF/i],
  ['hair', '헤어', /샴푸|린스|컨디셔너|헤어|염모|염색|탈모|두피|모발|펌제/],
  ['body', '바디·핸드', /바디|핸드\s?(크림|워시|로션)|풋\s?(크림|케어)|데오드|입욕|배쓰|바스\s?(솔트|밤)|비누/],
  ['clean', '클렌징', /클렌징|클렌저|클렌즈|폼\s?클렌|버블\s?폼|리무버|필링|스크럽/],
  ['makeup', '색조', /립\s?(스틱|밤|글로|틴트|라이너|오일|컬러|크림)|틴트|파운데이션|쿠션|팩트|파우더|섀도|쉐도|마스카라|아이\s?라이너|브로우|블러셔|하이라이터|프라이머|컨실러|BB\s?크림|CC\s?크림|색조|메이크업/i],
  ['mask', '마스크팩', /마스크\s?팩|시트\s?마스크|마스크\s?시트|모델링\s?팩|워시\s?오프|필\s?오프|하이드로\s?겔\s?패치/],
  ['nail', '네일', /네일|매니큐어/],
  ['perfume', '향수·방향', /향수|퍼퓸|오드\s?(뚜왈렛|코롱)|디퓨저|방향제/],
  ['quasi', '의약외품', /의약외품|치약|구강|가글|손\s?소독|소독제/],
  ['skin', '기초(스킨케어)', /스킨\s?(케어)?|토너|로션|에멀(전|젼)|에센스|세럼|앰플|크림|미스트|화장수|아이\s?크림|기초/],
];
const PL_FUNC = { 자외선차단: 'sun', 미백: 'skin', 주름개선: 'skin', 주름: 'skin', 염모: 'hair', 탈모: 'hair', 여드름: 'clean', 튼살: 'body', 아토피: 'body', 탈색: 'hair', 제모: 'body' };
const PL_TIER = { made: ['실제 생산', 'ok', 3], sold: ['신고·판매', 'info', 2], guess: ['추정', 'dim', 1] };
const plCatOf = (t) => { const s = String(t || ''); const hit = PL_CATS.find(([, , re]) => re.test(s)); return hit ? hit[0] : null; };
function productLines(report) {
  const P = (report.meta && report.meta.prod_src) || null;
  const deep = (report._siteDeep && report._siteDeep.data) || null;
  if (!P && !deep) return null;
  const cats = {};
  const add = (id, tier, src, ex) => {
    if (!id) return;
    const c = cats[id] || (cats[id] = { id, tier, ev: {} });
    if (PL_TIER[tier][2] > PL_TIER[c.tier][2]) c.tier = tier;
    const e = c.ev[src] || (c.ev[src] = { tier, n: 0, ex: [] });
    e.n++; if (ex && e.ex.length < 3 && !e.ex.includes(ex)) e.ex.push(ex);
  };
  if (P) {
    // 공장등록 생산품 — '화장품(기초, 색조)'처럼 쉼표로 여러 품목이 오기도 한다
    if (P.fct) String(P.fct).split(/[,·/()]|및/).map((x) => x.trim()).filter(Boolean).forEach((x) => add(plCatOf(x) || (/기초/.test(x) ? 'skin' : null), 'made', '공장등록 생산품', P.fct));
    (P.rpt || []).forEach((r) => add(plCatOf(r.n), r.m ? 'made' : 'sold', r.m ? '기능성 보고품목(제조원)' : '기능성 보고품목', r.n));
    (P.func || []).forEach((k) => { const id = Object.entries(PL_FUNC).find(([w]) => String(k).includes(w)); if (id) add(id[1], 'sold', '기능성 종류', k); });
    (P.recall || []).forEach((n) => add(plCatOf(n), 'sold', '회수·판매중지 품목', n));
    (P.hire || []).forEach((t) => { const seen = new Set(); PL_CATS.forEach(([id, , re]) => { const m = String(t).match(re); if (m && !seen.has(id)) { seen.add(id); add(id, 'guess', '채용공고 문구', m[0]); } }); });
  }
  if (deep) {
    [...(deep.product_categories || []), ...(deep.production_items || [])].forEach((x) => add(plCatOf(x), 'guess', '홈페이지', String(x).slice(0, 30)));
  }
  const list = PL_CATS.map(([id, name]) => cats[id] && { ...cats[id], name }).filter(Boolean)
    .sort((a, b) => PL_TIER[b.tier][2] - PL_TIER[a.tier][2] || Object.values(b.ev).reduce((s, e) => s + e.n, 0) - Object.values(a.ev).reduce((s, e) => s + e.n, 0));
  return { list, fct: P && P.fct, forms: (P && P.forms) || [], rptN: P ? (P.rpt || []).length : 0, hasDeep: !!deep };
}
function productLineBlock(report) {
  if (!report.meta || !report.meta.live) return null;
  // 이 카드 이전에 저장된 리포트는 재료(prod_src)가 없다 — '근거 없음'으로 오해하지 않게 카드를 빼고, 다시 조회하면 생긴다
  if (!report.meta.prod_src && !(report._siteDeep && report._siteDeep.data)) return null;
  const R = productLines(report);
  const b = el('div', 'block cat-pl');
  b.id = 'prodLines';
  b.appendChild(el('h3', null, `생산 제품군<span class="cnt">${R && R.list.length ? `${R.list.length}개 제품군` : '근거 없음'}</span>`));
  if (!R || !R.list.length) {
    b.appendChild(el('p', 'pl-empty', '공장등록 생산품·기능성 보고품목·회수 품목·채용공고에서 제품군을 가늠할 단서를 찾지 못했습니다. 일반 화장품은 품목 신고 의무가 없어 공개 목록이 없습니다 — 방문 때 주력 제품과 생산 라인을 물어보세요.'));
    return b;
  }
  const rows = R.list.map((c) => {
    const [tl, tc] = PL_TIER[c.tier];
    const ev = Object.entries(c.ev).sort((a, b) => PL_TIER[b[1].tier][2] - PL_TIER[a[1].tier][2])
      .map(([src, e]) => `<span class="pl-ev ${PL_TIER[e.tier][1]}"><b>${esc(src)}</b>${e.n > 1 ? ` ${e.n}건` : ''}${e.ex.length ? ` · ${e.ex.map((x) => `「${esc(x.length > 26 ? `${x.slice(0, 25)}…` : x)}」`).join(' ')}` : ''}</span>`).join('');
    return `<div class="pl-row"><span class="pl-nm">${esc(c.name)}</span><span class="pl-t ${tc}">${tl}</span><div class="pl-evs">${ev}</div></div>`;
  }).join('');
  const extra = [R.fct ? `공장등록 생산품 원문: ${R.fct}` : '', R.forms.length ? `기능성 신고 제형: ${R.forms.join(', ')}` : ''].filter(Boolean);
  b.appendChild(el('div', 'pl-body', `<div class="pl-chips">${R.list.map((c) => `<span class="pl-chip ${PL_TIER[c.tier][1]}">${esc(c.name)}</span>`).join('')}</div>`
    // 근거 행·원문·설명은 기본 접힘 — 칩만으로 제품군은 읽히고, 근거가 궁금할 때 연다
    + `<details class="pl-more"><summary>근거 상세 보기<em>${R.list.length}개 제품군 · 출처별 근거</em></summary>`
    + `<div class="pl-rows">${rows}</div>`
    + (extra.length ? `<p class="pl-raw">${extra.map(esc).join('<br>')}</p>` : '')
    + '<p class="pl-foot"><b>실제 생산</b> 공장등록 생산품·제조원으로 올라간 보고품목 · <b>신고·판매</b> 이 업체 이름이 붙은 기능성 보고·회수 품목(책임판매로 판 것일 수 있음) · <b>추정</b> 채용공고·홈페이지 문구. '
    + `일반 화장품은 품목 신고 의무가 없어 공식 목록이 없습니다 — 주력 제품과 라인별 생산 품목은 방문 때 확인하세요.${R.hasDeep ? '' : ' 홈페이지 심층분석이 끝나면 그 제품 분류도 추정 근거로 더합니다.'}</p></details>`));
  return b;
}
function refreshProductLines(report) {
  if (currentReport !== report) return;
  if (typeof sheetSync === 'function') sheetSync(report);
  const old = document.getElementById('prodLines');
  const nb = productLineBlock(report);
  if (!nb) return;
  if (old) old.replaceWith(nb);
  else { const wf = document.querySelector('.core-blocks .cat-prod'); if (wf) wf.after(nb); }
}

function block(title, icon, fields, cat) {
  const b = el('div', 'block' + (cat ? ' cat-' + cat : ''));
  // 값이 없는 항목은 접어 둔다. 씨앤티드림 조회에서 '생산역량·인원' 9개 중 4개가 빈칸이었고
  // 각각 긴 설명까지 달려 블록의 절반을 먹었다. 없다는 사실은 한 줄이면 충분하다.
  const isPend = (f) => /^불러오는 중/.test(String(f.note || ''));
  const gaps = fields.filter((f) => (f.data_gap || f.value == null) && !isPend(f));
  const filled = fields.filter((f) => !(f.data_gap || f.value == null) || isPend(f));
  b.appendChild(el('h3', null, `${icon ? `<span class="ic">${icon}</span>` : ''}${esc(title)}`
    + `<span class="cnt">${fields.length}개 필드${gaps.length ? ' · 공백 ' + gaps.length : ''}</span>`));
  // 기업 기본정보는 2열 — 짧은 값(번호·상태·대표)은 왼쪽, 긴 값(주소·등록 내역)은 넓은 오른쪽
  if (cat === 'basic' && filled.length > 4) {
    const RIGHT = /주소|소재지|제조업 등록|책임판매업|진위|업종/;
    // 왼쪽·오른쪽을 한 줄씩 짝지어 같은 행에 놓는다 — 양쪽 행 높이와 구분선이 맞는다
    const two = el('div', 'bk-2c');
    const Ls = filled.filter((f) => !RIGHT.test(f.key)), Rs = filled.filter((f) => RIGHT.test(f.key));
    for (let i = 0; i < Math.max(Ls.length, Rs.length); i++) {
      two.appendChild(Ls[i] ? fieldRow(Ls[i]) : el('div', 'field fld-pad'));
      const r = Rs[i] ? fieldRow(Rs[i]) : el('div', 'field fld-pad'); r.classList.add('wide'); two.appendChild(r);
    }
    b.appendChild(two); b.classList.add('full');
  } else filled.forEach((f) => b.appendChild(fieldRow(f)));
  if (gaps.length) {
    const d = el('details', 'gapfold');
    d.appendChild(el('summary', null, `<span class="gf-n">확인 안 됨 ${gaps.length}건</span>`
      + `<em>${esc(gaps.map((g) => g.key).join(' · '))}</em>`));
    gaps.forEach((f) => d.appendChild(fieldRow(f)));
    b.appendChild(d);
  }
  return b;
}

// ── 인력 · 사업장 구성(고용·산재보험) ──
// 국민연금 가입자(회사 전체·본점 일괄)와 보험 상시근로자(사업장별)를 나란히 놓고,
// 사업장마다 화장품 제조·본사·물류·다른 업종을 갈라 '실제로 만드는 인원'을 보여 준다.
const WF_ROLE = { mfg: ['t-fac', '화장품 제조'], 'mfg-odd': ['t-oth', '제조소 주소 · 업종 상이'], logi: ['t-log', '물류'], office: ['t-hq', '본사·사무'], other: ['t-oth', '다른 업종'], cosm: ['t-fac', '화장품 업종'] };
function workforceBlock(report) {
  const M = report.meta || {};
  const W = M.workforce;
  const MP = M.manpower || (W ? { nps: W.nps, npsBasis: W.npsBasis, npsAddr: W.npsAddr } : {});
  const hasSites = !!(W && W.sites && W.sites.length);
  // 예전 판(v194 이하)으로 저장·내보낸 리포트에는 추정 폭이 없다 — 가진 값으로 다시 만든다.
  // 저장본을 다시 열었을 때 화면이 통째로 비면 안 된다.
  if (hasSites && (!W.mfgR || !W.allR)) {
    const mk = (a, b) => (b == null || !isFinite(b) ? { lo: a, hi: a, one: true } : { lo: Math.min(a, b), hi: Math.max(a, b), one: Math.min(a, b) === Math.max(a, b) });
    if (!W.mfgR) W.mfgR = mk(Number(W.mfg) || 0, W.mfgNps);
    if (!W.allR) W.allR = mk(Number(W.total) || 0, W.npsBasis === 'confirmed' ? W.nps : null);
    if (W.npsSplit == null) W.npsSplit = W.sites.some((x) => x.npsCnt != null && !x.npsUnsplit);
  }
  if (!hasSites && !(MP.nps != null || MP.fctEmpl != null || (MP.trend && MP.trend.length))) return null;
  const b = el('div', 'block full cat-prod wf');
  const n = (v) => (v == null ? '—' : Number(v).toLocaleString());
  const rng = (R) => (!R ? '—' : R.one ? `${n(R.lo)}명` : `${n(R.lo)}~${n(R.hi)}명`);
  const bz = ((report.basic || []).find((x) => x.key === '사업자등록번호') || {}).value || '';
  let h = `<h3>인력 · 사업장 구성<span class="cnt">고용·산재보험 + 국민연금${hasSites ? ` · 보험 사업장 ${W.sites.length}곳` : ''}${bz ? ` · ${esc(bz)}` : ''}</span></h3>`;
  h += '<div class="wf-in">';

  // ── ① 요약 막대는 뺐다 — 아래 표의 '추정 근무'와 같은 숫자를 한 번 더 그릴 뿐이었다 ──

  // ── ② 사업장별 표 ──
  if (hasSites) {
    const cell = (x) => {
      // 한 사업장의 추정 근무도 폭이다. 연금이 본점 일괄이면 그 사업장 몫을 가를 수 없어 산재값만 쓴다.
      if (x.npsCnt == null || x.npsUnsplit) return `<b>${n(x.cnt)}</b>`;
      return x.npsCnt === x.cnt ? `<b>${n(x.cnt)}</b>` : `<b>${n(Math.min(x.cnt, x.npsCnt))}~${n(Math.max(x.cnt, x.npsCnt))}</b>`;
    };
    h += '<div class="xt-wrap"><table class="xt wf-t"><thead><tr><th>보험 사업장</th><th class="hide-m">주소</th><th class="hide-m">업종 (고용 / 산재)</th>'
      + '<th class="n hide-m">고용</th><th class="n">산재</th><th class="n">연금</th><th class="n">추정<small>근무</small></th><th class="hide-m">성립</th></tr></thead><tbody>'
      + W.sites.map((x) => {
        const [cls, lab] = WF_ROLE[x.role] || ['', ''];
        const gi = x.gy && x.gy.ind, si = x.sj && x.sj.ind;
        return `<tr class="${x.atSite ? 'main' : ''}"><td>${x.atSite ? `<b>${esc(x.name)}</b>` : esc(x.name)}<br><span class="xtag ${cls}">${esc(lab)}</span>${x.atSite ? '<span class="xtag t-ok">제조소와 같은 주소</span>' : ''}</td>`
          + `<td class="hide-m">${esc(x.addr)}</td><td class="hide-m">${esc(gi || si || '—')}${gi && si && gi !== si ? `<small>${esc(si)}</small>` : ''}</td>`
          + `<td class="n hide-m">${x.gy ? n(x.gy.cnt) : '—'}</td><td class="n">${x.sj ? n(x.sj.cnt) : '—'}</td>`
          // 본점에 전사를 몰아 신고한 값은 숫자를 적되 이 사업장 몫이 아님을 밝힌다
          + `<td class="n"${x.npsUnsplit ? ' title="이 사업장 상시근로자보다 많습니다 — 본점에 전사를 몰아 신고한 값입니다"' : ''}>`
          + `${x.npsCnt != null ? n(x.npsCnt) + (x.npsUnsplit ? '<small>사업장 미분류</small>' : '') : '—'}</td>`
          + `<td class="n wf-est">${cell(x)}</td><td class="hide-m">${esc(x.est || '—')}</td></tr>`;
      }).join('')
      + `<tr class="wf-sum"><td>합계</td><td class="hide-m"></td><td class="hide-m"></td><td class="n hide-m">${n(W.gyTotal)}</td><td class="n">${n(W.sjTotal)}</td>`
      + `<td class="n">${MP.nps != null ? n(MP.nps) + (W.npsSplit ? '' : '<small>사업장 미분류</small>') : '—'}</td>`
      + `<td class="n wf-est"><b>${rng(W.allR)}</b></td><td class="hide-m"></td></tr>`
      + '</tbody></table></div>';
  }

  // ── ③ 표 아래 해석 ──
  const ins = [];
  if (hasSites) {
    if (W.mfgSiteN) {
      const share = W.total ? Math.round((W.mfg / W.total) * 100) : null;
      ins.push(['good', `실제 화장품을 만드는 인원은 <b>${esc(W.mfgNames.join(' · '))} ${rng(W.mfgR)}</b>입니다${share != null && share < 100 ? ` — 회사 전체 ${n(W.total)}명 중 ${share}%` : ''}.`
        + (W.matched ? ' 의약품안전나라 제조소 주소에 보험 사업장이 실제로 있어 공장이 가동 중이라는 근거가 됩니다.' : ' (보험 사업장 주소가 제조소 주소와 정확히 맞지는 않아 업종으로 골랐습니다)')]);
    } else {
      ins.push(['warn', '보험 업종에 <b>화장품 제조 사업장이 없습니다</b> — 제조를 직접 하는지, 위탁·소분만 하는지 방문 때 확인하세요.']);
    }
    if (W.other) ins.push(['warn', `같은 법인에 <b>다른 업종 사업장(${n(W.other)}명${W.otherInd ? ` · ${esc(W.otherInd)}` : ''})</b>이 있습니다. 방문 대상인지 확인하세요.`]);
    if (MP.nps != null && !W.npsSplit) {
      ins.push(['', `국민연금 ${n(MP.nps)}명은 <b>본점에 전사를 몰아 신고</b>한 값이라 사업장별로 쪼갤 수 없습니다 — 표에는 적되 추정 근무에는 사업장 단위로 반영하지 않았습니다.`]);
    } else if (MP.nps != null && W.total) {
      const d = W.total - MP.nps;
      ins.push(['', d > 0
        ? `전체 ${n(W.total)}명 중 국민연금 가입자는 ${n(MP.nps)}명입니다 — 나머지 <b>약 ${n(d)}명(${Math.round((d / W.total) * 100)}%)</b>은 일용·단시간 등 비고정 인력으로 보입니다.`
        : d < 0
          ? `국민연금 가입자(${n(MP.nps)}명)가 보험 상시근로자(${n(W.total)}명)보다 많습니다 — 대표·임원은 보험 상시인원에서 빠지고, 퇴사 반영 시차도 있습니다. 이때는 연금 쪽이 실제에 가깝습니다.`
          : `국민연금 가입자와 보험 상시근로자가 ${n(MP.nps)}명으로 같습니다 — 전원 상용 인력입니다.`]);
    }
  } else if (MP.nps != null) {
    ins.push(['', `고용·산재보험 가입 사업장을 찾지 못해 <b>국민연금 가입자 ${n(MP.nps)}명</b>만 확인했습니다 — 일용·단시간 인력은 알 수 없습니다.`]);
  }
  if (ins.length) h += '<ul class="xins">' + ins.map(([c, t]) => `<li class="${c}">${t}</li>`).join('') + '</ul>';

  // ── ④ 참고줄 — 월별 추이와 공장등록 신고값 ──
  const refs = [];
  const tr = MP.trend || [];
  if (tr.length >= 2 && MP.npsBasis !== 'ambiguous') {
    const ym = (v) => String(v || '').replace(/^(\d{4})(\d{2}).*$/, '$1.$2');
    const f0 = tr[0], f1 = tr[tr.length - 1], d = f1.cnt - f0.cnt;
    // 0부터 재면 22~27명 같은 변화가 모두 꽉 찬 막대로 보인다 — 최솟값 언저리를 바닥으로 잡는다
    const hi = Math.max(...tr.map((t) => t.cnt)), lo = Math.min(...tr.map((t) => t.cnt));
    const span = Math.max(1, hi - lo);
    const bars = tr.map((t) => `<i style="height:${Math.round(18 + ((t.cnt - lo) / span) * 82)}%" title="${esc(ym(t.ym))} ${t.cnt}명"></i>`).join('');
    refs.push(`<div class="wf-ref"><i>인력 추이</i><span><b>${f0.cnt}명 → ${f1.cnt}명</b> (${ym(f0.ym)}~${ym(f1.ym)}, ${d > 0 ? '+' : ''}${d}명 · ${Math.abs(d) <= Math.max(1, f0.cnt * 0.1) ? '안정' : d > 0 ? '증원 추세' : '감소 추세 — 사유 확인 권장'})`
      + `<em>국민연금 월별 · ${esc(MP.trendSite || '')}</em></span><div class="wf-spark">${bars}</div></div>`);
  }
  // 채용사이트가 적어 둔 사원수 — 출처도 시점도 다른 값이라 '참고'로만 둔다(예전엔 채용공고 칸에 있었다)
  const ht = report.hiring && report.hiring.ok && report.hiring.headTrend;
  if (ht) {
    const list = (ht.sites || []).map((v) => `${esc(v.host)} ${v.count}명${v.asOf ? `(${esc(v.asOf)})` : ''}`).join(' · ');
    refs.push(`<div class="wf-ref"><i>채용사이트 표기</i><span><b>${list}</b> ↔ 국민연금 ${ht.nps.count}명${ht.nps.asOf ? `(${esc(ht.nps.asOf)})` : ''} · 차이 ${ht.diff > 0 ? '+' : ''}${ht.diff}명`
      + `<em>채용사이트 게재값은 갱신이 늦거나 오래된 신고값 그대로인 경우가 많습니다 — 기준일을 함께 보세요</em></span></div>`);
  }
  if (MP.fctEmpl != null) {
    const y = Number(String(MP.fctRegDe || '').slice(0, 4));
    const age = isFinite(y) && y ? new Date().getFullYear() - y : null;
    refs.push(`<div class="wf-ref"><i>공장등록 신고</i><span><b>${n(MP.fctEmpl)}명</b>${MP.fctRegDe ? ` (${esc(MP.fctRegDe)} 등록)` : ''}`
      + `<em>산단공 공장등록증 신고값 — 등록·변경 시점의 스냅샷입니다${age != null && age >= 3 ? `. ${age}년 전 값이라 현재와 다를 수 있습니다` : ''}</em></span></div>`);
  }
  // 근거 자료(월별 추이·채용사이트 표기·공장등록 신고·산출 설명)는 접어 둔다 — 필요할 때 펼친다
  h += `<details class="wf-more"><summary>근거 자료 보기 <small>${refs.length ? `참고값 ${refs.length}건 · ` : ''}산출 기준</small></summary>`;
  if (refs.length) h += `<div class="wf-refs">${refs.join('')}</div>`;

  h += '<p class="xfoot"><b>추정 근무 인원</b>은 산재보험 상시근로자와 국민연금 가입자 중 작은 쪽~큰 쪽입니다. '
    + '<b>상시근로자</b>는 보험 신고 기준 월평균 근로자 수로 일용·단시간을 포함하고 대표·임원은 빠집니다. '
    + '<b>국민연금 가입자</b>는 월 60시간 이상 일하는 가입자로 대표·임원을 포함하고 단기 일용은 빠집니다 — 그래서 어느 쪽이든 더 클 수 있어 하나로 못 박지 않습니다. '
    + '사업장 역할은 보험 업종과 제조소 주소로 자동 분류합니다.</p></details>';
  h += '</div>';
  b.innerHTML = h;
  return b;
}

// ── 대기 배출시설 신고(공장 면적 탭) ──
// 대기배출 신고에서 읽어 낼 수 있는 것 한 줄 — 종별은 배출 규모, 가동일수·시간은 교대 형태,
// 인허가일은 설비 도입 시점이다. 숫자를 그대로 두면 읽는 사람이 매번 환산해야 한다.
// 종별 기준은 대기환경보전법 시행령(연간 대기오염물질 발생량).
const AIR_KIND = { 1: ['80톤 이상', '대형'], 2: ['20~80톤', '중대형'], 3: ['10~20톤', '중형'], 4: ['2~10톤', '중소형'], 5: ['2톤 미만', '소형'] };
// 주생산품 칸에 「기초화장품(12백만개)」처럼 연간 생산량까지 적어 낸 곳이 있다 — 가동일로 나누면 하루 물량이 나온다
function airOutput(c) {
  const m = String((c && c.product) || '').match(/([\d,.]+)\s*(억|천만|백만|십만|만|천)?\s*(개|톤|kg|㎏|EA)/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, '')) * ({ 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3 }[m[2]] || 1), u = /개|EA/i.test(m[3]) ? '개' : /톤/.test(m[3]) ? '톤' : 'kg';
  if (!(n > 0)) return null;
  const f = (v) => (v >= 1e4 && u === '개' ? `${(v / 1e4).toLocaleString('ko-KR', { maximumFractionDigits: v < 1e5 ? 1 : 0 })}만${u}` : `${v.toLocaleString('ko-KR', { maximumFractionDigits: v < 10 ? 1 : 0 })}${u}`);
  return { year: f(n), day: c.days ? f(n / c.days) : '' };
}
function airInferLine(c, M) {
  if (!c) return '';
  const bits = [];
  const kn = (String(c.kind || '').match(/[1-5]/) || [])[0];
  if (kn) bits.push(`<b>${kn}종</b>(연간 배출량 ${AIR_KIND[kn][0]} — ${AIR_KIND[kn][1]} 배출시설)`);
  if (c.days && c.hours) {
    const rate = Math.round((c.days / 365) * 100);
    const shift = c.hours >= 22 ? '3교대 연속 가동' : c.hours >= 16 ? '2교대' : c.hours >= 11 ? '1교대 + 연장' : '주간 1교대';
    bits.push(`연 ${c.days}일 × ${c.hours}시간 = <b>연 ${(c.days * c.hours).toLocaleString()}시간</b>(가동률 ${rate}% · ${shift})`);
  } else if (c.days) bits.push(`연 ${c.days}일 가동 신고`);
  const op = airOutput(c);
  if (op) bits.push(`신고 생산량 연 <b>${op.year}</b>${op.day ? `(하루 약 ${op.day})` : ''}`);
  if (c.permit) {
    const y = Number(String(c.permit).slice(0, 4));
    const age = isFinite(y) ? new Date().getFullYear() - y : null;
    bits.push(`${c.permit} 설치${age != null ? ` — 설비 ${age === 0 ? '1년 미만' : `약 ${age}년차`}` : ''}`);
  }
  if (!bits.length) return '';
  // 주생산품이 화장품이 아니면 앞 입주사의 신고가 남은 것일 수 있고, 맞으면 그 자리에서 화장품을 만든다는 뜻이다
  const cosmP = /화장품|크림|로션|샴푸|세정|비누|마스크|스킨|에센스|색조|파우더/.test(c.product || '');
  const pTail = !c.product ? '' : cosmP ? ` 주생산품이 <b>${esc(c.product)}</b>로 적혀 있어 이 자리에서 화장품을 만든다는 근거가 됩니다.` : ` 주생산품이 <b>${esc(c.product)}</b>로 적혀 있어 앞서 있던 업체의 신고가 남은 것인지 확인하세요.`;
  // 보험 성립일과 견줘 '공장을 언제부터 돌렸는지'를 가늠한다
  const W = M && M.workforce;
  const est = W && W.sites ? W.sites.filter((x) => x.atSite).map((x) => x.est).filter(Boolean).sort()[0] : null;
  let tail = '';
  if (est && c.permit) {
    const gap = Math.round((new Date(c.permit) - new Date(est)) / 31557600000);
    tail = isFinite(gap)
      ? (Math.abs(gap) <= 1
        ? ` 보험 성립(${est})과 설치 시점이 거의 같아 <b>처음부터 이 자리에서 생산</b>한 것으로 보입니다.`
        : gap > 1
          ? ` 보험 성립(${est})보다 ${gap}년 뒤 설치라 <b>나중에 설비를 늘린</b> 것으로 보입니다 — 증설 내용을 물어볼 만합니다.`
          : ` 설비가 보험 성립(${est})보다 ${-gap}년 앞서 신고돼 <b>기존 공장을 넘겨받았을</b> 수 있습니다.`)
      : '';
  }
  return `<div class="xguess"><i>유추</i><span>${bits.join(' · ')}.${pTail}${tail}</span></div>`;
}

// 대기 신고만 다시 조회해 리포트에 채운다(조회 때 응답 지연으로 빠진 경우)
async function airRetry(report) {
  const M = report.meta || {};
  const bz = String(((report.basic || []).find((x) => x.key === '사업자등록번호') || {}).value || '').replace(/\D/g, '');
  const addrs = [...(M.mfds_sites || []).map((x) => x.addr), ((report.capacity || []).find((x) => x.key === '실제 공장 소재지 (선정)') || {}).value].filter(Boolean);
  try {
    const d = await airLookup(bz, M.vendor_name, addrs);
    if (typeof window.buildAirInfo !== 'function') return;
    M.air = window.buildAirInfo(d, addrs);
    const st = (M.src_status || []).find((x) => x.key === 'air');
    const cur = M.air.rows.filter((r) => r.atSite);
    if (st) { st.ok = true; st.detail = M.air.rows.length ? `신고 ${M.air.rows.length}건${cur.length ? ` · 제조소 주소 ${cur.length}건` : ''} (다시 조회)` : '신고 없음 (다시 조회)'; }
    const c = cur.find((r) => !r.isClosed) || cur[0];
    const fld = (report.capacity || []).find((x) => x.key === '대기 배출시설 신고');
    if (fld && c) { fld.value = `${c.kind || '신고'} · ${c.status || ''}`.trim(); fld.data_gap = false; fld.grade = c.isClosed ? 'C' : 'A'; fld.as_of = new Date().toISOString().slice(0, 10); fld.note = '다시 조회해 채운 값'; }
    try { saveLastReport(report); } catch { /* 저장 못 해도 동작 */ }
  } catch { /* 여전히 실패 — 버튼이 다시 살아난다 */ }
}

// ── 최초 설립 ──
// 금융위 설립일은 「지금 법인」의 등기일이다. 법인 분할·전환을 거친 회사는 실제 업력보다 늦게 나온다
// (한국콜마: 1990년 설립, 2012년 법인 분할). 홈페이지 연혁의 설립 문구에서 가장 이른 해를 찾는다.
// 연구소·계열사 설립이 섞이지 않게, 이 회사 이름(또는 회사·법인)이 「설립」 바로 앞에 있을 때만 받는다.
function foundFromPages(pages, name) {
  const core = stripCorp(name || '').replace(/\s/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const Y = '(19[3-9]\\d|20[0-2]\\d)', MD = '\\s*(?:년도?|[.\\-/])?\\s*(?:(1[0-2]|0?[1-9])\\s*(?:월|[.\\-/])?\\s*(?:[0-3]?\\d\\s*일?)?)?', CO = '(?:주식회사|\\(주\\)|㈜)?';
  const SELF = core ? `${CO}\\s*${core}\\s*${CO}` : '회사', VB = '(?:법인\\s*)?(?:설립|창립|창업)(?!\\s*(?:인가|허가|된|한|하|자))';
  const strong = [new RegExp(`${Y}${MD}[\\s:·,|\\-–]*(?:${SELF}|회사|당사|주식회사)?\\s*${VB}`, 'g'),
    new RegExp(`(?:설립|창립)\\s*(?:일자|연도|년도|연월일|일)\\s*[:：|]?\\s*${Y}${MD}`, 'g')];
  if (core) strong.push(new RegExp(`${SELF}\\s*(?:은|는|이|가)\\s*${Y}${MD}\\s*에?\\s*(?:설립|창립|창업)`, 'g'));
  const now = new Date().getFullYear(), hit = (res) => {
    let best = null;
    (pages || []).forEach((pg) => res.forEach((re) => { for (const m of String(pg.t || '').matchAll(re)) {
      const y = Number(m[1]), mo = m[2] ? String(m[2]).padStart(2, '0') : '';
      if (y <= now && (!best || y < best.y || (y === best.y && mo && !best.m))) best = { y, m: mo, ev: m[0].replace(/\s+/g, ' ').trim().slice(0, 60), page: pg.u };
    } }));
    return best;
  };
  const f = hit(strong) || hit([new RegExp(`\\bsince\\s*${Y}()`, 'gi')]);
  if (!f) return null;
  f.self = (!!core && new RegExp(core).test(f.ev.replace(/\s/g, ''))) || /(회사|당사)\s*(설립|창립|창업)|(설립|창립)\s*(일자|연도|년도|연월일|일)/.test(f.ev);
  // 법인이 갈라지거나 바뀐 해 — 등기 설립일이 늦은 까닭이 된다
  for (const pg of pages) { const m = String(pg.t || '').match(new RegExp(`${Y}(?:(?!${Y})[\\s\\S]){0,160}?(법인\\s*분할|인적\\s*분할|물적\\s*분할|분할\\s*신설|법인\\s*전환)`)); if (m) { f.re = { y: Number(m[1]), why: m[m.length - 1].replace(/\s+/g, ' ') }; break; } }
  return f;
}
// 제조소 주소에 남은 가장 이른 시설 기록 — 공장 문을 연 때의 어림. 앞서 있던 업체의 기록일 수 있다
const roadNo = (a) => { const m = String(a || '').match(/([가-힣A-Za-z0-9·]+(?:로|길))\s*(\d+(?:-\d+)?)(?!\d)/); return m ? `${m[1]}${m[2]}` : ''; };
function siteStart(R, addr) {
  const M = (R && R.meta) || {}, k = roadNo(addr), L = []; if (!k) return null;
  const add = (d, w) => { const m = String(d || '').match(/^((?:19|20)\d{2})-?(\d{2})/); if (m) L.push({ d: `${m[1]}-${m[2]}`, w }); };
  (((M.air || {}).rows) || []).filter((r) => roadNo(r.addr) === k).forEach((r) => add(r.permit, '배출시설 허가'));
  const B = M.bld || {}; (B.parts && B.parts.length ? B.parts : [B]).filter((p) => p && !p.collective && !B.unit && roadNo(p.road || p.queried) === k).forEach((p) => add(p.firstApr, '건물 사용승인'));
  if (!L.length) (((M.workforce || {}).sites) || []).filter((r) => roadNo(r.addr) === k).forEach((r) => add(r.est, '보험 성립'));
  return L.sort((a, b) => a.d.localeCompare(b.d))[0] || null;
}
function foundedOf(R) {
  const f = ((R && R.basic) || []).find((x) => x.key === '설립일 / 등록일' && x.value), off = f ? String(f.value) : '', oy = Number(off.slice(0, 4)) || null;
  const w = ((((R && R._siteDeep) || {}).data) || {}).founded, reg = !!f && /금융위/.test(f.source || '');   // 금융위 = 법인 등기의 설립일
  // 제조업 허가가 등기 설립보다 앞서면 법인이 중간에 바뀐 것이다 — 홈페이지의 더 이른 연도와 앞뒤가 맞는다
  const lic = (String((((R && R.basic) || []).find((x) => x.key === '제조업 등록') || {}).value || '').match(/(?:19|20)\d{2}-\d{2}/) || [])[0], older = reg && !!lic && lic < off.slice(0, 7);
  // 홈페이지 연혁은 이 업체가 주어로 적혀 있거나(상호·설립일 항목), 분할·법인 전환이 확인될 때만 앞세운다
  const ok = w && w.y && (!oy || w.y < oy) && (w.self || w.re || (oy && oy - w.y <= 1) || older);
  const hint = w && w.y && !ok && oy && w.y < oy ? { y: w.y, ev: w.ev, page: w.page } : null;   // 쓰지 않은 홈페이지 문구는 참고로만
  if (!ok && f && !reg) {
    // 등기 설립일이 없으면 날짜가 확실한 공적 기록 가운데 가장 이른 것을 쓴다(허가일을 설립일이라고 부르지 않는다)
    const L = [{ d: off, w: '제조업 허가' }]; (((R.meta || {}).workforce || {}).sites || []).forEach((x) => { if (/^(19|20)\d{2}-\d{2}/.test(x.est || '')) L.push({ d: x.est, w: '고용·산재보험 성립' }); });
    L.sort((a, b) => a.d.localeCompare(b.d)); const e = L[0];
    return { y: Number(e.d.slice(0, 4)), d: e.d, home: false, off, hint, est: e.w, recs: L.filter((x, i) => L.findIndex((y) => y.w === x.w) === i) };
  }
  if (ok) return { y: w.y, d: w.m ? `${w.y}-${w.m}` : `${w.y}`, home: true, page: w.page, ev: w.ev, off, why: w.re && w.re.y === oy ? w.re.why : '' };
  if (!oy) return null;
  const e = ((((R.meta || {}).mfds_sites) || []).map((x) => siteStart(R, x.addr)).filter(Boolean).map((x) => Number(x.d.slice(0, 4))).sort((a, b) => a - b))[0];
  return { y: oy, d: off, home: false, off, hint, early: e && e < oy ? e : null };
}
// ── 제조업 허가에 적힌 상세 주소(층·호) ── 좌표와 대장은 건물번호까지로 찾지만, 보여 줄 때는 허가증 그대로 층·호까지 적는다
function addrFull(R, addr) {
  const a = String(addr || ''), k = bldRoadKey(a), s = k && !/층|\d\s*호/.test(a) ? (((R && R.meta) || {}).mfds_sites || []).filter((x) => x && bldRoadKey(x.addr) === k && x.detail) : [];
  const d = [...new Set(s.map((x) => String(x.detail).replace(/\s*\([가-힣0-9]+(?:동|가|리)\)\s*/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '')).filter(Boolean))].join(' / ');
  return d ? `${a.replace(/\s*\([^)]*\)\s*$/, '')} ${d}` : a;
}
const visitAddrFull = (R) => addrFull(R, (((R || {}).meta) || {}).visit_addr || '');
// 명단의 번지 주소(ad)에는 층·호가 빠져 있다 — 같은 건물이면 허가증 주소(a)를 그대로 쓴다
const ledAddr = (r) => (r.a && r.ad && bldRoadKey(r.a) && bldRoadKey(r.a) === bldRoadKey(r.ad) && r.a.length > r.ad.length ? r.a.replace(/\s+,/g, ',') : r.ad || r.a || '');
// ── 폐수처리 시설 ── 세척수가 나오는 제조 공정이 있다는 근거. 지자체 등재, 건축물대장의 폐수처리 건물, 홈페이지 표기 순으로 본다
const WW_RE = /폐수/;
function wwEvidence(R) {
  const M = (R && R.meta) || {}, W = M.water_ev, L = [];
  if (W && W.rows && W.rows.length) { const c = W.rows[0], co = /화장품|세제|계면활성/.test(c.kind || ''); L.push({ t: 'reg', co, tx: `폐수배출시설 등재${c.kind ? `, ${c.kind}` : ''}` }); }
  const b = (((M.bld || {}).bldgs) || []).filter((x) => WW_RE.test(`${x.name || ''} ${x.dong || ''} ${x.purpose || ''} ${x.etc || ''}`));
  if (b.length && !(M.bld || {}).collective) L.push({ t: 'bld', co: true, tx: `건축물대장 폐수처리 건물 ${b.length}동` });
  const D = ((R && R._siteDeep) || {}).data, h = ((D && D.tabs && D.tabs.equipTerms) || []).flatMap((g) => g.terms || []).filter((t) => WW_RE.test(t));
  if (h.length) L.push({ t: 'home', co: false, tx: `홈페이지 표기, ${h[0]}` });
  if (!L.length) return null;
  return { list: L, sure: L.some((x) => x.t !== 'home' && x.co), tx: L.map((x) => x.tx).join(' / ') };
}

// ── 제조 여부 근거 ──
// 허가·CGMP는 「만들 수 있다」는 자격이고, 배출시설·보험 인력·공장등록 업종은 「거기서 돌린다」는 흔적이다.
// 흩어져 있던 근거를 한 표로 모은다. st: run(가동 흔적) · sup(뒷받침) · lic(자격) · no(반대 신호) · na(자료 없음)
const FCT_MAKE = /^2042[23]$/, FCT_PACK = /^(75994|82920)$/;
function mfgEvidence(R) {
  const M = (R && R.meta) || {};
  if (!M.live) return null;
  const val = (L, k) => { const f = (L || []).find((x) => x.key === k); return f && !f.data_gap && f.value != null ? String(f.value) : ''; };
  const E = [], add = (st, k, v, why, link) => E.push({ st, k, v, why, link });
  const lic = val(R.basic, '제조업 등록'), licOk = !!lic && !/미확인|없음|미등록|책임판매만/.test(lic);
  if (licOk) add('lic', '화장품 제조업 등록', '식약처 명단에 있음', '만들 수 있는 자격입니다. 지금 만드는지는 다른 근거로 봅니다.');
  else add('no', '화장품 제조업 등록', '확인되지 않음', '제조업 등록이 없으면 직접 제조할 수 없습니다. 허가증부터 확인하세요.');
  if (val(R.capacity, 'CGMP 적합업소')) add('lic', 'CGMP 적합업소', '식약처 명단에 있음', '제조 설비와 품질 체계를 현장 심사로 확인받은 곳입니다.');
  // 공장등록 업종 — 20423 화장품 제조 / 75994 포장 및 충전
  const F = M.fct_sites || [], mk = F.filter((x) => x.codes.some((c) => FCT_MAKE.test(c)) || /화장품\s*제조/.test(x.ind)), pk = F.filter((x) => x.codes.some((c) => FCT_PACK.test(c)) || /포장|충전/.test(x.ind));
  const pr = (x) => (x.prod ? `, 생산품 ${x.prod}` : '');
  if (mk.length) add('sup', '공장등록 업종', `화장품 제조업${mk.length > 1 ? ` ${mk.length}곳` : ''}${pr(mk[0])}`, `산업단지공단 공장등록에 화장품 제조로 신고돼 있습니다${mk[0].reg ? `(${mk[0].reg} 등록)` : ''}.`);
  else if (pk.length) add('no', '공장등록 업종', `포장 및 충전업${pr(pk[0])}`, '내용물을 직접 만드는 공장이 아니라 받아서 채우고 포장하는 공장으로 신고돼 있습니다. 벌크 제조 여부를 물어보세요.');
  else if (F.length) add('no', '공장등록 업종', `${F[0].ind || '화장품 아님'}${pr(F[0])}`, '공장등록은 있으나 화장품 제조업이 아닙니다.');
  else if (((M.src_status || []).find((x) => x.key === 'factory') || {}).warn === false) add('na', '공장등록 업종', '이번 조회에서 응답 없음', '산업단지공단 자료를 받지 못했습니다. 잠시 뒤 다시 조회하세요.');
  else add('na', '공장등록 업종', '등록 없음', '500㎡ 미만 공장은 등록 의무가 없어, 없다고 해서 제조하지 않는다는 뜻은 아닙니다.');
  // 대기 배출시설
  const A = M.air, a1 = A && A.rows ? A.rows.filter((r) => r.atSite) : [], on = a1.find((r) => !r.isClosed);
  if (on) {
    const oth = on.product && !/화장품|크림|로션|샴푸|세정|비누|마스크|스킨|의약|향료|에센스|색조|파우더|기타/.test(on.product);
    const run = [on.kind, on.days ? `연 ${on.days}일` : '', on.hours ? `하루 ${on.hours}시간` : '', on.product ? `주생산품 ${on.product}` : '', airOutput(on) && airOutput(on).day ? `하루 약 ${airOutput(on).day}` : ''].filter(Boolean).join(', ');
    add(oth ? 'na' : 'run', '대기 배출시설', `영업 중${run ? `, ${run}` : ''}`, oth ? '제조소 주소와 같지만 주생산품이 화장품이 아닙니다. 앞서 있던 업체나 옆 회사의 시설일 수 있습니다.' : '보일러·건조·분체 같은 생산 설비를 신고하고 운영 중인 자리입니다.');
  } else if (a1.length) add('no', '대기 배출시설', `${a1[0].status || '폐업'}${a1[0].closed ? ` (${a1[0].closed})` : ''}`, '제조소 주소의 배출시설이 닫혔습니다. 설비를 옮겼거나 가동을 멈췄을 수 있습니다.');
  else if (A) add('na', '대기 배출시설', '신고 없음', '전기로 가열하거나 규모가 작으면 신고 대상이 아닙니다.');
  // 폐수 — 등재된 때만 근거로 쓰고, 없을 때는 지역 자료가 있는지까지 구분한다
  const W = M.water_ev;
  if (W && W.rows.length) { const c = W.rows[0]; add(/화장품|세제|계면활성/.test(c.kind) ? 'run' : 'sup', '폐수 배출시설', `등재, ${c.kind || '업종 미상'}`, '세척수가 나오는 생산 공정이 있다고 지자체에 등록된 자리입니다.'); }
  else if (W) add('na', '폐수 배출시설', W.covered ? '등재 없음' : '이 지역은 자료 없음', W.covered ? '폐수를 위탁 처리하거나 양이 적으면 올라가지 않습니다.' : `공개한 시군구가 ${W.instN}곳뿐이라 판단할 수 없습니다.`);
  { const w = wwEvidence(R), b = w && w.list.find((x) => x.t === 'bld'), h = w && w.list.find((x) => x.t === 'home');
    if (b) add('sup', '폐수처리 건물', b.tx.replace('건축물대장 ', ''), '건축물대장에 폐수처리 시설이 올라 있습니다. 세척수가 나오는 제조 공정을 둔 공장으로 볼 수 있습니다.');
    else if (h) add('sup', '폐수처리 설비', h.tx, '업체가 스스로 적은 내용이라 현장에서 실물을 확인해야 합니다.'); }
  // 보험 업종·인원
  const S = ((M.workforce || {}).sites || []).filter((x) => x.atSite), c1 = S.filter((x) => x.cosm), cnt = (L) => L.reduce((a, x) => a + (x.cnt || 0), 0);
  if (c1.length && cnt(c1)) add('run', '산재보험 업종과 인원', `화장품 제조, ${cnt(c1).toLocaleString()}명`, '제조소 주소에서 화장품 제조 업종으로 보험료를 내는 직원이 있습니다.');
  else if (S.length && cnt(S)) add('sup', '산재보험 업종과 인원', `${(S[0].sj && S[0].sj.ind) || (S[0].gy && S[0].gy.ind) || '업종 미상'}, ${cnt(S).toLocaleString()}명`, '제조소 주소에 직원은 있지만 업종이 화장품 제조가 아닙니다. 맡은 일을 확인하세요.');
  else if (M.workforce) add('na', '산재보험 업종과 인원', '제조소 주소에는 없음', '본사에서 한꺼번에 신고했거나 도급 인력으로 돌리는 경우일 수 있습니다.');
  // 식약처 보고품목 — 제조 칸에 이 업체가 적힌 것
  const rp = ((M.prod_src || {}).rpt) || [], made = rp.filter((x) => x.m).length;
  if (made) add('sup', '기능성 보고품목', `제조원으로 적힌 품목 ${made}${rp.length >= 300 ? '개 이상' : '개'}`, '보고서의 제조원 칸에 이 업체 이름이 있습니다.');
  else if (rp.length) add('na', '기능성 보고품목', `${rp.length}품목 보고, 제조원 표시는 없음`, '보고한 회사가 이 업체라는 뜻이며, 생산은 다른 곳에 맡겼을 수 있습니다.');
  // 건축물대장 용도
  const bd = ((M.bld || {}).bldgs) || [], fb = bd.filter((b) => /공장|제조/.test(`${b.purpose || ''} ${b.etc || ''}`));
  if (fb.length) add('sup', '건물 용도', `공장 ${fb.length}동`, '건축물대장에 공장으로 올라 있어 제조 설비를 둘 수 있는 건물입니다.');
  else if (bd.length) add('na', '건물 용도', bd[0].purpose || '공장 아님', '공장 용도가 아닙니다. 근린생활시설에서도 소규모 제조는 가능합니다.');
  // 생산직 채용
  const hr = Object.entries(((R.hiring || {}).byRole) || {}).reduce((a, [k, n]) => a + (/생산|제조/.test(k) ? n : 0), 0);
  if (hr) add('sup', '생산직 채용', `공고 ${hr}건`, '제조·충전·포장 인력을 뽑은 기록입니다. 근무지가 이 공장인지는 공고에서 확인하세요.');
  // 홈페이지에 적힌 설비
  const D = (R._siteDeep && R._siteDeep.data) || {}, eq = ((D.tabs && D.tabs.equipTerms) || []).filter((g) => /제조|충전|유화/.test(g.grp)).flatMap((g) => g.terms);
  if (eq.length) add('sup', '홈페이지 설비', [...new Set(eq)].slice(0, 5).join(', '), '업체가 스스로 적은 내용이라 현장에서 실물을 확인해야 합니다.');
  const n = (s) => E.filter((x) => x.st === s).length, run = n('run'), sup = n('sup'), packOnly = !mk.length && !!pk.length;
  const lv = !licOk ? ['제조업 등록 확인 필요', 'wv'] : packOnly ? ['충전·포장 위주로 보임', 'wv'] : run >= 2 || (run && sup >= 2) ? ['직접 제조 확인', ''] : run || sup >= 2 ? ['직접 제조 유력', ''] : ['가동 흔적 부족', 'wv'];
  return { list: E, na: E.filter((x) => x.st === 'na'), run, sup, no: n('no'), label: lv[0], cls: lv[1] };
}

function airSecHtml(M) {
  const A = M && M.air;
  if (!A) return '';
  const tagOf = { cur: ['t-fac', '화장품 제조소'], 'cur-closed': ['t-bad', '지금 제조소 · 폐업/휴업'], old: ['t-bad', '옛 사업장'], other: ['t-oth', '다른 업종'], etc: ['t-hq', '기타'] };
  let h = `<div class="at-sec at-air"><h4>대기 배출시설 신고 <small>행정안전부 대기오염물질 배출시설 인허가 · ${A.rows.length}건</small></h4>`;
  if (!A.rows.length) {
    return h + '<p class="xfoot">사업자번호·상호·제조소 주소로 찾은 신고가 없습니다. <b>결격이 아닙니다</b> — 소규모 시설은 신고 대상이 아닐 수 있습니다.</p></div>';
  }
  const c = A.rows.find((r) => r.atSite && !r.isClosed) || A.rows.find((r) => r.atSite);
  const chip = (k, v, sub, t) => `<div class="vch vch-${t || 'num'}"><i>${esc(k)}</i><b>${esc(v)}${sub ? `<small>${esc(sub)}</small>` : ''}</b></div>`;
  h += '<div class="vd-chips">'
    + chip('제조소 주소 신고', c ? (c.isClosed ? c.status || '폐업' : '있음 · 영업') : '없음', c ? '제조소 주소와 일치' : (A.siteKnown ? '다른 주소만 있음' : '제조소 주소 미확인'), c ? (c.isClosed ? 'bad' : 'num') : 'na')
    + (c && c.kind ? chip('배출시설 종별', c.kind, '1종(대형)~5종(소형)') : '')
    + (c && c.permit ? chip('인허가일', c.permit) : '')
    + (c && (c.days || c.hours) ? chip('가동', `연 ${c.days || '—'}일`, `하루 ${c.hours || '—'}시간`) : '')
    + (A.old ? chip('폐업한 옛 사업장', `${A.old}곳`, '', 'bad') : '')
    + '</div>';
  h += '<div class="xt-wrap"><table class="xt"><thead><tr><th>신고 사업장</th><th class="hide-m">주소</th><th>업태 · 주생산품</th><th>종별</th><th>상태</th><th class="n">가동</th><th class="hide-m">인허가</th></tr></thead><tbody>'
    + A.rows.map((r) => {
      const [cls, lab] = tagOf[r.tag] || ['', ''];
      return `<tr class="${r.atSite ? 'main' : ''}"><td>${r.atSite ? `<b>${esc(r.name)}</b>` : esc(r.name)}<br><span class="xtag ${cls}">${esc(lab)}</span>${r.atSite ? '<span class="xtag t-ok">제조소 주소 일치</span>' : ''}</td>`
        + `<td class="hide-m">${esc(r.addr)}</td><td>${esc(r.biz || '—')}${r.product ? `<small>주생산품 ${esc(r.product)}</small>` : ''}</td><td>${esc(r.kind || '—')}</td>`
        + `<td><span class="xtag ${r.isClosed ? 't-bad' : 't-ok'}">${esc(r.status || '—')}</span>${r.closed ? `<small>${esc(r.closed)}</small>` : ''}</td>`
        + `<td class="n">${r.days ? `연 ${r.days}일` : '—'}${r.hours ? `<small>하루 ${r.hours}시간</small>` : ''}</td><td class="hide-m">${esc(r.permit || '—')}</td></tr>`;
    }).join('') + '</tbody></table></div>';
  h += airInferLine(c, M);
  const ins = [];
  if (c && !c.isClosed) ins.push(['good', '지금 제조소에 대기 배출시설 신고가 있고 <b>영업 중</b>입니다 — 보일러·유화·건조 등 생산 설비가 신고된 실제 공장입니다.']);
  if (c && c.isClosed) ins.push(['warn', `지금 제조소 주소의 배출시설이 <b>${esc(c.status || '폐업')}</b> 상태입니다${c.closed ? `(${esc(c.closed)})` : ''}. 설비를 옮겼거나 가동을 멈췄을 수 있으니 확인하세요.`]);
  if (A.old) ins.push(['warn', `<b>폐업한 옛 사업장 ${A.old}곳</b>이 있습니다 — 공장을 옮긴 이력으로 보입니다. 이전 이유와 설비 이전 여부를 물어볼 만합니다.`]);
  if (ins.length) h += '<ul class="xins">' + ins.map(([k, t]) => `<li class="${k}">${t}</li>`).join('') + '</ul>';
  h += '<p class="xfoot">출처: 행정안전부 대기오염물질 배출시설 설치 사업장(지자체 인허가). 공장 신고는 사업자번호가 비었거나 지점 번호인 경우가 많아 사업자번호·상호·제조소 주소로 함께 찾습니다.</p></div>';
  return h;
}

// ── 폐수배출사업장(공장 면적 탭 · 환경) + 폐수량 → 제조량 환산 ──
// 공개 표준데이터에는 배출량·종별이 없다. 허가증·현장 확인으로 얻은 하루 배출량(또는 종별)을 넣으면
// 「폐수 10톤 → 제조 약 2톤」(1/5) 기준으로 하루·한 달 제조량을 가늠한다. 입력은 업체별로 이 브라우저에 남는다.
const WW_RATIO = 0.2;
// 물환경보전법 시행령 별표13 — 1일 폐수배출량 기준 사업장 종별(㎥/일)
const WW_KIND = { 1: [2000, null], 2: [700, 2000], 3: [200, 700], 4: [50, 200], 5: [0, 50] };
const WW_KEY = 'vs_ww';
const wwGet = (nm) => { try { return (JSON.parse(localStorage.getItem(WW_KEY) || '{}'))[nm] || null; } catch { return null; } };
const wwSet = (nm, v) => { try { const o = JSON.parse(localStorage.getItem(WW_KEY) || '{}'); if (v) o[nm] = v; else delete o[nm]; localStorage.setItem(WW_KEY, JSON.stringify(o)); } catch { /* 저장 못 해도 계산은 된다 */ } };
function wwCalcHtml(v, M) {
  if (!v || (!(v.m3 > 0) && !v.kind)) return '<p class="ww-out ww-empty">하루 폐수 배출량(㎥ = 톤)을 넣거나 종별을 고르면 제조량을 환산합니다.</p>';
  const A = M && M.air;
  const c = A && A.rows ? (A.rows.find((r) => r.atSite && !r.isClosed) || A.rows.find((r) => r.atSite)) : null;
  const days = c && c.days ? c.days : 264;                     // 대기 신고 가동일수, 없으면 월 22일 × 12
  const lo = v.m3 > 0 ? v.m3 : WW_KIND[v.kind][0], hi = v.m3 > 0 ? v.m3 : WW_KIND[v.kind][1];
  const t = (x) => (x >= 100 ? Math.round(x).toLocaleString() : x >= 10 ? x.toFixed(0) : x.toFixed(1).replace(/\.0$/, ''));
  const rng = (a, b, u) => (b == null ? `${t(a)}${u} 이상` : a === b ? `${t(a)}${u}` : `${t(a)}~${t(b)}${u}`);
  const dLo = lo * WW_RATIO, dHi = hi == null ? null : hi * WW_RATIO;
  const mLo = dLo * days / 12, mHi = dHi == null ? null : dHi * days / 12;
  const pcs = (ton) => Math.round(ton * 10000);              // 100g(≈100mL) 기준 1톤 = 1만 개
  const B = M && M.bld;
  const perRaw = B && B.tot && dLo ? ((dHi != null ? (dLo + dHi) / 2 : dLo) * 1000) / (B.tot / 3.305785) : null;   // 연면적 평당 하루 kg
  const per = perRaw == null ? null : perRaw >= 10 ? Math.round(perRaw).toLocaleString() : perRaw.toFixed(perRaw >= 1 ? 1 : 2);
  return `<div class="ww-out"><div class="vd-chips">`
    + `<div class="vch vch-num"><i>하루 제조 추정</i><b>${rng(dLo, dHi, '톤')}<small>폐수 ${rng(lo, hi, '㎥')} × 1/5</small></b></div>`
    + `<div class="vch vch-num"><i>한 달 제조 추정</i><b>${rng(mLo, mHi, '톤')}<small>연 ${days}일 가동${c && c.days ? '(대기 신고)' : '(월 22일 가정)'}</small></b></div>`
    + `<div class="vch vch-num"><i>개수 환산</i><b>${mHi == null ? `월 ${pcs(mLo).toLocaleString()}개 이상` : `월 ${pcs(mLo).toLocaleString()}${mHi !== mLo ? `~${pcs(mHi).toLocaleString()}` : ''}개`}<small>100g(100mL) 제품 기준</small></b></div>`
    + (per != null ? `<div class="vch vch-num"><i>공장 규모 대비</i><b>평당 하루 ${per}kg<small>연면적 약 ${Math.round(B.tot / 3.305785).toLocaleString()}평</small></b></div>` : '')
    + `</div><p class="xfoot">환산 기준: 폐수 10톤 → 제조 약 2톤(1/5). 세척수 비중·CIP 설비·제형(워터리스·파우더)에 따라 크게 달라지는 <b>가늠치</b>입니다. ${v.m3 > 0 ? '' : `${v.kind}종은 법정 구간(${rng(lo, hi, '㎥/일')})으로 계산했습니다.`}</p></div>`;
}
function waterSecHtml(M) {
  const W = WATER_ON && M && M.water;
  if (!W) return '';
  const nm = M.vendor_name || '';
  const v = wwGet(nm);
  const c = W.rows.find((r) => r.atSite);
  const chip = (k, val, sub, t) => `<div class="vch vch-${t || 'num'}"><i>${esc(k)}</i><b>${esc(val)}${sub ? `<small>${esc(sub)}</small>` : ''}</b></div>`;
  let h = `<div class="at-water"><h4 class="at-sub">폐수 배출시설</h4><div class="vd-chips">`
    + chip('제조소 주소 등재', c ? '있음' : W.covered ? '없음' : '지역 자료 없음', c ? '제조소 주소와 일치' : W.covered ? '자료를 낸 지역' : `자료 제공 시군구 ${W.instN}곳 밖`, c ? 'num' : 'na')
    + (c ? chip('업종 구분', c.kind || '—', c.ymd ? `기준일 ${c.ymd}` : '') : '')
    + '</div>';
  if (W.rows.length) {
    h += '<div class="xt-wrap"><table class="xt"><thead><tr><th>사업장</th><th class="hide-m">주소</th><th>업종 구분</th><th class="hide-m">관할</th><th class="hide-m">기준일</th></tr></thead><tbody>'
      + W.rows.map((r) => `<tr class="${r.atSite ? 'main' : ''}"><td>${r.atSite ? `<b>${esc(r.name)}</b>` : esc(r.name)}<br>${r.atSite ? '<span class="xtag t-ok">제조소 주소 일치</span>' : '<span class="xtag t-oth">같은 상호 · 다른 주소</span>'}</td>`
        + `<td class="hide-m">${esc(r.addr)}</td><td>${esc(r.kind || '—')}</td><td class="hide-m">${esc(r.inst || '')}</td><td class="hide-m">${esc(r.ymd || '—')}</td></tr>`).join('')
      + '</tbody></table></div>';
  }
  const ins = [];
  if (c && /화장품/.test(c.kind)) ins.push(['good', '제조소 주소가 <b>「화장품 제조시설」</b> 업종의 폐수배출사업장입니다 — 원료를 섞고 설비를 세척하는 <b>자체 생산 공정</b>이 있다는 직접 근거입니다.']);
  else if (c) ins.push(['good', `제조소 주소에 폐수배출사업장(${esc(c.kind || '업종 미상')})이 있습니다 — 물을 쓰는 공정이 있다는 근거입니다. 업종이 화장품이 아니면 같은 건물의 다른 업체일 수 있어 확인하세요.`]);
  else if (W.covered) ins.push(['warn', '자료를 낸 지역인데 제조소 주소로 등재가 없습니다 — 폐수 전량 위탁 처리·소량 면제일 수도, 생산을 다른 곳에 맡기는 구조일 수도 있습니다.']);
  else ins.push(['info', `이 제조소 지역은 지자체가 표준데이터를 내지 않아 확인할 수 없습니다(전국 ${W.instN}개 시군구만 제공). 현장에서 <b>폐수배출시설 설치 허가·신고증</b>을 보면 종별과 하루 배출량이 적혀 있습니다.`]);
  h += '<ul class="xins">' + ins.map(([k, t]) => `<li class="${k}">${t}</li>`).join('') + '</ul>';
  // 폐수량 → 제조량 환산
  h += `<div class="ww-calc" data-ww-nm="${esc(nm)}"><h4 class="at-sub">폐수량으로 제조량 가늠 <small>폐수 10톤 → 제조 약 2톤</small></h4>`
    + `<div class="ww-in"><label>하루 폐수 배출량 <input type="number" min="0" step="0.1" inputmode="decimal" data-ww-in value="${v && v.m3 > 0 ? v.m3 : ''}" placeholder="예: 10"> ㎥(톤)/일</label>`
    + `<span class="ww-or">또는 종별</span><span class="ww-kinds" role="group" aria-label="폐수배출시설 종별">${[1, 2, 3, 4, 5].map((k) => `<button type="button" class="nb-btn sm${v && !(v.m3 > 0) && v.kind === k ? ' dark' : ''}" data-ww-kind="${k}" title="${WW_KIND[k][1] == null ? `${WW_KIND[k][0]}㎥/일 이상` : `${WW_KIND[k][0]}~${WW_KIND[k][1]}㎥/일`}">${k}종</button>`).join('')}</span>`
    + `<button type="button" class="nb-btn sm" data-ww-clear${v ? '' : ' hidden'}>지우기</button></div>`
    + `<div data-ww-out>${wwCalcHtml(v, M)}</div></div>`;
  return h + '</div>';
}

// 재무 지표 정의 (금액 4종 + 비율 2종), 색상 구분
const FIN_SERIES = [
  { name: '매출액', unit: '억', grp: 'amt', color: '#3b82f6', g: (d) => d.revenue },
  { name: '영업이익', unit: '억', grp: 'amt', color: '#ef4444', g: (d) => d.operatingProfit },
  { name: '총자산', unit: '억', grp: 'amt', color: '#10b981', g: (d) => d.assets },
  { name: '총부채', unit: '억', grp: 'amt', color: '#f59e0b', invert: true, g: (d) => d.debt },
  // 비율은 분자·분모가 둘 다 있을 때만 낸다. null 은 산술에서 0 으로 취급되기 때문에,
  // 영업이익이 비어 있는 해가 '영업이익률 0%'로 찍혔다 — 이익이 0이라는 뜻이 되어 버린다.
  // 자료가 없는 것과 값이 0인 것은 전혀 다른 말이라, 없으면 빈칸으로 둔다.
  { name: '영업이익률', unit: '%', grp: 'rat', color: '#a855f7',
    g: (d) => (d.revenue && d.operatingProfit != null ? +(d.operatingProfit / d.revenue * 100).toFixed(1) : null) },
  { name: '부채비율', unit: '%', grp: 'rat', color: '#94a3b8', invert: true, guides: [[200, '주의', 'warn'], [400, '위험', 'bad']],
    g: (d) => {
      if (d.assets == null || d.debt == null) return null;
      const eq = d.assets - d.debt;
      return eq > 0 ? +(d.debt / eq * 100).toFixed(0) : null;
    } },
];

// 지표별 스파크 카드 — 각자 자기 스케일이라 수치 크기가 달라도 추이가 전부 보인다
function sparkCard(se, years) {
  const vals = se.vals;
  const idxs = vals.map((v, i) => (v != null ? i : null)).filter((i) => i != null);
  if (!idxs.length) {
    return `<div class="spark" style="border-top-color:${se.color}"><div class="sphead">${esc(se.name)} <span class="u">(${se.unit})</span></div><div class="spmiss">데이터 없음</div></div>`;
  }
  const first = vals[idxs[0]], last = vals[idxs[idxs.length - 1]];
  // 증감 배지: 금액은 %(첫해 대비), 비율(%)은 %p 차이.
  // 관측치가 한 해뿐이면 견줄 대상이 없다. 그때도 first === last 라 '0%p'가 찍혀
  // 변화가 없었다는 뜻으로 읽혔다 — 비교를 못 한 것과 변화가 없는 것은 다르다.
  let chg = '—', dir = 0;
  if (idxs.length < 2) chg = '1개년';
  else if (se.unit === '%') { const d = +(last - first).toFixed(1); chg = `${d > 0 ? '+' : ''}${d}%p`; dir = Math.sign(d); }
  else if (first) { const p = Math.round(((last - first) / Math.abs(first)) * 100); chg = `${p > 0 ? '+' : ''}${p}%`; dir = Math.sign(p); }
  const bad = se.invert ? dir > 0 : dir < 0;   // 부채류는 증가가 경고
  const good = se.invert ? dir < 0 : dir > 0;

  // 표시 포맷: %는 그대로, 억은 1만억 이상이면 '조' 단위로
  const fmt = (n) => se.unit === '%' ? `${n}%`
    : Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, '')}조`
    : `${n}억`;
  const lbl = (n) => se.unit === '%' ? `${n}` : (Math.abs(n) >= 10000 ? `${(n / 10000).toFixed(1).replace(/\.0$/, '')}조` : `${n}`);

  const W = 250, H = 100, px = 12, pt = 18, pb = 18;
  const nums = vals.filter((v) => v != null);
  // 기준선(부채비율 200·400%)은 값이 못 미쳐도 그린다 — '선을 넘었는지'가 이 그래프의 요점이다.
  // 다만 최댓값보다 한참 위의 선까지 넣으면 추세가 바닥에 깔리므로 1.6배 안쪽만 넣는다.
  const guides = (se.guides || []).filter(([gv]) => gv <= Math.max(...nums) * 1.6 || gv === (se.guides[0] || [])[0]);
  const maxV = Math.max(...nums, 0, ...guides.map(([gv]) => gv * 1.06)), minV = Math.min(...nums, 0), span = (maxV - minV) || 1;
  const x = (i) => px + (W - 2 * px) * (vals.length > 1 ? i / (vals.length - 1) : 0.5);
  const y = (v) => pt + (H - pt - pb) * (1 - (v - minV) / span);
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="spsvg">`;
  if (minV < 0 && maxV > 0) svg += `<line x1="${px}" y1="${y(0).toFixed(1)}" x2="${W - px}" y2="${y(0).toFixed(1)}" class="mini-base"/>`;
  guides.forEach(([gv, gl, gc]) => {
    const gy = y(gv).toFixed(1);
    svg += `<line x1="${px}" y1="${gy}" x2="${W - px}" y2="${gy}" class="sp-guide ${gc}"/>`
      + `<text x="${px + 2}" y="${(Number(gy) - 3).toFixed(1)}" text-anchor="start" class="sp-gl ${gc}">${gl} ${gv}%</text>`;
  });
  const pts = vals.map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(' ');
  svg += `<polyline points="${pts}" fill="none" stroke="${se.color}" stroke-width="2" class="sp-line" pathLength="100"/>`;
  vals.forEach((v, i) => {
    const xi = x(i).toFixed(1);
    if (v != null) {
      const yi = y(v);
      const over = guides.length && v > guides[guides.length - 1][0] ? 'bad' : guides.length && v > guides[0][0] ? 'warn' : '';
      svg += `<circle cx="${xi}" cy="${yi.toFixed(1)}" r="${over ? 3.6 : 2.8}" fill="${se.color}"${over ? ` class="sp-over ${over}"` : ''}/>`;
      svg += `<text x="${xi}" y="${(yi - 5).toFixed(1)}" class="spptv" text-anchor="middle" fill="${se.color}">${lbl(v)}</text>`;
    }
    svg += `<text x="${xi}" y="${H - 5}" class="spptx" text-anchor="middle">${String(years[i]).slice(2)}</text>`;
  });
  svg += `</svg>`;

  return `<div class="spark" style="border-top-color:${se.color}">
    <div class="sphead">${esc(se.name)} <span class="u">(${se.unit})</span></div>
    <div class="spval">${fmt(last)}<span class="spchg ${bad ? 'bad' : good ? 'good' : ''}">${chg}</span></div>
    ${svg}
  </div>`;
}

// 재무 블록(전폭) = 지표별 스파크 카드 6개(각자 스케일) + 자본금 행
function finAltHtml(report) {
  const M = report.meta || {}, MP = M.manpower || {}, W = M.workforce;
  const cap = report.capacity || [];
  const v = (k) => { const x = cap.find((y) => y.key === k); return x && x.value != null ? String(x.value) : null; };
  const tr = MP.trend || [];
  const npsTrend = tr.length >= 2 ? `${tr[0].cnt}→${tr[tr.length - 1].cnt}명(${tr[0].ym.slice(2, 4)}.${tr[0].ym.slice(4)}~${tr[tr.length - 1].ym.slice(2, 4)}.${tr[tr.length - 1].ym.slice(4)})` : (MP.nps != null ? `${MP.nps}명` : null);
  const hires = report.hiring && report.hiring.posts ? report.hiring.posts.length : 0;
  const bits = [
    npsTrend ? `국민연금 ${npsTrend}` : '',
    W && W.total != null ? `고용·산재 상시 ${W.total}명` : '',
    v('기능성 보고품목 수') ? `기능성 보고 ${v('기능성 보고품목 수')}건` : '',
    hires ? `채용공고 ${hires}건` : '',
  ].filter(Boolean);
  if (!bits.length) return '';
  return `<b>대신 볼 활동 지표</b> ${bits.map(esc).join(' · ')} <small>— 인원 추이가 꺾이지 않았는지, 최근에도 신고·채용이 있는지로 영업 상태를 가늠하세요. 거래 규모가 크면 신용조회를 권합니다.</small>`;
}

// ── 조회 기록(업체별 핵심값 스냅샷) ── 재조회 때 바뀐 점과 여러 업체 비교에 쓴다. 이 브라우저에만 남는다.
const SNAP_KEY = 'vs_snaps';
const SNAP_FIELDS = ['대표자', '사업자 상태', '본점주소', '제조업 등록', '공장/제조소 소재지', 'CGMP 적합업소', '제조소 추정 근무 인원', '공장 건축면적 (건평)', '기능성 보고품목 수', '매출액', '영업이익'];
const snapKeyOf = (report) => { const bz = ((report.basic || []).find((x) => x.key === '사업자등록번호') || {}).value; return bz ? `b${String(bz).replace(/\D/g, '')}` : `n${svKey(report.meta.vendor_name || '')}`; };
function snapOf(report) {
  const all = [...(report.basic || []), ...(report.capacity || []), ...(report.finance || [])];
  const vals = {};
  SNAP_FIELDS.forEach((k) => { const x = all.find((y) => y.key === k); vals[k] = x && x.value != null ? String(x.value) : null; });
  const M = report.meta || {};
  // 방문 준비 % — 필수 확인 항목 중 체크한 비율(비교 카드의 원형 진행률)
  let prep = null;
  try { const hi = buildVisitChecklist(report).filter((i) => i.pri === 'high'); const ck = getCheckedSet(M.vendor_id); prep = hi.length ? Math.round((hi.filter((i) => ck.has(checkKeyOf(i))).length / hi.length) * 100) : 100; } catch { /* 계산 못 하면 표시 안 함 */ }
  return { at: M.query_at, name: M.vendor_name, vals, nps: M.manpower ? M.manpower.nps : null, grade: M.overall_grade || null, prep,
    risks: (report.risk_flags || []).map((r) => r.type), recalls: (report.recalls || []).length };
}
function snapLoad() { try { return JSON.parse(_ls(SNAP_KEY) || '{}') || {}; } catch { return {}; } }
function snapSave(report) {
  if (!report.meta || !report.meta.live || report._savedAt || !report.meta.query_at) return;
  const st = snapLoad(), key = snapKeyOf(report), cur = snapOf(report);
  const list = (st[key] || []).filter((x) => x.at !== cur.at);
  list.unshift(cur); list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  st[key] = list.slice(0, 5);
  // 업체 수가 너무 많아지면 오래 안 본 업체부터 지운다
  const ks = Object.keys(st).sort((a, b) => String(st[b][0].at).localeCompare(String(st[a][0].at)));
  ks.slice(80).forEach((k) => delete st[k]);
  try { _sls(SNAP_KEY, JSON.stringify(st)); } catch { /* 용량 초과 — 기록 없이 동작 */ }
}
// 같은 업체의 직전 조회(1시간 이상 이전)와 비교한다
function snapDiff(report) {
  const list = snapLoad()[snapKeyOf(report)] || [];
  const at = Date.parse(report.meta.query_at);
  const prev = list.find((x) => Date.parse(x.at) < at - 36e5);
  if (!prev) return null;
  const cur = snapOf(report);
  const nz = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const rows = SNAP_FIELDS.filter((k) => nz(prev.vals[k]) !== nz(cur.vals[k]) && (prev.vals[k] || cur.vals[k]))
    .map((k) => ({ key: k, before: prev.vals[k] || '—', after: cur.vals[k] || '—' }));
  if (prev.nps != null && cur.nps != null && prev.nps !== cur.nps) rows.push({ key: '국민연금 가입자', before: `${prev.nps}명`, after: `${cur.nps}명` });
  if (prev.recalls !== cur.recalls) rows.push({ key: '회수·판매중지', before: `${prev.recalls}건`, after: `${cur.recalls}건` });
  const added = cur.risks.filter((x) => !prev.risks.includes(x)), gone = prev.risks.filter((x) => !cur.risks.includes(x));
  return { prevAt: prev.at, rows, added, gone };
}
function diffBlockHtml(D) {
  const when = new Date(D.prevAt).toLocaleDateString('ko-KR');
  if (!D.rows.length && !D.added.length && !D.gone.length) return `<p class="pd-none">지난 조회(${esc(when)})와 비교해 바뀐 핵심 항목이 없습니다.</p>`;
  return `<h4>지난 조회(${esc(when)}) 대비 변화 <small>${D.rows.length + D.added.length + D.gone.length}건</small></h4>`
    + (D.added.length ? `<p class="pd-risk add">새 리스크 · ${D.added.map(esc).join(' · ')}</p>` : '')
    + (D.gone.length ? `<p class="pd-risk gone">사라진 리스크 · ${D.gone.map(esc).join(' · ')}</p>` : '')
    + (D.rows.length ? `<div class="pd-rows">${D.rows.map((r) => `<div class="pd-row"><span class="k">${esc(r.key)}</span><span class="b">${esc(r.before)}</span><span class="ar">→</span><b>${esc(r.after)}</b></div>`).join('')}</div>` : '');
}

// ── 판정 근거 카드 ── 같은 자리에서 「근거 · 출처 · 원문」만 갈아 끼운다(세그먼트).
// 블록을 늘어놓으면 스크롤이 길어진다. 목록 한 줄 = 항목 하나, 상태는 배지, 출처는 i를 눌러 팝오버로.
const EV_KEYS = ['제조업 등록', '사업자 상태', '대표자', '제조소 추정 근무 인원', '공장 건축면적 (건평)', 'CGMP 적합업소', '매출액', '사업자등록 시점'];
function evBadge(f) {
  if (!f || f.data_gap || f.value == null) return '<span class="ev-b chk">확인 필요</span>';
  if (isWebSource(f)) return '<span class="ev-b web">웹 보강</span>';
  return f.grade === 'C' ? '<span class="ev-b web">추정</span>' : '<span class="ev-b of">공식</span>';
}
function evidenceCard(report) {
  const all = [...(report.basic || []), ...(report.capacity || []), ...(report.finance || [])];
  const box = el('div', 'evc');
  const views = {
    why: () => {
      const items = ((report.cross_diag || {}).items || []).filter((c) => c.status !== 'na');
      const rf = (report.risk_flags || []).filter((r) => r.web);
      const rows = [...items.map((c) => [c.label, c.detail, c.status === 'match' ? '<span class="ev-b of">일치</span>' : '<span class="ev-b chk">확인</span>', null]),
        ...rf.map((r) => [r.type.replace(/^웹 위험 신호 · /, '웹 위험 · '), r.detail, '<span class="ev-b risk">웹 위험</span>', r.link || null])];
      if (!rows.length) return '<p class="evc-empty">대조할 근거가 아직 없습니다.</p>';
      return rows.map((r, i) => `<div class="evc-row" style="--i:${i}"><span class="k">${esc(r[0])}</span><span class="v">${esc(String(r[1] || '').replace(/ 근거: https?:\/\/\S+/, '').slice(0, 140))}</span><span class="b">${r[2]}</span></div>`).join('');
    },
    src: () => EV_KEYS.map((k) => all.find((f) => f.key === k)).filter(Boolean).map((f, i) => {
      const url = (String(f.note || '').match(/https?:\/\/[^\s)\]」]+/) || [])[0];
      const note = noteLines(f.note).map((x) => x.replace(/https?:\/\/\S+/g, '').trim()).filter(Boolean)[0] || '';
      return `<div class="evc-row" style="--i:${i}"><span class="k">${esc(f.key)}</span><span class="v">${f.value == null ? '<span class="evc-gap">확인 안 됨</span>' : esc(String(f.value))}</span>`
        + `<span class="b">${evBadge(f)}<span class="evc-info"><button type="button" aria-expanded="false" aria-label="${esc(f.key)} 출처">i</button>`
        + `<span class="evc-pop" hidden><b>${esc(f.source || '출처 없음')}</b>${f.as_of ? `기준 ${esc(f.as_of)}` : ''}${note ? `<br>${esc(note.slice(0, 120))}` : ''}${url ? `<br><a href="${esc(url)}" target="_blank" rel="noopener">원문 열기 →</a>` : ''}</span></span></span></div>`;
    }).join(''),
    raw: () => {
      const L = evidenceLinks(report);
      if (!L.length) return '<p class="evc-empty">원문 링크가 없습니다 — 공공 API 값만으로 확인한 리포트입니다.</p>';
      return L.slice(0, 8).map((l, i) => `<div class="evc-row" style="--i:${i}"><span class="k">${esc(l.kind)}</span><a class="v" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title || l.url)}</a><span class="b"><small>${esc((() => { try { return new URL(l.url).hostname.replace(/^www\./, ''); } catch { return ''; } })())}</small></span></div>`).join('')
        + (L.length > 8 ? `<p class="evc-more">나머지 ${L.length - 8}건은 아래 「근거 링크 모음」에 있습니다.</p>` : '');
    },
  };
  box.innerHTML = '<div class="evc-h"><b>판정 근거</b><div class="seg" role="group" aria-label="보기 전환"><span class="seg-k" aria-hidden="true"></span>'
    + '<button type="button" aria-pressed="true" data-v="why">근거</button><button type="button" aria-pressed="false" data-v="src">출처</button><button type="button" aria-pressed="false" data-v="raw">원문</button></div></div>'
    + '<div class="evc-body"></div>'
    + '<div class="evc-foot"><button type="button" class="lnk" data-evc-all>상세 자료 전체 보기 ↓</button><button type="button" class="evc-btn" data-evc-csv>엑셀로 받기</button></div>';
  const body = box.querySelector('.evc-body'), seg = box.querySelector('.seg'), knob = seg.querySelector('.seg-k');
  const bs = [...seg.querySelectorAll('button')];
  const place = () => { const on = bs.find((b) => b.getAttribute('aria-pressed') === 'true'); if (!on || !on.offsetWidth) return; inkTo(knob, on); };
  const show = (v) => { body.innerHTML = `<div class="evc-list">${views[v]()}</div>`; };
  bs.forEach((b) => b.addEventListener('click', () => { bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); place(); show(b.dataset.v); }));
  if (window.ResizeObserver) new ResizeObserver(place).observe(seg);
  requestAnimationFrame(place);
  body.addEventListener('click', (e) => {
    const b = e.target.closest('.evc-info > button'); if (!b) return;
    const pop = b.nextElementSibling, open = pop.hidden;
    box.querySelectorAll('.evc-pop').forEach((p) => { p.hidden = true; p.previousElementSibling.setAttribute('aria-expanded', 'false'); });
    pop.hidden = !open; b.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) box.querySelectorAll('.evc-pop').forEach((p) => { p.hidden = true; }); });
  box.querySelector('[data-evc-csv]').addEventListener('click', (e) => { downloadCSV(report); const b = e.currentTarget, o = b.textContent; b.textContent = '받았습니다'; b.classList.add('is-done'); setTimeout(() => { b.textContent = o; b.classList.remove('is-done'); }, 1600); });
  box.querySelector('[data-evc-all]').addEventListener('click', () => { const t = document.querySelector('.rfold-bar'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  show('why');
  return box;
}

// ── 현장 모드 ── 방문 당일 휴대폰용. 리포트 전체 대신 '무엇을 확인할지'만, 엄지로 다루기 쉽게.
// 확인 표시는 리포트의 「방문 전 확인필요」 체크와 같은 저장소를 쓴다(어느 쪽에서 눌러도 같이 바뀐다).
const FM_ICON = {
  chk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>',
  sum: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9"/></svg>',
  area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11z"/><path d="M9 20v-6h6v6"/></svg>',
  near: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/></svg>',
};
function openFieldMode(report) {
  const m = report.meta || {}, vid = m.vendor_id || null;
  const items = [...buildVisitChecklist(report), ...getCustomChecks(vid).map((c) => ({ ...c, uid: c.id, mine: true }))];
  const PR = { high: 0, mid: 1, low: 2 };
  items.sort((a, b) => (PR[a.pri] ?? 3) - (PR[b.pri] ?? 3));
  const Q = qualityGrade(report), V = VERDICT[Q.grade] || VERDICT.D;
  const all = [...(report.basic || []), ...(report.capacity || [])];
  const visit = m.visit_addr || ((all.find((f) => f.key === '공장/제조소 소재지') || {}).value) || '';
  let tab = 'chk', scope = 'high', cur = null;
  const ov = el('div', 'fm');
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '현장 모드');
  const isDone = (it) => getCheckedSet(vid).has(checkKeyOf(it));
  const left = () => items.filter((i) => i.pri === 'high' && !isDone(i)).length;
  const bodyHtml = () => {
    if (tab === 'sum') {
      return '<div class="fm-lst">' + EV_KEYS.map((k) => all.find((f) => f.key === k) || (report.finance || []).find((f) => f.key === k)).filter(Boolean)
        .map((f) => `<div class="fm-kv"><span>${esc(f.key)}</span><b>${f.value == null ? '확인 안 됨' : esc(String(f.value))}</b>${evBadge(f)}</div>`).join('') + '</div>';
    }
    const shown = items.filter((i) => scope === 'all' || i.pri === 'high' || i.mine);
    return `<div class="fm-verd v-${esc(V.tone)}"><span class="g">${Q.grade === 'D' ? '불가' : esc(Q.grade)}</span><div><b>${esc(V.label)}</b><span>필수 남은 일 <b class="num" data-fm-left>${left()}</b>건</span></div></div>`
      + `<div class="fm-scope seg" role="group" aria-label="보기"><span class="seg-k" aria-hidden="true"></span><button type="button" aria-pressed="${scope === 'high'}" data-sc="high">필수</button><button type="button" aria-pressed="${scope === 'all'}" data-sc="all">전체 ${items.length}</button></div>`
      + (shown.length ? `<div class="fm-lst">${shown.map((it) => { const i = items.indexOf(it);
        return `<button type="button" class="fm-li${isDone(it) ? ' done' : ''}" data-i="${i}"><span class="st" aria-hidden="true"></span><span class="t">${esc(String(it.text || '').slice(0, 64))}${String(it.text || '').length > 64 ? '…' : ''}<small>${esc(it.cat || '')} · ${esc(PRI_LABEL[it.pri] || '')}</small></span><span class="chev" aria-hidden="true">›</span></button>`; }).join('')}</div>`
        : '<p class="fm-empty">확인할 항목이 없습니다.</p>');
  };
  ov.innerHTML = `<div class="fm-ph">`
    + `<div class="fm-bar"><button type="button" class="fm-back" aria-label="현장 모드 닫기">‹</button><div><b>${esc(m.vendor_name || '')}</b><small>${esc(String(visit).slice(0, 40))}</small></div></div>`
    + `<div class="fm-body"></div>`
    + `<nav class="fm-tabs" aria-label="영역"><span class="fm-pill" aria-hidden="true"></span>`
    + `<button type="button" data-t="chk" aria-current="page" aria-label="확인">${FM_ICON.chk}<span class="lb">확인</span><span class="fm-bdg" hidden></span></button>`
    + `<button type="button" data-t="sum" aria-label="요약">${FM_ICON.sum}<span class="lb">요약</span></button>`
    + `<button type="button" data-t="area" aria-label="면적">${FM_ICON.area}<span class="lb">면적</span></button>`
    + `<button type="button" data-t="nearby" aria-label="주변">${FM_ICON.near}<span class="lb">주변</span></button></nav>`
    + `<div class="fm-scrim"></div>`
    + `<div class="fm-sheet" role="dialog" aria-modal="true" aria-labelledby="fmT"><span class="grab" aria-hidden="true"></span><h4 id="fmT"></h4><p class="fm-tx"></p><p class="fm-why"></p>`
    + `<div class="fm-tog"><span>확인함</span><button type="button" class="tog" role="switch" aria-checked="false" aria-label="확인함"></button></div></div>`
    + `<div class="fm-toast" role="status"></div></div>`;
  const body = ov.querySelector('.fm-body'), sheet = ov.querySelector('.fm-sheet'), scrim = ov.querySelector('.fm-scrim'), tog = ov.querySelector('.tog'), toast = ov.querySelector('.fm-toast');
  const segPlace = () => { const sg = body.querySelector('.seg'); if (!sg) return; const on = sg.querySelector('[aria-pressed="true"]'), k = sg.querySelector('.seg-k'); if (on && on.offsetWidth) { inkTo(k, on); } };
  // 하단 탭 바 — 눌린 탭만 알약이 되고 이름이 펼쳐진다(Expanding Label). 확인 탭에는 남은 필수가 있으면 점
  const tabsEl = ov.querySelector('.fm-tabs');
  const pillPlace = () => { const on = tabsEl.querySelector('[aria-current="page"]'), p = tabsEl.querySelector('.fm-pill'); if (on && on.offsetWidth) { p.style.width = `${on.offsetWidth}px`; p.style.transform = `translateX(${on.offsetLeft - 6}px)`; } };
  if (window.ResizeObserver) new ResizeObserver(pillPlace).observe(tabsEl);
  const paint = () => { body.innerHTML = bodyHtml(); requestAnimationFrame(segPlace); tabsEl.querySelector('.fm-bdg').hidden = !left(); requestAnimationFrame(pillPlace); };
  const closeSheet = () => { sheet.classList.remove('on'); scrim.classList.remove('on'); };
  let tt;
  const say = (t) => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1600); };
  const close = () => { ov.classList.remove('on'); document.body.style.overflow = ''; setTimeout(() => ov.remove(), 260); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key !== 'Escape') return; if (sheet.classList.contains('on')) closeSheet(); else close(); };
  document.addEventListener('keydown', onKey);
  ov.querySelector('.fm-back').addEventListener('click', close);
  scrim.addEventListener('click', closeSheet);
  ov.querySelector('.fm-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    if (b.dataset.t === 'area' || b.dataset.t === 'nearby') { close(); const t = document.getElementById(`rtab-${b.dataset.t}`); if (t) t.click(); return; }
    tab = b.dataset.t; ov.querySelectorAll('.fm-tabs button').forEach((x) => (x === b ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'))); paint();
  });
  body.addEventListener('click', (e) => {
    const sc = e.target.closest('[data-sc]'); if (sc) { scope = sc.dataset.sc; paint(); return; }
    const li = e.target.closest('.fm-li'); if (!li) return;
    cur = items[Number(li.dataset.i)];
    ov.querySelector('#fmT').textContent = `${cur.cat || '확인'} · ${PRI_LABEL[cur.pri] || ''}`;
    ov.querySelector('.fm-tx').textContent = cur.text || '';
    ov.querySelector('.fm-why').textContent = [cur.why, cur.ins].filter(Boolean).join(' / ');
    tog.setAttribute('aria-checked', String(isDone(cur)));
    sheet.classList.add('on'); scrim.classList.add('on'); tog.focus({ preventScroll: true });
  });
  tog.addEventListener('click', () => {
    if (!cur) return;
    const on = tog.getAttribute('aria-checked') !== 'true', k = checkKeyOf(cur);
    tog.setAttribute('aria-checked', String(on));
    // 리포트 표의 체크박스가 있으면 그쪽을 바꿔 진행률·링까지 같이 움직이게 한다
    const main = document.querySelector(`.vc-tbl .vr[data-key="${CSS.escape(k)}"] .vr-ck`);
    if (main) { main.checked = on; main.dispatchEvent(new Event('change')); } else toggleChecked(vid, k, on);
    setTimeout(() => { closeSheet(); paint(); }, on ? 360 : 0);
    const l = left();
    say(on ? (l ? `확인으로 표시했어요 · 필수 ${l}건 남음` : '필수 확인을 모두 마쳤어요') : '확인 표시를 지웠어요');
  });
  paint();
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => ov.classList.add('on'));
  ov.querySelector('.fm-back').focus({ preventScroll: true });
}

// ── 근거 링크 모음 ── 감사·보고용. 리포트 곳곳(웹 언급·뉴스·설명 속 '근거:' 주소)에 흩어진 원문 주소를 한곳에.
function evidenceLinks(report) {
  const out = [], seen = new Set();
  const add = (kind, title, url) => { const u = String(url || '').trim(); if (!/^https?:\/\//.test(u) || seen.has(u)) return; seen.add(u); out.push({ kind, title: String(title || '').replace(/<\/?b>/g, '').slice(0, 90), url: u }); };
  (report.web_risk || []).forEach((w) => add('위험 신호', w.title, w.link));
  (report.oem_trace || []).forEach((t) => add('웹 언급', t.title, t.link));
  (report.news || []).forEach((n) => add('뉴스', n.title, n.originallink || n.link));
  ((report.meta || {}).cgmp_news || []).filter((n) => n.site !== 'abroad').forEach((n) => add(n.site && n.site !== '국내' ? `CGMP 기사 · ${n.site}` : 'CGMP 기사', n.title, n.link));
  const hp = report._homepage && report._homepage.proposed; if (hp) add('홈페이지', hp.title || hp.host, hp.origLink || hp.url);
  [...(report.basic || []), ...(report.capacity || []), ...(report.finance || [])].forEach((f) => {
    (String(f.note || '').match(/https?:\/\/[^\s)\]」]+/g) || []).forEach((u) => add(f.key, f.source, u.replace(/[.,]$/, '')));
  });
  return out;
}

// ── 엑셀(CSV) 내보내기 ── 사내 보고는 결국 엑셀이다. 한글이 깨지지 않게 BOM을 붙인다.
const csvCell = (v) => { const t = String(v == null ? '' : v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
function csvDownload(rows, filename) {
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function downloadCSV(report) {
  const m = report.meta || {};
  const rows = [['구분', '항목', '값', '신뢰도', '출처', '기준일', '설명']];
  const G = { A: '공식', B: '공공DB 간접', C: '추정·웹', D: '공백' };
  const sec = (name, list) => (list || []).forEach((f) => rows.push([name, f.key, f.value == null ? '' : f.value, `${G[f.grade] || f.grade || ''}${isWebSource(f) ? ' (웹 보강)' : ''}`, f.source || '', f.as_of || '', f.note || '']));
  sec('기업 기본정보', report.basic); sec('생산역량', report.capacity); sec('재무', report.finance);
  (report.finance_history || []).forEach((d) => rows.push(['재무 추이', `${d.year}년`, ['매출', d.rev, '영업이익', d.op, '순이익', d.net, '자산', d.asset, '부채', d.debt].filter((x) => x != null).join(' '), d.src === 'ext' ? '외부사이트' : '공시', '', '', '']));
  (report.risk_flags || []).forEach((r) => rows.push(['리스크', r.type, r.detail || '', r.web ? '웹 문구' : '', '', '', '']));
  ((report.cross_diag || {}).items || []).forEach((c) => rows.push(['교차검증', c.label, c.detail || '', c.status, '', '', '']));
  if (typeof buildVisitChecklist === 'function') buildVisitChecklist(report).forEach((i) => rows.push(['방문 전 확인', i.cat, i.text, i.pri === 'high' ? '필수' : i.pri === 'mid' ? '권장' : '참고', i.src || '', '', i.why || '']));
  evidenceLinks(report).forEach((l) => rows.push(['근거 링크', l.kind, l.title, '', l.url, '', '']));
  const d = (m.query_at || new Date().toISOString()).slice(0, 10);
  csvDownload(rows, `${String(m.vendor_name || '업체').replace(/[\\/:*?"<>|]/g, '_')}_사전검증_${d}.csv`);
}

// ── 업체 비교 ── 조회 기록이 있는 업체 가운데 최대 4곳을 나란히. 방문 후보를 고를 때 쓴다.
function openCompare(report) {
  const st = snapLoad();
  const all = Object.entries(st).map(([k, l]) => ({ k, s: l[0] })).filter((x) => x.s).sort((a, b) => String(b.s.at).localeCompare(String(a.s.at)));
  const curK = report ? snapKeyOf(report) : null;
  const pick = new Set(all.filter((x) => x.k === curK).map((x) => x.k));
  all.filter((x) => x.k !== curK).slice(0, 3 - pick.size + 1).forEach((x) => { if (pick.size < 3) pick.add(x.k); });
  const dlg = document.createElement('dialog');
  dlg.className = 'vwhy cmp-dlg';
  dlg.setAttribute('aria-labelledby', 'cmpTitle');
  const narrow = () => window.innerWidth <= 600;
  // 휴대폰 — 표가 옆으로 잘리므로 후보를 한 장씩 넘기는 카드로. 위 스토리 바·아래 점이 몇 번째인지 알려 준다
  const RC = 2 * Math.PI * 18;
  const cards = (sel) => `<div class="cmp-story">${sel.map((_, i) => `<i><b style="width:${i ? 0 : 100}%"></b></i>`).join('')}</div>`
    + `<div class="cmp-car">${sel.map((x) => { const sn = x.s, g = sn.grade || '—', p = sn.prep;
      return `<div class="cmp-card"><div class="cc-top"><span class="cc-g g-${esc(g)}">${esc(g === 'D' ? '불가' : g)}</span><div><b>${esc(sn.name)}</b><span>${esc(new Date(sn.at).toLocaleDateString('ko-KR'))} 조회 · 리스크 ${sn.risks.length}건</span></div></div>`
        + `<div class="cc-kv">${[['대표자', sn.vals['대표자']], ['제조소 인원', sn.vals['제조소 추정 근무 인원']], ['공장 건평', sn.vals['공장 건축면적 (건평)']], ['CGMP', sn.vals['CGMP 적합업소']], ['국민연금', sn.nps != null ? `${sn.nps}명` : null]].map(([k, v]) => `<div><span>${k}</span><b>${esc(v || '—')}</b></div>`).join('')}</div>`
        + (p != null ? `<div class="cc-ring"><svg viewBox="0 0 44 44" aria-hidden="true"><circle class="t" cx="22" cy="22" r="18"/><circle class="v" cx="22" cy="22" r="18" stroke-dasharray="${RC.toFixed(1)}" stroke-dashoffset="${(RC * (1 - p / 100)).toFixed(1)}" transform="rotate(-90 22 22)"/><text x="22" y="26" text-anchor="middle">${p}%</text></svg><div><b>방문 준비 ${p}%</b><span>${p >= 100 ? '필수 확인을 마쳤습니다' : '필수 확인이 남았습니다'}</span></div></div>` : '')
        + (sn.risks.length ? `<p class="cc-risk">${sn.risks.slice(0, 3).map(esc).join(' · ')}</p>` : '') + '</div>'; }).join('')}</div>`
    + `<div class="cmp-dots">${sel.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>`;
  const table = () => {
    const sel = all.filter((x) => pick.has(x.k));
    if (sel.length < 2) return '<p class="cmp-empty">비교할 업체를 2곳 이상 고르세요. 조회한 적이 있는 업체만 나옵니다(이 브라우저 기록).</p>';
    if (narrow()) return cards(sel);
    const rowsDef = [['조회일', (s) => new Date(s.at).toLocaleDateString('ko-KR')], ['리스크', (s) => (s.risks.length ? `${s.risks.length}건 · ${s.risks.slice(0, 3).join(', ')}` : '없음')],
      ...SNAP_FIELDS.map((k) => [k, (s) => s.vals[k] || '—']), ['국민연금 가입자', (s) => (s.nps != null ? `${s.nps}명` : '—')], ['회수·판매중지', (s) => `${s.recalls}건`]];
    return `<div class="cmp-wrap"><table class="cmp-tbl"><thead><tr><th></th>${sel.map((x) => `<th>${esc(x.s.name)}</th>`).join('')}</tr></thead><tbody>`
      + rowsDef.map(([k, g]) => `<tr><th>${esc(k)}</th>${sel.map((x) => { const v = g(x.s); return `<td class="${k === '리스크' && x.s.risks.length ? 'warn' : ''}">${esc(v)}</td>`; }).join('')}</tr>`).join('')
      + '</tbody></table></div>';
  };
  const paint = () => {
    dlg.innerHTML = '<div class="vwhy-in">'
      + '<div class="vwhy-head"><h3 id="cmpTitle">업체 비교</h3><button type="button" class="vwhy-x" aria-label="닫기">' + ic('x') + '</button></div>'
      + `<div class="cmp-pick">${all.length ? all.slice(0, 30).map((x) => `<label class="cmp-chip${pick.has(x.k) ? ' on' : ''}"><input type="checkbox" data-k="${esc(x.k)}"${pick.has(x.k) ? ' checked' : ''}>${esc(x.s.name)}</label>`).join('') : '<span class="cmp-empty">아직 조회 기록이 없습니다.</span>'}</div>`
      + table()
      + `<div class="cmp-foot"><small>최대 4곳 · 각 업체의 마지막 조회 기준</small><button type="button" class="nb-btn sm" data-cmp-csv${pick.size < 2 ? ' disabled' : ''}>엑셀로 받기</button></div></div>`;
    dlg.querySelector('.vwhy-x').addEventListener('click', () => dlg.close());
    const car = dlg.querySelector('.cmp-car');
    if (car) car.addEventListener('scroll', () => {
      const i = Math.round(car.scrollLeft / car.clientWidth);
      dlg.querySelectorAll('.cmp-story b').forEach((b, k) => { b.style.width = k <= i ? '100%' : '0%'; });
      dlg.querySelectorAll('.cmp-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    }, { passive: true });
  };
  dlg.addEventListener('change', (e) => {
    const c = e.target.closest('input[data-k]'); if (!c) return;
    if (c.checked && pick.size >= 4) { c.checked = false; return; }
    if (c.checked) pick.add(c.dataset.k); else pick.delete(c.dataset.k);
    paint();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) { dlg.close(); return; }
    if (e.target.closest('[data-cmp-csv]')) {
      const sel = all.filter((x) => pick.has(x.k));
      const rows = [['항목', ...sel.map((x) => x.s.name)], ['조회일', ...sel.map((x) => x.s.at.slice(0, 10))], ['리스크', ...sel.map((x) => x.s.risks.join(' / ') || '없음')],
        ...SNAP_FIELDS.map((k) => [k, ...sel.map((x) => x.s.vals[k] || '')]), ['국민연금 가입자', ...sel.map((x) => (x.s.nps != null ? x.s.nps : ''))], ['회수·판매중지', ...sel.map((x) => x.s.recalls)]];
      csvDownload(rows, `업체비교_${new Date().toISOString().slice(0, 10)}.csv`);
    }
  });
  dlg.addEventListener('close', () => dlg.remove());
  paint();
  document.body.appendChild(dlg);
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}

function financeBlock(report) {
  const fields = report.finance;
  const hist = report.finance_history || [];
  const b = el('div', 'block full cat-fin');
  const chartN = hist.length ? '그래프 6지표 · 표 자본금' : `${fields.length}개 필드`;
  b.appendChild(el('h3', null, `재무<span class="cnt">${chartN}</span>`));

  // 재무 건전성 평가 배너 (양호/주의/위험)
  const fh = report.finance_health;
  if (fh) {
    const lv = fh.level === '위험' ? 'bad' : fh.level === '주의' ? 'mid' : 'good';
    const fb = el('div', 'finhealth ' + lv);
    fb.innerHTML =
      `<span class="fh-badge">${esc(fh.level)}</span>` +
      `<span class="fh-txt">${esc(fh.year)}년 · ${esc(fh.reasons.join(' · '))}</span>` +
      `<span class="fh-note" title="근거: 부채비율 200% 이하 양호(한국은행 기업경영분석 통상 기준)·400% 초과 위험, 자본잠식(자본총계≤0) 부실, 영업손실 주의. 참고지표이며 최종판단은 신용조회 권장">ⓘ 기준</span>`;
    b.appendChild(fb);
  }

  if (hist.length) {
    const years = hist.map((d) => d.year);
    const w = el('div', 'finwrap');
    // 외부사이트에서 채운 연도는 표시를 남긴다 — 공시와 같은 선에 그려지므로 구분이 없으면 오해한다
    const extYears = hist.filter((d) => d.src === 'ext').map((d) => d.year);
    const extHost = (hist.find((d) => d.src === 'ext') || {}).host;
    w.appendChild(el('div', 'finhead',
      `<span>재무 지표 ${years.length}개년 추이 (${years[0]}~${years[years.length - 1]}, 최신연도 기준)</span>`
      + `<span class="finnote">지표별 자기 스케일 — 추이 비교용</span>`
      + (extYears.length
        ? `<span class="finext">${extYears.join('·')}년은 외부사이트자료${extHost ? `(${esc(extHost)})` : ''} — 공시 아님</span>`
        : '')));
    const grid = el('div', 'sparkgrid');
    FIN_SERIES.forEach((s) => {
      grid.insertAdjacentHTML('beforeend', sparkCard({ name: s.name, unit: s.unit, color: s.color, invert: s.invert, guides: s.guides, vals: hist.map(s.g) }, years));
    });
    w.appendChild(grid);
    b.appendChild(w);
  } else {
    b.appendChild(el('div', 'finmiss', '공식 재무 미제출 법인 — 추이 그래프 생략'));
    // 영세 업체일수록 재무가 빈다 — 그때 대신 볼 활동 지표를 한 줄로 모아 준다
    const alt = finAltHtml(report);
    if (alt) b.appendChild(el('div', 'finalt', alt));
  }
  const rows = el('div', 'finrows');
  const capRow = fields.find((f) => f.key === '자본금');
  if (capRow) rows.appendChild(fieldRow(capRow));
  else fields.forEach((f) => rows.appendChild(fieldRow(f)));
  b.appendChild(rows);
  return b;
}

// ═══ 최근 활동 · 웹 자료 ═══
// 뉴스 신호 타임라인 + 웹 언급 추적 + 최신 관련기사.
// 확인'사항'은 위 '방문 전 확인필요' 표 하나로 모았고, 여기는 그 근거가 되는 원문이다.
function renderCheckWeb(report) {
  const ins = report.insights;
  const timeline = (ins && ins.timeline) || [];
  const assess = ins && ins.assessment;
  const news = report.news || [];
  const rc = report.rel_check || null;
  const excl = (rc && rc.excluded) || [];
  // 채용 관련 웹 언급은 바로 아래 '채용공고' 칸에 같은 공고가 다시 나온다 — 같은 글이면 여기서 뺀다.
  // (링크가 같거나, 제목의 글자만 남겨 비교했을 때 한쪽이 다른 쪽을 품으면 같은 공고로 본다)
  const hirePosts = (report.hiring && report.hiring.ok && report.hiring.posts) || [];
  const tkey = (t) => String(t || '').replace(/[^가-힣a-z0-9]/gi, '').toLowerCase();
  const hLinks = new Set(hirePosts.map((p) => p.link).filter(Boolean));
  const hKeys = hirePosts.map((p) => tkey(p.title)).filter((k) => k.length >= 6);
  const dupHire = (o) => o.tag === '채용' && (hLinks.has(o.link)
    || hKeys.some((k) => { const t = tkey(o.title); return t.length >= 6 && (t.includes(k) || k.includes(t)); }));
  const oemAll = report.oem_trace || [];
  const oem = oemAll.filter((o) => !dupHire(o));
  const hireDup = oemAll.length - oem.length;
  if (!timeline.length && !oem.length && !news.length && !excl.length) return null;
  // 관련 판정 근거 배지 — 왜 이 업체 자료로 봤는지
  const relB = (w) => (w ? `<span class="rel-ev" title="관련 판정 근거">${ic('check')}${esc(w)}</span>` : '');

  const box = el('div', 'chkbox chk-web');
  const downs = assess ? assess.downs : 0;
  let html = `<h3>최근 활동 · 웹 자료 <b>· 확인사항의 근거</b>` +
    `<span class="chk-sum ${downs ? 'on' : ''}">${downs ? `주의 신호 ${downs}건` : (timeline.length ? `신호 ${timeline.length}건` : `언급 ${oem.length + news.length}건`)}</span>` +
    `<button type="button" class="chk-add" data-chkadd="1">${ic('plus')}체크리스트에 추가</button></h3>` +
    `<div class="chk-note">네이버 뉴스·웹문서 중 <b>이 업체 자료로 확인된 것만</b> 보입니다 — 상호가 다른 상호의 일부가 아닌 자리에 나오고, `
    + `소재지${rc && rc.regions && rc.regions.length ? `(${esc(rc.regions.map(regionShort).join('·'))})` : ''}·대표자·사업자번호·홈페이지 중 하나가 함께 나와야 합니다`
    + `(네 글자 이상 상호는 화장품 문맥도 인정). 사실관계는 원문 확인 권장.</div>`;
  if (!timeline.length && !oem.length && !news.length) html += `<div class="rel-none">관련 자료로 확인된 뉴스·웹문서가 없습니다 — 검색된 ${excl.length}건은 아래와 같이 다른 업체나 무관한 자료로 판정했습니다.</div>`;

  // 종합 판단(재량)
  if (assess) html += `<div class="chk-take ib-${esc(assess.level)}"><b>종합 판단</b> ${esc(assess.note)}</div>`;

  // ── 신호 타임라인(시점 있는 항목) ──
  // 같은 사건을 여러 매체가 같은 날 보도하면 타임라인이 중복으로 길어진다(코빅스: 하루 6건).
  // 날짜별로 묶어 대표 1건만 펴 보이고 나머지는 '외 N건'으로 접는다. 날짜가 다르면 그대로 둔다.
  if (timeline.length) {
    const groups = [];
    const idx = new Map();
    timeline.forEach((t) => {
      const k = t.date || '—';
      if (!idx.has(k)) { idx.set(k, groups.length); groups.push({ date: k, items: [] }); }
      groups[idx.get(k)].items.push(t);
    });
    html += `<div class="chk-sec">신호 타임라인 <i>발행일 기준 · 같은 날 보도는 대표 1건</i></div><ul class="wr-list">`;
    groups.forEach((g) => {
      // 대표는 설명이 가장 충실한 기사 — 같은 사건이면 정보량이 많은 쪽이 낫다
      const sorted = [...g.items].sort((a, b) => String(b.desc || '').length - String(a.desc || '').length);
      const t = sorted[0], rest = sorted.slice(1);
      const tags = [...new Set(g.items.map((x) => x.tag))];
      let more = '';
      if (rest.length) {
        more = `<details class="ib-more"><summary>외 ${rest.length}건`
          + (tags.length > 1 ? ` · ${esc(tags.slice(1).join('·'))} 포함` : '') + `</summary><ul>`
          + rest.map((r) => `<li><a href="${esc(r.link || '#')}" target="_blank" rel="noopener" title="${esc(r.title)}">${esc(r.title)}</a>`
            + (r.tag !== t.tag ? `<span class="ib-subtag">${esc(r.tag)}</span>` : '') + `<span class="wr-src">${esc(srcName(r.link))}</span></li>`).join('')
          + `</ul></details>`;
      }
      html += wrRow({ date: g.date, cat: t.tag, tone: t.tone, title: t.title, desc: t.desc, link: t.link, rel: relB(t.rel), more });
    });
    html += '</ul>';
  }

  // ── 웹 언급 추적(제조원·채용·기업보고서) ──
  if (oem.length) {
    html += `<div class="chk-sec">웹 언급 추적 <i>활동·거래 단서 · 웹문서는 발행일이 없습니다</i></div><ul class="wr-list">`;
    oem.forEach((o) => {
      html += wrRow({ date: o.date || '', cat: o.tag || '언급', tone: o.tag === '제조원/납품' ? 'up' : '', title: o.title || o.link, desc: o.desc, link: o.link, rel: relB(o.rel) });
    });
    html += '</ul>';
    if (oem.some((o) => o.tag === '기업보고서')) {
      html += `<div class="ot-hint">${ic('alert')}기업신용보고서가 존재 — 비공개 재무자료 있음(신용조회 시 재무 확인 가능)</div>`;
    }
    if (oem.some((o) => o.tag === '채용')) {
      html += `<div class="ot-hint">${ic('alert')}채용공고 확인 — 현재 가동·인력 충원 중일 가능성(생산 활동성 단서)</div>`;
    }
  }
  if (hireDup) {
    html += `<div class="ot-hint">${ic('alert')}채용 관련 웹 언급 ${hireDup}건은 아래 <b>채용공고</b> 칸에 같은 내용이 있어 여기서 뺐습니다.</div>`;
  }

  // ── 최신 관련기사(신호로 분류되지 않은 일반 기사) ──
  const tlLinks = new Set(timeline.map((t) => t.link));
  const others = news.filter((n) => !tlLinks.has(n.originallink || n.link));
  if (others.length) {
    html += `<div class="chk-sec">최신 관련기사</div><ul class="wr-list">`;
    others.slice(0, 5).forEach((n) => {
      const title = String(n.title || '').replace(/<\/?b>/g, '');
      const desc = String(n.description || '').replace(/<\/?b>/g, '');
      const d = n.pubDate ? new Date(n.pubDate) : null;
      const date = d && !isNaN(d) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
      html += wrRow({ date, cat: '기사', title, desc, link: n.originallink || n.link, rel: relB(n._rel) });
    });
    html += '</ul>';
  }
  // ── 관련성 검증에서 제외한 자료 ── 숨기지 않고 사유와 함께 접어 둔다(판정이 틀렸으면 사람이 바로잡을 수 있게)
  if (excl.length) {
    const maybe = excl.filter((x) => x.level === 'maybe');
    const off = excl.filter((x) => x.level !== 'maybe');
    const row = (x) => `<li><span class="rx-kind">${esc(x.kind)}</span>`
      + (x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.title || x.link)}</a>` : esc(x.title || ''))
      + `<span class="rx-why ${x.level === 'maybe' ? 'maybe' : ''}">${esc(x.why)}</span>${x.date ? `<span class="rx-date">${esc(x.date)}</span>` : ''}</li>`;
    html += `<details class="rel-x"><summary>관련성 검증에서 제외 ${excl.length}건`
      + (maybe.length ? ` · 확인 필요 ${maybe.length}` : '') + (off.length ? ` · 다른 업체·무관 ${off.length}` : '') + `</summary>`
      + (maybe.length ? `<div class="rx-sec">확인 필요 — 상호와 화장품 문맥은 맞지만 이 업체임을 가리키는 근거(소재지·대표자 등)가 없음</div><ul>${maybe.map(row).join('')}</ul>` : '')
      + (off.length ? `<div class="rx-sec">다른 업체·무관</div><ul>${off.map(row).join('')}</ul>` : '')
      + `</details>`;
  }
  box.innerHTML = html;
  bindWebItems(box);
  return box;
}
// 출처 이름 — 링크의 도메인을 사람이 아는 이름으로(모르면 도메인 그대로)
const SRC_NAMES = [[/blog\.naver/, '네이버 블로그'], [/cafe\.naver/, '네이버 카페'], [/n\.news\.naver|news\.naver/, '네이버 뉴스'], [/post\.naver/, '네이버 포스트'],
  [/tistory/, '티스토리'], [/saramin/, '사람인'], [/jobkorea/, '잡코리아'], [/incruit/, '인크루트'], [/wanted\.co/, '원티드'], [/jobplanet/, '잡플래닛'],
  [/catch\.co/, '캐치'], [/albamon/, '알바몬'], [/work(net|24)|work\.go/, '고용24'], [/kisline|nicebizinfo|nice\.co/, 'NICE'], [/cretop/, '크레탑'],
  [/happycampus/, '해피캠퍼스'], [/youtube/, '유튜브'], [/instagram/, '인스타그램'], [/kolmar/, '한국콜마']];
function srcName(link) {
  let h = ''; try { h = new URL(link).hostname.replace(/^(www|m)\./, ''); } catch { return '—'; }
  const hit = SRC_NAMES.find(([re]) => re.test(h));
  return hit ? hit[1] : h;
}
// 웹 자료 한 줄 — 발행일 · 카테고리 · 제목 · 출처를 모든 목록에서 같은 칸에 왼쪽 정렬로.
// 제목을 누르면 요약이 열리고 다시 누르면 닫힌다. 요약(본문)을 누르면 원문 페이지로 간다.
function wrRow(o) {
  return `<li class="wr${o.tone ? ` wr-${esc(o.tone)}` : ''}">`
    + `<span class="wr-date">${esc(o.date || '—')}</span>`
    + `<span class="wr-cat">${esc(o.cat || '')}</span>`
    + `<div class="wr-main">${wiHtml(o.title, o.desc, o.link, o.rel)}${o.more || ''}</div>`
    + `<span class="wr-src">${esc(o.link ? srcName(o.link) : '—')}</span></li>`;
}
function wiHtml(title, desc, link, after2) {
  const t = esc(String(title || '').replace(/<\/?b>/g, '')), d = String(desc || '').replace(/<\/?b>/g, '').trim();
  const body = (d ? esc(d.slice(0, 220)) + (d.length > 220 ? '…' : '') : '요약이 없습니다.');
  const ok = link && link !== '#';
  return `<div class="wi"><button type="button" class="wi-t" aria-expanded="false">${t}</button>`
    + `<div class="wi-d"><div>${ok ? `<a class="wi-body" href="${esc(link)}" target="_blank" rel="noopener">${body} <span class="wi-go">원문 보기 ↗</span></a>` : `<span class="wi-body">${body}</span>`}${after2 || ''}</div></div></div>`;
}
function bindWebItems(box) {
  box.addEventListener('click', (e) => {
    const a = e.target.closest('.wi-t'); if (!a) return;
    const w = a.closest('.wi'), open = !w.classList.contains('open');
    w.classList.toggle('open', open); a.setAttribute('aria-expanded', String(open));
  });
}

// 🧑‍🏭 채용공고 추적 렌더 — 추정임을 숨기지 않는다. 수집 편향과 해석의 갈림길을 함께 적는다.
function renderHiring(h) {
  if (!h) return null;
  const box = el('div', 'hirebox');
  if (!h.ok) {
    box.innerHTML = `<h4>채용공고 추적 <span>잡코리아·사람인·워크넷 등</span></h4>`
      + `<div class="hire-none">${esc(h.reason || '조회 불가')}</div>`;
    return box;
  }
  const yrs = Object.keys(h.byYear).sort();
  const maxN = Math.max(1, ...Object.values(h.byYear));
  let html = `<h4>채용공고 추적 <span>최근 3개년 공고 ${h.posts.length}건${h.spanYears ? ` · ${h.spanYears}개년 확인` : ''}</span></h4>`;

  // 판정 신호 — 가장 중요한 결론이므로 맨 위
  if (h.signals.length) {
    html += '<div class="hire-sig">' + h.signals.map((s) => `<div class="hs ${esc(s.level)} ${esc(s.kind)}">`
      + `<b>${esc(s.title)}</b><i>${esc(s.detail)}</i><em>▸ ${esc(s.ask)}</em></div>`).join('') + '</div>';
  } else {
    html += `<div class="hire-none">뚜렷한 신호 없음 — 반복 공고나 급증 패턴이 확인되지 않았습니다.</div>`;
  }

  // ── 부서별 채용 현황 — 어느 부서를 지금 채우고, 어디가 반복 충원(취약)이고, 어디가 비어 있나 ──
  const D = h.depts;
  if (D && D.dept && D.dept.length) {
    const ST = { now: 'ok', repeat: 'bad', ext: 'warn', temp: 'warn', periodic: 'oth' };
    const empTxt = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
    const rows = [...D.dept].sort((a, b) => (b.openNow - a.openNow) || (b.own - a.own));
    html += `<div class="hire-sec">부서별 채용 현황 <em>최근 3년 · 같은 공고를 여러 사이트에 올린 것은 1건으로 · 채용 ${D.ownOpenings}건${D.extOpenings ? ` + 협력사 공고 ${D.extOpenings}건` : ''}</em></div>`
      + '<div class="xt-wrap"><table class="xt hire-dept"><thead><tr><th>부서</th><th class="n">채용 건</th><th>최근 공고</th><th class="n hide-m">재공고 간격</th><th class="hide-m">고용형태</th><th>상태</th></tr></thead><tbody>'
      + rows.map((d) => `<tr class="${d.status.some(([s]) => s === 'repeat') ? 'main' : ''}"><td><b>${esc(d.dept)}</b>${d.sample.length ? `<small>${esc(d.sample[d.sample.length - 1].slice(0, 44))}</small>` : ''}</td>`
        + `<td class="n">${d.own}${d.ext ? `<small>협력사 ${d.ext}</small>` : ''}</td>`
        + `<td>${d.lastYm ? `${esc(d.lastYm)}<small>${d.since === 0 ? '이번 달' : `${d.since}개월 전`}</small>` : '—'}</td>`
        + `<td class="n hide-m">${d.med != null ? `${d.med}개월` : '—'}</td><td class="hide-m">${esc(empTxt(d.emp) || '—')}</td>`
        + `<td>${d.status.length ? d.status.map(([s, t]) => `<span class="xtag t-${ST[s] || 'oth'}">${esc(t)}</span>`).join('') : '<span class="xtag t-oth">단발</span>'}</td></tr>`).join('')
      + '</tbody></table></div>';
    const missing = HIRE_CORE.filter((c) => !D.dept.some((d) => d.dept === c && d.own));
    if (missing.length && D.ownOpenings >= 4) html += `<div class="hire-warn">3년간 공고가 없는 핵심 부서: <b>${esc(missing.join(' · '))}</b> — 인원이 안정적이거나 겸직·외부 위탁일 수 있습니다. 담당 인원수를 확인하세요.</div>`;
    if (D.repeats.length) {
      html += `<div class="hire-sec">같은 직책 반복 채용 <em>부서·직급·고용형태가 같은 채용이 다시 나온 경우</em></div><ul class="hire-rep">`
        + D.repeats.slice(0, 6).map((r) => `<li class="${r.avgGap <= 6 ? 'bad' : ''}"><b>${esc(r.dept)}</b> · ${esc(r.lvl)} · ${esc(r.emp)} — <b>${r.times}회</b>, 평균 ${r.avgGap}개월 간격(최단 ${r.minGap}개월)<small>${esc(r.yms.join(' → '))}</small></li>`).join('')
        + '</ul>';
    }
    if (D.ext.length) html += `<div class="hire-sec">이 회사 사업장 이름을 건 협력사 공고 <em>파견·도급·구내식당 등</em></div><ul class="hire-rep">`
      + D.ext.slice(0, 5).map((x) => `<li>${esc(x.company)} — ${esc(x.title.slice(0, 60))}${x.ym ? `<small>${esc(x.ym)}</small>` : ''}</li>`).join('') + '</ul>';
    const srcs = Object.entries(D.sites).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
    html += `<div class="hire-warn">수집: ${esc(srcs)}${D.est ? ` · 마감 공고 ${D.est}건은 사람인 공고번호 순서로 시점을 가늠했습니다` : ''}${D.notJob ? ` · 임상·인체적용시험 참여자 모집 ${D.notJob}건 제외` : ''}. 사람인 마감 공고 목록은 사이트가 보관하는 범위까지만 보입니다.</div>`;
  }

  // ── 좌우 2단 ──
  // 왼쪽은 '공고가 몇 건이었나'(사실), 오른쪽은 '그래서 무슨 뜻인가'(해석)로 나눈다.
  // 세로로 길게 늘어놓으면 건수를 보다가 해석까지 스크롤해야 해서 둘을 맞대 보기 어려웠다.
  let left = '', right = '';

  // [좌] 연도별 분포 — 3개년 흐름을 한눈에
  if (yrs.length) {
    left += `<div class="hire-sec">연도별 공고 <em>날짜가 확인된 ${h.dated}건 기준</em></div><div class="hire-bars">`
      + yrs.map((y) => `<div class="hbar"><i>${esc(y)}</i>`
        + `<span style="width:${Math.round((h.byYear[y] / maxN) * 100)}%"></span><b>${h.byYear[y]}건</b></div>`).join('')
      + '</div>';
  }
  // [좌] 직종 분포 — 어느 자리가 반복되는지가 이탈 해석의 핵심. 건수와 같은 '공고' 이야기다.
  const roles = Object.entries(h.byRole).sort((a, b) => b[1] - a[1]);
  if (roles.length) {
    left += `<div class="hire-sec">모집 직종</div><div class="hire-roles">`
      + roles.map(([r, n]) => `<span class="hrole">${esc(r)}<b>${n}</b></span>`).join('') + '</div>';
  }

  // 인력 관측치 대조(채용사이트 사원수 ↔ 연금)는 「인력 · 사업장 구성」으로 옮겼다 —
  // 같은 인원 이야기가 두 군데 흩어져 있으면 어느 숫자를 믿어야 할지 더 헷갈린다.
  // [우] 채용 강도
  if (h.intensity) {
    const i = h.intensity;
    right += `<div class="hire-sec">채용 강도 <em>회전율 대용치</em></div>`
      + `<div class="hire-int">재직자 ${i.emp}명 대비 연평균 공고 <b>${i.perYear}건</b> = <b>${i.ratio}%</b> · ${esc(i.band)}</div>`;
  }
  // [우] 급여 수준 — 공시에는 없고 채용 사이트에만 있는 몇 안 되는 실질 정보
  const prof = h.extProfile || [];
  // 공고 조건 — 근무형태·경력·급여
  const TM = h.terms;
  if (TM) {
    const cnt = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
    const pays = TM.pay.filter((x) => x.unit !== '시급');
    const pr = (u) => { const a = pays.filter((x) => x.unit === u).map((x) => x.v); return a.length ? `${u === '월' ? '월' : '연봉'} ${Math.min(...a).toLocaleString()}${a.length > 1 && Math.max(...a) !== Math.min(...a) ? `~${Math.max(...a).toLocaleString()}` : ''}만원` : ''; };
    right += `<div class="hire-sec">공고 조건 <em>공고 ${TM.n}건 설명에서</em></div><div class="pf-kv">`
      + (Object.keys(TM.type).length ? `<div class="pf-k">근무형태</div><div class="pf-v">${esc(cnt(TM.type))}</div>` : '')
      + (Object.keys(TM.career).length ? `<div class="pf-k">경력 요구</div><div class="pf-v">${esc(cnt(TM.career))}</div>` : '')
      + (pays.length || TM.payTalk ? `<div class="pf-k">급여 제시</div><div class="pf-v">${esc([pr('월'), pr('연봉')].filter(Boolean).join(' · ') || '금액 미기재')}${TM.payTalk ? `<small>면접 후 결정·내규 ${TM.payTalk}건</small>` : ''}</div>` : '')
      + '</div>';
  }
  if (prof.length) {
    right += `<div class="hire-sec">채용사이트 기업정보 <em>사이트 게재값 · 공시 아님</em></div><div class="pf-kv">`
      + prof.map((r) => {
        const alt = r.agree ? '' : `<u>${esc(r.sources.map((s) => `${s.host} ${s.value}`).join(' / '))}</u>`;
        return `<div class="pf-k">${esc(r.key)}</div>`
          + `<div class="pf-v${r.agree ? '' : ' dis'}">${esc(r.value)}`
          + `<small>${esc(r.sources.map((s) => s.host).join(', '))}</small>${alt}</div>`;
      }).join('')
      + '</div>';
  }
  // 한쪽이 비면 2단으로 둘 이유가 없다 — 남은 쪽을 폭 전체로 편다.
  if (left && right) html += `<div class="hire-split"><div class="hire-col">${left}</div><div class="hire-col">${right}</div></div>`;
  else if (left || right) html += left || right;
  // 오른쪽이 통째로 빌 수도 있다(연금·채용사이트 값 미확보). 왜 비었는지는 말해 준다.
  if (left && !right) {
    html += `<div class="hire-warn">채용 강도·급여 수준은 국민연금 가입자수나 채용사이트 기업정보가 있어야 계산됩니다 — 이번에는 확보하지 못했습니다.</div>`;
  }

  if (h.affil && h.affil.length) html += `<div class="hire-warn">이름이 비슷한 계열·동명 회사 공고는 집계에서 뺐습니다: ${esc(h.affil.join(', '))}</div>`;
  // 근거 원문 — 추정의 출처를 사용자가 직접 열어볼 수 있어야 한다
  // 공고 원문은 접어 둔다 — 필요할 때만 펼쳐 본다
  html += `<details class="hire-raw"><summary>공고 원문 ${h.posts.length}건 <em>최근 3개년 · 클릭 시 해당 사이트</em></summary><ul class="hire-list">`
    + h.posts.slice(0, 20).map((p) => `<li><span class="hdt">${esc((p.dates[0] || '').slice(0, 7) || '—')}</span>`
      + `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.title.slice(0, 60))}</a>`
      + `<span class="hrl">${esc(p.role)}</span></li>`).join('')
    + (h.posts.length > 20 ? `<li class="more">외 ${h.posts.length - 20}건</li>` : '')
    + '</ul></details>';
  // 한계 고지 — 이걸 빼면 추정이 사실처럼 읽힌다
  html += `<div class="hire-warn">※ 마감된 공고는 사이트에서 내려가 검색에 잡히지 않습니다. 과거일수록 적게 집계되며`
    + (h.undated ? `, 날짜를 확인하지 못한 공고가 ${h.undated}건 있습니다` : '')
    + `. 공고 건수는 채용 인원이 아니고 같은 자리를 다시 올린 것일 수 있습니다 — 모든 판정은 추정이며 방문 시 근속연수로 확인하세요.</div>`;
  box.innerHTML = html;
  return box;
}

// ── 사용자가 정한 홈페이지 주소 ──
// 자동으로 찾은 주소가 모호하거나 틀렸을 때 고르거나 넣은 주소. 업체별로 이 기기에 기억해 다음 조회에도 쓴다.
const HP_PICK_KEY = 'vs_hp_pick';
const hpPicks = () => { try { return JSON.parse(_ls(HP_PICK_KEY) || '{}') || {}; } catch { return {}; } };
const hpPickId = (r) => String(((r.basic || []).find((x) => x.key === '사업자등록번호') || {}).value || '').replace(/\D/g, '') || String((r.meta || {}).vendor_name || '');
const hpPickOf = (r) => hpPicks()[hpPickId(r)] || null;
function hpPickSave(r, url) { const a = hpPicks(), k = hpPickId(r); if (url) a[k] = url; else delete a[k]; try { _sls(HP_PICK_KEY, JSON.stringify(a)); } catch { /* 이번 화면에만 */ } }
function hpUrlOf(s) {
  let u = String(s || '').trim(); if (!u) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u) || /^[\w.-]+:\d+(\/|$)/.test(u)) u = `https://${u}`;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) && /\.[^.\s]{2,}$/.test(x.hostname) ? x.href : null; } catch { return null; }
}
function hpWithPick(hp, url) {
  const b = hp || { candidates: [] }, auto = 'auto' in b ? b.auto : b.proposed || null, host = domainOf(url);
  const c = [b.proposed, auto, ...(b.candidates || [])].find((x) => x && domainOf(x.url) === host);
  return { ...b, auto, proposed: { matches: [], score: 0, bodyHits: [], ...c, url, host, user: true } };
}
async function hpPickContact(report) {
  const p = report._homepage && report._homepage.proposed; if (!p || !p.user || p.contact) return;
  const g = await fetchPageSmart(p.url).catch(() => null); if (!g || !g.html) return;
  const to = currentReport && hpPickId(currentReport) === hpPickId(report) ? currentReport : report, q = to._homepage && to._homepage.proposed;
  if (!q || q.url !== p.url) return;
  q.contact = extContacts(htmlToText(g.html), g.html); refreshContact(to); if (currentReport === to) saveLastReport(to);
}
// url을 주면 그 주소로 정하고, 비우면 자동으로 찾은 결과로 돌아간다
function setHomepage(report, url) {
  const S = report._siteDeep, norm = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
  hpPickSave(report, url || null);
  if (url) report._homepage = hpWithPick(report._homepage === undefined ? { wait: true, candidates: [] } : report._homepage, url);
  else if (report._homepage) { const { auto, ...rest } = report._homepage; report._homepage = { ...rest, proposed: auto || null }; }
  const p = report._homepage && report._homepage.proposed, t = p ? p.url : null, root = t && !/\//.test(norm(t));
  const same = S && S.data && !S.loading && t && (norm(S.base) === norm(t) || (root && domainOf(S.base) === domainOf(t)));
  if (!same && report._runDeep && (t || !url)) report._runDeep(t || undefined, !url);
  refreshContact(report); if (currentReport === report) saveLastReport(report);
  hpPickContact(report);
}

// 홈페이지 추적 결과를 박스에 렌더 (검색중 → 결과 교체)
function renderHomepageInto(box, hp) {
  const chip = (m) => `<span class="hp-m">${ic('check')}${esc(m)}</span>`;
  if (!hp) { box.innerHTML = '<h4>홈페이지 추적</h4><div class="hp-none">검색 실패 또는 프록시 미설정</div>'; return; }
  if (hp.err) { box.innerHTML = `<h4>홈페이지 추적</h4><div class="hp-none">검색 실패: ${esc(hp.err)}</div>`; return; }
  const p = hp.proposed;
  let html = `<h4>홈페이지 추적 <span>지역검색+웹문서 ${hp.tried ? `후보 ${hp.tried}건` : ''} → 페이지 대조</span></h4>`;
  if (p) {
    html += `<div class="hp-top">` +
      `<span class="hp-badge">확정 제안</span>` +
      `<a href="${esc(p.url)}" target="_blank" rel="noopener" class="hp-url">${esc(p.host)}</a>` +
      `<div class="hp-ms">${p.matches.map(chip).join('')} `
      // 본문에서 실제로 확인한 근거를 따로 밝힌다 — 제목·도메인만으로 맞춘 것과는 무게가 다르다
      + `<em>(근거 ${p.matches.length}종 · 신뢰점수 ${p.score}`
      + `${p.bodyHits && p.bodyHits.length ? ` · 본문 확인 ${p.bodyHits.join('·')}` : ''})</em></div>` +
      `</div>`;
    // 홈페이지 발췌 — 생산능력·인증(자동추출). 홈페이지 게재값이라 방문 시 원본 확인 필요.
    const ex = p.extract;
    if (ex && (ex.certs.length || ex.capa.length || ex.oemOdm.length)) {
      html += `<div class="hp-ext"><div class="hp-ext-h">홈페이지 발췌 <span>자동추출 · 게재정보(방문 시 인증서 원본 확인)</span></div>`;
      if (ex.oemOdm.length) html += `<div class="hp-row"><i>생산모델</i><span>${ex.oemOdm.map((o) => `<b class="hp-tag">${esc(o)}</b>`).join(' ')}</span></div>`;
      if (ex.certs.length) html += `<div class="hp-row"><i>인증</i><span>${ex.certs.map((c) => `<b class="hp-cert">${esc(c)}</b>`).join(' ')}</span></div>`;
      if (ex.capa.length) html += `<div class="hp-row"><i>생산능력</i><ul class="hp-capa">${ex.capa.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
      html += `</div>`;
    } else {
      html += `<div class="hp-ext-none">첫 화면에는 인증·생산능력 문구가 없습니다. 안쪽 쪽에서 찾은 내용은 아래 심층분석에 있습니다.</div>`;
    }
  } else {
    // 왜 확정 못 했는지 밝힌다 — 후보가 없어서인지, 있는데 근거가 약해서인지는 대응이 다르다.
    html += `<div class="hp-none">${esc(hp.reason || '확인된 홈페이지가 없습니다')}`
      + `<br>아래 후보를 직접 확인하거나, 심층분석의 <b>주소 직접 입력</b>을 쓰세요.</div>`;
    const sk = hp.skipped && Object.keys(hp.skipped).length
      ? Object.entries(hp.skipped).map(([k, v]) => `${k} ${v}`).join(' · ') : null;
    if (sk) html += `<div class="hp-skip">제외한 검색결과: ${esc(sk)} — 채용·집계·제작대행 사이트는 업체 홈페이지가 아니라 후보에서 뺍니다.</div>`;
  }
  const others = (hp.candidates || []).filter((c) => (!p || c.host !== p.host) && hpMaybe(c, currentReport && currentReport.meta && currentReport.meta.vendor_name));
  if (others.length) {
    html += `<details class="hp-cands-d"><summary>다른 후보 ${others.length}곳 보기</summary><div class="hp-cands">` + others.map((c) =>
      `<a href="${esc(c.url)}" target="_blank" rel="noopener" class="hp-cand">${esc(c.host)}${c.matches.length ? ` <b>${c.matches.join('·')}</b>` : ''}${c.score ? ` <em>${c.score}점</em>` : ''}</a>`).join('') + `</div></details>`;
  }
  box.innerHTML = html;
}

// ── 공식 API와 홈페이지 주장 대조 ──
// 홈페이지 문구는 회사가 스스로 쓴 것이라 사실 확인이 안 된다. 같은 항목을 공공 API가
// 알고 있다면 그쪽이 정답이다. 특히 CGMP는 식약처 적합업소 명단이 유일한 근거인데,
// 사이트 문구만 보고 인증으로 표시하면 미인증 업체가 인증 업체로 뒤바뀐다.
function reconcileDeep(state, report) {
  const d = state && state.data;
  if (!d) return state;
  const conflicts = [];
  // 식약처 GMP 조회 결과 — src_status의 gmp 항목이 판정 근거
  const gmpSrc = ((report.meta && report.meta.src_status) || []).find((x) => x.key === 'gmp');
  const gmpListed = !!(gmpSrc && gmpSrc.ok && !gmpSrc.warn);
  const gmpChecked = !!gmpSrc;
  const claimsCgmp = (arr) => (arr || []).some((c) => /CGMP|우수화장품/i.test(typeof c === 'string' ? c : c.label));
  if (gmpChecked && !gmpListed && (claimsCgmp(d.quality_certifications) || claimsCgmp(d.tabs && d.tabs.cert))) {
    conflicts.push({
      label: 'CGMP',
      detail: '홈페이지에는 CGMP 관련 문구가 있으나 식약처 CGMP 적합업소 명단에는 없습니다. '
        + '해외 cGMP·원료 인증·계획 단계를 가리키는 문구일 수 있습니다 — 방문 시 인증서 원본과 적용 범위를 확인하세요.',
    });
    // 사실 필드에서는 뺀다. 명단이 정답이고, 여기 남으면 미인증 업체가 인증 업체로 보인다.
    if (d.quality_certifications) {
      d.quality_certifications = d.quality_certifications.filter((c) => !/CGMP|우수화장품/i.test(c));
      if (!d.quality_certifications.length) d.quality_certifications = null;
    }
    if (d.tabs && Array.isArray(d.tabs.cert)) {
      d.tabs.cert = d.tabs.cert.map((c) => (/CGMP|우수화장품/i.test(c.label)
        ? { ...c, level: 'conflict', why: '식약처 적합업소 명단에 없음' } : c));
    }
  }
  state.conflicts = conflicts.length ? conflicts : null;
  return state;
}

// ── 🔬 홈페이지 심층분석 — 실제 생산 CAPA·인증 구조화 추출 ──
// 기본: 무료 키워드 휴리스틱(API키 불필요). 옵션: ANTHROPIC_API_KEY가 있으면 LLM 웹조사로 보강.
async function siteDeepExtract(name, url) {
  const res = await proxyOnlyGet('siteExtract', { name: name || '', url: url || '' });
  return res && res.data ? res.data : null;
}
// 오케스트레이터: 휴리스틱(항상) + LLM(키 있을 때) 병합. LLM 값 우선, 공백은 휴리스틱으로 채움.
async function siteDeepAnalyze(name, hpUrl, seeds, opts = {}) {
  const heur = await siteDeepHeuristic(name, hpUrl, seeds).catch(() => null);
  let llm = null, llmErr = null;
  // 조회 때 자동으로 돌릴 때는 무료 키워드 분석만 — AI 웹조사(유료 호출)는 버튼을 눌렀을 때만
  if (!opts.noLlm) { try { llm = await siteDeepExtract(name, hpUrl); } catch (e) { llmErr = e && e.message ? e.message : String(e); } }
  const data = mergeDeep(llm, heur && heur.data ? heur.data : null);
  const source = llm ? (heur && heur.data ? 'ai+kw' : 'ai') : 'kw';
  const base = (heur && heur.base) || hpUrl || null;
  const ocrCands = (heur && heur.ocrCands) || [];
  if (!data) return { source, base, err: (heur && heur.reason) || llmErr || '추출 결과 없음', keyless: !llm, ocrCands };
  return { data, source, base, pages: heur && heur.pages, harvest: heur && heur.harvest, ocrCands };
}
const SITE_DEEP_FIELDS = [
  { key: 'keywords', label: '추출 키워드', kind: 'chips' },
  // 설비 추정은 전용 UI로 그리지만, '결과 있음' 판정에 포함돼야 하므로 목록에 둔다
  { key: 'equipment_inferred', label: '생산설비 추정', kind: 'skip' },
  { key: 'business_type', label: '사업 유형', kind: 'chips', hot: true },
  { key: 'quality_certifications', label: '품질·인증', kind: 'chips', hot: true },
  { key: 'product_categories', label: '제형 카테고리', kind: 'chips' },
  { key: 'export_markets', label: '수출국', kind: 'chips' },
  { key: 'production_items', label: '대표 생산품·사례', kind: 'list' },
  { key: 'equipment', label: '생산 설비', kind: 'list' },
  { key: 'production_sites', label: '생산 사업장', kind: 'list' },
  { key: 'rnd_centers', label: 'R&D 연구소', kind: 'list' },
  { key: 'notable', label: '특이사항', kind: 'list' },
  { key: 'hq_address', label: '본사 주소', kind: 'text' },
  { key: 'phone', label: '대표번호', kind: 'text' },
];
function siteDeepCell(val, kind, hot) {
  const empty = val == null || (Array.isArray(val) && !val.length) || val === '';
  if (empty) return '<span class="sd-empty">—</span>';
  if (kind === 'chips') {
    const arr = Array.isArray(val) ? val : [val];
    return `<div class="sd-chips">${arr.map((x) => `<span class="sd-chip${hot ? ' hot' : ''}">${esc(String(x))}</span>`).join('')}</div>`;
  }
  if (kind === 'list') {
    const arr = Array.isArray(val) ? val : [val];
    return `<ul class="sd-list">${arr.map((x) => `<li>${esc(String(typeof x === 'object' ? JSON.stringify(x) : x))}</li>`).join('')}</ul>`;
  }
  return `<span class="sd-text">${esc(String(val))}</span>`;
}
function domainOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return String(u || ''); } }
const SD_SRC_TAG = { kw: '키워드 기반(무료)', ai: 'AI 웹조사', 'ai+kw': 'AI+키워드' };
// 수동 주소 입력 UI — 홈페이지 추적 실패/오탐 시 사용자가 직접 주소를 넣어 재분석
function sdManualRow(base) {
  return `<div class="sd-manual">` +
    `<label>홈페이지 주소 직접 입력</label>` +
    `<div class="sd-manual-in">` +
    `<input type="url" class="sd-url" placeholder="https://example.co.kr" value="${esc(base || '')}">` +
    `<button type="button" class="sd-go">이 주소로 분석</button>` +
    `</div>` +
    `<span class="sd-hint">추적이 실패했거나 다른 사이트가 잡혔을 때, 정확한 주소를 넣고 다시 분석하세요.</span>` +
    `</div>`;
}
const certUntil = (o) => (!o.until ? '' : o.until < new Date().toISOString().slice(0, o.until.length) ? `<b class="sd-late">${esc(o.until)} 지남</b>` : `${esc(o.until)}까지`);
function renderSiteDeepInto(box, state) {
  if (state.loading) {
    box.innerHTML = '<h4>홈페이지 심층분석 <span>홈페이지 조사 중…</span></h4>' +
      '<div class="sd-load">본문·메타·임베드 JSON·이미지 정보까지 훑어 키워드를 추출하고 있습니다…</div>';
    return;
  }
  const srcTag = state.source ? `<b class="sd-tag">${esc(SD_SRC_TAG[state.source] || state.source)}</b>` : '';
  if (state.err && !state.data) {
    box.innerHTML = `<h4>홈페이지 심층분석 ${srcTag}</h4>` +
      `<div class="sd-none">${esc(state.err)}</div>` + ocrBlockHtml(state) + sdManualRow(state.base);
    return;
  }
  const d = state.data;
  if (!d) { box.innerHTML = `<h4>홈페이지 심층분석 ${srcTag}</h4><div class="sd-none">추출 결과 없음</div>` + ocrBlockHtml(state) + sdManualRow(state.base); return; }
  const rows = SITE_DEEP_FIELDS
    .map((f) => ({ f, has: !(d[f.key] == null || (Array.isArray(d[f.key]) && !d[f.key].length) || d[f.key] === '') }))
    .filter((r) => r.has);
  let html = `<h4>홈페이지 심층분석 ${srcTag}<span>홈페이지 게재 정보 · 참고용(방문 시 원본 확인)</span></h4>`;
  // 수집 방식 안내 — 이미지 전용/SPA라 웹검색으로 보완했다면 명시(신뢰도 판단용)
  const hv = state.harvest;
  if (hv && (hv.thin || hv.webFallback)) {
    html += `<div class="sd-warnline">${hv.webFallback
      ? ic('tri') + '페이지 본문이 적어(자바스크립트 렌더링·이미지 전용) <b>키워드에 한해</b> 웹 검색 결과를 보탰습니다. ' +
        '인증·주소·사업장 등 <b>사실 항목은 홈페이지 본문에서만</b> 추출합니다.'
      : ic('tri') + '페이지 본문이 적어 메타·이미지·임베드 데이터에서 보조 추출했습니다.'}</div>`;
  }
  // 공식 API와 어긋나는 주장은 맨 위에 — 아래 목록만 보면 인증 보유로 오해한다
  if (state.conflicts && state.conflicts.length) {
    html += '<div class="sd-conflict">' + state.conflicts.map((c) =>
      `<b>${ic('tri')}${esc(c.label)} — 공식자료와 불일치</b><i>${esc(c.detail)}</i>`).join('') + '</div>';
  }
  // 수집 범위 — 몇 페이지를 봤는지 알아야 '없다'는 결과를 믿을 수 있다
  if (Array.isArray(state.pages) && state.pages.length) {
    const V = (hv && hv.via) || {};
    html += `<div class="sd-scope">${hv && hv.siteType ? `<b class="sd-type">${esc(hv.siteType.label)}</b> ` : ''}수집 ${state.pages.length}개 페이지`
      + (V.sitemap ? ` (사이트맵 ${V.sitemap})` : '') + (V.depth2 ? ` · 하위 메뉴 ${V.depth2}` : '')
      + (hv && hv.pdfs && hv.pdfs.length ? ` · PDF ${hv.pdfs.map((x) => `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(String(x.name || 'PDF').slice(0, 24))}</a>`).join(', ')}` : '')
      + (state.ocr ? ` · 이미지 글자 ${state.ocr.read}장` : '')
      + (hv && hv.chars ? ` · 본문 ${Math.round(hv.chars / 1000)}천자` : '')
      + ` <em>이 범위 안에서 찾은 내용입니다</em></div>`;
  }
  const tabs = d.tabs || {};
  const certs = tabs.cert || [];
  const certTerms = tabs.certTerms || [];
  const equip = tabs.equip || [];
  const equipTerms = tabs.equipTerms || [];
  const capa = tabs.capa || [];
  const nTerms = (list) => list.reduce((s, g) => s + g.terms.length, 0);
  // 사이트에 실제 표기된 용어를 그룹별 칩으로
  // 용어마다 어디서 나왔는지(본문·PDF·이미지) — 두 종류 이상에서 나오면 「교차 확인」
  const TS = d.termSrc || {};
  const SRCN = { html: '본문', pdf: 'PDF', img: '이미지' };
  const termChip = (t) => {
    const k = String(t).replace(/\s*\(이미지\)$/, '').toLowerCase().replace(/\s/g, '');
    const a = TS[k] || [], kinds = [...new Set(a.map((x) => x.kind))];
    const href = a[0] ? a[0].u : null;
    const lab = `${esc(String(t).replace(/\s*\(이미지\)$/, ''))}<i>${kinds.length ? kinds.map((x) => SRCN[x] || x).join('·') : /\(이미지\)$/.test(t) ? '이미지' : '본문'}</i>${kinds.length >= 2 ? '<b class="lex-x" title="두 종류 이상의 자료에서 확인">교차</b>' : ''}`;
    return href ? `<a class="lex-chip" href="${esc(href)}" target="_blank" rel="noopener" title="${esc(href)}">${lab}</a>` : `<span class="lex-chip">${lab}</span>`;
  };
  const termBlock = (list, note) => list.length
    ? list.map((g) => `<div class="sd-sec">${esc(g.grp)} <em>${g.terms.length}건</em></div>` +
        `<div class="lex-chips">${g.terms.map(termChip).join('')}</div>`).join('') +
      (note ? `<div class="sd-mini">${note}</div>` : '')
    : '';
  const eqi = d.equipment_inferred;
  // 기타 탭에 들어갈 나머지 필드(인증·설비·CAPA 전용 항목 제외)
  const ETC_SKIP = new Set(['keywords', 'equipment_inferred', 'quality_certifications', 'equipment']);
  const etcRows = rows.filter(({ f }) => !ETC_SKIP.has(f.key));
  const kw = d.keywords || [];

  if (!rows.length && !certs.length && !equip.length && !capa.length) {
    html += '<div class="sd-none">생산·인증 정보를 확인하지 못했습니다.</div>';
  } else {
    const CONF = { high: ['확실', 'ec-high'], mid: ['추정', 'ec-mid'], low: ['약한 추정', 'ec-low'] };
    // ── 탭 헤더 ──
    const defs = [
      { id: 'cert', label: '인증', n: certs.length + nTerms(certTerms) + (d.certDocs || []).length },
      { id: 'equip', label: '설비', n: equip.length + nTerms(equipTerms) },
      { id: 'capa', label: '생산CAPA', n: capa.length },
      { id: 'etc', label: '기타', n: etcRows.length + (kw.length ? 1 : 0) },
    ];
    const first = (defs.find((t) => t.n > 0) || defs[0]).id;
    html += '<div class="sd-tabs" role="tablist">' + defs.map((t) =>
      `<button type="button" class="sd-tab${t.id === first ? ' on' : ''}" data-tab="${t.id}">` +
      `${esc(t.label)}<span>${t.n}</span></button>`).join('') + '</div>';

    // ── ① 인증 ──
    html += `<div class="sd-pane${'cert' === first ? ' on' : ''}" data-pane="cert">`;
    const docs = d.certDocs || [];
    if (!certs.length && !certTerms.length && !docs.length) html += '<div class="sd-none">홈페이지에서 인증 표기를 찾지 못했습니다.</div>';
    else {
      if (docs.length) html += `<div class="sd-sec">인증서 그림에서 읽은 내용 <em>${docs.length}건</em></div><table class="sd-docs"><thead><tr><th>문서</th><th>번호</th><th>유효기간</th></tr></thead><tbody>${docs.map((o) => `<tr><td><a href="${esc(o.u)}" target="_blank" rel="noopener">${esc(o.n)}</a></td><td>${o.no ? `제${esc(o.no)}호` : ''}</td><td>${certUntil(o)}</td></tr>`).join('')}</tbody></table><div class="sd-mini">그림 글자를 읽은 값이라 숫자가 틀릴 수 있습니다. 문서 이름을 누르면 원본 그림이 열립니다. 기한이 지난 것은 홈페이지에 옛 인증서가 올라가 있을 뿐일 수 있으니 갱신본을 요청하세요.</div>`;
      const byGrp = {};
      certs.forEach((c) => { (byGrp[c.grp || '기타'] = byGrp[c.grp || '기타'] || []).push(c); });
      for (const [grp, list] of Object.entries(byGrp)) {
        html += `<div class="sd-sec">${esc(grp)}</div><ul class="cert-list">` + list.map((c) =>
          `<li class="cert-${esc(c.level || 'own')}"><span class="cert-b">${esc(c.label)}</span>` +
          (c.level && c.level !== 'own' ? `<span class="cert-lv">${esc({ conflict: '공식자료와 불일치', mention: '언급만 확인', weak: '근거 약함' }[c.level] || c.level)}</span>` : '') +
          (c.why ? `<i class="cert-why">${esc(c.why)}</i>` : '') +
          (c.evidence ? `<em>${esc(c.evidence)}${c.page ? ` <a href="${esc(c.page)}" target="_blank" rel="noopener">출처</a>` : ''}</em>` : '') + `</li>`).join('') + '</ul>';
      }
      // 사이트에 그대로 적혀 있던 품질시스템·밸리데이션·규제 용어
      html += termBlock(certTerms, '사이트에 표기된 용어를 그대로 회수한 것입니다(원문 표현).');
      html += '<div class="sd-mini">게재 표기 기준 — 인증서 원본·유효기간·적용범위는 방문 시 확인하세요.</div>';
    }
    html += '</div>';

    // ── ② 설비 ──
    html += `<div class="sd-pane${'equip' === first ? ' on' : ''}" data-pane="equip">`;
    if (eqi && (eqi.vendors || []).length) {
      html += `<div class="eq-vend">가마·설비 제조사 단서: ` +
        eqi.vendors.map((v) => `<b>${esc(v.name)}</b><span>(${esc(v.where)})</span>`).join(' ') + `</div>`;
    }
    // 사이트에 실제로 적힌 설비명(제조/충전/포장/품질시험/시설) — 가장 구체적인 근거라 먼저
    html += termBlock(equipTerms, '사이트에 표기된 설비명을 그대로 회수한 것입니다(원문 표현).');
    if (!equip.length && !equipTerms.length) html += '<div class="sd-none">충전·제조 설비 언급을 찾지 못했습니다.</div>';
    else if (!equip.length) { /* 어휘 매칭만 있는 경우 — 위 목록으로 충분 */ }
    else {
      html += '<div class="sd-sec">설비 유형 판정 <em>본문·이미지 대조</em></div>';
      const order = ['충전', '제조', '포장', '부대'];
      const byGrp = {};
      equip.forEach((e) => { (byGrp[e.grp] = byGrp[e.grp] || []).push(e); });
      for (const grp of order) {
        const list = byGrp[grp]; if (!list || !list.length) continue;
        html += `<div class="sd-sec">${esc(grp)} 설비 <em>${list.length}종</em></div><ul class="eq-list">` +
          list.map((it) => {
            const [lbl, cls] = CONF[it.confidence] || CONF.low;
            return `<li><span class="eq-conf ${cls}">${lbl}</span>` +
              `<span class="eq-name">${esc(it.label)}</span>` +
              `<span class="eq-basis">${esc(it.basis)}</span>` +
              `<div class="eq-ev">${(it.evidence || []).map((e) => esc(e)).join(' · ')}</div></li>`;
          }).join('') + '</ul>';
      }
      html += `<div class="sd-mini">이미지 ${eqi ? (eqi.imageCount || 0) : 0}장의 이름과 본문 문구로 판정했습니다${state.ocr ? ` · 글자는 ${state.ocr.tried}장을 읽었습니다` : ''}. 실물·대수는 방문 확인.</div>`;
    }
    html += '</div>';

    // ── ③ 생산 CAPA ──
    html += `<div class="sd-pane${'capa' === first ? ' on' : ''}" data-pane="capa">`;
    if (!capa.length) html += '<div class="sd-none">생산능력 수치를 찾지 못했습니다 — 월/일 생산량·라인 수는 방문 시 직접 확인하세요.</div>';
    else {
      const byKind = {};
      capa.forEach((c) => { (byKind[c.kind] = byKind[c.kind] || []).push(c); });
      html += '<ul class="capa-list">';
      for (const [kind, list] of Object.entries(byKind)) {
        list.slice(0, 6).forEach((c) => {
          html += `<li><span class="capa-kind">${esc(kind)}</span>` +
            `<span class="capa-val">${esc(c.value)}</span>` +
            `<div class="capa-ctx">…${esc(c.context)}…${c.page ? ` <a href="${esc(c.page)}" target="_blank" rel="noopener">출처</a>` : ''}</div></li>`;
        });
      }
      html += '</ul><div class="sd-mini">홈페이지 게재 수치 — 설계 CAPA와 실가동은 다를 수 있습니다. 가동률·MOQ·리드타임은 방문 확인.</div>';
    }
    html += '</div>';

    // ── ④ 기타 ──
    html += `<div class="sd-pane${'etc' === first ? ' on' : ''}" data-pane="etc">`;
    if (kw.length) {
      const max = Math.max(...kw.map((k) => (typeof k === 'object' ? k.score : 1) || 1));
      const chip = (k) => {
        const w = typeof k === 'object' ? k.word : k;
        const s = typeof k === 'object' ? (k.score || 1) : 1;
        const lv = s >= max * 0.6 ? ' kw-hi' : (s >= max * 0.3 ? ' kw-mid' : '');
        return `<span class="sd-kw${lv}" title="빈도 점수 ${s}">${esc(String(w))}</span>`;
      };
      const groups = categorizeKeywords(kw);
      html += `<div class="sd-kwbox"><i>추출 키워드 <em>빈도 상위 ${kw.length}개 · 성격별 분류</em></i>`;
      groups.forEach((g) => {
        html += `<div class="kw-cat">${esc(g.cat)} <b>${g.items.length}</b></div>` +
          `<div class="sd-kws">${g.items.map(chip).join('')}</div>`;
      });
      html += '</div>';
    }
    if (etcRows.length) {
      html += '<div class="sd-grid">' + etcRows.map(({ f }) =>
        `<div class="sd-row${f.hot ? ' hot' : ''}"><i>${esc(f.label)}</i><div class="sd-v">${siteDeepCell(d[f.key], f.kind, f.hot)}</div></div>`).join('') + '</div>';
    }
    if (!kw.length && !etcRows.length) html += '<div class="sd-none">추가 정보 없음</div>';
    html += '</div>';

    if (state.base) html += `<div class="sd-foot">출처: <a href="${esc(state.base)}" target="_blank" rel="noopener">${esc(domainOf(state.base))}</a>` +
      `${state.pages && state.pages.length > 1 ? ` 외 ${state.pages.length - 1}개 페이지` : ''}${state.source === 'kw' ? ' · 키워드 자동추출' : ''}</div>`;
  }
  html += ocrBlockHtml(state);
  html += sdManualRow(state.base);
  box.innerHTML = html;
}

// 방문지 주소 선택 — 제조소(식약처) > 본점(금융위) > 사업장(연금) 순
// 공유용 기본정보 글 + 다시 조회 링크
const SHARE_KEYS = ['대표자', '사업자등록번호', '법인등록번호', '사업자 상태', '설립일 / 등록일', '업종', '본점주소', '제조업 등록', '공장/제조소 소재지', 'CGMP 적합업소', '공장 연락처'];
function shareBasicText(report) {
  const M = report.meta || {};
  const all = [...(report.basic || []), ...(report.capacity || [])];
  const val = (k) => { const f = all.find((x) => x.key === k); return f && f.value != null && f.value !== '' ? String(f.value).replace(/\s+/g, ' ').trim() : null; };
  const name = M.vendor_name || '';
  const bz = String(val('사업자등록번호') || '').replace(/\D/g, '');
  const url = `${location.origin}${location.pathname}?q=${encodeURIComponent(name)}${bz.length === 10 ? `&bno=${bz}` : ''}`;
  const lines = SHARE_KEYS.map((k) => [k, val(k)]).filter(([, v]) => v).map(([k, v]) => `· ${k}: ${v.length > 160 ? `${v.slice(0, 157)}…` : v}`);
  const day = String(M.query_at || new Date().toISOString()).slice(0, 10);
  return { title: `${name} 기본정보`, url,
    text: [`[화장품 제조업체 기본정보] ${name}`, ...lines, `(조회일 ${day} · 공공데이터 기준)`, `다시 조회: ${url}`].join('\n') };
}
async function shareBasic(report, btn) {
  const S = shareBasicText(report);
  const done = (t) => { const o = btn.textContent; btn.textContent = t; btn.classList.add('is-done'); setTimeout(() => { btn.textContent = o; btn.classList.remove('is-done'); }, 1800); };
  // 휴대폰은 공유 시트(카톡·문자 등), 그 밖에는 클립보드로 복사한다
  if (navigator.share) {
    try { await navigator.share({ title: S.title, text: S.text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(S.text); done('복사했습니다'); }
  catch { window.prompt('아래 내용을 복사해 공유하세요', S.text); }
}
function visitAddress(report) {
  const fields = [...(report.basic || []), ...(report.capacity || [])];
  const val = (k) => { const f = fields.find((x) => x.key === k); return f && f.value ? f.value : null; };
  return firstSite(val('공장/제조소 소재지')) || val('본점주소') || val('사업장 주소 (연금기준)') || null;
}

// ★ 핵심 요약 밴드 — 방문 판단에 가장 중요한 사실을 큰 타일로 최상단 노출
// ── 종합판정 카드 ──
// 등급 글자 하나만 크게 띄우던 자리다. 'B'만 봐서는 무엇을 하라는 건지 알 수 없어서,
// 판정 문구와 근거 한 줄을 함께 낸다. 그리고 종합판정(업체를 방문할 만한가)과
// 데이터 등급(그 숫자를 얼마나 믿을 수 있나)은 다른 이야기라 화면에서도 갈라 놓는다.
const VERDICT = {
  A: { label: '방문 우선 검토', tone: 'good' },
  B: { label: '방문 검토 가능', tone: 'good' },
  C: { label: '위험 신호 — 확인 후 판단', tone: 'warn' },
  D: { label: '검토불가', tone: 'muted' },
};
// ── 종합판정(질적 기준) ──
// 예전 판정은 '값이 확인된 항목들의 신뢰도 가운데 값'이었다. 자료가 많으면 회수 이력이 있어도 A가
// 나왔고, A가 '좋은 업체'로 읽혀 오해를 샀다. 이제 자료의 양이 아니라 공식 원부 자료로 확인된
// 사실만으로 정한다. 각 기준은 공식 기관 자료(식약처·의약품안전나라·국세청·금융위)에서만 읽는다.
//   검토불가  제조업 허가 미확인 · 휴업/폐업 · 사업자번호 미확보(업체를 특정할 수 없음)
//   C        허가·영업 중이나 중대 위험 — 최근 3년 중대 회수(1·2등급/미생물·이물 등) 또는 회수 2건↑ · 자본잠식
//   A        중대 위험 없음 + CGMP 적합 + 주의 신호 없음
//   B        중대 위험 없음 — CGMP 미등재이거나, CGMP가 있어도 주의 신호가 있음
//   주의 신호  최근 3년 경미 회수 1건 · 부채비율 400% 초과 · 사업자 상태 조회 불가 · 공장 소재지 번지 미확인
const recentYears = (d, y) => { const t = Date.parse(String(d || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')); return isFinite(t) && Date.now() - t <= y * 365.25 * 864e5; };
function qualityGrade(report) {
  const B = report.basic || [], C = report.capacity || [];
  const v = (arr, k) => { const x = arr.find((y) => y.key === k); return x && x.value ? String(x.value) : ''; };
  const licensed = !!v(B, '제조업 등록');
  const stt = v(B, '사업자 상태');
  const bz = v(B, '사업자등록번호').replace(/\D/g, '');
  const cgmp = !!v(C, 'CGMP 적합업소');
  const rc = (report.recalls || []).filter((r) => recentYears(r.date, 3));
  const rcSevere = rc.filter((r) => r.severe);
  const fh = report.finance_health || null;
  const site = v(C, '실제 공장 소재지 (선정)') || firstSite(v(B, '공장/제조소 소재지'));
  const checks = [];   // { k: 기준, ok: true/false/null, t: 내용 }
  const add = (k, ok, t, kind) => checks.push({ k, ok, t, kind });
  // ① 검토 전제
  add('제조업 허가', licensed, licensed ? '식약처·의약품안전나라 화장품 제조업 허가 확인' : '화장품 제조업 허가를 확인하지 못함', 'gate');
  const closed = /휴업|폐업/.test(stt);
  add('사업자 상태', closed ? false : (stt ? true : null), closed ? `국세청 기준 ${stt}` : (stt ? `국세청 ${stt}` : '국세청 상태 조회 불가'), 'gate');
  add('업체 특정', bz.length === 10, bz.length === 10 ? '사업자번호 확보' : '사업자번호를 확보하지 못해 업체를 특정할 수 없음', 'gate');
  // ② 중대 위험
  const rcBad = rcSevere.length > 0 || rc.length >= 2;
  add('최근 3년 회수', rcBad ? false : (rc.length === 1 ? null : true),
    rcBad ? `회수·판매중지 ${rc.length}건${rcSevere.length ? ` (중대 ${rcSevere.length}건)` : ''}` : rc.length === 1 ? '경미 회수 1건(표시기재 등)' : '없음', 'risk');
  const capImpair = !!(fh && fh.equity != null && fh.equity <= 0);
  const debtHigh = !!(fh && fh.debtRatio != null && fh.debtRatio > 400);
  add('재무 건전성', capImpair ? false : (debtHigh ? null : true),
    capImpair ? '자본잠식(자본총계 ≤ 0)' : debtHigh ? `부채비율 ${fh.debtRatio}%` : fh ? `부채비율 ${fh.debtRatio != null ? fh.debtRatio + '%' : '—'}` : '공시 재무 없음(판정에 쓰지 않음)', 'risk');
  // 공식 위험 — 법원 회생·파산 공고(최근 3년, 상호 일치) · 식약처 업무정지·등록취소는 C, 그 밖의 행정처분은 주의
  const MA = (report.meta && report.meta.admin) || null, MC = (report.meta && report.meta.court) || null;
  const courtBad = !!(MC && MC.recent);
  const admBad = !!(MA && MA.heavy), admWarn = !!(MA && MA.n && !MA.heavy);
  if (MC) add('법원 회생·파산', courtBad ? false : (MC.hits && MC.hits.length ? null : true), courtBad ? `최근 3년 공고 ${MC.recent}건(상호 일치 — 사건번호로 확인)` : MC.hits && MC.hits.length ? '3년 지난 공고만 있음' : '공고 없음', 'risk');
  if (MA) add('식약처 행정처분', admBad ? false : (admWarn ? null : true), admBad ? `업무정지·등록취소 ${MA.heavy}건 공개 중` : admWarn ? `공개 중 ${MA.n}건(광고·판매 정지 등)` : '공개 중인 처분 없음', 'risk');
  // 웹 위험 신호(회생·파산·영업정지 등) — 공식 확인 전이라 C로 내리지는 않지만, A는 막고 '중대 위험 없음'이라고 쓰지 않는다
  const webHigh = (report.web_risk || []).filter((w) => w.sev === 'high');
  if ((report.web_risk || []).length) add('웹 위험 신호', webHigh.length ? null : true,
    webHigh.length ? `${webHigh.map((w) => w.kind).join(' · ')} — 웹 문구, 공식 확인 필요` : `${report.web_risk.map((w) => w.kind).join(' · ')}(경미) — 확인사항으로 올림`, 'risk');
  // 재무위험 보도(적자·자본잠식·상장폐지 등) — 공시 재무가 없는 비외감 법인은 기사만이 재무 신호다.
  // 모나미코스메틱: 모회사 상장폐지 위기·3년 연속 적자 기사가 수집됐는데도 A(중대 위험 없음)가 나왔다. 2건 이상이면 A를 막는다.
  const finNews = typeof bfFinRisk === 'function' ? bfFinRisk(report) : null;
  const finWarn = !!(finNews && finNews.n >= 2);
  if (finNews) add('재무위험 보도', finWarn ? null : true, `${finNews.n}건${finWarn ? ' — 공시 재무로 확인 필요' : '(1건) — 확인사항으로 올림'}`, 'risk');
  // ③ 우수 기준
  add('CGMP', cgmp, cgmp ? '식약처 CGMP 적합업소' : '미등재', 'plus');
  add('공장 소재지', isFullAddr(site) ? true : null, isFullAddr(site) ? '번지까지 확인' : '번지까지 확인 못 함', 'plus');
  // 고용·산재보험·대기배출 — 있으면 근거를 더하고, 이상 신호일 때만 주의. 자료가 없다는 이유로는 낮추지 않는다.
  const W = report.meta && report.meta.workforce, AIR = report.meta && report.meta.air;
  const wfWarn = !!(W && W.noMfg);
  if (W) add('제조 인력', wfWarn ? null : true, wfWarn ? '보험상 화장품 제조 사업장 없음 — 직접 제조 여부 확인'
    : `제조소 보험 사업장 ${W.mfg}명${W.mfgNames && W.mfgNames.length ? ` (${W.mfgNames.slice(0, 2).join(', ')})` : ''}${W.indOdd ? ' · 보험 업종명은 화장품 제조가 아님(판정에 쓰지 않음)' : ''}`, 'plus');
  const airCur = AIR ? (AIR.rows || []).filter((r) => r.atSite) : [];
  const airWarn = airCur.length > 0 && airCur.every((r) => r.isClosed);
  const wfAt = !!(W && W.matched);
  if (W || AIR) {
    const bits = [wfAt ? '제조소 주소에 보험 사업장' : '', airCur.some((r) => !r.isClosed) ? '대기배출 신고(영업)' : ''].filter(Boolean);
    add('공장 가동', airWarn ? null : (bits.length ? true : null),
      airWarn ? '지금 제조소 주소의 대기 배출시설이 폐업·휴업' : bits.length ? bits.join(' + ') : '가동 근거 자료 없음(판정에 쓰지 않음)', 'plus');
  }

  let grade, why;
  if (!licensed) { grade = 'D'; why = '제조업 허가 미확인'; }
  else if (closed) { grade = 'D'; why = `${stt}`; }
  else if (bz.length !== 10) { grade = 'D'; why = '업체를 특정할 수 없음'; }
  else if (rcBad || capImpair || courtBad || admBad) { grade = 'C'; why = [rcBad ? '최근 3년 중대 회수' : '', capImpair ? '자본잠식' : '', courtBad ? '법원 회생·파산 공고' : '', admBad ? '식약처 업무정지·등록취소' : ''].filter(Boolean).join(' · '); }
  else {
    const cautions = [rc.length === 1 ? '경미 회수 1건' : '', debtHigh ? `부채비율 ${fh.debtRatio}%` : '', !stt ? '사업자 상태 조회 불가' : '', !isFullAddr(site) ? '공장 번지 미확인' : '',
      wfWarn ? '보험상 제조 인력 없음' : '', airWarn ? '제조소 배출시설 폐업·휴업' : '', webHigh.length ? `웹 위험 신호(${webHigh.map((w) => w.kind).join('·')})` : '', admWarn ? `식약처 행정처분 ${MA.n}건` : '', finWarn ? `재무위험 보도 ${finNews.n}건` : ''].filter(Boolean);
    const head = webHigh.length ? '웹 위험 신호 확인 전' : '중대 위험 없음';
    if (cgmp && !cautions.length) { grade = 'A'; why = 'CGMP 적합 · 중대 위험 없음'; }
    else { grade = 'B'; why = cgmp ? `CGMP 적합이나 주의: ${cautions.join(' · ')}` : `${head} · CGMP 미등재${cautions.length ? ` · 주의: ${cautions.join(' · ')}` : ''}`; }
  }
  // 자료 신뢰도(참고) — 예전 판정 방식. 확인된 항목들의 출처 등급 가운데 값
  const ord = { A: 0, B: 1, C: 2, D: 3 };
  const gs = [...B, ...C, ...(report.finance || [])].filter((x) => !x.data_gap).map((x) => ord[x.grade]).filter((x) => x != null).sort((a, b) => a - b);
  const dataGrade = gs.length ? ['A', 'B', 'C', 'D'][gs[Math.floor(gs.length / 2)]] : 'D';
  // A까지 남은 조건 — 게이지 아래에 '무엇이 있으면 한 단계 오르는지'를 적는다
  const caut = [rc.length === 1 ? '경미 회수 1건' : '', debtHigh ? `부채비율 ${fh.debtRatio}%` : '', !stt ? '사업자 상태 조회' : '', !isFullAddr(site) ? '공장 번지 확인' : '',
    wfWarn ? '보험상 제조 인력' : '', airWarn ? '제조소 배출시설 가동' : '', webHigh.length ? '웹 위험 신호 해소' : '', admWarn ? '행정처분 공개 기간 경과' : '', finWarn ? '재무 건전성 확인' : ''].filter(Boolean);
  const toA = grade === 'A' ? [] : grade === 'D' ? [why] : [...(grade === 'C' ? [why] : []), ...(cgmp ? [] : ['CGMP 적합']), ...caut];
  return { grade, why, checks, dataGrade, toA };
}
window.qualityGrade = qualityGrade;
function verdictReason(report) {
  const B = report.basic || [], C = report.capacity || [];
  const has = (arr, k) => { const x = arr.find((v) => v.key === k); return x && x.value ? x.value : null; };
  const ups = [], downs = [];
  if (has(B, '제조업 등록')) ups.push('식약처 화장품 제조업 등록');
  if (has(C, 'CGMP 적합업소')) ups.push('CGMP 적합업소');
  if (has(B, '공장/제조소 소재지')) ups.push('제조소 주소 확인');
  const hire = report.hiring;
  if (hire && hire.ok && hire.posts && hire.posts.length) ups.push('최근 채용활동 확인');
  const ins = report.insights && report.insights.assessment;
  if (ins && ins.level === 'good') ups.push('대외활동 확인');
  (report.risk_flags || []).forEach((r) => downs.push(r.type));
  const gaps = [...B, ...C, ...(report.finance || [])].filter((x) => x.data_gap).length;
  if (gaps) downs.push(`공개자료 미확인 ${gaps}건`);
  return { ups, downs };
}
// '약 162km · 차량 3시간 20분' → 앞줄 '약 162km' / 아랫줄 '차량 3h20m'
// 시간 표기를 그대로 쓰면 좁은 화면에서 한 줄이 칸을 넘는다. 뜻은 그대로 두고 길이만 줄인다.
const distMain = (v) => String(v).split('·')[0].trim();
function distSub(v) {
  const tail = String(v).split('·').slice(1).join('·').trim();
  if (!tail) return '';
  return tail
    .replace(/(\d+)\s*시간\s*(\d+)\s*분/, '$1h$2m')
    .replace(/(\d+)\s*시간(?!\d)/, '$1h')
    .replace(/(\d+)\s*분/, '$1m')
    .replace(/\s+/g, ' ');
}
// ── 시각화 도우미 ──
// 종합판정 반원 게이지 — D(왼쪽 끝)에서 A(오른쪽 끝)까지 어디쯤인지
function gaugeSvg(g) {
  const pos = { D: 0.08, C: 0.38, B: 0.7, A: 1 }[g] ?? 0;
  const L = Math.PI * 40;
  return `<svg class="vd-gauge" viewBox="0 0 100 56" aria-hidden="true">`
    + `<path d="M10 50 A40 40 0 0 1 90 50" class="gz-track"/>`
    + `<path d="M10 50 A40 40 0 0 1 90 50" class="gz-val" style="--gz-len:${L.toFixed(1)};--gz-off:${(L * (1 - pos)).toFixed(1)}"/></svg>`;
}
// 문자열 안 첫 숫자를 카운트업 대상으로 감싼다('약 131km' → '약 <span data-cu=131>131</span>km')
function cuWrap(text) {
  const t = esc(text);
  return t.replace(/(\d[\d,]*(?:\.\d+)?)/, (m) => {
    const n = Number(m.replace(/,/g, ''));
    return isFinite(n) && n > 0 ? `<span data-cu="${n}" data-cu-fmt="${m.includes(',') ? 'c' : m.includes('.') ? 'd' + (m.split('.')[1] || '').length : ''}">${m}</span>` : m;
  });
}
// 화면에 들어올 때 한 번 0에서 올라간다. 움직임 줄이기·인쇄에서는 그대로 둔다.
function countUpIn(root) {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const els = [...root.querySelectorAll('[data-cu]')].filter((e) => !e.dataset.cuDone);
  if (!els.length) return;
  const fmt = (el, v) => {
    const f = el.dataset.cuFmt || '';
    if (f === 'c') return Math.round(v).toLocaleString();
    if (f.startsWith('d')) return v.toFixed(Number(f.slice(1)) || 1);
    return String(Math.round(v));
  };
  const run = (el) => {
    el.dataset.cuDone = '1';
    const to = Number(el.dataset.cu), t0 = performance.now(), dur = 650, keep = el.textContent;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? fmt(el, to * e) : keep;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { threshold: 0.4 });
  els.forEach((e) => io.observe(e));
}
// 자료 신뢰도 구성 — 공식·간접·추정·공백이 몇 개인지 막대 하나로
function relMix(report) {
  const all = [...(report.basic || []), ...(report.capacity || []), ...(report.finance || [])];
  const c = { A: 0, B: 0, C: 0, D: 0 };
  all.forEach((x) => { const g = (x.data_gap || x.value == null) ? 'D' : (c[x.grade] != null ? x.grade : 'D'); c[g]++; });
  return { c, n: all.length };
}
function relMixHtml(report) {
  const { c, n } = relMix(report);
  if (!n) return '';
  const seg = (g) => (c[g] ? `<i class="rm-${g}" style="flex:${c[g]}" title="${esc(GRADE_LABEL[g])} ${c[g]}개"></i>` : '');
  return `<span class="relmix" role="img" aria-label="자료 신뢰도 — 공식 ${c.A}, 간접 ${c.B}, 추정 ${c.C}, 공백 ${c.D}">`
    + `<span class="rm-bar">${seg('A')}${seg('B')}${seg('C')}${seg('D')}</span>`
    + `<span class="rm-t">공식 <b>${c.A}</b> · 간접 ${c.B}${c.C ? ` · 추정 ${c.C}` : ''} · 공백 ${c.D}</span></span>`;
}
// 확인필요 진행 링(접힌 머리에 단다)
function vcRingHtml(done, total, hiLeft) {
  const r = 9, L = 2 * Math.PI * r, p = total ? done / total : 0;
  return `<span class="vc-ring" data-vc-ring role="img" aria-label="확인 ${done}/${total}${hiLeft ? `, 필수 ${hiLeft}건 남음` : ''}">`
    + `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${r}" class="vr-tr"/>`
    + `<circle cx="12" cy="12" r="${r}" class="vr-v${hiLeft ? '' : ' ok'}" style="stroke-dasharray:${L.toFixed(1)};stroke-dashoffset:${(L * (1 - p)).toFixed(1)}"/></svg>`
    + `<b>${done}/${total}</b>${hiLeft ? `<em>필수 ${hiLeft} 남음</em>` : (total && done === total ? '<em class="ok">모두 확인</em>' : '')}</span>`;
}

// ── 업체 연혁 ── 허가일·설립일·보험 성립일·대기배출 설치일·회수일은 리포트에 흩어져 있다.
// 한 줄에 모으면 '허가가 설립보다 앞섬', '부채가 는 해에 공장을 새로 엶' 같은 관계가 보인다.
function bizEvents(report) {
  const B = report.basic || [], M = report.meta || {};
  const bv = (k) => { const x = B.find((y) => y.key === k); return x && x.value ? String(x.value) : ''; };
  const dOf = (t) => { const m = String(t || '').match(/((?:19|20)\d{2})[-.](\d{2})(?:[-.](\d{2}))?/); return m ? `${m[1]}-${m[2]}` : null; };
  const ev = [];
  const push = (d, label, kind, extra) => { if (d && !ev.some((e) => e.d === d && e.label === label)) ev.push({ d, label, kind, ...(extra || {}) }); };
  push(dOf(bv('제조업 등록')), '제조업 허가', 'lic');
  { const F = foundedOf(report); if (F && F.home) push(F.d.length > 4 ? F.d : `${F.y}-01`, '최초 설립', 'site', { dl: F.d, why: `홈페이지 연혁: ${F.ev}` });
    if (!(F && F.est)) push(dOf(bv('설립일 / 등록일')), F && F.home ? `지금 법인 설립${F.why ? ` (${F.why})` : ''}` : '법인 설립', 'corp'); }
  push(dOf(bv('사업자등록 시점')), '사업자등록(웹)', 'corp');
  push(dOf(bv('책임판매업 등록')), '책임판매업', 'sale');
  const W = M.workforce;
  (W && W.sites ? W.sites : []).filter((x) => x.atSite && x.est).forEach((x) => {
    const gu = (String(x.addr).match(/([가-힣]+(?:구|군))\s/) || String(x.addr).match(/([가-힣]+(?:읍|면))\s/) || String(x.addr).match(/([가-힣]+시)\s/) || [])[1] || '';
    push(dOf(x.est), `${gu} 제조소`.trim(), 'site');
  });
  const A = M.air;
  (A && A.rows ? A.rows : []).filter((r) => r.atSite && r.permit).forEach((r) => push(dOf(r.permit), `대기배출 ${r.kind || ''}`.trim(), 'air'));
  (report.recalls || []).slice(0, 3).forEach((r) => push(dOf(r.date), '회수·판매중지', 'recall', { why: [r.product, r.reason].filter(Boolean).join(' · ') }));
  // 지금 제조소 주소의 배출시설이 문을 닫았으면 그 날짜에
  // 같은 주소에 영업 중인 배출시설이 남아 있으면 설비 일부를 정리한 이력일 뿐이다 — 위험으로 세지 않는다
  const airRows = A && A.rows ? A.rows : [];
  const rkey = (r) => (typeof roadKeyOf === 'function' ? roadKeyOf(r.addr) : '') || String(r.addr || '').replace(/\s/g, '');
  airRows.filter((r) => r.atSite && r.isClosed && r.closed).forEach((r) => {
    const alive = airRows.some((o) => o !== r && o.atSite && !o.isClosed && rkey(o) === rkey(r));
    push(dOf(r.closed), alive ? '배출시설 일부 폐업' : '배출시설 폐업', alive ? 'air' : 'risk',
      { why: `${r.addr}${alive ? ' — 같은 주소의 다른 배출시설은 영업 중' : ' — 이 주소에 영업 중인 배출시설이 없습니다'}` });
  });
  // 공장등록(산단공) — 등록·변경 시점
  const MP = M.manpower || {};
  push(dOf(MP.fctRegDe), '공장등록', 'site');

  // ── 이슈 분석 ── 연혁에는 '생긴 일'뿐 아니라 '나빠진(좋아진) 때'도 있어야 한다
  const qd = dOf(M.query_at) || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  // ① CGMP — 공개 API에는 판정일이 없다. 기사에 CGMP 획득이 나오면 그 날짜, 아니면 '조회 시점 확인'으로 둔다
  const C = report.capacity || [];
  const cgmpOn = C.some((x) => x.key === 'CGMP 적합업소' && x.value);
  const tl = (report.insights && report.insights.timeline) || [];
  // 판정일을 모르면 연혁에 '조회한 날'로 찍지 않는다(예전엔 모든 CGMP 업체가 2026년 취득처럼 보였다)
  const cgList = cgmpOn ? [...(M.cgmp_news || []), ...tl.filter((t) => /CGMP/i.test(`${t.title || ''} ${t.desc || ''}`))]
    .filter((t) => dOf(t.date)).sort((a, b) => String(a.date).localeCompare(String(b.date))) : [];
  // 기사 날짜는 인증일이 아니다 — 확인된 인증일이 없으면 연혁에 CGMP를 찍지 않는다
  void cgList;

  // ② 재무 — 해마다 찍지 않고 '선을 넘은 해'만. 결산 기준이라 그해 12월에 둔다
  const fin = (report.finance_history || []).filter((d) => d.src !== 'ext' && d.year);
  let prevDr = null, prevOp = null, prevRev = null, warned = false, danger = false, impaired = false;
  fin.forEach((d) => {
    const at = `${d.year}-12`;
    const eq = d.assets != null && d.debt != null ? d.assets - d.debt : null;
    if (eq != null && eq <= 0 && !impaired) { impaired = true; push(at, '자본잠식', 'risk', { why: `자본총계 ${eq}억 — 부채가 자산보다 많습니다` }); }
    const dr = eq != null && eq > 0 ? Math.round((d.debt / eq) * 100) : null;
    if (dr != null) {
      if (dr > 400 && !danger && (prevDr == null || prevDr <= 400)) { danger = true; push(at, `부채비율 ${dr}%`, 'risk', { why: '400% 초과(위험)' }); }
      else if (dr > 200 && !warned && !danger && (prevDr == null || prevDr <= 200)) { warned = true; push(at, `부채비율 ${dr}%`, 'warn', { why: '200% 초과(주의)' }); }
      prevDr = dr;
    }
    if (d.operatingProfit != null) {
      if (prevOp != null && prevOp >= 0 && d.operatingProfit < 0) push(at, '영업적자 전환', 'risk', { why: `영업이익 ${prevOp}억 → ${d.operatingProfit}억` });
      if (prevOp != null && prevOp < 0 && d.operatingProfit >= 0) push(at, '흑자 전환', 'good', { why: `영업이익 ${prevOp}억 → ${d.operatingProfit}억` });
      prevOp = d.operatingProfit;
    }
    if (d.revenue != null && prevRev) {
      const yoy = Math.round(((d.revenue - prevRev) / prevRev) * 100);
      if (yoy <= -30) push(at, `매출 ${yoy}%`, 'risk', { why: `${prevRev}억 → ${d.revenue}억` });
      else if (yoy >= 50) push(at, `매출 +${yoy}%`, 'good', { why: `${prevRev}억 → ${d.revenue}억` });
    }
    if (d.revenue != null) prevRev = d.revenue;
  });

  // ③ 인원 급변 — 국민연금 월별(이 회사 사업장으로 확인된 경우만)
  const tr = (MP.trend || []).filter((t) => t.cnt != null);
  if (tr.length >= 2 && MP.npsBasis !== 'ambiguous') {
    const ymd = (v) => String(v).replace(/^(\d{4})(\d{2}).*$/, '$1-$2');
    let spot = false;
    for (let i = 1; i < tr.length; i++) {
      const a = tr[i - 1].cnt, b2 = tr[i].cnt, dlt = b2 - a;
      if (dlt <= -Math.max(3, Math.ceil(a * 0.15))) { spot = true; push(ymd(tr[i].ym), `인원 급감 ${dlt}명`, 'risk', { why: `국민연금 가입자 ${a} → ${b2}명(한 달)` }); }
      else if (dlt >= Math.max(3, Math.ceil(a * 0.2))) { spot = true; push(ymd(tr[i].ym), `인원 급증 +${dlt}명`, 'good', { why: `국민연금 가입자 ${a} → ${b2}명(한 달)` }); }
    }
    const f0 = tr[0].cnt, f1 = tr[tr.length - 1].cnt;
    if (!spot && f0 && (f1 - f0) / f0 <= -0.2) push(ymd(tr[tr.length - 1].ym), `1년 새 ${f1 - f0}명`, 'risk', { why: `국민연금 가입자 ${f0} → ${f1}명` });
  }

  // ④ 기사 — 나쁜 소식(회수·제재)은 모두, 좋은 소식은 증설·투자·인증만. 같은 달·같은 꼬리표는 하나로
  const seenNews = new Set();
  tl.filter((t) => dOf(t.date)).forEach((t) => {
    const bad = t.tone === 'down';
    if (!bad && !/증설|투자|인증/.test(t.tag || '')) return;
    const k = `${dOf(t.date)}|${t.tag}`;
    if (seenNews.has(k)) return;
    seenNews.add(k);
    push(dOf(t.date), `기사·${String(t.tag || '').split('·')[0]}`, bad ? 'risk' : 'news', { why: String(t.title || '').slice(0, 60) });
  });

  // ⑤ 사업자 상태 — 휴업·폐업이면 조회 시점에
  const stt = bv('사업자 상태');
  if (/휴업|폐업/.test(stt)) push(qd, `${stt.match(/휴업|폐업/)[0]} 확인`, 'risk', { dl: `${qd} 국세청`, why: stt });

  ev.sort((a, b) => a.d.localeCompare(b.d));
  return ev;
}
const BIZ_ISSUE = new Set(['risk', 'warn', 'recall']);
// 피쉬본 연혁 — 사건을 시간 비례가 아니라 '순서대로 같은 간격'으로 놓는다.
// 시간 비례로 그리면 한 해에 몰린 사건(한국콜마: 2012년에 허가·설립·제조소 세 곳)이 한 점에 겹치고,
// 몇십 년 전 기록 하나 때문에 나머지가 한쪽으로 쏠린다. 같은 달 사건은 한 가지에 묶고,
// 간격이 2년 이상 벌어진 곳에는 '+N년'을 적어 건너뛴 시간을 알린다.
function timelineSvg(ev, w0 = 640) {
  if (ev.length < 2) return '';
  const groups = [];
  ev.forEach((e) => { const g = groups[groups.length - 1]; if (g && g.d === e.d) g.items.push(e); else groups.push({ d: e.d, items: [e] }); });
  if (groups.length < 2 && groups[0].items.length < 2) return '';
  const MAXG = 12;
  const hidden = groups.length > MAXG ? groups.slice(0, groups.length - MAXG).reduce((n, g) => n + g.items.length, 0) : 0;
  const gs = groups.slice(-MAXG);
  const n = gs.length, STEP = 92, MAXL = 4;
  const padL = hidden ? 96 : 62, padR = 44;   // 첫·끝 가지 이름표가 잘리지 않을 만큼
  // 사건이 몇 개 안 되면 화면 폭까지 늘리지 않는다 — 글자가 크게 부풀고 칸만 차지했다
  const compact = n <= 4;
  const w = compact ? padL + padR + (n - 1) * 150 + 20 : Math.max(w0, padL + padR + (n - 1) * STEP + 20);
  const step = n > 1 ? (w - padL - padR) / (n - 1) : 0;
  const lines = Math.min(MAXL + 1, Math.max(...gs.map((g) => g.items.length)));
  const BONE = 30, LH = 13;
  const half = BONE + 14 + LH * lines + 6;
  const H = half * 2 + 4, base = half + 2;
  const cut = (t) => (t.length > 9 ? `${t.slice(0, 8)}…` : t);
  // 좁은 화면에서 글자가 깨알처럼 줄지 않게 최소 폭을 둔다(넘치면 칸 안에서 가로로 민다)
  let g = `<svg class="bt-svg bt-fish" viewBox="0 0 ${w} ${H}" style="min-width:${Math.round(w * 0.78)}px${compact ? `;max-width:${Math.round(w * 1.05)}px` : ''}" role="img" aria-label="${esc(ev.map((e) => `${e.d} ${e.label}`).join(', '))}">`;
  // 등뼈와 머리(오른쪽 = 지금)
  g += `<line x1="${padL - 14}" y1="${base}" x2="${w - padR + 22}" y2="${base}" class="bt-axis"/>`;
  g += `<path d="M${w - padR + 30} ${base} l-11 -6 v12 z" class="bt-head"/>`;
  g += `<text x="${w - padR + 30}" y="${base + 16}" text-anchor="end" class="bt-yr">지금</text>`;
  if (hidden) g += `<text x="${padL - 66}" y="${base - 6}" text-anchor="start" class="bt-yr">이전 ${hidden}건</text>`;
  gs.forEach((grp, i) => {
    const x = padL + i * step;
    const up = i % 2 === 0;
    const bx = x - 12, by = up ? base - BONE : base + BONE;   // 가지 끝(꼬리 쪽으로 비스듬히)
    const kinds = [...new Set(grp.items.map((it) => it.kind))];
    const kind = kinds.includes('risk') || kinds.includes('recall') ? 'risk' : kinds.includes('warn') ? 'warn' : kinds.length === 1 ? kinds[0] : 'mix';
    // 앞 사건과 2년 이상 떨어졌으면 등뼈 위에 건너뛴 시간을 적는다
    if (i > 0) {
      const gap = Number(grp.d.slice(0, 4)) - Number(gs[i - 1].d.slice(0, 4));
      if (gap >= 2) {
        const mx = x - step / 2;
        g += `<path d="M${(mx - 4).toFixed(1)} ${base + 5} l4 -10 M${(mx + 1).toFixed(1)} ${base + 5} l4 -10" class="bt-brk"/>`;
        g += `<text x="${mx.toFixed(1)}" y="${up ? base + 17 : base - 9}" text-anchor="middle" class="bt-gap">+${gap}년</text>`;
      }
    }
    g += `<line x1="${x.toFixed(1)}" y1="${base}" x2="${bx.toFixed(1)}" y2="${by}" class="bt-bone${kind === 'risk' ? ' risk' : kind === 'warn' ? ' warn' : ''}"/>`;
    g += `<circle cx="${x.toFixed(1)}" cy="${base}" r="5" class="bt-dot bt-${kind}" style="--i:${i}"/>`;
    // 날짜 → 사건들(위쪽 가지는 아래에서 위로 쌓고, 아래쪽 가지는 위에서 아래로)
    const shown = grp.items.slice(0, MAXL), more = grp.items.length - shown.length;
    const dl = grp.items.find((it) => it.dl);
    const rows = [`<tspan class="bt-d">${esc(dl ? dl.dl : grp.d)}</tspan>`, ...shown.map((it) => `<tspan class="bt-l bt-k-${it.kind}">${esc(cut(it.label))}</tspan>`)];
    if (more) rows.push(`<tspan class="bt-d">외 ${more}건</tspan>`);
    const ordered = up ? rows.slice().reverse() : rows;
    const y0 = up ? by - 6 - (ordered.length - 1) * LH : by + 14;
    g += `<text x="${bx.toFixed(1)}" text-anchor="middle">`
      + ordered.map((r2, k) => r2.replace('<tspan ', `<tspan x="${bx.toFixed(1)}" y="${(y0 + k * LH).toFixed(1)}" `)).join('')
      + '</text>';
  });
  return g + '</svg>';
}

// 연혁에서 읽히는 이상 — 한 줄로
function bizEventNote(ev) {
  const lic = ev.find((e) => e.kind === 'lic'), corp = ev.find((e) => e.kind === 'corp');
  if (lic && corp) {
    const gap = Number(corp.d.slice(0, 4)) - Number(lic.d.slice(0, 4));
    if (gap >= 1) return `제조업 허가(${lic.d})가 법인 설립(${corp.d})보다 ${gap}년 앞섭니다 — 개인사업자 시절 허가를 넘겨받았는지(허가 승계) 확인하세요.`;
    if (gap <= -5) return `법인 설립 ${-gap}년 뒤에 화장품 제조업 허가를 받았습니다 — 다른 업종에서 들어온 경우라 화장품 생산 경력을 확인하세요.`;
  }
  const sites = ev.filter((e) => e.kind === 'site');
  const recent = sites.filter((e) => new Date().getFullYear() - Number(e.d.slice(0, 4)) <= 2);
  if (recent.length) return `${recent.map((e) => e.label).join('·')}가 최근 2년 안에 생겼습니다 — 신규 라인의 시생산·수율 이력을 확인하세요.`;
  return '';
}
function bizIssueList(ev) {
  const issues = ev.filter((e) => BIZ_ISSUE.has(e.kind)).slice(-6).reverse();
  const goods = ev.filter((e) => e.kind === 'good' || e.kind === 'cgmp' || e.kind === 'news').slice(-3).reverse();
  if (!issues.length && !goods.length) return '';
  const li = (e, cls) => `<li class="${cls}"><span class="bi-d">${esc(e.dl || e.d)}</span><b>${esc(e.label)}</b>${e.why ? `<span class="bi-w">${esc(e.why)}</span>` : ''}</li>`;
  return '<div class="bt-issues">'
    + (issues.length ? `<div><h4>이슈 <small>${issues.length}건 · 최근 순</small></h4><ul>${issues.map((e) => li(e, e.kind === 'warn' ? 'warn' : 'risk')).join('')}</ul></div>` : '')
    + (goods.length ? `<div><h4>좋은 신호</h4><ul>${goods.map((e) => li(e, 'good')).join('')}</ul></div>` : '')
    + '</div>';
}
function bizTimelineBlock(report) {
  const ev = bizEvents(report);
  if (ev.length < 2) return null;
  const b = el('div', 'block full cat-basic btl');
  const note = bizEventNote(ev);
  const issueN = ev.filter((e) => BIZ_ISSUE.has(e.kind)).length;
  b.innerHTML = `<h3>업체 연혁<span class="cnt">${ev.length}건${issueN ? ` · <b class="bt-iss">이슈 ${issueN}</b>` : ''} · 허가·제조소·재무·인원·기사</span></h3>`
    + `<div class="bt-wrap">${timelineSvg(ev)}</div><div class="bt-hint">← 옆으로 밀어 전체 보기 →</div>`
    + bizIssueList(ev)
    + (note ? `<p class="bt-note">${esc(note)}</p>` : '');
  return b;
}

// ── 인쇄 첫 장(시안 E · 연혁 스토리) ──
// 화면에는 보이지 않고, 인쇄·PDF 저장 때 첫 장으로 나온다. 둘째 장부터는 지금 리포트 그대로.
function printSummary(report) {
  const m = report.meta || {}, Q = qualityGrade(report);
  const B = report.basic || [], C = report.capacity || [];
  const bv = (k) => { const x = B.find((y) => y.key === k); return x && x.value ? String(x.value) : ''; };
  const cv = (k) => { const x = C.find((y) => y.key === k); return x && x.value ? String(x.value) : ''; };
  const name = m.vendor_name || '';
  const hist = (report.finance_history || []).filter((d) => d.revenue != null);
  const off = hist.filter((d) => d.src !== 'ext');
  const W = m.workforce, MP = m.manpower || {};
  const ev = bizEvents(report);
  const rng = (R) => (!R ? '' : R.one ? `${R.lo}명` : `${R.lo}~${R.hi}명`);
  const curY = new Date().getFullYear();

  // 한 문장 요약 — 자료에서 가장 눈에 띄는 변화 두 가지를 이어 붙인다
  const last = String(name).replace(/[^가-힣]/g, '').slice(-1);
  const josa = last ? (((last.charCodeAt(0) - 0xac00) % 28) ? '은' : '는') : '은(는)';
  let c1 = '';
  if (off.length >= 3) {
    const f = off[0], l = off[off.length - 1], r = f.revenue ? l.revenue / f.revenue : 1, yrs = l.year - f.year;
    c1 = r >= 2.8 ? `${yrs}년 사이 매출이 ${Math.round(r)}배로 늘었고`
      : r >= 1.8 ? `${yrs}년 사이 매출이 두 배가 됐고`
        : r <= 0.7 ? `${yrs}년 사이 매출이 ${Math.round((1 - r) * 100)}% 줄었고`
          : `매출 ${l.revenue}억 규모로 ${r > 1.1 ? '완만하게 늘고 있고' : r < 0.9 ? '조금 줄었고' : '제자리이고'}`;
  } else if (W && W.mfgSiteN) c1 = `제조소에서 ${rng(W.mfgR)}이 일하고`;
  const newSite = ev.filter((e) => e.kind === 'site' && curY - Number(e.d.slice(0, 4)) <= 2).pop();
  const rcN = (report.recalls || []).filter((r) => recentYears(r.date, 3)).length;
  const fh = report.finance_health;
  const c2 = newSite ? `${newSite.d.slice(0, 4)}년에 ${newSite.label}를 새로 열었습니다`
    : rcN ? `최근 3년 회수·판매중지가 ${rcN}건 있습니다`
      : bv('CGMP 적합업소') || cv('CGMP 적합업소') ? 'CGMP 적합 업체입니다'
        : fh && fh.debtRatio > 200 ? `부채비율이 ${fh.debtRatio}%입니다`
          : `종합판정은 ${Q.grade === 'D' ? '검토불가' : Q.grade}입니다`;
  const head = `${name}${josa} ${c1 ? `${c1}, ${c2}` : c2}`;

  // 매출 막대(최근 6개년, 외부 값은 점선)
  const hs = hist.slice(-6);
  let revSvg = '';
  if (hs.length >= 2) {
    const mx = Math.max(...hs.map((d) => d.revenue), 1), bw = 30, gap = 18, H = 100;
    const T = 14;   // 가장 높은 막대 위 숫자 자리
    revSvg = `<svg viewBox="0 0 ${hs.length * (bw + gap)} ${H + T + 26}" role="img" aria-label="연도별 매출">`
      + hs.map((d, i) => {
        const h = Math.max(2, (d.revenue / mx) * H), xx = i * (bw + gap), ext = d.src === 'ext';
        return `<rect x="${xx}" y="${T + H - h}" width="${bw}" height="${h}" class="${ext ? 'ps-ext' : i === hs.length - 1 || (hs[i + 1] && hs[i + 1].src === 'ext' && !ext) ? 'ps-now' : 'ps-bar'}"/>`
          + `<text x="${xx + bw / 2}" y="${T + H - h - 4}" text-anchor="middle" class="ps-v">${d.revenue}${ext ? '*' : ''}</text>`
          + `<text x="${xx + bw / 2}" y="${T + H + 14}" text-anchor="middle" class="ps-x">${d.year}</text>`;
      }).join('') + '</svg>';
  }
  // 오른쪽 그래프 — 국민연금 월별 인원, 없으면 부채비율 추세
  let rightT = '', rightSvg = '';
  const tr = (MP.trend || []).filter((t) => t.cnt != null);
  if (tr.length >= 2 && MP.npsBasis !== 'ambiguous') {
    const lo = Math.min(...tr.map((t) => t.cnt)), hi = Math.max(...tr.map((t) => t.cnt)), sp = Math.max(1, hi - lo);
    const pts = tr.map((t, i) => `${(6 + (i / (tr.length - 1)) * 200).toFixed(1)},${(90 - ((t.cnt - lo) / sp) * 60).toFixed(1)}`).join(' ');
    const ym = (v) => String(v).replace(/^(\d{2})(\d{2})(\d{2}).*$/, '$2.$3');
    rightT = `국민연금 가입자 (최근 ${tr.length}개월)`;
    rightSvg = `<svg viewBox="0 0 220 120" role="img" aria-label="${tr[0].cnt}명에서 ${tr[tr.length - 1].cnt}명">`
      + `<line x1="0" y1="100" x2="220" y2="100" class="ps-axis"/><polyline points="${pts}" class="ps-line"/>`
      + `<text x="2" y="96" class="ps-x">${tr[0].cnt}</text><text x="206" y="${(90 - ((tr[tr.length - 1].cnt - lo) / sp) * 60 - 6).toFixed(1)}" class="ps-v">${tr[tr.length - 1].cnt}</text>`
      + `<text x="2" y="114" class="ps-x">${ym(tr[0].ym)}</text><text x="186" y="114" class="ps-x">${ym(tr[tr.length - 1].ym)}</text></svg>`;
  } else if (off.length >= 2) {
    const dr = off.map((d) => (d.assets != null && d.debt != null && d.assets - d.debt > 0 ? Math.round(d.debt / (d.assets - d.debt) * 100) : null));
    const vs = dr.filter((v) => v != null);
    if (vs.length >= 2) {
      const mx = Math.max(...vs, 420);
      const pts = dr.map((v, i) => (v == null ? null : `${(6 + (i / (dr.length - 1)) * 200).toFixed(1)},${(96 - (v / mx) * 80).toFixed(1)}`)).filter(Boolean).join(' ');
      rightT = '부채비율 추세';
      rightSvg = `<svg viewBox="0 0 220 120" role="img" aria-label="부채비율 추세"><line x1="0" y1="${(96 - (200 / mx) * 80).toFixed(1)}" x2="220" y2="${(96 - (200 / mx) * 80).toFixed(1)}" class="ps-guide"/>`
        + `<line x1="0" y1="${(96 - (400 / mx) * 80).toFixed(1)}" x2="220" y2="${(96 - (400 / mx) * 80).toFixed(1)}" class="ps-guide bad"/><polyline points="${pts}" class="ps-line dark"/>`
        + `<text x="2" y="114" class="ps-x">${off[0].year}</text><text x="190" y="114" class="ps-x">${off[off.length - 1].year}</text></svg>`;
    }
  }
  // 사람 · 돈 · 공장
  const people = W && W.mfgSiteN ? [rng(W.mfgR), `제조소 ${W.mfgSiteN}곳 상시근로자. 회사 전체 ${rng(W.allR)}.`]
    : cv('제조소 추정 근무 인원') ? [cv('제조소 추정 근무 인원').split('·')[0].trim(), '공개 자료 기준 인원']
      : ['—', '인원 자료를 찾지 못했습니다'];
  const lastFin = off[off.length - 1];
  const money = fh && fh.debtRatio != null
    ? [`${fh.debtRatio}%`, `${fh.year} 부채비율 · ${fh.level}${lastFin ? ` · 매출 ${lastFin.revenue}억` : ''}`, fh.debtRatio > 400 ? 'bad' : fh.debtRatio > 200 ? 'warn' : '']
    : lastFin ? [`${lastFin.revenue}억`, `${lastFin.year} 매출`, ''] : ['—', '공시 재무 없음', ''];
  // 오피스형 건물 입주사는 건물 전체가 아니라 호실 전용면적(없으면 '확인 필요')
  const uEx = m.bld && m.bld.unit ? (m.bld.unit.area && m.bld.unit.area.excl) || null : undefined;
  const archM2 = uEx !== undefined ? uEx : (m.bld && m.bld.arch) || null;
  const arch = archM2 ? Math.round(archM2 / 3.305785) : null;
  const airC = m.air && m.air.rows ? m.air.rows.find((r) => r.atSite && !r.isClosed) : null;
  const plant = [arch ? `${arch.toLocaleString()}평` : uEx === null ? `${unitWord(m.bld.unit)} 확인` : '—',
    `${arch ? `${uEx !== undefined ? `입주 ${unitWord(m.bld.unit)}` : '건축면적'} ${Math.round(archM2).toLocaleString()}㎡` : uEx === null ? '오피스형 건물 입주 — 건물 전체 면적 아님' : '면적 미확인'}${airC ? ` · 대기 ${airC.kind || ''}${airC.days ? `, 연 ${airC.days}일` : ''}` : ''}`];
  const mix = relMix(report);
  const cut = (t) => { const x2 = String(t).split(/ — |\. /)[0]; return x2.length > 46 ? `${x2.slice(0, 45)}…` : x2; };
  const asks = buildVisitChecklist(report).filter((i) => i.pri === 'high').slice(0, 2).map((i) => cut(i.text));
  const d = new Date(m.query_at || Date.now());
  const sec = document.createElement('section');
  sec.className = 'psum';
  sec.setAttribute('aria-hidden', 'true');
  sec.innerHTML = `<div class="ps-lbl">업체 연혁 · 사전검증 요약 · 종합판정 ${Q.grade === 'D' ? '검토불가' : esc(Q.grade)}</div>`
    + `<h1 class="ps-h">${esc(head)}</h1>`
    + `<p class="ps-sub">${[bv('제조업 등록') ? `제조업 허가 ${esc((bv('제조업 등록').match(/(19|20)\d{2}/) || [''])[0])}` : '', ((F) => (!F ? '' : F.home ? `설립 ${F.y}${F.off ? ` (지금 법인 ${esc(F.off.slice(0, 4))})` : ''}` : F.est ? `설립 ${F.y} (${F.est} 기준)` : `법인 설립 ${F.y}`))(foundedOf(report)), W && W.mfgSiteN ? `제조소 ${W.mfgSiteN}곳` : '', bv('사업자등록번호') ? `사업자 ${esc(bv('사업자등록번호'))}` : ''].filter(Boolean).join(' · ')}</p>`
    + (ev.length >= 2 ? `<div class="ps-tl">${timelineSvg(ev, 680)}</div>` : '')
    + `<div class="ps-charts">`
    + (revSvg ? `<div><h4>매출 (억 원)${hs.some((x) => x.src === 'ext') ? ' <small>· *는 외부 사이트 값</small>' : ''}</h4>${revSvg}</div>` : '')
    + (rightSvg ? `<div><h4>${rightT}</h4>${rightSvg}</div>` : '')
    + `</div>`
    + `<div class="ps-row3">`
    + `<div><h4>사람</h4><b>${esc(people[0])}</b><p>${esc(people[1])}</p></div>`
    + `<div><h4>돈</h4><b class="${money[2]}">${esc(money[0])}</b><p>${esc(money[1])}</p></div>`
    + `<div><h4>공장</h4><b>${esc(plant[0])}</b><p>${esc(plant[1])}</p></div>`
    + `</div>`
    + `<div class="ps-rel"><span>자료 신뢰도</span><span class="ps-relbar">${['A', 'B', 'C', 'D'].map((g) => (mix.c[g] ? `<i class="rm-${g}" style="flex:${mix.c[g]}"></i>` : '')).join('')}</span><small>공식 ${mix.c.A} · 간접 ${mix.c.B}${mix.c.C ? ` · 추정 ${mix.c.C}` : ''} · 공백 ${mix.c.D}</small></div>`
    + (asks.length ? `<p class="ps-q">방문하면 먼저 물어볼 것 — ${asks.map(esc).join(' / ')}</p>` : '')
    + `<div class="ps-foot"><span>조회 ${d.toLocaleDateString('ko-KR')} · 금융위·식약처·의약품안전나라·국세청·근로복지공단·국민연금·국토부 공개 자료</span><span>요약 · 상세는 다음 장부터</span></div>`;
  return sec;
}

// 조회 근거 — 무엇을 입력해 어떤 기록으로 이 업체를 골랐는지, 화장품 제조업 허가가 있는지
function lookupBasisHtml(m, bv) {
  const L = m.lookup;
  const lic = String(bv('제조업 등록') || '');
  const licOk = /^등록/.test(lic);
  if (!m.live) return '';
  const typed = L && L.typed && stripCorp(L.typed).replace(/\s/g, '') !== stripCorp(m.vendor_name || '').replace(/\s/g, '') ? `입력 「${esc(L.typed)}」 → ` : '';
  const basis = L && L.basis ? esc(L.basis) : (licOk ? '식약처 화장품 제조업 허가 확인' : '금융위 법인 기준');
  const alts = L && L.alts && L.alts.length
    ? ` <details class="vd-alts"><summary>비슷한 이름 ${L.alts.length}곳</summary>${L.alts.map((a) => `<button type="button" class="vd-alt" data-alt="${esc(a)}">${esc(a)}</button>`).join('')}</details>` : '';
  return `<div class="vd-basis${licOk ? '' : ' nolic'}"><i>조회 근거</i>${typed}${basis}${L && L.why && L.why !== '입력한 이름과 같음' ? ` <small>(${esc(L.why)})</small>` : ''}`
    + (licOk ? '' : ' · <b>화장품 제조업 허가 명단에 없음</b>') + alts + '</div>';
}
// '비슷한 이름의 제조업체'를 누르면 그 이름으로 다시 조회한다
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.vd-alt[data-alt]');
  if (!b) return;
  const q = document.getElementById('q'), bn = document.getElementById('bno');
  if (q) q.value = b.dataset.alt;
  if (bn) bn.value = '';
  lookup(b.dataset.alt, '');
});

// 판정 카드 결론 한 줄 — 판정 기준과 같은 말로만 쓴다
function conclusionOf(g, ups, its) {
  const hi = its.filter((i) => i.pri === 'high').length;
  if (g === 'D') return '지금 자료로는 방문 여부를 정할 수 없습니다. 허가·영업 상태부터 확인하세요.';
  if (g === 'C') return `중대 위험이 있습니다. 원인과 재발 방지 조치를 먼저 받고 방문 여부를 정하세요.`;
  const base = ups.some((u) => /제조업/.test(u)) ? '허가·영업은 확인됐습니다.' : '기본 자료는 확인됐습니다.';
  return hi ? `${base} 방문 때 필수 ${hi}건만 확인하면 됩니다.` : `${base} 필수로 확인할 항목은 없습니다.`;
}
// 업계 기준선 — 국민연금 월간 집계(급성장 신호와 같은 자료)에서 화장품 제조업 허가 사업장의 최근 인원을 모아
// 중앙값과 같은 시·도 안 순위를 낸다. 이 업체를 사업자번호 앞 6자리 + 상호로 찾지 못하면 그 줄은 뺀다.
function industryRef(report) {
  const d = typeof growthState !== 'undefined' && growthState.data;
  if (!d || !Array.isArray(d.rows)) return null;
  const rows = d.rows.filter((r) => r.mfds && Array.isArray(r.s) && r.s.length);
  if (rows.length < 30) return null;
  const last = (r) => r.s[r.s.length - 1] || 0;
  const vals = rows.map(last).sort((a, b) => a - b);
  const med = vals[Math.floor(vals.length / 2)];
  const bz = String(((report.basic || []).find((x) => x.key === '사업자등록번호') || {}).value || '').replace(/\D/g, '');
  const nk = (v) => stripCorp(v || '').replace(/\s/g, '');
  const me = bz.length === 10 ? rows.find((r) => r.bz6 === bz.slice(0, 6) && (nk(r.nm) === nk(report.meta.vendor_name) || nk(r.mfdsName) === nk(report.meta.vendor_name))) : null;
  let rank = null;
  if (me) {
    const sido = String(me.addr || '').slice(0, 2);
    const peers = rows.filter((r) => String(r.addr || '').slice(0, 2) === sido).map(last).sort((a, b) => b - a);
    const pos = peers.indexOf(last(me));
    if (peers.length >= 10 && pos >= 0) rank = { sido: (String(me.addr).match(/^[가-힣]+/) || [''])[0].replace(/(특별자치시|특별자치도|특별시|광역시|도)$/, ''), n: peers.length, top: Math.max(1, Math.round(((pos + 1) / peers.length) * 100)), cnt: last(me) };
  }
  return { med, n: rows.length, ym: d.ym, rank, mine: me ? last(me) : null };
}
function anchorHtml(report) {
  const R = industryRef(report);
  const cap = report.capacity || [];
  const emp = (() => { const x = cap.find((y) => y.key === '제조소 추정 근무 인원'); const m = String(x && x.value || '').match(/^\s*([\d,]+)(?:\s*~\s*([\d,]+))?/); return m ? Number((m[2] || m[1]).replace(/,/g, '')) : null; })();
  if (!R || emp == null) return '';
  const max = Math.max(emp, R.med) * 1.6;
  const pct = (v) => Math.max(2, Math.min(100, (v / max) * 100)).toFixed(1);
  const rows = [`<div class="anc-row"><span class="anc-l">제조소 인원</span><span class="anc-trk"><i style="--w:${pct(emp)}%"></i><em style="left:${pct(R.med)}%" data-l="업계 중앙값 ${R.med}명"></em></span><b class="anc-v"><span data-cu="${emp}">${emp}</span>명</b></div>`];
  if (R.rank) rows.push(`<div class="anc-row"><span class="anc-l">${esc(R.rank.sido)} 안 순위</span><span class="anc-trk dots" style="--p:${100 - R.rank.top}%"><i class="me"></i></span><b class="anc-v">상위 ${R.rank.top}%</b></div>`);
  return `<div class="vd-anchor"><div class="anc-h">규모 <small>국민연금 ${esc(String(R.ym || '').replace('-', '.'))} · 화장품 제조업 허가 사업장 ${R.n.toLocaleString()}곳 기준${R.rank ? ` · ${esc(R.rank.sido)} ${R.rank.n}곳` : ''}</small></div>${rows.join('')}</div>`;
}

// 재무 위험 한 줄 — 자본잠식 · 부채비율 200% 이상 · 재무위험 보도 2건 이상일 때만
function finRiskTag(report) {
  const fh = report.finance_health;
  if (fh && fh.equity != null && fh.equity <= 0) return `자본잠식${fh.year ? ` (${fh.year})` : ''}`;
  if (fh && fh.debtRatio != null && fh.debtRatio >= 200) return `부채비율 ${fh.debtRatio}%${fh.year ? ` (${fh.year})` : ''}`;
  const fr = typeof bfFinRisk === 'function' ? bfFinRisk(report) : null;
  if (fr && fr.n >= 2) return `재무위험 보도 ${fr.n}건`;
  return '';
}
function renderVerdict(report) {
  const m = report.meta || {};
  const Q = qualityGrade(report);
  const g = Q.grade;
  m.overall_grade = g;              // 저장 목록 등 다른 화면도 같은 판정을 쓰게
  const v = VERDICT[g] || VERDICT.D;
  const B = report.basic || [], C = report.capacity || [];
  const bv = (k) => { const x = B.find((y) => y.key === k); return x && x.value ? x.value : null; };
  const cv = (k) => { const x = C.find((y) => y.key === k); return x && x.value ? x.value : null; };
  const { ups, downs } = verdictReason(report);
  // 업종·지역 한 줄 — 어떤 업체인지부터 알아야 판정이 읽힌다
  const sector = bv('업종') || '화장품 관련';
  // 지역은 본점(등기) 기준으로 적는다. 공장 주소를 먼저 쓰면 R&D센터가 잡혀 실제 소재지와
  // 다르게 보인다(다산씨엔텍: 본점 경기 김포인데 공장란은 서울 강서 R&D센터였다).
  // 두 주소가 다르다는 사실 자체는 아래 '방문 전 확인 필요'에서 따로 알린다.
  const addr = String(bv('본점주소') || firstSite(bv('공장/제조소 소재지')) || '');
  const region = (addr.match(/^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)[가-힣]*\s*[가-힣]*시?군?/) || [])[0] || '';

  const box = el('div', 'verdict v-' + v.tone);
  // 머리: [왼쪽 고정 칸 = 판정 게이지 + 판정 문구] [오른쪽 = 업체명·저장 / 업종 / 조회 근거 / 연락처]
  // 예전엔 판정 문구가 따로 떠 있다가 좁은 화면에서 게이지 밑으로 내려가 조회 근거 줄을 덮었다.
  let html = `<div class="vd-head">`
    + `<div class="vd-left"><button type="button" class="vd-badge vd-gz badge-${esc(g)}" data-act="verdict-why" aria-haspopup="dialog" title="판단 기준 보기">${gaugeSvg(g)}<b>${g === 'D' ? '불가' : esc(g)}</b><span>종합판정 ⓘ</span></button>`
    // 판정 아래에는 재무 위험이 있을 때만 그 위험을 짧게 — 판정 사유 전체는 ⓘ(판단 기준)에서 본다
    + `<div class="vd-verd">${esc(v.label)}${finRiskTag(report) ? `<small class="vd-risk">${esc(finRiskTag(report))}</small>` : (m.live ? '' : `<small class="vd-qwhy">${esc(Q.why)}</small>`)}`
    + `</div></div>`
    + `<div class="vd-title"><div class="vd-h2row"><h2>${esc(m.vendor_name || '')}</h2>`
    + (m.live ? `<button type="button" class="sv-btn" data-act="save-firm" data-sv-key="${esc(svKey(m.vendor_name || ''))}" data-sv-kind="report">저장</button><button type="button" class="sv-more" data-act="sv-list" tabindex="-1" aria-hidden="true">목록 보기</button>` : '')
    + `<div class="vd-contact" data-vd-contact>${contactHtml(report)}</div>`
    + `</div><div class="vd-sub">${esc(sector)}${region ? ` · ${esc(region)}` : ''}</div>`
    + (m.live && typeof bfOneLine === 'function' ? `<p class="vd-one">${esc(bfOneLine(report, Q))}</p>` : '')
    + lookupBasisHtml(m, bv)
    + '</div></div>';
  // 이슈 줄 — 위험·불일치만 최대 3건. 「공개자료 미확인 N건」 같은 자료 공백은 이슈가 아니라 아래 줄에 따로 둔다

  // 판정 근거 — 무엇이 좋아서/걸려서 이 등급인지
  // 「공백 20」처럼 빠진 것만 세지 않고, 확인된 것과 남은 것을 같은 무게로 센다(프레이밍)
  if (m.live && typeof bfOneLine === 'function') {
    // 첫 화면은 판정·요약만 — 확인된 항목과 자료 공백 줄은 뺀다(상세 자료에서 본다)
  } else if (false) {
    const gapTxt = downs.filter((x) => /^공개자료 미확인/.test(x))[0] || '';
    if (ups.length || gapTxt) html += `<div class="vd-why">`
      + (ups.length ? `<div class="vw up"><i>확인됨 <b data-cu="${ups.length}">${ups.length}</b></i><span>${ups.map(esc).join(' · ')}</span></div>` : '')
      + (gapTxt ? `<div class="vw gap"><i>자료 공백</i><span>${esc(gapTxt.replace(/^공개자료 /, ''))} — 아래 상세 자료에서 「확인 안 됨」으로 표시</span></div>` : '')
      + `</div>`;
  } else if (ups.length || downs.length) {
    html += `<div class="vd-why">`
      + (ups.length ? `<div class="vw up"><i>확인됨 <b data-cu="${ups.length}">${ups.length}</b></i><span>${ups.map(esc).join(' · ')}</span></div>` : '')
      + (downs.length ? `<div class="vw down"><i>확인필요 <b data-cu="${downs.length}">${downs.length}</b></i><span>${downs.map(esc).join(' · ')}</span></div>` : '')
      + `</div>`;
  }
  // 규모 기준선 — 인원만 덩그러니 있으면 큰지 작은지 모른다. 업계 중앙값·같은 시·도 순위를 같은 막대에(앵커링)
  if (m.live) html += anchorHtml(report);
  // 방문 때 꼭 확인할 것 — 확인사항 표에서 중요도 순 3개(전체는 아래 '방문 전 확인필요')
  if (m.live) {
    const its = buildVisitChecklist(report);
    const PR = { high: 0, mid: 1, low: 2 };
    const top = [...its].sort((a, b) => (PR[a.pri] ?? 3) - (PR[b.pri] ?? 3)).slice(0, 3);
    if (top.length) {
      html += `<div class="vd-todo"><div class="vd-todo-h"><b>방문 때 꼭 확인할 것</b>`
        + `<button type="button" class="vd-todo-all" data-act="todo-all">확인사항 전체 ${its.length}건 보기 ↓</button></div>`
        // 한 줄 요약만 — 긴 항목(미확인 항목 나열 등)은 앞부분만 보이고 전체는 아래 표와 말풍선에서
        + `<ol>${top.map((t) => { const tx = String(t.text || ''); const cut = tx.length > 90 ? `${tx.slice(0, 88).replace(/[\s·,]+$/, '')}…` : tx;
          return `<li title="${esc(tx)}"><span class="vd-todo-cat ${esc(t.pri)}">${esc(t.cat || '확인')}</span><span>${esc(cut)}</span></li>`; }).join('')}</ol>`
        // 카드는 결론 한 줄로 끝낸다 — 다 읽고 남는 인상이 '그래서 가도 되나'에 대한 답이어야 한다(피크엔드)
        // 결론이 「못 정함·위험」이면 체크(괜찮다로 읽힌다) 대신 주의 표시
        + `<p class="vd-concl${g === 'C' || g === 'D' ? ' warn' : ''}">${g === 'C' || g === 'D' ? ic('alert', 'vd-ck') : '<svg class="vd-ck" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7"/></svg>'}<span>${esc(conclusionOf(g, ups, its))}</span></p></div>`;
    }
  }
  // ── 기본 현황 ──
  // 값만 늘어놓으면 어느 칸을 봐야 하는지 알 수 없다. 방문 판단이 갈리는 지점만 색으로 세운다.
  //   bad(빨강)  거래 전 반드시 해소해야 하는 것 — 미등록·휴폐업·회수이력·자본잠식
  //   warn(주황) 확인하고 넘어가야 하는 것 — 영세 인력·높은 부채비율·먼 거리
  //   good(초록) 가산점 — CGMP 같은 보유 자체가 강점인 것
  // 나머지는 색을 쓰지 않는다. 다 칠하면 아무것도 강조되지 않는다.
  const revF = (report.finance || []).find((x) => x.key === '매출액' && x.value);
  const revEok = revF ? Number(String(revF.value).replace(/[^0-9.-]/g, '')) : null;
  const recallN = Array.isArray(report.recalls) && report.recalls.length ? report.recalls.length : 0;
  const dist = cv('방문 이동거리');
  const maker = bv('제조업 등록'), bstt = String(bv('사업자 상태') || ''), fct = bv('공장/제조소 소재지');
  const cgmp = cv('CGMP 적합업소');
  // 재직자수는 제조소 상시근로자(고용·산재보험)가 기준, 예전 리포트는 국민연금 값
  const empRaw = cv('제조소 추정 근무 인원') || cv('재직자수 (제조소 상시근로자)') || cv('재직자수 (국민연금 가입자)');
  // '14명 · 2025.10 기준' 에서 숫자를 다 긁으면 기준일까지 붙어 14202510 이 된다.
  // 맨 앞 숫자만 읽는다.
  const empN = (() => {
    const m = String(empRaw || '').match(/^\s*([\d,]+)/);
    const n = m ? Number(m[1].replace(/,/g, '')) : NaN;
    return isFinite(n) ? n : null;
  })();
  const fh = report.finance_health || null;

  // 이동시간(분) — 1시간·2시간 경계로 색이 갈린다. 당일 왕복이 되는지가 여기서 갈린다.
  const durMin = (() => {
    const t = String(dist || '');
    const h = Number((t.match(/(\d+)\s*시간/) || [])[1] || 0);
    const m = Number((t.match(/(\d+)\s*분/) || [])[1] || 0);
    return h || m ? h * 60 + m : null;
  })();

  // 화장품 제조업 허가 제조소 — 의약품안전나라 등록 순서(대개 1공장·2공장 순)
  const mkSites = ((m.mfds_sites || []).length ? m.mfds_sites.map((x) => ({ addr: x.addr, detail: x.detail || '' }))
    : siteLines(fct).map((addr) => ({ addr, detail: '' }))).filter((x) => x.addr);
  // 값에 기준 연도·출처를 붙인다 — 「매출 20억*」만으로는 언제 값인지 알 수 없었다
  const revI = typeof bfRevenue === 'function' ? bfRevenue(report) : null;
  const trend = (m.manpower && m.manpower.trend) || [];
  const empSub = trend.length >= 6 && trend[0].cnt !== trend[trend.length - 1].cnt ? `${trend.length >= 12 ? '1년' : `${trend.length - 1}개월`} ${trend[0].cnt}→${trend[trend.length - 1].cnt}` : '';
  const bldK = m.bld && m.bld.arch && !m.bld.unit ? m.bld : null;
  const bldFl = bldK ? Math.max(0, ...(bldK.bldgs || []).map((b) => b.floors || 0)) : 0;
  // 확인·정상처럼 당연한 칸은 칸을 차지하지 않고 한 줄 표시로 — 문제가 있을 때만 칸으로 올라온다
  const okBasics = [maker && mkSites.length <= 1 ? '제조업 등록' : '', /계속/.test(bstt) ? '사업자 정상' : '', fct ? '공장 주소 확인' : ''].filter(Boolean);
  const chips = [
    // 제조소가 여럿이면(1공장·2공장…) 칸을 눌러 모든 제조소 주소를 펼쳐 본다
    ...(!maker || mkSites.length > 1 ? [['제조업 등록', maker ? '확인' : '미확인', maker ? 'ok' : 'bad', mkSites.length > 1 ? `제조소 ${mkSites.length}곳 ▾` : '', null, mkSites.length > 1 ? 'mk-sites' : null]] : []),
    ...(/계속/.test(bstt) ? [] : [['사업자 상태', bstt || '미확인', 'bad']]),
    ...(fct ? [] : [['공장등록', '미확인', 'warn']]),
    // CGMP는 없다고 결격은 아니지만 있으면 확실한 강점이라, 보유했을 때만 색을 준다.
    ['CGMP', cgmp ? '적합' : '미등재', cgmp ? 'good' : 'na'],
    // 5명 이하면 생산 물량·교대 운영을 감당할 수 있는지부터 확인해야 한다.
    ['재직자수', empRaw ? String(empRaw).replace(/\s*·.*$/, '') : '미확인',
      empN == null ? 'na' : (empN <= 5 ? 'warn' : 'num'),
      empSub || (cv('제조소 추정 근무 인원') ? (/제조 사업장 미확인|국민연금/.test(empRaw) ? '참고값' : '보험+연금 추정') : (empRaw ? '국민연금(참고)' : ''))],
    ...(bldK ? [['공장', `약 ${Math.round(bldK.arch / 3.305785).toLocaleString()}평`, 'num', [bldFl > 1 ? `${bldFl}층` : '', bldK.firstApr ? `${String(bldK.firstApr).slice(0, 4)} 준공` : ''].filter(Boolean).join(' · ')]] : []),
    ['설립', String(bv('설립일 / 등록일') || '').slice(0, 4) || '미확인', bv('설립일 / 등록일') ? 'num' : 'na'],
    ['매출', revF ? revF.value + (revF.grade === 'C' ? '*' : '') : '미확인',
      revEok == null || !isFinite(revEok) ? 'na' : (revEok <= 0 ? 'bad' : 'num'),
      revI ? `${revI.year}년 · ${revI.ext ? '외부 사이트' : '공시'}` : ''],
    // 부채비율 — 자본잠식이면 비율 자체가 성립하지 않는다. 숫자 대신 상태를 적는다.
    ...(fh ? [['부채비율',
      fh.equity != null && fh.equity <= 0 ? '자본잠식'
        : (fh.debtRatio != null ? `${fh.debtRatio}%` : '산출불가'),
      fh.equity != null && fh.equity <= 0 ? 'bad'
        : fh.debtRatio == null ? 'na'
        : fh.debtRatio >= 400 ? 'bad' : fh.debtRatio >= 200 ? 'warn' : 'num',
      fh.year ? `${fh.year}년 기준` : '']] : []),
    ['회수·판매중지', recallN ? `${recallN}건` : '없음', recallN ? 'bad' : 'ok', '',
      recallN ? '#vcRecall' : null],
    // 거리와 소요시간을 둘 다 보여주되 칸을 넘지 않게 두 줄로 나눈다.
    ['방문 거리', dist ? distMain(dist) : '미확인',
      durMin == null ? 'na' : (durMin > 120 ? 'bad' : durMin > 60 ? 'warn' : 'num'),
      dist ? distSub(dist) : ''],
  ];
  html += `<div class="vd-chips">` + chips.map(([k, val, t, sub, href, act]) => {
    const inner = `<i>${esc(k)}</i><b>${cuWrap(val)}${sub ? `<small>${esc(sub)}</small>` : ''}</b>`;
    // 회수 이력은 건수만 보여주고 끝내면 안 된다 — 무슨 일이 있었는지로 바로 갈 수 있어야 한다.
    if (act) return `<button type="button" class="vch vch-${t} vch-link vch-btn" data-act="${esc(act)}" aria-expanded="false" aria-controls="vdSites">${inner}</button>`;
    return href
      ? `<a class="vch vch-${t} vch-link" href="${esc(href)}">${inner}</a>`
      : `<div class="vch vch-${t}">${inner}</div>`;
  }).join('') + `</div>`
    + (okBasics.length ? `<div class="vd-oks">${okBasics.map((x) => `<span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7"/></svg>${esc(x)}</span>`).join('')}</div>` : '');
  // 제조소 목록(접힘) — 칸을 누르면 펼친다. 지도·공장 면적(로드뷰)으로 바로 간다.
  if (mkSites.length > 1) {
    html += `<div class="vd-sites" id="vdSites" hidden><div class="vd-sites-h">화장품 제조업 허가 제조소 <b>${mkSites.length}곳</b> <small>의약품안전나라 등록 순서</small></div><ol>`
      + mkSites.map((x, i) => `<li><span class="vd-sn">제조소 ${i + 1}</span><span class="vd-sa">${esc(x.addr)}${x.detail ? ` <small>${esc(/^\(.*\)$/.test(x.detail) ? x.detail : `(${x.detail})`)}</small>` : ''}</span>`
        + `<span class="vd-sx"><a class="nb-btn sm" href="https://map.kakao.com/link/search/${encodeURIComponent(x.addr)}" target="_blank" rel="noopener">지도</a>`
        + `<button type="button" class="nb-btn sm" data-act="site-area" data-addr="${esc(x.addr)}">면적·로드뷰</button></span></li>`).join('')
      + '</ol></div>';
  }
  html += `<div class="vd-foot-wrap"><button type="button" class="at-i vd-foot-i" data-act="vd-foot" aria-expanded="false" aria-label="판정 기준 설명 보기"><span class="at-ix" aria-hidden="true"><i></i><i></i></span></button><div class="mo-fold vd-foot-f"><div><div class="vd-foot">종합판정은 <b>공식 자료로 확인된 사실</b>(제조업 허가·영업 상태·CGMP·회수·재무)로 정합니다 — `
    + `A는 CGMP 적합에 위험 신호가 없는 곳, C는 최근 회수·자본잠식 같은 중대 위험이 있는 곳입니다. `
    + `항목마다 붙는 점(●●● ~ ○○○)은 <b>그 값을 어디서 얻었고 얼마나 믿을 수 있는지</b>이고, 판정에는 쓰지 않습니다.`
    + (revF && revF.grade === 'C' ? ` <em>* 매출은 공시가 아닌 외부 기업정보 참고값입니다.</em>` : '')
    + `</div></div></div></div>`;
  box._chips = chips; box._oks = okBasics;   // 보고서 배치(sheet.js)가 같은 값을 옮겨 적는다
  box.innerHTML = html;
  // 판정 기준 설명은 「!」를 눌러야 보인다
  const fi = box.querySelector('[data-act="vd-foot"]');
  if (fi) fi.addEventListener('click', () => { const f = box.querySelector('.vd-foot-f'); const o = f.classList.toggle('open'); fi.setAttribute('aria-expanded', String(o)); });
  box.querySelector('[data-act="verdict-why"]').addEventListener('click', () => openVerdictWhy(report));
  const sitesBtn = box.querySelector('[data-act="mk-sites"]');
  if (sitesBtn) {
    sitesBtn.addEventListener('click', () => {
      const p = box.querySelector('#vdSites'); if (!p) return;
      p.hidden = !p.hidden; sitesBtn.setAttribute('aria-expanded', String(!p.hidden));
      const sm = sitesBtn.querySelector('small'); if (sm) sm.textContent = sm.textContent.replace(/[▾▴]$/, p.hidden ? '▾' : '▴');
    });
  }
  // '면적·로드뷰' — 공장 면적 탭으로 옮겨 그 제조소를 고른다(탭이 듣는 사건으로 전달)
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act="site-area"]'); if (!b) return;
    const tab = document.getElementById('rtab-area'); if (tab) tab.click();
    window.dispatchEvent(new CustomEvent('vs-site', { detail: b.dataset.addr }));
  });
  box.querySelectorAll('[data-act="todo-all"]').forEach((todoAll) => {
    todoAll.addEventListener('click', () => {
      const d = document.querySelector('details.rsec[data-fold="check"]');
      if (!d) return;
      d.open = true;
      d.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
  });
  const svb = box.querySelector('[data-act="save-firm"]');
  if (svb) {
    svPaintBtn(svb);
    svb.addEventListener('click', () => { svSaveReport(report).catch((e) => svToast(`저장하지 못했습니다 — ${e.message}`)); });
    const svm = box.querySelector('[data-act="sv-list"]');
    if (svm) svm.addEventListener('click', () => svOpenList());
  }
  return box;
}

// 업체명 옆 대표번호·대표메일 — 회사가 직접 올린 곳만: 확정된 홈페이지 > 공장등록 신고. 채용사이트 값은 회사 도메인
// 메일만 받고, 전화는 앞의 두 곳과 같을 때 출처로만 덧붙인다. 확인된 것이 없으면 비워 둔다.
function contactOf(report) {
  const hp = report._homepage && report._homepage.proposed ? report._homepage.proposed : null;
  const hr = report.hiring || {};
  const hc = ownHireContacts(hr.contacts, report.meta && report.meta.vendor_name, [hp && (hp.host || hp.url), report.meta && report.meta.factory_homepage]);   // 공고에 적힌 홈페이지는 채용대행사 것일 수 있어 근거로 쓰지 않는다
  const fct = ((report.capacity || []).find((x) => x.key === '공장 연락처' && x.value) || {});
  const pick = (hpV, list, extra, allowHire) => {
    const all = [];
    if (hpV) all.push({ v: hpV, src: '홈페이지', link: hp.url });
    if (extra) all.push(extra);
    (list || []).forEach((x) => { if (allowHire || all.some((y) => y.v === x.v)) all.push({ v: x.v, src: '채용사이트', link: x.link }); });
    if (!all.length) return null;
    const n = (v) => all.filter((x) => x.v === v).length;
    const top = all[0];
    const srcs = [...new Set(all.filter((x) => x.v === top.v).map((x) => x.src))];
    return { v: top.v, srcs, n: n(top.v) };
  };
  const fctTel = fct.value ? fmtTel(fct.value) : null;
  const sd = (report._siteDeep && report._siteDeep.data) || {}, deepTel = hp && sd.phone && !/^01/.test(sd.phone) ? fmtTel(sd.phone) || sd.phone : null;
  return {
    tel: pick(hp && hp.contact && hp.contact.tel, (hr.contacts || {}).tels, fctTel ? { v: fctTel, src: '공장등록' } : deepTel ? { v: deepTel, src: '홈페이지' } : null),
    email: pick(hp && hp.contact && hp.contact.email, hc.emails, null, true),
  };
}
function contactHtml(report) {
  const c = contactOf(report);
  const item = (x, kind) => {
    if (!x) return '';
    const href = kind === 'tel' ? `tel:${x.v.replace(/\D/g, '')}` : `mailto:${x.v}`;
    return `<a class="vc-${kind}" href="${esc(href)}">${ic(kind === 'tel' ? 'phone' : 'mail')}${esc(x.v)}</a><small>${esc(x.srcs.join('·'))}</small>`;
  };
  const parts = [item(c.tel, 'tel'), item(c.email, 'mail')].filter(Boolean);
  if (parts.length) return parts.join('<i class="vd-csep" aria-hidden="true">·</i>');
  return report.meta && report.meta.live && report._homepage === undefined ? '<small class="vd-cwait">대표번호·메일 찾는 중…</small>' : '';
}
function refreshContact(report) {
  const box = document.querySelector('[data-vd-contact]');
  if (box && currentReport === report) box.innerHTML = contactHtml(report);
  if (typeof sheetSync === 'function') sheetSync(report);
}

// 종합판정 판단 기준 — 등급이 어떻게 나왔는지 이 업체의 실제 숫자로 보여 준다.
// 계산은 samples.js assembleLiveReport와 같다: 값이 확인된 항목들의 신뢰도 등급(A~D)을
// 좋은 순으로 세웠을 때 가운데 값. 값이 없는 항목(공백)은 셈에서 빠진다.
function openVerdictWhy(report) {
  const Q = qualityGrade(report);
  const g = Q.grade;
  const { ups, downs } = verdictReason(report);
  const mark = (ok) => (ok === true ? `<b class="vq ok">${ic('check')}</b>` : ok === false ? `<b class="vq bad">${ic('x')}</b>` : '<b class="vq warn">!</b>');
  const sec = (kind, title, note) => {
    const rows = Q.checks.filter((c) => c.kind === kind);
    return `<section><h4>${title}${note ? ` <small>${note}</small>` : ''}</h4><ul class="vq-list">`
      + rows.map((c) => `<li>${mark(c.ok)}<span class="vq-k">${esc(c.k)}</span><span class="vq-t">${esc(c.t)}</span></li>`).join('') + '</ul></section>';
  };
  const rules = [
    ['A', 'CGMP 적합 + 중대 위험 없음 + 주의 신호 없음'],
    ['B', '중대 위험 없음 — CGMP 미등재이거나, CGMP가 있어도 주의 신호가 있음'],
    ['C', '허가·영업 중이나 중대 위험(최근 3년 중대 회수 또는 회수 2건 이상, 자본잠식, 최근 3년 법원 회생·파산 공고, 식약처 업무정지·등록취소)'],
    ['D', '검토불가 — 제조업 허가 미확인 · 휴업/폐업 · 업체를 특정할 수 없음(사업자번호 없음)'],
  ].map(([k, t]) => `<tr class="${k === g ? 'on' : ''}"><td><b class="vw-g badge-${k}">${k === 'D' ? '불가' : k}</b></td><td>${esc(VERDICT[k].label)}</td><td>${esc(t)}</td></tr>`).join('');
  const dlg = document.createElement('dialog');
  dlg.className = 'vwhy';
  dlg.setAttribute('aria-labelledby', 'vwhyTitle');
  dlg.innerHTML = `<div class="vwhy-in">`
    + `<div class="vwhy-head"><h3 id="vwhyTitle">종합판정 <b class="vw-g badge-${esc(g)}">${g === 'D' ? '검토불가' : esc(g)}</b> ${g === 'D' ? '' : esc(VERDICT[g].label)}</h3>`
    + `<button type="button" class="vwhy-x" aria-label="닫기">${ic('x')}</button></div>`
    + `<p class="vq-why">${esc(Q.why)}</p>`
    + `<section><h4>어떻게 정하나 <small>자료의 양이 아니라, 공식 기관 자료로 확인된 사실만 봅니다</small></h4>`
    + `<table class="vw-tbl"><thead><tr><th>판정</th><th>뜻</th><th>기준</th></tr></thead><tbody>${rules}</tbody></table>`
    + `<p class="vw-note">주의 신호 — 최근 3년 경미 회수 1건(표시기재 등) · 부채비율 400% 초과 · 국세청 상태 조회 불가 · 공장 소재지 번지 미확인 · 보험상 화장품 제조 사업장 없음 · 지금 제조소의 대기 배출시설 폐업·휴업. 하나라도 있으면 A가 아니라 B입니다. 고용·산재보험·대기배출 자료가 <b>없다는 이유만으로는</b> 낮추지 않습니다(소규모는 신고 대상이 아닐 수 있음).</p></section>`
    + sec('gate', '① 검토 전제', '하나라도 ✕면 검토불가')
    + sec('risk', '② 중대 위험', '✕면 C')
    + sec('plus', '③ 우수 기준', 'CGMP ✓ + 주의 없음이면 A')
    + `<section><h4>참고 — 자료 신뢰도 <small>판정에는 쓰지 않습니다</small></h4>`
    + `<p class="vw-note">확인된 항목들의 출처 등급 가운데 값: ${relDots(Q.dataGrade, true)} ${esc(GRADE_LABEL[Q.dataGrade])}. 자료가 적거나 추정값이 많으면 낮아집니다.</p>`
    + (ups.length ? `<div class="vw up"><i>확인됨</i><span>${ups.map(esc).join(' · ')}</span></div>` : '')
    + (downs.length ? `<div class="vw down"><i>확인필요</i><span>${downs.map(esc).join(' · ')}</span></div>` : '')
    + `</section>`
    + `<p class="vw-caution">${ic('alert')}판정은 공개 자료로 확인된 사실 기준입니다. 행정처분·하도급 위반 등 아직 연결하지 않은 자료와 현장 상태는 반영되지 않으니, 아래 <b>방문 전 확인필요</b>와 함께 보세요.</p>`
    + `</div>`;
  document.body.appendChild(dlg);
  const close = () => { dlg.close(); };
  dlg.addEventListener('close', () => dlg.remove());
  dlg.querySelector('.vwhy-x').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });   // 바깥(배경) 누르면 닫힘
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}

// ── ⚠ 방문 전 반드시 확인 ──
// 흩어져 있던 위험 신호(주소 상이·교차검증 경고·자료 공백)를 한자리에 모아 맨 위로 올린다.
// 문서의 요구는 분명했다 — 방문 전에 3분 만에 '무엇을 확인해야 하는가'가 보여야 한다.


// ✅ 방문 전 체크리스트 — 기본정보(API) + 뉴스 신호 + 교차검증을 종합해 실사 확인 항목 자동 제안
// 웹 신호(기사 태그) → 방문 시 확인할 질문·인사이트 매핑
const WEB_SIGNAL_ASK = {
  '투자·자본': { pri: 'mid', cat: '투자', ask: '투자유치 자금의 사용처(증설·설비·운전자금) 및 우리 물량 대응 여력 확인', ins: '자금 유입은 CAPA 확대 신호 — 단, 지분 변동으로 의사결정 라인이 바뀌었을 수 있음' },
  '증설·시설': { pri: 'high', cat: '증설', ask: '증설 라인의 실제 가동 여부·추가 CAPA(월 생산량)·가동 시점 확인', ins: '증설 보도는 수주 여력 확대 신호 — 준공만 하고 미가동인 경우가 있어 현장 확인 필수' },
  '수출·계약': { pri: 'high', cat: '수주', ask: '기존 수출/공급계약이 점유한 생산능력 비중과 우리 발주 가능 슬롯 확인', ins: '대형 계약이 있으면 라인이 이미 차 있어 납기가 밀릴 수 있음' },
  '신제품·개발': { pri: 'mid', cat: '제품', ask: '보도된 신제품의 제형이 우리 발주 품목과 일치하는지, 양산 실적·수율 확인', ins: '해당 제형 양산 경험은 개발 리스크를 크게 낮춤' },
  '인증·수상': { pri: 'mid', cat: '인증', ask: '보도된 인증의 인증서 원본·유효기간·적용 범위(공장/품목) 대조', ins: '인증 범위가 특정 라인에만 적용되는 경우가 있어 범위 확인 필요' },
  '실적호조': { pri: 'low', cat: '실적', ask: '보도된 매출 성장의 지속성과 생산 여력(추가 수주 가능량) 확인', ins: '' },
  '리콜·회수': { pri: 'high', cat: '리스크', ask: '리콜 원인·재발방지 대책·이후 품질지표(불량률) 개선 자료 요청', ins: '품질 사고 이력 — 동일 제형이면 특히 주의' },
  '제재·위반': { pri: 'high', cat: '리스크', ask: '행정처분/과징금 사유와 해소(이행완료) 여부, 현재 영업 제한 유무 확인', ins: '제재 이력은 거래 적격성에 직결 — 처분서·이행완료 증빙 요청' },
  '분쟁·소송': { pri: 'high', cat: '리스크', ask: '소송 진행 상황과 생산·납품에 미치는 영향 확인', ins: '분쟁 상대가 원료사/고객사면 공급망 리스크로 전이될 수 있음' },
  '재무위험': { pri: 'high', cat: '리스크', ask: '적자·자본잠식 보도 관련 최근 재무제표·신용평가서 요청', ins: '재무 악화는 납기 지연·단가 인상 리스크로 이어짐' },
};
// ✅ 방문 전 체크리스트 — 웹 기반 정보(기사·채용공고·기술/인증·판매제품)에서 확인사항·인사이트 도출
function buildVisitChecklist(report) {
  // {src, pri, cat, text, why, ins}
  // src = 이 확인사항이 어디서 나왔는지. 기준정보(공공 API 대조)와 웹기반(기사·채용·홈페이지)은
  // 신뢰도가 전혀 다른데, 여태 세 블록에 흩어져 있어 한 건을 세 군데서 보게 됐다.
  const items = [];
  const add = (pri, cat, text, why, ins, src) =>
    items.push({ src: src || '웹기반', pri, cat, text, why: why || '', ins: ins || '' });

  // ── ⓪ 기준정보 대조에서 나온 확인사항 ──
  // 리스크 플래그·교차검증 경고·공개자료 공백. 예전에는 '체크 필요사항 · 기준정보 기반'이라는
  // 별도 블록이었는데, 읽는 사람 입장에서는 방문해서 확인할 항목이라는 점이 똑같다.
  (report.risk_flags || []).forEach((r) => {
    add('high', '기준정보', r.detail || r.type, r.type || '', '', '기준정보');
  });
  ((report.cross_diag || {}).items || []).forEach((c) => {
    if (c.status !== 'warn') return;
    if (items.some((i) => i.text === c.detail)) return;
    add(c.severe ? 'high' : 'mid', '기준정보', c.detail || c.label, `교차검증 · ${c.label}`, '', '기준정보');
  });
  // 보험 업종이 제조업이 아닌 제조소 · 공장 소유 여부 — 공개 자료로는 못 가리는 것을 질문으로 남긴다
  { const W = report.meta && report.meta.workforce;
    if (W && W.indOdd) { const s0 = (W.sites || []).find((x) => x.atSite) || {}; const ind = (s0.gy && s0.gy.ind) || (s0.sj && s0.sj.ind) || '';
      add('mid', '인력', `제조소 주소의 고용·산재보험 업종이 「${ind || '화장품 제조 아님'}」입니다 — 생산직이 이 사업장 소속인지, 도급·파견 인력 비중은 얼마인지 확인`, '고용·산재보험 업종', '업종이 도매업이면 생산을 다른 법인·외주 인력이 맡고 있을 수 있음', '기준정보'); }
    const bl = report.meta && report.meta.bld, fin = report.finance || [];
    const assets = Number(String(((fin.find((x) => x.key === '총자산' && x.value) || {}).value) || '').replace(/[^0-9.]/g, ''));
    const jiga = report.meta && report.meta.geo && report.meta.geo.site && report.meta.geo.site.parcel && report.meta.geo.site.parcel.jiga;
    const land = jiga && bl && bl.plat ? (jiga * bl.plat) / 1e8 : null;
    if (bl && bl.arch && !bl.unit) {
      if (assets && land && assets < land) add('mid', '공장', `총자산(${assets}억)이 부지 공시가(약 ${Math.round(land)}억)보다 작습니다 — 공장이 임차이거나 모회사·관계사 소유일 수 있으니 소유 관계와 임대 기간을 확인`, '재무 ↔ 부지 공시가', '임차 공장은 계약 만료·이전 리스크가 있음', '기준정보');
      else if (!assets) add('low', '공장', '공장 토지·건물이 자가인지 임차인지(모회사·관계사 소유 포함) 확인', '공시 재무 없음', '자산 규모를 알 수 없어 소유 여부를 가릴 수 없음', '기준정보'); }
  }
  (report.recalls || []).slice(0, 8).forEach((r) => {
    add('high', '기준정보', `회수·판매중지 이력 — ${r.reason || '원인·재발방지책 확인'}`,
      [r.date, r.product].filter(Boolean).join(' · ') || '식약처 이력', '', '기준정보');
  });
  const gapKeys = [...(report.capacity || []), ...(report.basic || [])].filter((x) => x.data_gap).map((x) => x.key);
  if (gapKeys.length) {
    add('mid', '기준정보', `${gapKeys.join(' · ')} — 공개 API에서 확인되지 않았습니다. '없음'이 아니라 '확인되지 않음'이므로 현장에서 직접 확인하세요.`,
      `공개자료 미확인 ${gapKeys.length}건`, '', '기준정보');
  }
  // 공장이 작으면 물류가 먼저 걸린다. 발주량을 정하기 전에 확인해야 하는 것들이라
  // 확인사항으로 자동으로 올린다.
  const areaF = (report.capacity || []).find((x) => x.key === '공장 건축면적 (건평)' && x.value);
  const unitB = report.meta && report.meta.bld && report.meta.bld.unit;
  { const P = report.meta && report.meta.bld && report.meta.bld.flPart;
    if (!unitB && P) add('mid', '설비', `허가 주소에는 ${P.floors ? `지상 ${P.floors}층 건물 가운데 ` : ''}${P.fl.map(floorNm).join('·')}${P.part ? ' 일부' : ''}만 적혀 있습니다 — 나머지 층은 누가 쓰는지, 건물이 자가인지 임차인지 확인하세요`, `제조업 허가 주소 ${visitAddrFull(report)}`, '건물 전체 면적을 업체 크기로 오해하기 쉽습니다', '기준정보'); }
  if (unitB && unitB.fl) {
    const ex = unitB.area && unitB.area.excl, nm0 = unitName(unitB);
    add('high', '설비', `건물 전체가 아니라 ${nm0}만 쓰는 오피스형 입주 업체로 보입니다 — ${nm0}${unitB.flPart ? '의 어느 구역까지' : ' 전체를 쓰는지 일부만'} 쓰는지, 다른 층이나 외부에 창고가 있는지, 화물 엘리베이터와 하역장을 다른 업체와 함께 쓰는지 확인하세요`,
      `제조업 허가 주소 ${visitAddrFull(report)}${unitB.floors ? `, 지상 ${unitB.floors}층 건물` : ''}${ex ? `, ${nm0.replace(/ 일부$/, '')} 바닥면적 약 ${Math.round(ex / 3.305785).toLocaleString()}평` : ''}`,
      '위층 작업장은 자재와 완제품이 모두 승강기로 오르내려 한 번에 받을 수 있는 물량과 입고 시간이 제한될 수 있습니다', '기준정보');
  } else if (unitB) {
    add('high', '설비', `오피스형 건물${unitB.kic ? '(지식산업센터)' : ''} 입주 사업장입니다 — 실제로 쓰는 호실·전용면적, 추가 창고 임차 여부, 공용 하역장·화물 엘리베이터 사용 조건을 확인하세요`,
      `주소에 ${unitB.units.length ? `${unitB.units.join('·')}호` : '호실'} 명시${unitB.bname ? ` · ${unitB.bname}` : ''}`,
      '건물 전체 면적을 업체 크기로 오해하기 쉽고, 공용 시설은 입고 시간·차량 크기가 제한될 수 있습니다', '기준정보');
  }
  if (areaF && !(unitB && !(unitB.area && unitB.area.excl))) {
    const py = Number((String(areaF.value).match(/약\s*([\d,]+)\s*평/) || [])[1]?.replace(/,/g, ''));
    if (isFinite(py) && py < 300) {
      add(py < 100 ? 'high' : 'mid', '설비',
        py < 100
          ? `${unitB ? `입주 ${unitWord(unitB)}` : '건평'} 약 ${py}평 — 자재·완제품 보관 공간과 상하차 방식(도크 유무·지게차·수작업), 대형 화물차 진입·회차 가능 여부를 확인하세요`
          : `${unitB ? `입주 ${unitWord(unitB)}` : '건평'} 약 ${py}평 — 5톤 이상 화물차 진입·회차 공간과 상하차 도크 유무, 자재 보관 구역 분리 여부를 확인하세요`,
        `${areaF.source || '신고'} 면적 ${areaF.value}`,
        py < 100
          ? '보관 공간이 부족하면 한 번에 받을 수 있는 물량이 제한되고, 소형차 분할 배송으로 물류비가 올라갑니다'
          : '도크가 없으면 하차에 시간이 더 걸리고 파손 위험도 커집니다',
        '기준정보');
    }
  }
  const finRows = report.finance || [];
  if (finRows.some((x) => x.value && x.grade === 'C') && !finRows.some((x) => x.value && x.grade === 'A')) {
    add('high', '재무', '공식 공시 재무자료가 확인되지 않아 외부 기업정보를 참고값으로 사용했습니다 — 최근 결산서·표준재무제표증명(국세청 발급)을 요청하세요.',
      '금융위 재무 API 미수록', '', '기준정보');
  }

  const timeline = (report.insights && report.insights.timeline) || [];
  const oem = report.oem_trace || [];
  const news = report.news || [];
  const deep = (report._siteDeep && report._siteDeep.data) || null;

  // ── ① 기사 신호 → 확인 질문 (같은 태그는 최신 1건만, 근거 날짜 표기) ──
  const seenTag = new Set();
  timeline.forEach((t) => {
    const map = WEB_SIGNAL_ASK[t.tag];
    if (!map || seenTag.has(t.tag)) return;
    seenTag.add(t.tag);
    const when = t.date ? `${t.date} 보도` : '기사';
    add(map.pri, map.cat, map.ask, `${when} · ${String(t.title || '').slice(0, 46)}`, map.ins);
  });

  // ── ② 채용공고 → 가동·인력 인사이트 ──
  // 채용공고 추적 모듈이 낸 판정을 그대로 방문 질문으로 옮긴다(모듈이 없으면 웹 언급으로 대체).
  const hire = report.hiring;
  if (hire && hire.ok && hire.signals.length) {
    hire.signals.forEach((sig) => {
      add(sig.level === 'high' ? 'high' : 'mid', '채용', sig.ask, sig.detail,
        sig.kind === 'expand' ? '증설이 사실이면 납기 여력은 늘지만 신규 라인 초기 수율이 불안정할 수 있습니다 — 시생산 이력을 함께 확인하세요.'
          : sig.kind === 'shrink' ? '인력 감소는 수주 축소일 수도, 자동화·외주 전환일 수도 있습니다 — 어느 쪽인지에 따라 리스크가 완전히 다릅니다.'
            : '반복 공고는 이직률이 높거나(현장 부담) 채용이 안 되는(입지·처우) 두 가지로 갈립니다 — 근속연수로 구분됩니다.');
    });
    if (hire.byRole['연구개발']) {
      add('low', '채용', '연구개발 인력 채용 — 자체 처방 개발 역량·연구소 규모 확인',
        `연구개발 직군 공고 ${hire.byRole['연구개발']}건`, '자체 처방이 가능하면 개발 의존도가 낮아집니다');
    }
  } else {
    const hires = oem.filter((o) => o.tag === '채용');
    if (hires.length) {
      const txt = hires.map((h) => `${h.title} ${h.desc}`).join(' ');
      const roles = [];
      if (/생산|제조|포장|충전|라인/.test(txt)) roles.push('생산');
      if (/품질|QC|QA|시험/.test(txt)) roles.push('품질');
      if (/연구|개발|R&D|처방|배합/.test(txt)) roles.push('연구개발');
      if (/영업|해외|무역|수출/.test(txt)) roles.push('영업');
      const roleTxt = roles.length ? `모집 직군: ${roles.join('·')}` : '직군 불명';
      add('mid', '채용', `채용공고 ${hires.length}건 — 현재 근무 인원·교대 운영 여부를 현장에서 확인(공고상 인력과 대조)`,
        `${roleTxt} · 웹 채용공고 ${hires.length}건`,
        roles.includes('생산') ? '생산직 상시 채용은 가동률이 높거나 이직률이 높다는 두 가지 해석이 가능 — 근속연수를 물어보세요'
          : '채용 활동은 사업 확장·가동 지속 신호(단, 공고가 오래된 것일 수 있어 게시일 확인)');
      if (roles.includes('연구개발')) add('low', '채용', '연구개발 인력 채용 — 자체 처방 개발 역량·연구소 규모 확인', '연구직 채용공고 확인', '자체 처방이 가능하면 개발 의존도가 낮아짐');
    }
  }

  // ── ③ 기술·인증(홈페이지 심층분석) → 원본 대조 ──
  if (deep) {
    const certs = deep.quality_certifications;
    if (certs && certs.length) add('high', '인증', `게재 인증(${certs.slice(0, 3).join(', ')}${certs.length > 3 ? ` 외 ${certs.length - 3}` : ''}) 인증서 원본·유효기간·적용범위 대조`, '홈페이지 게재 기준', '게재 ≠ 현재 유효 — 만료·범위 축소 사례가 많음');
    const cats = deep.product_categories;
    if (cats && cats.length) add('high', '제품', `취급 제형(${cats.slice(0, 4).join(', ')})과 우리 발주 품목 일치 여부·양산 실적 확인`, '홈페이지 게재 카테고리', '미취급 제형이면 신규 개발 리드타임·수율 리스크 발생');
    const eq = deep.equipment;
    if (eq && eq.length) add('mid', '설비', '게재 설비의 실물·대수·노후도·가동 상태 현장 확인', `게재 설비 ${eq.length}건`, '설비 목록은 과장되기 쉬움 — 실제 가동 대수를 세어보세요');
    const rnd = deep.rnd_centers;
    if (rnd && rnd.length) add('low', '기술', 'R&D 조직의 실제 인원·처방 개발 범위(자체/외주) 확인', '홈페이지 R&D 조직 언급', '');
    const exp = deep.export_markets;
    if (exp && exp.length) add('mid', '수출', `수출국(${exp.slice(0, 4).join(', ')}) 관련 현지 인증(NMPA·FDA·CPNP 등) 보유 여부 확인`, '홈페이지 게재 수출국', '수출 실적은 규제 대응 역량의 간접 지표');
    const items0 = deep.production_items;
    if (items0 && items0.length) add('low', '제품', '게재된 대표 생산품의 실제 납품처·수량·재구매 여부 확인', `게재 생산품 ${items0.length}건`, '레퍼런스는 단발성 샘플인 경우가 있음');
  } else {
    add('mid', '제품', '취급 제형·대표 생산품·보유 설비를 회사소개서로 확인', report._homepage && report._homepage.proposed ? '홈페이지에서 읽은 내용 없음' : '확인된 홈페이지 없음', '');
  }

  // ── ④ 제조원/납품 언급 → 레퍼런스 검증 ──
  const oemRef = oem.filter((o) => o.tag === '제조원/납품');
  if (oemRef.length) add('mid', '레퍼런스', `타 브랜드 제조원으로 표기된 웹문서 ${oemRef.length}건 — 실제 납품 관계·유사 카테고리 경험 확인`, oemRef[0].title ? String(oemRef[0].title).slice(0, 46) : '', '경쟁 브랜드 납품 시 처방 유출·우선순위 이슈를 협의하세요');
  const rep = oem.filter((o) => o.tag === '기업보고서');
  if (rep.length) add('low', '재무', '기업신용보고서 존재 — 신용조회(NICE·KED)로 비공개 재무 확인 가능', '웹상 기업보고서 언급', '비상장이라 공시 재무가 없어도 신용조회로 매출·부채 확인 가능');

  // ── ⑤ 웹 흔적 자체가 없을 때 — '정보 없음'도 신호 ──
  if (!timeline.length && !oem.length && !news.length) {
    add('high', '실체', '온라인 활동 흔적이 거의 없음 — 사업자등록증·제조업 등록증·공장 실물 등 실체 확인 비중을 높이세요', '기사·웹문서·채용공고 모두 0건',
      '신생·영세이거나 B2B 전용(홍보 안 함)일 수 있음. 반드시 현장 방문으로 검증');
    add('mid', '실체', '거래 레퍼런스(납품처 2~3곳) 요청 후 직접 확인', '웹상 레퍼런스 확인 불가', '');
  } else if (!timeline.length) {
    add('mid', '실체', '최근 보도된 사업 동향이 없음 — 최근 3년 주요 실적·설비 투자 이력을 직접 질의', '신호성 기사 0건', '언론 노출이 적은 것 자체가 문제는 아니나, 성장/침체 판단 근거가 부족');
  }

  // 근거가 '찾은 게 없다'인 항목은 제목만 보여 준다. '신호성 기사 0건' 같은 한 줄과
  // 그에 딸린 해설까지 펼쳐 두면, 정작 자료가 있어 확인할 게 많은 항목과 분량이 똑같아진다.
  const NODATA = /0건|없음|확인 불가|미확인|미수록|미실행|자동 채워짐/;
  items.forEach((i) => { if (NODATA.test(i.why || '') || NODATA.test(i.text || '')) i.thin = true; });

  const order = { high: 0, mid: 1, low: 2 };
  items.sort((x, y) => order[x.pri] - order[y.pri]);
  return items;
}
const PRI_LABEL = { high: '필수', mid: '권장', low: '참고' };
const PRI_ORDER = { high: 0, mid: 1, low: 2 };
// 심층분석 등 비동기 결과 도착 시 체크리스트만 제자리 갱신(전체 재렌더 없이)
function refreshVisitChecklist(report, opts = {}) {
  const old = document.getElementById('visitChecklist');
  if (!old) return;
  const next = renderVisitChecklist(report);
  if (!next) return;
  next.id = 'visitChecklist';
  old.replaceWith(next);
  if (typeof sheetSync === 'function') sheetSync(report);
  // 연속으로 여러 건 적는 경우가 많아, 추가 직후에는 입력창을 열어둔 채 커서를 되돌린다
  if (opts.keepAddOpen) {
    const d = next.querySelector('#vcAdd');
    if (d) { d.open = true; const t = next.querySelector('.vc-in-text'); if (t) t.focus(); }
  }
  if (opts.focusEdit) {
    const t = next.querySelector('.vc-ed-text');
    if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
  }
}
const _vcRestOpen = new Set();   // 업체별 '권장·참고 더 보기'를 펼쳤는지(다시 그려도 유지)
function vcProgPaint(box) {
  const pg = box.querySelector('[data-vc-prog]'); if (!pg) return;
  const hi = [...box.querySelectorAll('.vc-tbl .vr')].filter((r) => r.querySelector('.vc-pri-high'));
  const done = hi.filter((r) => r.querySelector('.vr-ck') && r.querySelector('.vr-ck').checked).length;
  const pct = hi.length ? Math.round((done / hi.length) * 100) : 0;
  pg.querySelector('.vp-pct').textContent = `${pct}%`;
  pg.querySelector('.vp-bar i').style.width = `${pct}%`;
  pg.querySelector('.vp-left').textContent = hi.length - done ? `필수 ${hi.length - done}건이 남았습니다` : '필수 확인을 모두 마쳤습니다';
}
function renderVisitChecklist(report) {
  const vid = (report.meta && report.meta.vendor_id) || null;
  const auto = buildVisitChecklist(report);
  const mine = getCustomChecks(vid).map((c) => ({ ...c, uid: c.id, mine: true }));
  const items = [...auto, ...mine];
  // 자동 항목이 없어도 직접 추가할 수 있어야 하므로 패널 자체는 항상 그린다
  const box = el('div', 'vcbox');
  const checked = getCheckedSet(vid);
  const hi = items.filter((i) => i.pri === 'high').length;
  const done = items.filter((i) => checked.has(checkKeyOf(i))).length;
  const memos = getMemos(vid);
  const bySrc = { 기준정보: 0, 웹기반: 0, 기타: 0 };
  items.forEach((i) => { bySrc[i.src || '기타'] = (bySrc[i.src || '기타'] || 0) + 1; });
  let html = `<h4>방문 전 확인필요 <span>확인사항 ${items.length}건`
    + `${hi ? ` · 필수 ${hi}` : ''} · 완료 ${done}/${items.length}`
    + ` · 기준정보 ${bySrc['기준정보'] || 0} / 웹기반 ${bySrc['웹기반'] || 0}${bySrc['기타'] ? ` / 기타 ${bySrc['기타']}` : ''}</span></h4>`;

  // 한 줄 = 확인사항 하나. 출처 · 중요도 · 분류 · 내용 · 메모.
  // 예전에는 세 블록(방문 전 체크리스트 / 체크 필요사항 기준정보 / 체크 필요사항 웹기반)에
  // 같은 건이 흩어져 있어 한 항목을 세 군데서 다시 읽어야 했다. 한 표로 합치고,
  // 어디서 나온 이야기인지(출처)를 첫 칸에 세워 신뢰도를 바로 가늠하게 한다.
  const SRC_CLS = { 기준정보: 'off', 웹기반: 'web', 기타: 'etc' };
  const seenRecallAnchor = { used: false };
  const sheet = typeof sheetOn === 'function' && sheetOn();
  const rowHtml = (it) => {
    const k = checkKeyOf(it), sx = sheet ? sheetCheckText(it) : null;
    if (it.mine && it.id === _editingCheck) {
      return `<div class="vr vc-editing" data-id="${esc(it.id)}"><div class="vc-form">`
        + `<input type="text" class="vc-ed-text" maxlength="200" value="${esc(it.text || '')}">`
        + `<select class="vc-ed-pri">`
        + ['high', 'mid', 'low'].map((v) => `<option value="${v}"${it.pri === v ? ' selected' : ''}>${PRI_LABEL[v]}</option>`).join('')
        + `</select>`
        + `<button type="button" class="vc-in-btn vc-ed-save">저장</button>`
        + `<button type="button" class="vc-ed-cancel">취소</button>`
        + `</div><input type="text" class="vc-in-why vc-ed-why" maxlength="200" placeholder="근거·메모 (선택)" value="${esc(it.why || '')}"></div>`;
    }
    const on = checked.has(k);
    const src = it.src || '기타';
    const memo = memos[k] || '';
    // 첫 회수 항목에 앵커를 둔다 — 위 대시보드의 '회수·판매중지 N건'이 여기로 온다
    const isRecall = /회수·판매중지/.test(it.text || '');
    const anchor = isRecall && !seenRecallAnchor.used ? ((seenRecallAnchor.used = true), ' id="vcRecall"') : '';
    return `<div class="vr${on ? ' vc-done' : ''}${isRecall ? ' vr-recall' : ''}" data-key="${esc(k)}"${anchor}>`
      + `<input type="checkbox" class="vr-ck" id="vc-${esc(k)}"${on ? ' checked' : ''} aria-label="확인 완료">`
      + `<span class="vr-src vr-src-${SRC_CLS[src] || 'etc'}">${esc(sx ? sx.s : src)}</span>`
      + `<span class="vr-pri vc-pri-${esc(it.pri)}">${esc(PRI_LABEL[it.pri] || it.pri)}</span>`
      + `<span class="vr-cat">${esc(sx ? String(it.cat || '기타').replace('기준정보', '대조').replace('직접추가', '직접') : it.cat || '기타')}</span>`
      + `<div class="vr-body"><label for="vc-${esc(k)}"${it.thin && (it.why || it.ins) ? ` title="${esc([it.why, it.ins].filter(Boolean).join(' / '))}"` : ''}>${esc(sx ? sx.t : it.text)}</label>${sx && sx.full ? `<span class="vc-full">${esc(sx.full)}</span>` : ''}`
      // 자료가 없어서 나온 항목은 근거·해설 줄을 접는다(내용은 제목 툴팁으로 남긴다)
      + (it.why && !it.thin ? `<span class="vc-why">${ic('clip')}${esc(it.why)}</span>` : '')
      + (it.ins && !it.thin ? `<span class="vc-ins">${ic('bulb')}${esc(it.ins)}</span>` : '')
      // 메모는 쓸 때만 꺼낸다. 모든 줄에 입력칸을 깔아 두니 표가 입력 양식처럼 보였다.
      + `<button type="button" class="vr-memo-add" data-key="${esc(k)}"${memo ? ' hidden' : ''}>＋ 메모</button>`
      + `<div class="vr-memo"${memo ? '' : ' hidden'}><input type="text" class="vr-memo-in" data-key="${esc(k)}" maxlength="300"`
      + ` placeholder="물어볼 말이나 현장에서 들은 답" value="${esc(memo)}"></div>`
      + `</div>`
      + `<span class="vr-own">${it.mine ? esc(it.at || '') : ''}</span>`
      + (it.mine ? `<button type="button" class="vc-edit" data-id="${esc(it.id)}" title="이 항목 수정" aria-label="수정">${ic('pencil')}</button>` : '<span></span>')
      + (it.mine ? `<button type="button" class="vc-del" data-id="${esc(it.id)}" title="이 항목 삭제" aria-label="삭제">${ic('x')}</button>` : '<span></span>')
      + `</div>`;
  };

  if (items.length) {
    // 출처 → 중요도 순. 기준정보(공공 API 대조)가 웹 자료보다 근거가 단단해 먼저 본다.
    const SRC_ORDER = { 기준정보: 0, 웹기반: 1, 기타: 2 };
    const sorted = [...items].sort((x, y) =>
      (SRC_ORDER[x.src || '기타'] ?? 9) - (SRC_ORDER[y.src || '기타'] ?? 9)
      || (PRI_ORDER[x.pri] ?? 9) - (PRI_ORDER[y.pri] ?? 9)
      || String(x.cat || '').localeCompare(String(y.cat || '')));
    // 방문 준비 진행률 — 필수 항목 기준. 끝나지 않은 일이 남아 있다는 것을 숫자로 계속 보여 준다
    const hiAll = items.filter((i) => i.pri === 'high');
    const hiDone = hiAll.filter((i) => checked.has(checkKeyOf(i))).length;
    if (hiAll.length) {
      const pct = Math.round((hiDone / hiAll.length) * 100);
      html += `<div class="vc-prog" data-vc-prog><div class="vp-top"><b>방문 준비</b><span class="vp-pct">${pct}%</span></div>`
        + `<div class="vp-bar"><i style="width:${pct}%"></i></div>`
        + `<span class="vp-left">${hiAll.length - hiDone ? `필수 ${hiAll.length - hiDone}건이 남았습니다` : '필수 확인을 모두 마쳤습니다'}</span></div>`;
    }
    // 처음엔 필수만 펼친다 — 12건을 한 번에 보면 어디서 시작할지 막힌다(선택 과부하)
    const firstRows = hiAll.length ? sorted.filter((i) => i.pri === 'high' || i.mine) : sorted;
    const restRows = hiAll.length ? sorted.filter((i) => !(i.pri === 'high' || i.mine)) : [];
    html += `<div class="vc-tbl">`
      + `<div class="vr vr-head"><span></span><span>출처</span><span>중요도</span><span>분류</span>`
      + `<span>확인 내용 · 메모</span><span></span><span></span><span></span></div>`
      + firstRows.map(rowHtml).join('')
      + (restRows.length ? `<div class="vc-rest"${_vcRestOpen.has(vid) ? '' : ' hidden'}>${restRows.map(rowHtml).join('')}</div>`
        + `<button type="button" class="vc-more" aria-expanded="${_vcRestOpen.has(vid)}">${_vcRestOpen.has(vid) ? '권장·참고 접기' : `권장·참고 ${restRows.length}건 더 보기`}</button>` : '')
      + `</div>`;
  } else {
    html += '<div class="vc-empty">자동 도출된 항목이 없습니다 — 자료를 보다가 확인할 것이 생기면 아래에서 추가하세요.</div>';
  }

  // ── 현장 대조표 ──
  // report.crosscheck는 지금까지 리포트에 담기기만 하고 화면에 나온 적이 없다. 방문해서
  // 맞춰 볼 값을 모아 둔 것인데 정작 방문할 때 볼 수가 없었다. 값이 있는 줄만 여기 싣는다
  // (값이 null인 줄은 위 체크리스트 항목과 같은 내용이라 두 번 적을 이유가 없다).
  const xc = (report.crosscheck || []).filter((x) => x && x.expected != null && x.expected !== '');
  if (xc.length) {
    // 기본은 접어 둔다. 방문해서 맞춰 볼 표라 평소 화면에서는 자리만 차지한다.
    // 인쇄물도 화면을 그대로 따른다 — 필요하면 펼쳐 놓고 인쇄하면 펼쳐진 채로 나온다.
    html += `<details class="vc-xcfold"><summary>현장 대조<span>${xc.length}</span></summary>`
      + `<div class="vc-xc"><div class="xc-h"><i>항목</i><i>우리가 확보한 값</i><i>현장 확인</i></div>`
      + xc.map((x) => `<div class="xc-r"><i>${esc(x.key)}</i>`
        + `<b>${esc(x.expected)}<small>${esc(x.src_type || '')}</small></b>`
        + `<u></u></div>`).join('')
      + `</div><div class="vc-foot">※ 위 값은 공개 자료에서 확보한 것입니다. 현장에서 들은 값이 다르면 그 차이가 확인 대상입니다 — 인쇄해서 오른쪽 칸에 적으세요.</div>`
      + `</details>`;
  }

  // ── 직접 추가 ──
  html += `<details class="vc-add" id="vcAdd"><summary>확인할 항목 직접 추가</summary>`
    + `<div class="vc-form">`
    + `<input type="text" class="vc-in-text" placeholder="확인할 내용 (예: 감사보고서 사본 요청)" maxlength="200">`
    + `<select class="vc-in-pri"><option value="high">필수</option><option value="mid" selected>권장</option><option value="low">참고</option></select>`
    + `<button type="button" class="vc-in-btn">추가</button>`
    + `<button type="button" class="vc-in-cancel">취소</button>`
    + `</div>`
    + `<input type="text" class="vc-in-why" placeholder="근거·메모 (선택)" maxlength="200">`
    + `</details>`;

  html += '<div class="vc-foot">' + ic('clip') + '근거(웹 출처) · ' + ic('bulb') + '해석 인사이트 · 우선순위: <b>필수</b>/<b>권장</b>/<b>참고</b>. '
    + '체크 상태와 직접 추가한 항목은 이 브라우저에 업체별로 저장됩니다. '
    + '공식 API 대조 결과는 아래 <b>체크 필요사항 · 기준정보 기반</b>을 참고하세요. 인쇄해서 방문 시 체크하세요.</div>';
  box.innerHTML = html;

  // 체크 상태 저장 — 재렌더(홈페이지 분석 완료 등)에도 살아남게
  box.querySelectorAll('.vc-tbl .vr-ck').forEach((cb) => {
    cb.addEventListener('change', () => {
      const row = cb.closest('.vr');
      toggleChecked(vid, row.dataset.key, cb.checked);
      row.classList.toggle('vc-done', cb.checked);
      vcProgPaint(box);
      if (sheet) sheetSync(report, ['top', 'check']);
      if (currentReport === report) snapSave(report);   // 비교 카드의 방문 준비 %도 같이
      const ring = document.querySelector('details.rsec[data-fold="check"] [data-vc-ring]');
      if (ring) {
        const all = [...box.querySelectorAll('.vc-tbl .vr-ck')];
        const hiLeft = all.filter((c) => !c.checked && c.closest('.vr').querySelector('.vc-pri-high')).length;
        ring.outerHTML = vcRingHtml(all.filter((c) => c.checked).length, all.length, hiLeft);
      }
    });
  });
  const more = box.querySelector('.vc-more');
  if (more) more.addEventListener('click', () => {
    const rest = box.querySelector('.vc-rest'), open = rest.hidden;
    rest.hidden = !open; more.setAttribute('aria-expanded', String(open));
    if (open) _vcRestOpen.add(vid); else _vcRestOpen.delete(vid);
    more.textContent = open ? '권장·참고 접기' : `권장·참고 ${rest.querySelectorAll('.vr').length}건 더 보기`;
  });
  // 메모 저장 — 입력하다 말고 다른 데를 눌러도 남아야 하므로 포커스가 빠질 때 저장한다.
  // 목록을 다시 그리지는 않는다(입력 도중 커서가 튀면 쓰던 문장을 잃는다).
  box.querySelectorAll('.vr-memo-add').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = btn.parentElement.querySelector('.vr-memo');
      btn.hidden = true;
      wrap.hidden = false;
      wrap.querySelector('input').focus();
    });
  });
  box.querySelectorAll('.vr-memo-in').forEach((inp) => {
    const save = () => setMemo(vid, inp.dataset.key, inp.value);
    inp.addEventListener('change', save);
    inp.addEventListener('blur', () => {
      save();
      // 아무것도 안 적고 빠져나오면 다시 접는다 — 빈 칸이 남아 있으면 도로 양식처럼 보인다
      if (!inp.value.trim()) {
        inp.closest('.vr-memo').hidden = true;
        const add = inp.closest('.vr-body').querySelector('.vr-memo-add');
        if (add) add.hidden = false;
      }
    });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { save(); inp.blur(); } });
  });
  // 직접 추가 항목 삭제
  box.querySelectorAll('.vc-del').forEach((b) => {
    b.addEventListener('click', () => { removeCustomCheck(vid, b.dataset.id); refreshVisitChecklist(report); });
  });
  // 수정 진입
  box.querySelectorAll('.vc-edit').forEach((b) => {
    b.addEventListener('click', () => { _editingCheck = b.dataset.id; refreshVisitChecklist(report, { focusEdit: true }); });
  });
  // 수정 저장·취소
  const ed = box.querySelector('.vc-editing');
  if (ed) {
    const save = () => {
      const text = ed.querySelector('.vc-ed-text').value.trim();
      if (!text) { ed.querySelector('.vc-ed-text').focus(); return; }
      updateCustomCheck(vid, ed.dataset.id, {
        text,
        pri: ed.querySelector('.vc-ed-pri').value,
        why: (ed.querySelector('.vc-ed-why').value || '').trim(),
      });
      _editingCheck = null;
      refreshVisitChecklist(report);
    };
    ed.querySelector('.vc-ed-save').addEventListener('click', save);
    ed.querySelector('.vc-ed-cancel').addEventListener('click', () => { _editingCheck = null; refreshVisitChecklist(report); });
    ed.querySelectorAll('.vc-ed-text, .vc-ed-why').forEach((inp) => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); save(); }
        if (e.key === 'Escape') { _editingCheck = null; refreshVisitChecklist(report); }
      });
    });
  }
  // 추가
  const addNow = () => {
    const t = box.querySelector('.vc-in-text');
    const text = t.value.trim();
    if (!text) { t.focus(); return; }
    addCustomCheck(vid, {
      text,
      src: '기타', cat: '직접추가',
      pri: box.querySelector('.vc-in-pri').value,
      why: (box.querySelector('.vc-in-why').value || '').trim(),
    });
    refreshVisitChecklist(report, { keepAddOpen: true });
  };
  const cancelAdd = () => {
    const d = box.querySelector('#vcAdd');
    box.querySelectorAll('.vc-in-text, .vc-in-why').forEach((i) => { i.value = ''; });
    if (d) d.open = false;
  };
  box.querySelector('.vc-in-btn').addEventListener('click', addNow);
  box.querySelector('.vc-in-cancel').addEventListener('click', cancelAdd);
  box.querySelectorAll('.vc-in-text, .vc-in-why').forEach((inp) => {
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addNow(); }
      if (e.key === 'Escape') { e.preventDefault(); cancelAdd(); }
    });
  });
  return box;
}

// '➕ 체크리스트에 추가' — 체크 필요사항을 보다가 누르면 방문 체크리스트의 입력창으로 데려간다.
// 위임 처리라 패널이 다시 그려져도 계속 동작한다.
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-chkadd]');
  if (!b) return;
  const d = document.getElementById('vcAdd');
  if (!d) return;
  d.open = true;
  d.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const t = d.querySelector('.vc-in-text');
  if (t) setTimeout(() => t.focus(), 260);
});

// ── 공장 규모 비교(모션 그래픽) — 이 업체 vs 한국콜마 기준점 ──
// 숫자 둘을 나란히 두면 '얼마나 작은지'가 감으로 안 온다. 면적에 비례한 정사각형 두 개를
// 겹쳐 그리면 한눈에 보인다(한 변은 면적의 제곱근에 비례). 막대로 건축·연·대지면적도 견준다.
// 움직임은 처음 화면에 들어올 때 한 번만, 움직임 줄이기 설정이면 바로 최종 모습. 인쇄도 최종 모습.
const FIELD_M2 = 7140;                         // 축구장(105m × 68m)
const toPy = (m2) => Math.round(m2 / 3.305785);
// ── 3D 건물 블록 ──
// 바닥 한 변 ∝ √건축면적(두 건물 같은 축척), 높이 ∝ 지상 층수. CSS 3D만 쓴다(라이브러리 없음).
// 공장은 층고 대비 폭이 워낙 넓어 실제 비율로 세우면 납작한 판이 된다 — 높이만 과장하고 그 사실을 적는다.
function acFloors(D) {
  const bl = (D && D.bldgs) || [];
  const fac = bl.filter((x) => /공장|제조/.test(`${x.purpose} ${x.etc}`));
  const fl = Math.max(0, ...(fac.length ? fac : bl).map((x) => Number(x.floors) || 0));
  if (fl) return Math.min(fl, 12);
  return D && D.arch && D.tot ? Math.max(1, Math.min(12, Math.round(D.tot / D.arch))) : 1;
}
function acBox(cls, x, y, w, d, h, label) {
  // 바닥면(XY) 위에 선 상자 — 윗면은 translateZ(h), 네 옆면은 바닥 모서리에서 90° 세운다
  return `<div class="ac3-bld ${cls}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${d.toFixed(1)}px">`
    + `<div class="ac3-rise">`
    + `<i class="f top" style="width:${w.toFixed(1)}px;height:${d.toFixed(1)}px;transform:translateZ(${h.toFixed(1)}px)"></i>`
    + `<i class="f fr" style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;top:${d.toFixed(1)}px"></i>`
    + `<i class="f bk" style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;top:0"></i>`
    + `<i class="f lf" style="width:${h.toFixed(1)}px;height:${d.toFixed(1)}px;left:0"></i>`
    + `<i class="f rt" style="width:${h.toFixed(1)}px;height:${d.toFixed(1)}px;left:${w.toFixed(1)}px"></i>`
    + `</div><span class="ac3-tag" style="--tz:${(h + 16).toFixed(1)}px">${label}</span></div>`;
}
function acScene3d(B, R, nm) {
  const big = Math.max(B.arch, R.arch);
  const S = 150;                                   // 큰 건물 바닥 한 변(px)
  const sK = Math.max(8, S * Math.sqrt(R.arch / big)), sM = Math.max(8, S * Math.sqrt(B.arch / big));
  const fK = acFloors(R), fM = acFloors(B);
  const perFloor = Math.min(18, 84 / Math.max(fK, fM));   // 가장 높은 건물이 84px 안에 들게
  const hK = fK * perFloor, hM = fM * perFloor;
  const pad = 22, gap = 26;
  const W = pad + sK + gap + sM + pad, D = pad + Math.max(sK, sM) + pad;
  // 바닥 격자 — 20m 칸(두 건물 같은 축척)
  const pxPerM = S / Math.sqrt(big);
  const grid = Math.max(6, 20 * pxPerM);
  const scene = `<div class="ac3-scene" style="width:${W.toFixed(1)}px;height:${D.toFixed(1)}px;--grid:${grid.toFixed(1)}px">`
    + `<div class="ac3-ground"></div>`
    + acBox('k', pad, pad + (Math.max(sK, sM) - sK), sK, sK, hK, '한국콜마')
    + acBox('m', pad + sK + gap, pad + (Math.max(sK, sM) - sM), sM, sM, hM, nm)
    + `</div>`;
  return `<div class="ac3" role="img" aria-label="3D 규모 비교: 한국콜마 건축면적 ${toPy(R.arch).toLocaleString()}평 지상 ${fK}층, ${nm} ${toPy(B.arch).toLocaleString()}평 지상 ${fM}층">`
    + `<div class="ac3-stage" data-rz="-38">${scene}</div>`
    + `<div class="ac3-cap"><span class="m"></span>${nm} · 지상 ${fM}층<span class="k"></span>한국콜마 · 지상 ${fK}층</div>`
    + `<div class="ac3-note">바닥은 같은 축척(격자 한 칸 20m), 높이는 층수를 나타내며 보기 쉽게 과장했습니다 · 끌어서 돌려 보세요</div>`
    + `<button type="button" class="ac3-spin" aria-pressed="true">회전 멈춤</button>`
    + `</div>`;
}
// 끌어서 돌리기 · 회전 멈춤/재생
function acBind3d(box) {
  const stage = box.querySelector('.ac3-stage'), scene = box.querySelector('.ac3-scene'), btn = box.querySelector('.ac3-spin');
  if (!stage || !scene) return;
  let rz = -38, drag = null;
  const tags = [...box.querySelectorAll('.ac3-tag')];
  // 이름표는 장면과 반대로 돌려 늘 정면을 보게 한다
  const set = (v) => {
    rz = v; scene.style.transform = `rotateX(58deg) rotateZ(${rz}deg)`;
    tags.forEach((t) => { t.style.transform = `translate(-50%, -50%) translateZ(var(--tz)) rotateZ(${-rz}deg) rotateX(-58deg)`; });
  };
  const current = () => {                          // 돌고 있던 각도를 읽어 이어 받는다
    const m = getComputedStyle(scene).transform;
    const mm = m && m.startsWith('matrix3d') ? m.slice(9, -1).split(',').map(Number) : null;
    return mm ? Math.atan2(mm[1], mm[0]) * 180 / Math.PI : rz;
  };
  const stop = () => { if (!box.classList.contains('manual')) { const a = current(); box.classList.add('manual'); set(a); } btn.setAttribute('aria-pressed', 'false'); btn.textContent = '회전 재생'; };
  stage.addEventListener('pointerdown', (e) => { stop(); drag = { x: e.clientX, a: rz }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (drag) set(drag.a + (e.clientX - drag.x) * 0.6); });
  stage.addEventListener('pointerup', () => { drag = null; });
  stage.addEventListener('pointercancel', () => { drag = null; });
  btn.addEventListener('click', () => {
    if (box.classList.contains('manual')) { box.classList.remove('manual'); scene.style.transform = ''; tags.forEach((t) => { t.style.transform = ''; }); btn.setAttribute('aria-pressed', 'true'); btn.textContent = '회전 멈춤'; }
    else stop();
  });
}

function renderAreaCompare(report) {
  const M = report.meta || {};
  if (!M.live) return null;                          // 데모 리포트에는 띄우지 않는다
  const box = el('div', 'block full cat-prod ac');
  box.innerHTML = `<h3>공장 규모 비교<span class="cnt">건축물대장 · 한국콜마 세종 대비</span></h3>`
    + `<div class="ac-body"><div class="ac-wait">한국콜마 기준값을 불러오는 중…</div></div>`;
  const body = box.querySelector('.ac-body');
  const nm = esc(stripCorp(M.vendor_name || '') || '이 업체');
  const self = /한국콜마/.test(stripCorp(M.vendor_name || ''));
  let REF = null;
  const refFoot = (R) => (R ? `한국콜마 기준: ${R.parts.length > 1 ? `${R.parts.length}개 주소 합산 — ` : ''}${R.parts.map((p) => `${esc(p.addr)} (대장 지번 ${esc(p.jibun)}) 건축면적 ${toPy(p.arch).toLocaleString()}평`).join(' · ')}`
    + (R.failed && R.failed.length ? ` (조회 안 됨: ${R.failed.map((f) => esc(f.addr)).join(', ')})` : '') : '');

  const paint = () => {
    const R = REF;
    const B0 = M.bld && M.bld.arch ? M.bld : null;
    const B = B0 || (M.bldManual && M.bldManual.arch ? M.bldManual : null);
    // ① 조회한 업체가 한국콜마 자신 — 비교할 대상이 아니라 기준이다
    if (self) {
      body.innerHTML = R
        ? `<div class="ac-head"><b>${nm}</b>은(는) 비교 기준 회사입니다 — 기준점(산단길 22-17) 건축면적 <em>약 ${toPy(R.arch).toLocaleString()}평</em>`
          + (R.tot ? ` · 연면적 약 ${toPy(R.tot).toLocaleString()}평` : '') + '</div>'
          + `<div class="ac-foot">${refFoot(R)}. 다른 업체를 조회하면 이 값과 3D로 비교합니다.</div>`
        : `<div class="ac-head"><b>${nm}</b>은(는) 비교 기준 회사입니다.</div><div class="ac-foot">한국콜마 건축물대장을 불러오지 못했습니다.</div>`;
      return;
    }
    // ② 이 업체 면적이 없음 — 이유를 보이고, 주소를 바꿔 다시 찾거나 직접 넣게 한다
    if (!B) {
      body.innerHTML = `<div class="ac-head"><b>${nm}</b>의 공장 면적을 건축물대장에서 찾지 못해 비교하지 못했습니다</div>`
        + `<div class="ac-why">위 <b>주소 수정</b>으로 실제 공장 주소를 넣어 다시 조회하거나, 면적을 알면 아래에 직접 넣어 비교하세요.</div>`
        + `<form class="ac-form" data-f="manual"><label>면적을 알면 직접 넣어 비교</label>`
        + `<div class="ac-frow"><input class="ac-in sm" name="py" type="number" min="1" step="1" inputmode="numeric" placeholder="건축면적(평)" aria-label="건축면적(평)">`
        + `<input class="ac-in sm" name="fl" type="number" min="1" max="30" step="1" inputmode="numeric" placeholder="지상 층수" aria-label="지상 층수">`
        + `<button type="submit" class="nb-btn">직접 입력해 비교</button></div></form>`
        + (R ? `<div class="ac-foot">${refFoot(R)}</div>` : '');
      return;
    }
    // ③ 비교 — 오피스형 건물 입주사는 건물 전체와 견주면 크기를 크게 오해한다. 호실 전용면적만 견준다
    if (B.unit && !B.manual) {
      const U = B.unit, ex = U.area && U.area.excl;
      const r = ex && R && R.arch ? ex / R.arch : null;
      body.innerHTML = `<div class="ac-head">${ex
        ? `<b>${nm}</b>의 ${U.fl ? `입주 층(${esc(unitName(U))}) 바닥면적` : '호실 전용면적'}은 약 <em>${toPy(ex).toLocaleString()}평</em>${r ? ` — 한국콜마 세종 건축면적의 <em>약 ${r < 0.01 ? (r * 100).toFixed(2) : (r * 100).toFixed(1)}%</em>` : ''}입니다`
        : `<b>${nm}</b>은(는) ${U.bname ? `「${esc(U.bname)}」 ` : ''}입주 사업장이라 건물 전체 면적으로 비교하지 않습니다`}</div>`
        + `<div class="ac-foot">${ic('tri')}주소에 ${esc(unitName(U))}${U.fl ? '만' : '가'} 적힌 오피스형 건물 입주입니다. 건물 전체(건축면적 약 ${toPy(B.arch).toLocaleString()}평)는 여러 회사가 나눠 씁니다`
        + `${ex ? (U.fl ? ' — 위 값은 건축물대장 층별개요의 그 층 바닥면적으로, 실제로는 그중 일부만 쓸 수 있습니다' : ' — 위 값은 건축물대장 전유부의 호실 면적입니다') : ` — ${unitWord(U)} 면적은 방문 때 확인하세요`}. ${refFoot(R)}.</div>`;
      box.classList.remove('go', 'manual', 'still');
      return;
    }
    const me = { arch: B.arch, tot: B.tot, plat: B.plat };
    const rf = R ? { arch: R.arch, tot: R.tot, plat: R.plat } : null;
    let head = '', scene = '', bars = '';
    if (rf && rf.arch) {
      const r = me.arch / rf.arch;
      head = r < 1
        ? `<b>${nm}</b>의 건축면적은 한국콜마 세종의 <em>약 ${r < 0.1 ? (r * 100).toFixed(1) : Math.round(r * 100)}%</em>`
          + (r < 0.5 ? ` · <em>1/${Math.round(1 / r)}</em> 규모` : '') + '입니다'
        : `<b>${nm}</b>의 건축면적은 한국콜마 세종의 <em>약 ${r.toFixed(1)}배</em>입니다`;
      scene = acScene3d(B, R, nm);
      const rows = [['건축면적', 'arch', '바닥에 닿은 건물 면적 — 흔히 말하는 건평'], ['연면적', 'tot', '모든 층을 더한 면적 — 실제로 쓰는 공간'], ['대지면적', 'plat', '부지 전체 — 차량 진입·적재 여유']];
      bars = rows.filter(([, k]) => me[k] || rf[k]).map(([lab, k, hint], i) => {
        const mx = Math.max(me[k] || 0, rf[k] || 0) || 1;
        const w = (v) => `${Math.max(0.6, (v / mx) * 100).toFixed(2)}%`;
        return `<div class="ac-row" style="--d:${i * 140}ms"><div class="ac-lab"><b>${lab}</b><small>${hint}</small></div>`
          + `<div class="ac-bars"><div class="ac-bar m"><span style="--w:${w(me[k] || 0)}"></span><i data-n="${toPy(me[k] || 0)}">${me[k] ? toPy(me[k]).toLocaleString() + '평' : '—'}</i></div>`
          + `<div class="ac-bar k"><span style="--w:${w(rf[k] || 0)}"></span><i data-n="${toPy(rf[k] || 0)}">${rf[k] ? toPy(rf[k]).toLocaleString() + '평' : '—'}</i></div></div></div>`;
      }).join('');
    } else {
      head = `<b>${nm}</b>의 건축면적은 약 <em>${toPy(me.arch).toLocaleString()}평</em>입니다`
        + `<small class="ac-warn">한국콜마 기준값을 가져오지 못해 비교는 생략했습니다</small>`;
    }
    const fields = me.arch / FIELD_M2, kf = rf && rf.arch ? rf.arch / FIELD_M2 : null;
    const analog = `<div class="ac-analog">축구장(7,140㎡)으로 치면 <b>${nm} ${fields < 1 ? `약 ${Math.round(fields * 100)}%` : `약 ${fields.toFixed(1)}개`}</b>`
      + (kf ? ` · 한국콜마 세종 <b>약 ${kf.toFixed(1)}개</b>` : '') + '</div>';
    const manualNote = B.manual ? `<div class="ac-manual">직접 입력한 값(${toPy(B.arch).toLocaleString()}평 · 지상 ${B.floors}층)으로 비교 중입니다 <button type="button" class="ac3-spin" data-act="clear-manual">입력 지우기</button></div>` : '';
    // 부피 — 연면적 × 층 높이 4.5m(연면적이 없으면 건축면적 × 층수). 육면체 그림으로 덩치를 가늠하게 숫자로도 준다
    const volOf = (D) => (D && D.arch ? (D.tot || D.arch * acFloors(D)) * 4.5 : 0);
    const vM = volOf(B), vK = rf && rf.arch ? volOf(R) : 0;
    const fmtV = (v) => (v >= 10000 ? `약 ${(v / 10000).toFixed(v >= 100000 ? 0 : 1)}만 ㎥` : `약 ${Math.round(v).toLocaleString()} ㎥`);
    const vol = vM ? `<div class="ac-vol"><span>부피 (추정)</span><b>${esc(nm)} ${fmtV(vM)}</b>${vK ? `<b class="k">한국콜마 ${fmtV(vK)}</b><em>${vM / vK < 0.1 ? `${((vM / vK) * 100).toFixed(1)}%` : `${Math.round((vM / vK) * 100)}%`}</em>` : ''}`
      + '<small>연면적 × 층 높이 4.5m — 창고·설비가 들어갈 공간의 덩치를 가늠하는 값입니다</small></div>' : '';
    body.innerHTML = `<div class="ac-head">${head}</div>${vol}${manualNote}`
      + `<div class="ac-grid">${scene ? `<div class="ac-left">${scene}</div>` : ''}<div class="ac-right">${bars}${analog}</div></div>`
      + `<div class="ac-foot">${B.manual ? '이 업체: 직접 입력값' : `이 업체: 국토부 건축물대장 ${esc(B.jibun)} 지번${B.collective ? ' · 집합건물이라 건물 전체 면적입니다(업체 전용면적 아님)' : ''}`}. `
      + `${refFoot(R)}.</div>`;
    box.classList.remove('go', 'manual', 'still');
    acBind3d(box);
    animateAreaCompare(box);
  };

  // 직접 입력 · 입력 지우기 (주소 다시 조회는 '공장 면적' 탭 머리줄에서)
  box.addEventListener('submit', async (e) => {
    const f = e.target.closest('.ac-form'); if (!f) return;
    e.preventDefault();
    if (f.dataset.f === 'manual') {
      const py = Number(f.querySelector('[name=py]').value), fl = Number(f.querySelector('[name=fl]').value) || 1;
      if (!(py > 0)) { f.querySelector('[name=py]').focus(); return; }
      const m2 = py * 3.305785;
      M.bldManual = { manual: true, arch: m2, tot: m2 * fl, plat: 0, floors: fl, bldgs: [{ purpose: '공장', floors: fl }] };
      saveLastReport(report);
      paint();
    }
  });
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="clear-manual"]')) { delete M.bldManual; saveLastReport(report); paint(); }
  });
  refBldArea().then((R) => { REF = R; }).catch(() => { REF = null; }).finally(paint);
  return box;
}
// ── 공장 면적 탭 ──
// 면적은 발주 물량·물류 판단에 바로 쓰여 정확해야 한다. 그래서 리포트 칸 하나로 두지 않고 탭으로 뺐다.
//   머리줄: 업체명 (조회 주소) · [주소 수정] — 고친 주소로 바로 다시 조회, 업체별로 저장돼 다음 조회에도 쓴다
//   후보 주소: 공장 소재지 선정 때 본 주소들 — 눌러서 그 주소로 조회
//   합계 · 필지별 내역(필지 추가·빼기) · 동별 건축물대장 표 · 주의할 점 · 한국콜마 3D 비교
const BLD_HOW = { lot: '지번 일치', road: '같은 본번 · 새주소(도로명) 일치', name: '같은 본번 · 건물명(상호) 일치' };
// ── 건물 로드뷰(카카오) ── 공장 면적 탭 '공장 규모' 아래. 면적 조회 주소의 건물을 거리에서 본 모습.
// 카카오 지도 JS 키(KAKAO_JS_KEY)가 있어야 화면 안에 띄울 수 있다 — 없으면 카카오맵 로드뷰 링크만 준다.
// 탭이 화면에 보일 때 처음 그린다(숨은 칸에서 그리면 크기가 0이라 깨진다).
function rvBearing(a, b) {
  const r = Math.PI / 180, y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r);
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
function renderRoadview(addr, name) {
  const box = el('div', 'block full cat-prod rv');
  box.innerHTML = `<h3>건물 로드뷰<span class="cnt">카카오 로드뷰 · ${esc(addr || '주소 없음')}</span></h3>`
    + '<div class="rv-stage"><div class="rv-msg">로드뷰를 불러오는 중…</div></div><div class="rv-foot"></div>';
  const stage = box.querySelector('.rv-stage'), foot = box.querySelector('.rv-foot');
  const msg = (t) => { stage.innerHTML = `<div class="rv-msg">${t}</div>`; };
  let started = false, rv = null;
  const start = async () => {
    started = true;
    if (!addr) { msg('면적 조회 주소가 없어 로드뷰를 띄울 수 없습니다.'); return; }
    let c = null;
    try { c = await kakaoGeocode(addr); } catch { /* 아래에서 안내 */ }
    if (!c) {
      msg('주소의 위치를 찾지 못했습니다.');
      foot.innerHTML = `<a href="https://map.kakao.com/link/search/${encodeURIComponent(addr)}" target="_blank" rel="noopener">카카오맵에서 주소 검색 ↗</a>`;
      return;
    }
    foot.innerHTML = `<a href="https://map.kakao.com/link/roadview/${c.lat},${c.lng}" target="_blank" rel="noopener">카카오맵 로드뷰 크게 보기 ↗</a>`
      + ` · <a href="https://map.kakao.com/link/map/${encodeURIComponent(String(name || '공장').replace(/[,/]/g, ' '))},${c.lat},${c.lng}" target="_blank" rel="noopener">지도 ↗</a>`
      + '<small>로드뷰는 촬영 시점의 모습이라 지금과 다를 수 있습니다. 주소 위치에서 가장 가까운 촬영 지점을 보여 줍니다.</small>';
    const eng = typeof nbMapEngine === 'function' ? await nbMapEngine() : 'leaflet';
    if (eng !== 'kakao' || !window.kakao || !window.kakao.maps || !window.kakao.maps.Roadview) {
      // 왜 안 되는지를 적는다 — '연결되지 않았습니다'만으로는 키 문제인지 도메인 문제인지 알 수 없다
      const w = typeof nbKakaoWhy === 'function' ? nbKakaoWhy() : null;
      msg(`카카오 지도를 화면 안에 띄우지 못했습니다${w ? ` — ${esc(w.msg)}` : ''}. 아래 링크로 카카오맵 로드뷰를 열 수 있습니다.`
        + '<button type="button" class="nb-btn sm rv-diag">원인 확인</button><div class="rv-diagout"></div>');
      const db = stage.querySelector('.rv-diag');
      if (db) db.addEventListener('click', async () => {
        const out = stage.querySelector('.rv-diagout');
        db.disabled = true; out.textContent = '확인 중…';
        try { out.innerHTML = await nbKakaoDiag(); } catch (e) { out.textContent = String(e && e.message || e); }
        db.disabled = false;
      });
      return;
    }
    const K = window.kakao.maps, pos = new K.LatLng(c.lat, c.lng);
    new K.RoadviewClient().getNearestPanoId(pos, 150, (panoId) => {
      if (!panoId) { msg('이 주소 반경 150m 안에 로드뷰 촬영 지점이 없습니다(산업단지 안쪽 도로는 촬영되지 않은 곳이 많습니다).'); return; }
      // 로드뷰만 있으면 '지금 어디를 보고 있는지'를 알 수 없다 — 카카오맵 로드뷰처럼
      // 좌측 아래에 작은 지도를 두고, 말뚝(현재 촬영 위치)을 끌어서 옮기거나 지도를 눌러 위치를 바꾼다.
      stage.innerHTML = '<div class="rv-view"></div>'
        + '<div class="rv-mini"><div class="rv-mini-map" title="말뚝을 끌거나 지도를 눌러 로드뷰 위치를 옮길 수 있습니다"></div>'
        + '<button type="button" class="rv-mini-btn rv-mini-ex" aria-label="작은 지도 크게 보기" title="크게 보기">⤢</button>'
        + '<button type="button" class="rv-mini-btn rv-mini-home" aria-label="방문지로 되돌리기" title="방문지로 되돌리기">' + ic('locate') + '</button>'
        + '<div class="rv-mini-msg" role="status"></div></div>';
      rv = new K.Roadview(stage.firstChild);
      rv.setPanoId(panoId, pos);
      const rvc = new K.RoadviewClient();
      const mbox = stage.querySelector('.rv-mini-map');
      let mini = null, peg = null, cone = null, dragging = false;
      const miniMsg = (t) => { const m = stage.querySelector('.rv-mini-msg'); if (!m) return; m.textContent = t || ''; m.classList.toggle('on', !!t); if (t) setTimeout(() => { m.textContent = ''; m.classList.remove('on'); }, 2600); };
      try {
        mini = new K.Map(mbox, { center: pos, level: 3, draggable: true, scrollwheel: false });
        mbox.__vsMap = mini;
        // 로드뷰가 찍힌 길을 파랗게 덮어 준다 — 말뚝을 어디에 놓을 수 있는지 보여야 옮길 수 있다
        try { const ov = new K.RoadviewOverlay(); ov.setMap(mini); } catch { /* 없으면 생략 */ }
        try { new K.Circle({ center: pos, radius: 35, map: mini, strokeWeight: 0, fillColor: '#2563eb', fillOpacity: 0.15 }); } catch { /* 생략 */ }
        // 방문지(목적 건물)는 고정 표식, 말뚝은 끌 수 있는 표식 — 둘을 구분해야 어디로 가는지 안다
        const icon = (svg, w, h) => new K.MarkerImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, new K.Size(w, h), { offset: new K.Point(w / 2, h / 2) });
        try {
          new K.Marker({ position: pos, map: mini, zIndex: 3, title: '방문지',
            image: icon('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="5.5" fill="#ef4444" stroke="#fff" stroke-width="2.5"/></svg>', 16, 16) });
        } catch { /* 생략 */ }
        // 보고 있는 방향(부채꼴)은 말뚝 아래에 깔고, 시점이 바뀌면 각도만 돌린다
        const coneEl = document.createElement('div');
        coneEl.className = 'rv-cone';
        try { cone = new K.CustomOverlay({ position: pos, map: mini, content: coneEl, zIndex: 4, xAnchor: 0.5, yAnchor: 0.5 }); } catch { cone = null; }
        peg = new K.Marker({ position: pos, map: mini, draggable: true, zIndex: 5, title: '로드뷰 위치 — 끌어서 옮기세요',
          image: icon('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22"><circle cx="11" cy="11" r="7" fill="#2563eb" stroke="#fff" stroke-width="3"/></svg>', 22, 22) });
        // 말뚝을 놓은 자리(또는 누른 자리)에서 가장 가까운 촬영 지점으로 로드뷰를 옮긴다
        const moveTo = (ll) => {
          rvc.getNearestPanoId(ll, 60, (id) => {
            if (!id) { miniMsg('그 자리에는 로드뷰가 없습니다 — 파란 길 위에 놓아 주세요'); if (peg) peg.setPosition(rv.getPosition()); return; }
            rv.setPanoId(id, ll);
          });
        };
        K.event.addListener(peg, 'dragstart', () => { dragging = true; });
        K.event.addListener(peg, 'dragend', () => { dragging = false; moveTo(peg.getPosition()); });
        K.event.addListener(mini, 'click', (e) => { const ll = e && e.latLng; if (ll) { if (peg) peg.setPosition(ll); moveTo(ll); } });
      } catch { /* 작은 지도는 없어도 로드뷰는 보여 준다 */ }

      // 로드뷰가 움직이면 말뚝·방향도 따라간다(끄는 중에는 건드리지 않는다)
      const syncMini = () => {
        if (!mini || !rv) return;
        try {
          const p = rv.getPosition();
          if (!dragging && peg) peg.setPosition(p);
          if (!dragging && cone) cone.setPosition(p);
          if (!dragging) mini.setCenter(p);
        } catch { /* 무시 */ }
      };
      const syncCone = () => {
        if (!cone || !rv) return;
        try { const vp = rv.getViewpoint(); const el = cone.getContent(); if (el && el.style) el.style.setProperty('--pan', `${vp.pan}deg`); } catch { /* 무시 */ }
      };
      K.event.addListener(rv, 'init', () => {
        const p = rv.getPosition();
        try { rv.setViewpoint({ pan: rvBearing({ lat: p.getLat(), lng: p.getLng() }, c), tilt: 0, zoom: 0 }); } catch { /* 기본 방향 */ }
        try { mini && mini.relayout(); } catch { /* 무시 */ }
        syncMini(); syncCone();
      });
      K.event.addListener(rv, 'position_changed', () => { syncMini(); syncCone(); });
      K.event.addListener(rv, 'viewpoint_changed', syncCone);

      // 크게 보기 / 방문지로 되돌리기
      const mwrap = stage.querySelector('.rv-mini');
      mwrap.addEventListener('click', (e) => {
        const b = e.target.closest('.rv-mini-btn');
        if (!b) return;
        e.stopPropagation();
        if (b.classList.contains('rv-mini-ex')) {
          mwrap.classList.toggle('big');
          b.textContent = mwrap.classList.contains('big') ? '⤡' : '⤢';
          b.title = mwrap.classList.contains('big') ? '작게 보기' : '크게 보기';
          setTimeout(() => { try { mini && mini.relayout(); mini && mini.setCenter(rv.getPosition()); } catch { /* 무시 */ } }, 220);
        } else {
          // 방문지(건물)에서 가장 가까운 촬영 지점으로 되돌린다
          rvc.getNearestPanoId(pos, 150, (id) => { if (id) rv.setPanoId(id, pos); else miniMsg('방문지 근처 로드뷰를 찾지 못했습니다'); });
        }
      });
    });
  };
  const io = window.IntersectionObserver ? new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    if (!started) start();
    else if (rv) { try { rv.relayout(); const mn = stage.querySelector('.rv-mini'); if (mn && mn.__vsMap) mn.__vsMap.relayout(); } catch { /* 무시 */ } }
  }, { rootMargin: '4000px 0px' }) : null;      // 탭이 보이기만 하면(스크롤 아래여도) 바로 불러온다
  if (io) io.observe(box); else setTimeout(start, 0);
  return box;
}

// 화물차 입차 대략 추정. 마당 = 대지 − 건축면적, 그중 80%를 차가 쓸 수 있다고 본다(조경·통로 등 20% 제외).
// 필요 넓이는 정차 + 하역 작업 + 돌려 나가기(회차) 공간을 차 길이·회전반경으로 어림한 값이다.
// 적재 PLT는 표준 팔레트 T11(1.1m × 1.1m) 한 단 기준, 흔한 적재함 안쪽 치수로 어림했다
// (예: 5톤 6.2m × 2.35m → 길이 5장 × 폭 2장 = 10)
const TRUCKS = [
  { name: '1톤', m: 5, len: '약 5m', plt: '2PLT', need: 40 },
  { name: '2.5톤', m: 6.3, len: '약 6.3m', plt: '3~4PLT', need: 70 },
  { name: '3.5톤', m: 7, len: '약 7m', plt: '6~8PLT', need: 100 },
  { name: '5톤', m: 8.5, len: '약 8.5m', plt: '10PLT', need: 140 },
  { name: '11톤', m: 10.5, len: '약 10.5m', plt: '16PLT', need: 260 },
  { name: '18톤 장축', m: 12, len: '약 12m', plt: '18PLT', need: 400 },
  { name: '40ft 컨테이너', m: 16.7, len: '약 16.7m', plt: '20PLT', need: 750, trailer: true },
];
function truckAccess(plat, arch, collective, geoYard) {
  if (!plat || !arch) return null;
  if (collective) return { collective: true };
  // 필지·건물 도형으로 잰 마당이 있으면 그것을 쓴다 — 대지 − 건평은 건물 사이 좁은 틈까지 마당으로 쳐서 넓게 나온다
  const G = geoYard && geoYard.parcel && Math.abs(geoYard.parcel - plat) / plat < 0.25 ? geoYard : null;
  const yard = G ? G.free : Math.max(0, plat - arch), usable = G ? G.usable : yard * 0.8;
  const rows = TRUCKS.map((t) => ({ ...t, st: usable >= t.need * 1.5 ? 'ok' : usable >= t.need ? 'tight' : 'hard' }));
  const top = rows.filter((r) => r.st !== 'hard').pop();
  return { yard, usable, rows, max: top ? top.name : null, geo: !!G, regYard: Math.max(0, plat - arch) };
}
// 화면·인쇄가 같이 쓰는 입차 판정 — 마당 넓이(도형 우선) + 브이월드 도로 폭·회차 원
function truckEval(report, B, collective) {
  if (!B) return null;
  const E = !collective && typeof sgTruckExtra === 'function' ? sgTruckExtra(report) : null;
  const T = truckAccess(B.plat, B.arch, collective, E && E.yard);
  if (!T) return null;
  T.E = E;
  if (E && T.rows) {
    T.rows.forEach((r, i) => {
      // 도로가 무난한 차보다 한 단계 큰 차는 '빠듯'(회전 반경 확인), 그 위는 '어려움'
      if (E.rm && i > E.rm.idx + (E.rm.strict ? 0 : 1)) { r.st = 'hard'; r.why = '진입 도로가 좁음'; }
      else if (E.rm && i > E.rm.idx) { if (r.st === 'ok') r.st = 'tight'; r.why = '진입 도로 폭 — 회전 반경 확인'; }
      else if (E.turn && r.st === 'ok' && E.turn.r < SG_TURN_R[i]) { r.st = 'tight'; r.why = '마당 안 회차 어려움 — 후진 진입'; }
    });
    const top = T.rows.filter((r) => r.st !== 'hard').pop(); T.max = top ? top.name : null;
  }
  return T;
}
function renderAreaTab(report) {
  const M = report.meta || {};
  if (!M.live) return null;
  // 부지 공간정보(브이월드) — 없으면 받아 오고, 끝나면 리포트를 다시 그린다(sitegeo.js)
  if (typeof sgEnsure === 'function') sgEnsure(report);
  const wrap = el('div', 'at');
  const nm = stripCorp(M.vendor_name || '') || '이 업체';
  const B = M.bld && M.bld.arch ? M.bld : null;
  const parts = B ? (B.parts && B.parts.length ? B.parts : [B]) : [];
  const ov = areaOvGet(M.vendor_name);
  const curAddr = (M.bld && M.bld.queried) || (M.site && M.site.addr) || visitAddress(report) || '';
  const today = () => new Date().toISOString().slice(0, 10);
  const py = (m2) => toPy(m2 || 0).toLocaleString();
  const m2 = (v) => (v ? `${Math.round(v).toLocaleString()}㎡` : '—');
  const ui = { editing: false, busy: '', err: '', siteArea: {}, rvSite: null, src: new Set(), more: false, view: 'shape' };

  const headHtml = () => {
    if (ui.editing) {
      return `<form class="nb-oform" data-at="main"><label for="atAddrIn"><b>${esc(nm)}</b> 면적 조회 주소 수정</label>`
        + `<div class="nb-orow"><input id="atAddrIn" class="nb-oin" type="text" value="${esc(curAddr)}" placeholder="예: 충청남도 아산시 둔포면 신남리 731-25" autocomplete="off">`
        + `<button type="submit" class="nb-btn dark"${ui.busy ? ' disabled' : ''}>${ui.busy === 'main' ? '조회 중…' : '이 주소로 다시 조회'}</button>`
        + `<button type="button" class="nb-btn" data-act="at-cancel">취소</button></div>`
        + (ui.err ? `<div class="nb-oerr" role="alert">${esc(ui.err)}</div>` : '<div class="nb-ohint">건축물대장은 지번 기준이라 <b>지번(○○리 123-4)</b>을 넣으면 가장 정확합니다. 도로명(○○로 12)도 됩니다.</div>')
        + '</form>';
    }
    return `<div class="nb-origin-line"><b class="nb-oname">${esc(nm)}</b><span class="nb-oaddr">(${esc(addrFull(report, curAddr) || '주소 없음')})</span>`
      + (ov && ov.addr ? '<span class="nb-oedited">수정한 주소</span>' : '')
      + `<button type="button" class="nb-btn sm" data-act="at-edit">주소 수정</button>`
      + (ov ? '<button type="button" class="nb-btn sm" data-act="at-reset">원래 주소로</button>' : '')
      + `</div><small class="nb-osub">이 주소 → 법정동코드·지번으로 국토부 건축물대장을 조회한 값입니다${ui.busy === 'reset' ? ' · 다시 조회 중…' : ''}</small>`
      + (!ui.editing && ui.err ? `<div class="nb-oerr" role="alert">${esc(ui.err)}</div>` : '')
      // 후보 주소는 '지금 이 주소'를 정한 근거다 — 따로 떨어진 칸이 아니라 본 주소 바로 아래에서 펼친다
      + candHtml();
  };
  const candHtml = () => {
    const cs = (M.site && M.site.cands) || [];
    if (!cs.length) return '';
    const ST = { pick: '선정', alt: '같은 지역', partial: '시·군까지만', out: '공장 지역 밖' };
    const row = (c) => `<li class="${c.state}"><span class="at-cl">${esc(c.label)}</span><span class="at-ca">${esc(c.addr)}</span><span class="at-cs">${ST[c.state] || ''}</span>`
      + (c.full && c.addr !== curAddr ? `<button type="button" class="nb-btn sm" data-act="at-use" data-addr="${esc(c.addr)}"${ui.busy ? ' disabled' : ''}>이 주소로 조회</button>` : '')
      + '</li>';
    // 선정 주소만 펼쳐 두고 나머지는 접는다 — 필요할 때 열어서 다른 주소로 조회
    const pick = cs.filter((c) => c.state === 'pick'), rest = cs.filter((c) => c.state !== 'pick');
    const pickLab = pick.length ? pick.map((c) => c.label).join(' · ') : '';
    return `<details class="at-cfold"${ui.candOpen ? ' open' : ''}>`
      + `<summary>이 주소를 고른 근거${pickLab ? ` <b>${esc(pickLab)}</b>` : ''}`
      + (rest.length ? ` <small>· 다른 후보 ${rest.length}곳 — 눌러서 그 주소로 조회</small>` : '') + '</summary>'
      + `<ul class="at-cands">${pick.map(row).join('')}${rest.map(row).join('')}</ul></details>`;
  };
  const sumHtml = () => {
    if (!B) {
      const why = (M.bld && M.bld.err) || '공장 주소가 없어 건축물대장을 조회하지 못했습니다';
      return `<div class="at-miss"><b>건축물대장에서 면적을 찾지 못했습니다</b><p>${esc(why)}</p>`
        + '<p>실제 공장의 <b>지번</b>을 알면 위 <b>주소 수정</b>으로 다시 조회하세요. 카카오맵에서 공장을 찍으면 지번이 나옵니다.</p>'
        + allSitesHtml() + '</div>';
    }
    const stat = (lab, v, sub) => `<div class="at-stat"><span>${lab}</span><b>${v ? `약 ${py(v)}평` : '—'}</b><small>${[v ? m2(v) : '', sub].filter(Boolean).join(' · ')}</small></div>`;
    // 면적 4개와 시설 연식·층 구성·규모 구간을 같은 크기 칸으로 한 줄에
    const sc = typeof sgScaleStats === 'function' ? sgScaleStats(B) : [];
    return unitHtml() + (B.unit ? '<h4 class="at-sub">건물 전체 <small>여러 회사가 함께 쓰는 건물 — 참고용</small></h4>' : '') + '<div class="at-stats">'
      + stat('건축면적 (건평)', B.arch, '바닥에 닿은 면적')
      + stat('연면적', B.tot, '모든 층 합계')
      + stat('대지면적', B.plat, '부지')
      + stat('공장 용도 건축면적', B.factoryArch, `공장 ${B.factoryCount || 0}동 / 전체 ${B.bldgCount || 0}동`)
      + sc.map(([lab, v, sub]) => `<div class="at-stat"><span>${lab}</span><b>${esc(v)}</b><small>${esc(sub)}</small></div>`).join('')
      + '</div>';
  };
  // 오피스형 건물 입주 — 건물 전체 면적 위에 호실 면적과 경고를 먼저 보인다
  const unitHtml = () => {
    const U = B && B.unit;
    if (!U) return '';
    const A = U.area;
    const where = `${U.bname ? `「${esc(U.bname)}」 ` : ''}${U.kic ? '지식산업센터 ' : ''}<b>${esc(unitName(U))}</b>`;
    const rows = A && A.rows && U.fl ? '<div class="at-tw"><table class="at-tbl"><thead><tr><th>입주 층</th><th>대장 용도</th><th class="n">층 바닥면적</th></tr></thead><tbody>'
      + A.rows.map((r) => `<tr><td>${esc(r.ho)}</td><td>${esc(r.purpose)}</td><td class="n">${py(r.excl)}평<small>${m2(r.excl)}</small></td></tr>`).join('') + '</tbody></table></div>'
      : A && A.rows ? '<div class="at-tw"><table class="at-tbl"><thead><tr><th>호실</th><th>층</th><th>용도</th><th class="n">전용면적</th><th class="n">공용 포함</th></tr></thead><tbody>'
      + A.rows.map((r) => `<tr><td>${esc(r.ho)}<small>대장 ${esc(r.name)}${r.alt && r.alt.length ? ` · 같은 번호 다른 구역 ${esc(r.alt.join(', '))}` : ''}</small></td><td>${esc(r.flr)}</td><td>${esc(r.purpose)}</td><td class="n">${py(r.excl)}평<small>${m2(r.excl)}</small></td><td class="n">${py(r.excl + r.common)}평<small>${m2(r.excl + r.common)}</small></td></tr>`).join('')
      + (A.rows.length > 1 ? `<tr class="fac"><td colspan="3"><b>합계</b></td><td class="n"><b>${py(A.excl)}평</b><small>${m2(A.excl)}</small></td><td class="n">${py(A.excl + A.common)}평<small>${m2(A.excl + A.common)}</small></td></tr>` : '')
      + '</tbody></table></div>' : '';
    return `<div class="at-unit"><h4 class="at-sub">${ic('tri')}오피스형 건물 입주</h4>`
      + `<p class="at-unit-lead">${where} 입주로 보입니다. 아래 「건물 전체」 면적은 여러 회사가 함께 쓰는 건물 값이라 <b>이 업체의 크기가 아닙니다</b>.`
      + `${A && A.excl ? ` ${U.fl ? `건축물대장 층별개요의 ${esc(unitName(U).replace(/ 일부$/, ''))} 바닥면적은 <b>약 ${py(A.excl)}평</b> (${m2(A.excl)})입니다. 한 층을 나눠 쓰면 이보다 작습니다.` : `주소에 적힌 호실의 건축물대장 전유부 면적은 <b>전용 약 ${py(A.excl)}평</b> (${m2(A.excl)})입니다.`}` : ` ${unitWord(U)} 면적은 임대차계약서로 확인하세요.`}`
      + `${A && A.missing && A.missing.length ? ` 대장에서 못 찾은 ${unitWord(U)}: ${esc(A.missing.join('·'))}${U.fl ? '' : '호'}.` : ''}${A && A.err ? ` <small>(면적 조회: ${esc(A.err)})</small>` : ''}`
      + ' 창고 임차·추가 호실·공용 하역장 사용 여부는 방문 때 확인하세요.</p>' + rows + '</div>';
  };
  // 화물차 입차 예상 — 대지면적에서 건축면적(건평)을 뺀 마당 넓이로만 대략 가늠한다
  const truckPart = () => {
    if (!B) return null;
    const T = truckEval(report, B, B.collective || !!B.unit || parts.some((p) => p.collective));
    if (!T) return null;
    const ST = { ok: '여유', tight: '빠듯', hard: '어려움' };
    const E = T.E;
    const extra = E ? `<ul class="tk-extra">${E.road ? `<li>접한 도로 <b>${esc(E.road.name.replace(/\(폭.*$/, ''))} (폭 ${E.road.lo ? `${E.road.lo}~` : ''}${E.road.hi}m)</b> — ${esc(E.rm.text)}</li>` : '<li>접한 도시계획도로가 없습니다 — 진입로 폭은 현장에서 확인하세요</li>'}`
      + `${E.turn ? `<li>부지 안 빈 땅에 들어가는 가장 큰 회차 원 <b>반경 약 ${E.turn.r}m</b> — ${(() => { const k = SG_TURN_R.filter((x) => x <= E.turn.r).length; return k ? `${esc(TRUCKS[k - 1].name)}까지 마당 안에서 돌려 나갈 수 있습니다` : '마당 안 회차는 어렵습니다(후진 진입)'; })()}</li>` : ''}</ul>` : '';
    const lead = T.collective
      ? '<p class="tk-lead">지식산업센터 등 <b>여러 회사가 입주한 건물</b>이라 대지·마당이 건물 전체 몫입니다 — 차량은 <b>공용 하역장·화물 엘리베이터</b> 기준으로 관리사무소에 확인하세요.</p>'
      : T.geo
        ? `<p class="tk-lead">마당(필지 − 건물) <b>약 ${py(T.yard)}평</b> (${m2(T.yard)}) 중 <b>폭 ${SG_LANE_W}m 이상으로 트인 땅은 약 ${py(T.usable)}평</b> (${m2(T.usable)}) — 건물 사이·담장 옆 좁은 띠는 차가 쓰기 어려워 뺐습니다.`
          + `${E.est && E.est.length && E.est.every((b) => b.name === '지도에 없는 건물') ? ` 대장 건평이 지도 윤곽보다 ${m2(E.est.reduce((a, b) => a + (b.arch || 0), 0))} 넓어, 그만큼의 건물을 빈 땅에 세워 마당에서 뺐습니다(위치 추정 — 3D 그림의 점선 상자).` : E.est && E.est.length ? ` 지도에 윤곽이 없는 ${E.est.map((b) => `${esc(!b.name ? '부속동' : /(동|건물)$/.test(b.name) ? b.name : `${b.name}동`)}(${m2(b.arch)})`).join(', ')}은 대장 면적만큼 빈 땅에 세워 마당에서 뺐습니다(위치 추정 — 3D 그림의 점선 상자).` : ''}`
          + ` <small>대장 계산(대지 − 건평)으로는 ${py(T.regYard)}평이지만 실제로 트인 땅은 이보다 좁습니다. 3D 규모 비교 그림에 마당을 칠해 두었습니다.</small>`
          + ` <b>${T.max ? `${esc(T.max)}까지 입차 예상` : '1톤도 마당 안 정차가 어렵습니다 — 도로변 하역 예상'}</b></p>`
        : `<p class="tk-lead">마당(대지 − 건평) <b>약 ${py(T.yard)}평</b> (${m2(T.yard)}) · 차가 쓸 수 있는 넓이는 마당의 80%인 약 ${m2(T.usable)}로 봤습니다.`
        + ` <b>${T.max ? `${esc(T.max)}까지 입차 예상` : '1톤도 마당 안 정차가 어렵습니다 — 도로변 하역 예상'}</b></p>`;
    // 한 줄에 한 차종 — 차종·길이·PLT·필요 마당·판정을 같은 칸 너비로 맞춰 2열로 촘촘히
    const WHY = { tight: '후진 진입·회차 확인', hard: '도로 정차·하역 예상' };
    if (T.rows) T.rows.forEach((r) => { if (r.why) WHY[`${r.name}`] = r.why; });
    const rows = T.collective ? '' : '<div class="tk-list">'
      + T.rows.map((r) => `<div class="tk-row ${r.st}"${WHY[r.name] || WHY[r.st] ? ` title="${esc(WHY[r.name] || WHY[r.st])}"` : ''}><b>${esc(r.name)}</b><span>${esc(r.len)}</span><em>(${esc(r.plt)})</em>`
        + `<small><i>필요 마당 </i>${m2(r.need)}</small><span class="tk-st ${r.st}">${ST[r.st]}</span></div>`).join('')
      + '</div>';
    const src = [
      T.geo ? `마당 = 브이월드 필지 경계 − 건물 윤곽(지도에 없는 대장 동은 같은 면적의 상자로 빈 땅에 추정 배치). 차가 쓸 수 있는 땅 = 그중 폭 ${SG_LANE_W}m 원이 지나갈 수 있는 부분` : '마당 = 대지면적 − 건축면적(국토부 건축물대장). 그중 80%를 차가 쓸 수 있다고 봤습니다(조경·통로 등 20% 제외) — 부지 도형을 받으면 실제 트인 땅으로 다시 잽니다',
      '필요 마당은 정차·하역·회차 공간을 차 길이와 회전반경으로 어림한 경험치입니다',
      E ? '접한 도로 폭: 브이월드 토지이용계획의 도시계획도로 · 회차 원: 부지 경계에서 건물 윤곽을 뺀 빈 땅에 들어가는 가장 큰 원' : '',
      'PLT: 표준 팔레트(1.1m × 1.1m) 한 단 기준 대략치 — 적재함 폭·윙바디 여부에 따라 달라집니다',
      '실제 입차는 진입 도로 폭·정문 폭과 높이·경사·주차 차량에 따라 달라집니다 — 방문 때 정문과 하역장 위치를 함께 확인하세요',
      '줄에 마우스를 올리면 빠듯·어려움의 사유가 보입니다',
    ].filter(Boolean);
    const badge = T.collective ? '<span class="sg-chip info">공용 하역장</span>'
      : `<span class="sg-chip ${T.max ? 'ok' : 'bad'}">${T.max ? `${esc(T.max)}까지` : '마당 정차 어려움'}</span>`;
    return { html: `${lead}${extra}${rows}`, rows, why: `${lead}${extra}`, src, badge };
  };
  const lotsHtml = () => {
    if (!B) return '';
    const failed = (M.bld.failedLots || []);
    return '<h4 class="at-sub">필지별 내역 <small>공장이 여러 필지에 걸쳐 있으면 필지를 추가해 합산하세요</small></h4>'
      + '<div class="at-tw"><table class="at-tbl"><thead><tr><th>필지 (대장 지번)</th><th>조회 주소</th><th>연결</th><th class="n">건축면적</th><th class="n">연면적</th><th class="n">동수</th><th></th></tr></thead><tbody>'
      + parts.map((p, i) => `<tr><td>${esc(p.jibun)}${p.key ? `<small class="at-key">키 ${esc(p.key)}</small>` : ''}</td><td>${esc(p.queried || '')}</td>`
        + `<td>${esc(BLD_HOW[p.matchedBy] || '지번 일치')}${p.matchedBy && p.matchedBy !== 'lot' ? `<small>대표지번 ${esc(p.keyJibun || '')}엔 대장 없음</small>` : ''}</td>`
        + `<td class="n">${py(p.arch)}평<small>${m2(p.arch)}</small></td><td class="n">${py(p.tot)}평<small>${m2(p.tot)}</small></td><td class="n">${p.bldgCount || 0}</td>`
        + `<td>${i > 0 ? `<button type="button" class="nb-btn sm" data-act="at-drop" data-jibun="${esc(p.jibun)}" data-addr="${esc(p.queried || '')}">빼기</button>` : '<small>본 필지</small>'}</td></tr>`).join('')
      + '</tbody></table></div>'
      + (failed.length ? `<div class="at-warn">추가 필지 중 조회되지 않은 주소: ${failed.map((f) => `${esc(f.addr)} — ${esc(f.err)}`).join(' / ')}</div>` : '')
      + allSitesHtml()
      + `<form class="ac-form" data-at="lot"><label for="atLotIn">필지 추가</label><div class="ac-frow">`
      + `<input id="atLotIn" class="ac-in" type="text" placeholder="같은 공장의 다른 필지 — 예: 충청남도 아산시 둔포면 신남리 731-26" autocomplete="off">`
      + `<button type="submit" class="nb-btn"${ui.busy ? ' disabled' : ''}>${ui.busy === 'lot' ? '조회 중…' : '추가해 합산'}</button></div>`
      + (ui.lotErr ? `<div class="nb-oerr" role="alert">${esc(ui.lotErr)}</div>` : '') + '</form>';
  };
  // 식약처(의약품안전나라)에 제조소가 여러 곳 등록돼 있으면 한 번에 모두 더할 수 있게 — 아직 안 더한 곳만 센다
  const mfdsSites = (M.mfds_sites || []).map((x) => x.addr).filter(isFullAddr);
  const siteKey = (a) => bldCompact(String(a || '').replace(/\([^)]*\)/g, ''));
  const notYet = () => mfdsSites.filter((a) => !parts.some((p) => siteKey(p.queried) === siteKey(a)));
  const allSitesHtml = () => {
    if (mfdsSites.length < 2) return '';
    const rest = notYet();
    return `<div class="at-allsites">식약처 등록 제조소 <b>${mfdsSites.length}곳</b>: ${mfdsSites.map(esc).join(' / ')}`
      + (rest.length ? ` <button type="button" class="nb-btn sm" data-act="at-allsites"${ui.busy ? ' disabled' : ''}>${ui.busy === 'all' ? '조회 중…' : `나머지 ${rest.length}곳도 합산`}</button>` : ' <small>— 모두 합산됨</small>')
      + '</div>';
  };
  if (!window.__vsSiteHooked) { window.__vsSiteHooked = true; window.addEventListener('vs-site', (e) => { if (window.__vsSitePick) window.__vsSitePick(e.detail); }); }
  // ── 제조소별(1공장·2공장…) ── 화장품 제조업 허가 제조소가 여럿이면 곳마다 면적과 로드뷰를 따로 본다.
  // 면적은 탭을 열 때 곳마다 건축물대장을 차례로 불러 채운다(이미 본 곳은 다시 부르지 않음).
  const sitesAll = (M.mfds_sites || []).filter((x) => x && isFullAddr(x.addr));
  const sitesHtml = () => {
    if (sitesAll.length < 2) return '';
    const rvNow = ui.rvSite || curAddr;
    const rows = sitesAll.map((x, i) => {
      const a = ui.siteArea[x.addr];
      const isBase = siteKey(x.addr) === siteKey(curAddr), isRv = siteKey(x.addr) === siteKey(rvNow);
      const area = !a ? '<small>확인 중…</small>' : a.err ? `<small class="at-err">${esc(a.err)}</small>`
        : `<b>약 ${py(a.arch)}평</b><small>${m2(a.arch)} · 연면적 약 ${py(a.tot)}평 · ${a.bldgCount || 0}동</small>`;
      return `<li class="${isBase ? 'on' : ''}"><span class="at-sn">제조소 ${i + 1}</span>`
        + `<span class="at-sa">${esc(x.addr)}${x.detail ? ` <small>${esc(/^\(.*\)$/.test(x.detail) ? x.detail : `(${x.detail})`)}</small>` : ''}`
        + `${isBase ? '<span class="at-tag">면적 기준</span>' : ''}${isRv ? '<span class="at-tag rv">로드뷰</span>' : ''}</span>`
        + `<span class="at-sv">${area}</span><span class="at-sx">`
        + `<button type="button" class="nb-btn sm" data-act="at-rv" data-addr="${esc(x.addr)}"${isRv ? ' disabled' : ''}>로드뷰</button>`
        + (isBase ? '' : `<button type="button" class="nb-btn sm" data-act="at-use" data-addr="${esc(x.addr)}"${ui.busy ? ' disabled' : ''}>이 제조소 면적으로</button>`)
        + '</span></li>';
    }).join('');
    const tot = sitesAll.reduce((t, x) => t + ((ui.siteArea[x.addr] && ui.siteArea[x.addr].arch) || 0), 0);
    const done = sitesAll.every((x) => ui.siteArea[x.addr]);
    return `<div class="at-sites" id="atSites"><h4 class="at-sub">제조소별 <small>화장품 제조업 허가 제조소 ${sitesAll.length}곳 · 의약품안전나라 등록 순서</small></h4><ul>${rows}</ul>`
      + (done && tot ? `<div class="at-sites-f">제조소 ${sitesAll.length}곳 건축면적 합계 <b>약 ${py(tot)}평</b> (${m2(tot)}) — 아래 「합계」는 지금 고른 주소 기준입니다</div>` : '')
      + '</div>';
  };
  const loadSites = async () => {
    for (const x of sitesAll) {
      if (ui.siteArea[x.addr] || !wrap.isConnected && ui.painted) continue;
      ui.siteArea[x.addr] = null;
      try { const d = await bldAreaLookup(x.addr, { name: M.vendor_name }); ui.siteArea[x.addr] = { arch: d.arch, tot: d.tot, bldgCount: d.bldgCount }; }
      catch (e) { ui.siteArea[x.addr] = { err: e && e.message ? e.message.slice(0, 60) : '조회 실패' }; }
      if (wrap.isConnected) paint();
    }
  };
  const bldgHtml = () => {
    if (!B) return '';
    const rows = (B.bldgs || []);
    if (!rows.length) return '';
    const d8 = (s) => (/^\d{8}$/.test(s || '') ? s.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3') : '—');
    const multi = parts.length > 1;
    return `<h4 class="at-sub">동별 건축물대장 <small>표제부 ${rows.length}동${B.bldgCount > rows.length ? ` (전체 ${B.bldgCount}동 중)` : ''}</small></h4>`
      + `<div class="at-tw"><table class="at-tbl"><thead><tr>${multi ? '<th>필지</th>' : ''}<th>건물·동</th><th>주용도</th><th class="n">건축면적</th><th class="n">연면적</th><th class="n">층수</th><th>사용승인</th><th>구조</th></tr></thead><tbody>`
      + rows.map((x) => {
        const fac = /공장|제조/.test(`${x.purpose} ${x.etc || ''}`);
        return `<tr class="${fac ? 'fac' : ''}">${multi ? `<td>${esc(x.lotOf || '')}</td>` : ''}<td>${esc([x.name, x.dong].filter(Boolean).join(' ') || (x.kind || '—'))}${x.regKind ? `<small>${esc(x.regKind)}</small>` : ''}</td>`
          + `<td>${esc(x.purpose || '—')}${x.etc && x.etc !== x.purpose ? `<small>${esc(x.etc)}</small>` : ''}</td>`
          + `<td class="n">${x.arch ? `${py(x.arch)}평<small>${m2(x.arch)}</small>` : '—'}</td><td class="n">${x.tot ? `${py(x.tot)}평<small>${m2(x.tot)}</small>` : '—'}</td>`
          + `<td class="n">${x.floors ? `지상 ${x.floors}` : '—'}${x.under ? `<small>지하 ${x.under}</small>` : ''}</td><td>${d8(x.apr)}</td><td>${esc(x.strct || '—')}</td></tr>`;
      }).join('') + '</tbody></table></div>';
  };
  // 눈에 띄어야 하는 경고는 본문에, 나머지 설명은 「!」 안으로
  const warnHtml = () => {
    if (!B) return '';
    const n = [];
    if (!B.factoryCount && !B.unit) n.push(`대장상 '공장' 용도 건물이 없습니다(용도: ${esc((B.purposes || []).join('·') || '미상')}). 창고·근린생활시설을 공장으로 쓰는지 방문 시 확인하세요.`);
    if (parts.some((p) => p.matchedBy && p.matchedBy !== 'lot')) n.push('도로명주소의 대표지번에는 대장이 없어 같은 본번의 다른 필지로 연결했습니다. 표의 필지가 실제 공장 건물인지 로드뷰로 한 번 대조하세요.');
    return n.length ? `<ul class="at-warns">${n.map((x) => `<li>${x}</li>`).join('')}</ul>` : '';
  };
  const areaSrc = () => (B ? [
    `국토부 건축물대장 ${esc(B.src || '표제부')} — ${esc(B.jibun || '')} 지번${parts.length > 1 ? ` 외 ${parts.length - 1}개 필지 합산` : ''} (조회 주소: ${esc(curAddr)})`,
    B.unit ? (B.unit.fl ? '입주 층 면적: 건축물대장 층별개요의 층 바닥면적(업체 전용면적이 아님)' : '호실 면적: 건축물대장 전유부(호실별 전유·공용 면적)') : '',
    (B.collective || B.unit) ? '여러 업체가 함께 쓰는 건물은 표의 면적이 건물 전체입니다 — 이 업체가 쓰는 공간은 훨씬 작습니다' : '',
    '대장 면적은 사용승인 당시 신고값입니다 — 무단 증축·가설 건물은 빠져 있을 수 있습니다',
    '시설 연식·규모 구간: 동별 사용승인일과 연면적으로 판단했습니다(20,000㎡ 이상 대형 · 5,000 이상 중형 · 1,000 이상 중소형)',
    '공장이 여러 필지에 걸쳐 있으면 「필지·동별 내역」에서 필지를 추가해 합산하세요',
  ].filter(Boolean) : []);

  // 카테고리 카드 — 제목 · 한눈 배지 · 「!」(출처·설명은 눌러야 보인다) · 본문
  const cat = (id, title, part) => {
    if (!part || !part.html) return '';
    const src = part.src || [], open = ui.src.has(id);
    return `<section class="at-cat at-cat-${id}" data-cat="${id}"><div class="at-cath"><h3>${title}</h3>${part.badge || ''}`
      + (src.length ? `<button type="button" class="at-i" data-src="${id}" aria-expanded="${open}" aria-label="${title} 출처·설명 보기"><span class="at-ix" aria-hidden="true"><i></i><i></i></span></button>` : '') + '</div>'
      + (src.length ? `<div class="mo-fold at-srcf${open ? ' open' : ''}"><div><div class="at-srcbox"><b>출처 · 설명</b><ul>${src.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></div>` : '')
      + `<div class="at-catb">${part.html}</div></section>`;
  };
  const paint = () => {
    const sg = typeof sgPlace === 'function';
    const U = B && B.unit;
    const areaBadge = !B ? '' : U ? (U.area && U.area.excl ? `<span class="sg-chip warn">${unitWord(U)} 약 ${py(U.area.excl)}평</span>` : `<span class="sg-chip warn">${unitWord(U)} 확인 필요</span>`)
      : `<span class="sg-chip info">건평 약 ${py(B.arch)}평</span>`;
    const more = B ? `<details class="at-more"${ui.more ? ' open' : ''}><summary>필지·동별 내역 <small>${parts.length}개 필지 · ${(B.bldgs || []).length}동</small></summary>${lotsHtml()}${bldgHtml()}</details>` : '';
    const area = { html: `${sitesHtml()}${sumHtml()}${warnHtml()}${sg ? sgScaleAsks(B) : ''}${more}`, src: areaSrc(), badge: areaBadge };
    // 대장 면적이 없어도(조회 실패·지연) 브이월드 윤곽만으로 3D를 그린다 — 예전엔 대장이 늦으면 3D 카드가 통째로 빠졌다
    const s3 = sg ? sg3dHtml(report, B) : null;
    // 실제 모양(예측) · 육면체(부피) 두 보기 — 윤곽이 없으면 육면체만
    const boxSrc = ['육면체: 건축물대장 건축면적을 정사각형 바닥으로, 층수를 높이로 세운 상자 — 바닥은 같은 축척, 높이는 보기 쉽게 과장', '부피(추정) = 연면적 × 층 높이 4.5m'];
    const view = s3 ? ui.view : 'box';
    const cmpPart = s3
      ? { html: `<div class="s3-views" role="tablist"><button type="button" role="tab" data-s3view="shape" aria-selected="${view === 'shape'}">실제 모양 <small>예측</small></button>`
          + `<button type="button" role="tab" data-s3view="box" aria-selected="${view === 'box'}">육면체 <small>부피 비교</small></button></div>`
          + `<div data-view="shape"${view === 'shape' ? '' : ' hidden'}>${s3.html}<p class="s3-pred">지도의 건물 윤곽에 지상 층수를 세운 <b>예측 모양</b>입니다 — 실제 높이·지붕 모양과 다를 수 있습니다.</p></div>`
          + `<div data-view="box"${view === 'box' ? '' : ' hidden'}><div data-slot="cmp"></div></div>`,
        src: [...s3.src, ...boxSrc], badge: s3.badge }
      : (() => {
        // 3D를 못 그리는 이유를 숨기지 않는다 — 받는 중·실패·지도에 윤곽 없음. 실패면 다시 받기 버튼
        const why = sg && typeof sg3dWhy === 'function' ? sg3dWhy(report, B) : null;
        const note = why ? `<p class="s3-miss">${esc(why.text)}${why.busy || why.none ? '' : ' <button type="button" class="nb-btn sm" data-act="s3-retry">다시 받기</button>'}${why.busy || why.none ? '' : '<br><small>그동안은 건축물대장 면적의 육면체로 비교합니다.</small>'}</p>` : '';
        return { html: `${note}<div data-slot="cmp"></div>`, src: ['건물 윤곽(브이월드)을 받지 못하면 건축물대장 면적의 육면체로만 비교합니다', ...boxSrc] };
      })();
    const place = sg ? sgPlace(report, B) : null;
    const placePart = { html: `${place ? place.html : ''}<div data-slot="rv"></div>`, src: place ? place.src : [], badge: place ? place.badge : '', titled: !!(place && place.titled) };
    const tk = truckPart();
    // 대기배출 — 제목줄의 출처는 「!」 안으로
    let air = airSecHtml(M), airSrc = [];
    if (air) {
      const m = air.match(/<h4>[^<]*<small>([\s\S]*?)<\/small><\/h4>/);
      if (m) { airSrc = [m[1]]; air = air.replace(m[0], ''); }
      air = air.replace(/^<div class="at-sec at-air">/, '<div class="at-air">');
    }
    // 면적과 입지·부지는 한 카드로 — 건물 칸 아래에 용도지역·도로·공시가·증설 여력과 주소 대조를 잇는다
    const areaPlace = { html: area.html + (placePart.titled ? placePart.html : `<h4 class="at-sub">입지 · 부지</h4>${placePart.html}`),
      src: [...area.src, ...placePart.src], badge: `${area.badge || ''}${placePart.badge || ''}` };
    // 대기 + 폐수를 한 카드로 — 둘 다 '실제로 설비를 돌린다'는 근거다
    const envPart = () => {
      const wat = waterSecHtml(M);
      const W = WATER_ON ? M.water : null;
      const wSrc = W ? [`전국폐수배출사업장표준데이터(공공데이터포털 · 지자체 제공 · 주간 색인 ${esc(String(W.builtAt || '').slice(0, 10))}) — 상호·주소·업종만 있고 배출량·종별은 없습니다. 자료를 낸 시군구 ${W.instN}곳, ${(W.total || 0).toLocaleString()}개 사업장`,
        '제조소 주소 대조: 도로명(또는 지번)이 같고 관할 시군구가 같을 때만 같은 곳으로 봅니다',
        '제조량 환산: 폐수 10톤 → 제조 약 2톤(1/5) · 한 달 = 하루 × 가동일 ÷ 12(가동일은 대기 신고값, 없으면 월 22일)'] : [];
      const body = W ? `${air ? `<h4 class="at-sub">대기 배출시설</h4>${air}` : ''}${wat}` : air;
      return body ? { html: body, src: [...airSrc, ...wSrc], title: W ? '대기·폐수' : '대기배출' } : null;
    };
    if (typeof sheetOn === 'function' && sheetOn()) {
      const miss = B ? '' : sumHtml();
      wrap.innerHTML = sheetArea({ B, parts, ui, curAddr, siteKey, sites: sitesAll, edited: !!(ov && ov.addr), headHtml: headHtml(), unitHtml: unitHtml(), warnHtml: warnHtml(), bldgHtml: bldgHtml(), lotsHtml: lotsHtml(),
        asks: sg ? sgScaleAsks(B) : '', missHtml: miss, areaSrc: areaSrc(), place, cmp: cmpPart, truck: tk, air: envPart() });
    } else wrap.innerHTML = `<div class="at-head">${headHtml()}</div>`
      + cat('area', '면적 · 입지', areaPlace)
      + cat('cmp', '3D 규모 비교', cmpPart)
      + cat('truck', '물류 · 화물차 입차', tk)
      + (() => { const e = envPart(); return cat('air', e && e.title === '대기·폐수' ? '환경 · 대기 · 폐수' : '환경 · 대기배출', e); })();
    ui.painted = true;
    if (s3) sgBind3d(wrap, s3.D, nm);
    { const slot = wrap.querySelector('[data-slot="cmp"]'); const cmp = slot ? renderAreaCompare(report) : null; if (cmp) slot.appendChild(cmp); }
    // 로드뷰 — 주소가 같으면 이미 띄운 것을 그대로 옮겨 붙인다(다시 불러오지 않게)
    const rvA = ui.rvSite || curAddr;
    if (!ui.rv || ui.rvAddr !== rvA) { ui.rv = renderRoadview(rvA, nm); ui.rvAddr = rvA; }
    const rvSlot = wrap.querySelector('[data-slot="rv"]');
    (rvSlot || wrap).appendChild(ui.rv);
    if (ui.editing) { const i = wrap.querySelector('#atAddrIn'); if (i) { i.focus(); i.select(); } }
  };
  // 면적이 바뀌면 리포트의 면적·소재지 칸도 같은 값으로 고친 뒤 전부 다시 그린다(탭은 그대로 유지)
  const commit = async (bld, auto) => {
    // 고친 주소도 오피스형 건물 호실이면 호실 면적을 다시 붙인다
    if (bld && bld.arch) await bldAttachUnit(bld, bld.queried, [bld.queried, ...reportUnitTexts(report)]).catch(() => {});
    // 다른 제조소로 바꾸면 부지·건물 윤곽(브이월드)도 그 주소로 다시 받는다 — 예전엔 처음 제조소 모양이 그대로 남았다
    if (M.geo && bld && bld.queried && M.geo.addr !== bld.queried) delete M.geo;
    M.bld = bld;
    if (!auto) M.bldUser = true;          // 늦게 온 자료로 리포트를 다시 그려도 사용자가 고친 면적은 지킨다
    const cap = report.capacity || [];
    const i = cap.findIndex((x) => x.key === '공장 건축면적 (건평)');
    if (i >= 0 && window.areaFieldFromBld) cap[i] = window.areaFieldFromBld(bld && bld.arch ? { ok: true, data: bld } : { ok: false, err: bld && bld.err, queried: bld && bld.queried }, null, null, today());
    const j = cap.findIndex((x) => x.key === '실제 공장 소재지 (선정)');
    if (j >= 0 && window.siteField && M.site) cap[j] = window.siteField({ ok: true, data: M.site }, { ok: !!(bld && bld.arch), data: bld }, today());
    saveLastReport(report);
    render(report, { noScroll: true });
  };
  // 건축물대장 조회가 실패(시간 초과·일시 장애)한 채 들어왔으면 한 번 조용히 다시 조회한다
  // — 다시 검색했을 때 대장이 늦어 면적·3D·입차가 빠지던 문제
  if (!B && M.bld && M.bld.err && M.bld.queried && !M.bldRetry && !/없습니다|찾지 못|주소가 없|지번으로/.test(M.bld.err)) {
    M.bldRetry = Date.now();
    (async () => {
      const q = M.bld.queried;
      const main = { ...(await bldAreaLookup(q, { name: M.vendor_name })), queried: q };
      const bld = await bldWithLots(main, [], M.vendor_name, {});
      if (bld && bld.arch && !(M.bld && M.bld.arch)) await commit({ queried: q, ...bld }, true);
    })().catch(() => { /* 그대로 둔다 — 주소 수정으로 다시 조회 */ });
  }
  const run = async (kind, job) => {
    ui.busy = kind; ui.err = ''; ui.lotErr = ''; paint();
    try { await job(); } catch (x) {
      ui.busy = '';
      if (kind === 'lot') ui.lotErr = x && x.message ? x.message : String(x); else ui.err = x && x.message ? x.message : String(x);
      paint();
    }
  };
  const lookupMain = async (addr) => {
    const main = { ...(await bldAreaLookup(addr, { name: M.vendor_name })), queried: addr };
    const lots = (ov && ov.lots) || [];
    const bld = await bldWithLots(main, lots, M.vendor_name, { edited: true });
    areaOvSet(M.vendor_name, { addr, lots });
    commit({ queried: addr, ...bld });
  };

  // 폐수량 → 제조량 환산 — 입력할 때마다 결과 칸만 다시 그린다(탭 전체를 다시 그리면 입력 포커스가 날아간다)
  const wwRedraw = (box, v) => { const o = box.querySelector('[data-ww-out]'); if (o) o.innerHTML = wwCalcHtml(v, M); box.querySelectorAll('[data-ww-kind]').forEach((b) => b.classList.toggle('dark', !!(v && !(v.m3 > 0) && v.kind === Number(b.dataset.wwKind)))); const cl = box.querySelector('[data-ww-clear]'); if (cl) cl.hidden = !v; };
  wrap.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-ww-in]'); if (!inp) return;
    const box = inp.closest('.ww-calc'); const m3 = Number(inp.value);
    const v = m3 > 0 ? { m3 } : null; wwSet(box.dataset.wwNm, v); wwRedraw(box, v);
  });
  wrap.addEventListener('click', (e) => {
    const kb = e.target.closest('[data-ww-kind]'); const cb = e.target.closest('[data-ww-clear]');
    if (!kb && !cb) return;
    const box = (kb || cb).closest('.ww-calc');
    const v = kb ? { kind: Number(kb.dataset.wwKind) } : null;
    const inp = box.querySelector('[data-ww-in]'); if (inp) inp.value = '';
    wwSet(box.dataset.wwNm, v); wwRedraw(box, v);
  });
  wrap.addEventListener('toggle', (e) => {
    if (e.target.classList && e.target.classList.contains('at-cfold')) ui.candOpen = e.target.open;
    if (e.target.classList && e.target.classList.contains('at-more')) ui[e.target.hasAttribute('data-ui-truck') ? 'truck' : 'more'] = e.target.open;
  }, true);
  wrap.addEventListener('click', (e) => {
    const vb = e.target.closest('[data-s3view]');
    if (vb) {
      ui.view = vb.dataset.s3view;
      const card = vb.closest('.at-cat');
      card.querySelectorAll('[data-s3view]').forEach((x) => x.setAttribute('aria-selected', String(x === vb)));
      card.querySelectorAll('[data-view]').forEach((x) => { x.hidden = x.dataset.view !== ui.view; });
      return;
    }
    const sb = e.target.closest('[data-src]');
    if (sb) {
      const id = sb.dataset.src, box = sb.closest('.at-cat').querySelector('.at-srcf');
      if (ui.src.has(id)) ui.src.delete(id); else ui.src.add(id);
      if (box) box.classList.toggle('open', ui.src.has(id));
      sb.setAttribute('aria-expanded', String(ui.src.has(id)));
      return;
    }
    const b = e.target.closest('[data-act]'); if (!b || ui.busy) return;
    const act = b.dataset.act;
    if (act === 'at-edit') { ui.editing = true; ui.err = ''; paint(); }
    else if (act === 'at-cancel') { ui.editing = false; ui.err = ''; paint(); }
    else if (act === 's3-retry') { if (typeof sgEnsure === 'function') sgEnsure(report, { force: true }); paint(); }
    else if (act === 'at-rv') { ui.rvSite = b.dataset.addr; paint(); const r = wrap.querySelector('.rv'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (act === 'at-use') run('main', () => lookupMain(b.dataset.addr));
    else if (act === 'at-reset') {
      run('reset', async () => {
        areaOvSet(M.vendor_name, null);
        try {
          const main = M.site && M.site.cands ? await bldAreaForSite(M.site, M.vendor_name)
            : { ...(await bldAreaLookup(visitAddress(report), { name: M.vendor_name })), queried: visitAddress(report) };
          commit({ queried: main.queried, ...bldCombine([main]) });
        } catch (x) {
          commit({ err: x && x.message ? x.message : String(x), queried: (M.site && M.site.addr) || visitAddress(report) });
        }
      });
    } else if (act === 'at-allsites') {
      run('all', async () => {
        const rest = notYet();
        const got = await mapLimit(rest, 2, (a) => bldAreaLookup(a, { name: M.vendor_name }).then((d) => ({ ...d, queried: a })).catch((e) => ({ err: e.message, queried: a })));
        const okParts = got.filter((g) => !g.err);
        if (!okParts.length && !B) throw new Error(got.map((g) => `${g.queried} — ${g.err}`).join(' / '));
        const lots = [...new Set([...((ov && ov.lots) || (B && B.lots) || []), ...okParts.map((g) => g.queried)])];
        areaOvSet(M.vendor_name, { addr: ov && ov.addr ? ov.addr : null, lots });
        const base = B ? parts : [];
        commit({ queried: (B && B.queried) || (okParts[0] && okParts[0].queried), ...bldCombine([...base, ...okParts], { edited: B && B.edited, lots,
          failedLots: got.filter((g) => g.err).map((g) => ({ addr: g.queried, err: g.err })) }) });
      });
    } else if (act === 'at-drop') {
      const keep = parts.filter((p) => p.jibun !== b.dataset.jibun);
      const lots = ((ov && ov.lots) || (B && B.lots) || []).filter((a) => a !== b.dataset.addr);
      areaOvSet(M.vendor_name, { addr: ov && ov.addr ? ov.addr : null, lots });
      commit({ queried: B.queried, ...bldCombine(keep, { edited: B.edited, lots, failedLots: [] }) });
    }
  });
  wrap.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-at]'); if (!f) return;
    e.preventDefault();
    if (ui.busy) return;
    const addr = (f.querySelector('input') || {}).value ? f.querySelector('input').value.trim() : '';
    if (f.dataset.at === 'main') {
      if (!addr) { ui.err = '주소를 입력해 주세요'; paint(); return; }
      run('main', () => lookupMain(addr));
    } else if (f.dataset.at === 'lot') {
      if (!addr) { ui.lotErr = '추가할 필지 주소를 입력해 주세요'; paint(); return; }
      run('lot', async () => {
        const part = { ...(await bldAreaLookup(addr, { name: M.vendor_name })), queried: addr };
        if (parts.some((p) => p.jibun === part.jibun)) throw new Error(`이미 들어 있는 필지입니다 (${part.jibun})`);
        const lots = [...(((ov && ov.lots) || (B && B.lots) || [])), addr];
        areaOvSet(M.vendor_name, { addr: ov && ov.addr ? ov.addr : null, lots });
        commit({ queried: B.queried, ...bldCombine([...parts, part], { edited: B.edited, lots, failedLots: [] }) });
      });
    }
  });
  paint();
  // 제조소가 여럿이면 탭이 처음 보일 때 곳마다 면적을 불러온다(숨은 탭에서는 부르지 않는다)
  if (sitesAll.length > 1) {
    const io = window.IntersectionObserver ? new IntersectionObserver((es) => {
      if (es.some((x) => x.isIntersecting)) { io.disconnect(); loadSites(); }
    }, { rootMargin: '4000px 0px' }) : null;
    if (io) io.observe(wrap); else loadSites();
  }
  // 리포트 요약의 '면적·로드뷰'에서 고른 제조소로 로드뷰를 옮긴다(가장 최근에 그린 면적 탭이 받는다)
  window.__vsSitePick = (addr) => {
    if (!wrap.isConnected || !addr) return;
    ui.rvSite = addr; paint();
    setTimeout(() => { const t = wrap.querySelector('#atSites') || wrap; t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  };
  return wrap;
}

function animateAreaCompare(box) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { box.classList.add('go', 'still'); return; }
  const run = () => {
    box.classList.add('go');
    // 숫자 올라가기 — 막대가 자라는 동안 같은 속도로
    box.querySelectorAll('.ac-bar i[data-n]').forEach((i) => {
      const n = Number(i.dataset.n); if (!n) return;
      const t0 = performance.now(), dur = 900;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        i.textContent = `${Math.round(n * e).toLocaleString()}평`;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };
  if (!('IntersectionObserver' in window)) { requestAnimationFrame(run); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); requestAnimationFrame(run); } }, { threshold: 0.25 });
  io.observe(box);
}

// ── 접는 구역 ── 첫 화면은 판정·이유·확인할 것 3개만 보이고, 나머지 자료는 제목만 보이게 접어 둔다.
// 구역마다 펼침 상태를 기억하고(다음 조회에도 유지), 인쇄할 때는 모두 펼친다.
const FOLD_KEY = 'vs_fold_v1';
const foldGet = () => { try { return JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') || {}; } catch { return {}; } };
// 확인사항 목록은 길어서 펴 둔 채로 시작하면 아래 자료가 전부 화면 밖으로 밀린다.
// 이 구역만은 펼침 상태를 기억하지 않고 항상 접은 채로 연다.
const FOLD_ALWAYS_SHUT = new Set(['check']);
// 12 중간에 되돌리기 — <details>를 높이 전환으로 여닫는다. 여닫는 도중에 다시 누르면 지금 높이에서 바로 반대로 돌아간다
// (예전엔 애니메이션을 끊고 끝 상태로 튀었다가 다시 시작해, 빠르게 두 번 누르면 툭 끊겼다)
function moDetailsToggle(d, sm, e) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !d.animate) return false;
  e.preventDefault();
  const h0 = d.getBoundingClientRect().height;          // 진행 중인 애니메이션 높이 그대로
  const opening = !(d._anim ? d._dir : d.open);
  if (d._anim) { const a0 = d._anim; d._anim = null; a0.cancel(); }
  d.open = true; d.classList.toggle('closing', !opening);
  const hFull = d.getBoundingClientRect().height;
  const hSum = sm.offsetHeight + (d.offsetHeight - d.clientHeight);
  const h1 = opening ? hFull : hSum;
  d.style.overflow = 'hidden';
  const a = d.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: Math.min(420, 200 + Math.abs(h1 - h0) * 0.12), easing: 'cubic-bezier(.3, .7, .2, 1)' });
  d._anim = a; d._dir = opening;
  a.onfinish = () => { if (d._anim !== a) return; d._anim = null; d.style.overflow = ''; d.classList.remove('closing'); d.open = opening; };
  return true;
}
// 면적 탭 등의 작은 접기(근거 주소 · 필지·동별 내역 · 3D 자세히)도 같은 방식으로
document.addEventListener('click', (e) => {
  const sm = e.target.closest('details.at-cfold > summary, details.at-more > summary, details.s3-cov > summary');
  if (!sm || e.target.closest('a, button, input, label')) return;
  moDetailsToggle(sm.parentElement, sm, e);
});
function foldSec(id, title, sub, ...content) {
  const d = document.createElement('details');
  d.className = 'rsec'; d.dataset.fold = id;
  d.open = !FOLD_ALWAYS_SHUT.has(id) && foldGet()[id] === true;
  const sm = document.createElement('summary');
  sm.innerHTML = `<span class="rsec-t">${esc(title)}</span>${sub ? `<span class="rsec-s">${sub}</span>` : ''}<span class="rsec-c" aria-hidden="true"></span>`;
  d.appendChild(sm);
  content.filter(Boolean).forEach((c) => d.appendChild(c));
  // 펼침·접힘 — 높이가 부드럽게 열리고 닫힌다(움직임 줄이기·인쇄에서는 바로)
  sm.addEventListener('click', (e) => {
    if (e.target.closest('a, button, input, label')) return;
    moDetailsToggle(d, sm, e);
  });
  d.addEventListener('toggle', () => {
    if (FOLD_ALWAYS_SHUT.has(id)) return;
    const st = foldGet(); st[id] = d.open;
    try { localStorage.setItem(FOLD_KEY, JSON.stringify(st)); } catch { /* 저장 못 해도 동작 */ }
  });
  return d;
}
function foldAll(root, open) { root.querySelectorAll('details.rsec').forEach((d) => { d.open = open; }); }
window.addEventListener('beforeprint', () => {
  document.querySelectorAll('details.rsec:not([open])').forEach((d) => { d.dataset.printOpened = '1'; d.open = true; });
});
window.addEventListener('afterprint', () => {
  document.querySelectorAll('details.rsec[data-print-opened]').forEach((d) => { delete d.dataset.printOpened; d.open = false; });
});

function render(report, opts = {}) {
  currentReport = report;
  const root = $('#report');
  // 조회 진행 화면에서 넘어올 때만 결과가 살짝 커지며 나타난다(확대 전환) — 늦게 온 자료로 다시 그릴 때는 그대로
  const fromLoading = !!root.querySelector('[data-ld-prog]');
  root.innerHTML = '';
  // 대시보드를 보는 동안 늦은 자료가 와도 화면을 빼앗지 않는다(가려 둔 채 새로 그린다)
  if (!(opts.stay && root.classList.contains('hidden'))) { root.classList.remove('hidden'); if (navNow()) navMark('rep'); if (typeof dashSync === 'function') dashSync(); }   // 대시보드를 먼저 접어야 이동할 위치가 맞는다
  if (fromLoading) { root.classList.remove('rp-in'); void root.offsetWidth; root.classList.add('rp-in'); }

  const m = report.meta;
  repairExtProfit(report); hpGuard(report);
  // 예전에 저장한 리포트 — 오피스형 건물 입주 판단이 없으면 남은 주소 글로 다시 판단하고 면적 칸도 고친다
  if (m && m.live && m.bld && m.bld.arch && (m.bld.unit === undefined || (m.bld.unit === null && m.bld.flPart === undefined)) && typeof unitTenantOf === 'function') {
    m.bld.unit = unitTenantOf(unitTextsFor(m.bld.queried || m.visit_addr, [m.bld.queried, ...reportUnitTexts(report)]), m.bld);
    const cap = report.capacity || [], i = cap.findIndex((x) => x.key === '공장 건축면적 (건평)');
    if (m.bld.unit && i >= 0 && window.areaFieldFromBld) cap[i] = window.areaFieldFromBld({ ok: true, data: m.bld }, null, null, cap[i].as_of || new Date().toISOString().slice(0, 10));
  }
  // 저장업체에서 연 '당시 결과' — 지금 조회한 것이 아님을 맨 위에 밝힌다(다시 그려도 유지되게 리포트에 표시해 둔다)
  if (opts.savedAt) Object.defineProperty(report, '_savedAt', { configurable: true, value: opts.savedAt });
  if (report._savedAt) {
    const d = new Date(report._savedAt);
    const when = isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const sb = el('div', 'sv-banner', `<span>${ic('star')}저장된 결과입니다 — <b>${esc(when)}</b>에 조회한 내용이라 지금과 다를 수 있습니다.</span>`
      + '<button type="button" class="nb-btn sm" data-sv-back>저장업체 목록</button><button type="button" class="nb-btn sm dark" data-sv-relook>지금 다시 조회</button>');
    sb.querySelector('[data-sv-back]').addEventListener('click', () => svOpenList());
    sb.querySelector('[data-sv-relook]').addEventListener('click', () => { const q = $('#q'); if (q) q.value = m.vendor_name; const bz = $('#bno'); if (bz) bz.value = ''; lookup(m.vendor_name, ''); });
    root.appendChild(sb);
  }

  // 조회 이력에서 연 지난 날의 결과 — 언제 조회한 것인지와 다시 조회 단추
  if (opts.histAt && !report._savedAt && new Date(opts.histAt).toDateString() !== new Date().toDateString()) {
    const hb = el('div', 'sv-banner', `<span>${esc(hsWhen(opts.histAt))}에 조회한 결과입니다.</span><button type="button" class="nb-btn sm dark">지금 다시 조회</button>`);
    hb.querySelector('button').addEventListener('click', () => { $('#q').value = m.vendor_name; lookup(m.vendor_name, ''); });
    root.appendChild(hb);
  }

  // 제외된 소스는 필드/블록/집계에서 모두 숨김
  const excl = getExcluded();
  const included = (f) => { const k = srcKeyOf(f.source); return !k || !excl.has(k); };
  const visible = (fields) => fields.filter(included);

  // 방문 리포트 저장/인쇄 툴바
  const actions = el('div', 'actions');
  // 내보내기 — 엑셀(CSV)이 기본, JSON은 메뉴 안으로
  const dlBtn = el('div', 'act-menu');
  dlBtn.innerHTML = '<button type="button" class="act" aria-haspopup="menu" aria-expanded="false">내보내기 <span class="act-car">▾</span></button>'
    + '<div class="act-pop" role="menu" hidden><button type="button" role="menuitem" data-x="csv">엑셀(CSV) — 항목·리스크·확인사항·근거 링크</button><button type="button" role="menuitem" data-x="json">JSON 원본</button></div>';
  {
    const tg = dlBtn.querySelector('.act'), pop = dlBtn.querySelector('.act-pop');
    // 탭 줄이 가로 스크롤(overflow)이라 그 안에서 펼치면 잘린다 — 화면 기준(fixed)으로 버튼 바로 아래에 띄운다
    // 버튼 자리에서 메뉴가 펼쳐진다(clip-path 전환 — 여닫는 도중에 다시 눌러도 그 자리에서 되돌아간다)
    let open = false;
    const set = (o) => {
      if (o === open) return;
      open = o; tg.setAttribute('aria-expanded', String(o)); dlBtn.classList.toggle('open', o);
      if (o) {
        pop.hidden = false;
        const r = tg.getBoundingClientRect(), w = pop.offsetWidth;
        const left = Math.round(Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8));
        pop.style.top = `${Math.round(r.bottom + 6)}px`;
        pop.style.left = `${left}px`;
        // 닫힌 모양 = 버튼 바로 밑 한 줄 크기
        pop.style.setProperty('--cl', `${Math.max(0, r.left - left)}px`);
        pop.style.setProperty('--cr', `${Math.max(0, left + w - r.right)}px`);
        void pop.offsetWidth; pop.classList.add('on');
      } else {
        pop.classList.remove('on');
        const fin = () => { if (!open) pop.hidden = true; };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) fin(); else setTimeout(fin, 320);
      }
    };
    window.addEventListener('scroll', () => { if (!pop.hidden) set(false); }, { passive: true });
    tg.addEventListener('click', (e) => { e.stopPropagation(); set(!open); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { set(false); tg.focus(); } });
    pop.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; set(false); if (b.dataset.x === 'csv') downloadCSV(report); else downloadJSON(); });
    document.addEventListener('click', (e) => { if (!dlBtn.contains(e.target)) set(false); });
  }
  const cmpBtn = el('button', 'act', '업체 비교');
  cmpBtn.title = '조회한 적 있는 업체를 최대 4곳 나란히 비교합니다';
  cmpBtn.addEventListener('click', () => openCompare(report));
  const printBtn = el('button', 'act primary', '인쇄 / PDF');
  printBtn.addEventListener('click', () => window.print());
  // 기본정보만 공유 — 받은 사람이 링크를 열면 같은 업체를 새로 조회한다(리포트 전체를 보내지 않는다)
  const shareBtn = el('button', 'act', '기본정보 공유');
  shareBtn.title = '업체 기본정보(대표·사업자번호·주소·제조업 허가 등)와 다시 조회 링크를 공유합니다';
  shareBtn.addEventListener('click', () => shareBasic(report, shareBtn));
  // 🗺 카카오맵에서 공장 위치 보기 (제조소 주소 우선) — 별도 키 불필요, 새 탭에서 로드맵 표시
  const visitAddr = visitAddress(report);
  // 길찾기 목적지 — 실데이터 리포트는 meta.visit_addr(공장 실주소) 우선, 없으면 필드값
  const routeAddr = (m && m.visit_addr) || visitAddr;
  const refName = (m && m.ref_point && m.ref_point.name) || '한국콜마';
  const coord = m && m.visit_coord;
  if (visitAddr) {
    // 위치만 띄우면 '얼마나 먼지'를 다시 손으로 찍어봐야 한다. 기준점에서의 경로로 바로 연다.
    // 기준점 주소가 없을 때만 단순 위치 검색으로 물러선다.
    const refAddr = (m && m.ref_point && m.ref_point.addr) || '';
    const dest = routeAddr || visitAddr;
    const canRoute = !!refAddr;
    const mapBtn = el('button', 'act', canRoute ? '카카오맵 경로' : '카카오맵 위치');
    mapBtn.title = canRoute
      ? `${refName}(${refAddr}) → 「${dest}」 카카오맵 길찾기`
      : `카카오맵에서 「${visitAddr}」 위치를 로드맵으로 표시`;
    const mapUrl = canRoute
      ? `https://map.kakao.com/?sName=${encodeURIComponent(refAddr)}&eName=${encodeURIComponent(dest)}`
      : `https://map.kakao.com/?q=${encodeURIComponent(visitAddr)}`;
    mapBtn.addEventListener('click', () => window.open(mapUrl, '_blank', 'noopener'));
    actions.appendChild(mapBtn);
  }
  // 🚗 티맵 길찾기 (앱 스킴) — 정확 좌표가 있을 때만. 모바일 티맵 앱에서 경로 안내.
  if (coord && isFinite(coord.lat) && isFinite(coord.lng)) {
    const rp = (m && m.ref_point) || {};
    const tmapBtn = el('button', 'act', '티맵');
    tmapBtn.title = `${refName} → 「${routeAddr || '방문지'}」 자동차 경로 (티맵 앱)`;
    const tmapUrl = `tmap://route?goalname=${encodeURIComponent(routeAddr || '방문지')}&goalx=${coord.lng}&goaly=${coord.lat}`
      + (isFinite(rp.lat) && isFinite(rp.lng) ? `&startname=${encodeURIComponent(refName)}&startx=${rp.lng}&starty=${rp.lat}` : '');
    tmapBtn.addEventListener('click', () => { window.location.href = tmapUrl; });
    actions.appendChild(tmapBtn);
  }
  actions.appendChild(cmpBtn);
  actions.appendChild(dlBtn);
  actions.appendChild(printBtn);
  actions.appendChild(shareBtn);
  root.appendChild(actions);
  const allFields = [...report.basic, ...report.capacity, ...report.finance].filter(included);
  const gapTotal = allFields.filter((f) => f.data_gap).length;

  // ── 화면 순서: 종합판정(대시보드) → 기업정보·생산역량·재무 → 방문 전 확인필요 → 그 밖의 상세 ──
  // 예전에는 등급 글자 하나와 '수집 필드 22 / 공백 5' 같은 집계가 맨 위였다. 그건 시스템의
  // 상태이지 업체에 대한 판단이 아니다. 방문 여부를 3분 안에 정하려면 '어떤 업체인가 →
  // 방문할 만한가 → 무엇이 걸리는가 → 가서 뭘 볼 것인가' 순으로 읽혀야 한다.
  // 판정 카드 아래에 큰 타일 줄이 따로 있었는데, 여섯 칸 중 넷(제조업·CGMP·재직자수·
  // 사업자 상태)이 카드의 기본 현황 칩과 같은 말이었다. 겹치지 않던 회수·판매중지와
  // 방문 거리만 칩으로 옮기고 타일 줄은 걷어 냈다.
  root.appendChild(renderVerdict(report));
  // 재조회 비교 — 같은 업체를 전에 조회했으면 무엇이 바뀌었는지 판정 바로 아래에
  if (m.live && !report._savedAt) {
    if (report._diff === undefined) Object.defineProperty(report, '_diff', { configurable: true, value: snapDiff(report) });
    if (report._diff) root.appendChild(el('div', 'pdiff' + (report._diff.added.length ? ' has-risk' : ''), diffBlockHtml(report._diff)));
    snapSave(report);
    root.appendChild(evidenceCard(report));

  }

  // 조회 메타는 판단에 쓰이지 않으니 아래로 내리고 한 줄로 줄인다
  const qDate = new Date(m.query_at).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });
  root.appendChild(el('div', 'metaline',
    `조회 <b>${esc(qDate)}</b> · 스냅샷 v${m.version} · 출처 ${m.sources_used.length}종 · `
    + `수집 필드 ${allFields.length}${gapTotal ? ` · 공백 <b class="warn">${gapTotal}</b>` : ''}`
    + `${report.risk_flags.length ? ` · 리스크 <b class="warn">${report.risk_flags.length}</b>` : ''}`
    + relMixHtml(report)));
  // 먼저 그린 리포트 — 아직 안 온 소스를 알리고, 도착하면 자동으로 다시 그린다
  if (report._late && report._pendingKeys && report._pendingKeys.length) {
    root.appendChild(el('div', 'pendbar',
      `<span class="pend-dot" aria-hidden="true"></span><b>${report._pendingKeys.map((k) => esc(LIVE_SRC_NAME[k] || k)).join(' · ')}</b> 불러오는 중 — `
      + '응답이 느린 기관입니다. 도착하면 이 화면에 자동으로 채웁니다.'));
  }

  // 기업 기본정보 · 생산역량 · 재무 — 대시보드 바로 아래, '방문 전 확인필요' 위에 둔다.
  // 확인사항을 읽기 전에 어떤 회사인지(규모·인원·재무)를 먼저 보게 하려는 것이다.
  // 카테고리별로 두 묶음 — 「기업 · 재무」와 「생산 · 역량」
  const core = el('div', 'blocks core-blocks');
  const coreProd = el('div', 'blocks core-blocks');
  const btl = m.live ? bizTimelineBlock(report) : null;
  if (btl) core.appendChild(btl);
  core.appendChild(block('기업 기본정보', '', visible(report.basic), 'basic'));
  // 공장 면적은 '공장 면적' 탭에서 자세히 본다(실데이터일 때). 리포트에는 칸을 두지 않는다.
  const areaTab = renderAreaTab(report);
  const prodB = block('생산역량 · 인원', '',
    visible(report.capacity).filter((x) => !(areaTab && x.key === '공장 건축면적 (건평)')), 'prod');
  // 생산역량 · 인원(왼쪽)과 역량 요약(오른쪽)을 2열로 — 같은 이야기를 나란히 본다
  const cs = typeof capSumEl === 'function' ? capSumEl(report) : null;
  // 생산 제품군은 생산역량 · 인원 바로 밑에 붙인다(왼쪽 열 안에서 이어지게)
  const plB = productLineBlock(report);
  if (cs) {
    const two = el('div', 'prod-2c'), left = el('div', 'prod-left'), capB = el('div', 'block cat-cap');
    left.appendChild(prodB); if (plB) left.appendChild(plB);
    capB.appendChild(cs); two.appendChild(left); two.appendChild(capB); coreProd.appendChild(two);
  } else { coreProd.appendChild(prodB); if (plB) coreProd.appendChild(plB); }
  const wfB = workforceBlock(report);
  if (wfB) coreProd.appendChild(wfB);
  if (!excl.has('finance')) core.appendChild(financeBlock(report));
  const allF = [...(report.basic || []), ...(report.capacity || []), ...(report.finance || [])];
  const gapN = allF.filter((x) => x.data_gap || x.value == null).length;
  // 범례도 '표기 없음 = 믿을 수 있는 자료'부터 밝힌다 — 안 붙은 이유를 모르면 빠진 것처럼 보인다
  const legendHtml = '<span class="legend">'
    + `<span class="item"><em class="rel-none">표기 없음</em> ${GRADE_LABEL.A}</span>`
    + ['B', 'C', 'D'].map((g) => `<span class="item">${relDots(g)} ${GRADE_LABEL[g]}</span>`).join('')
    + '<span class="item"><span class="ftag web">웹 보강</span> 웹·집계 사이트 값</span></span>';
  const fbar = el('div', 'rfold-bar', `<span>상세 자료</span>${legendHtml}<button type="button" class="nb-btn sm" data-fold-all="1">모두 펼치기</button><button type="button" class="nb-btn sm" data-fold-all="0">모두 접기</button>`);
  fbar.addEventListener('click', (e) => { const b = e.target.closest('[data-fold-all]'); if (b) foldAll(root, b.dataset.foldAll === '1'); });
  root.appendChild(fbar);
  // 접힌 채로도 핵심 값이 보이게 — 매출 · 인원 · 공백 수
  const pv = [];
  { const rv = typeof bfRevenue === 'function' ? bfRevenue(report) : null; if (rv) pv.push(`매출 ${rv.v}억(${rv.year})`);
    const em = (report.capacity || []).find((x) => x.key === '제조소 추정 근무 인원' && x.value); if (em) pv.push(`인원 ${String(em.value).split('·')[0].trim()}`); }
  const bizF = [...(report.basic || []), ...(report.finance || [])], prodF = report.capacity || [];
  const gapOf = (a) => a.filter((x) => x.data_gap || x.value == null).length;
  const pvBiz = [pv.find((x) => /^매출/.test(x)), (() => { const F = foundedOf(report); return F ? `설립 ${F.y}` : ''; })()].filter(Boolean);
  const pvProd = [pv.find((x) => /^인원/.test(x)), m.bld && m.bld.arch && !m.bld.unit ? `공장 ${Math.round(m.bld.arch / 3.305785).toLocaleString()}평` : ''].filter(Boolean);
  const subOf = (pvs, arr) => `${pvs.length ? `<b class="rsec-pv">${esc(pvs.join(' · '))}</b> · ` : ''}항목 ${arr.length - gapOf(arr)}개 확인${gapOf(arr) ? ` · 공백 ${gapOf(arr)}` : ''}`;
  root.appendChild(foldSec('core', '기업 · 재무', subOf(pvBiz, bizF), core));
  root.appendChild(foldSec('prod', '생산 · 역량', subOf(pvProd, prodF), coreProd));

  // ✅ 방문 전 체크리스트 — 웹 기반(기사·채용·기술/제품) 실사 제안(실데이터일 때)
  //    심층분석 결과가 나중에 도착하면 갱신해야 하므로 id로 찾아 교체 가능하게 둔다.
  if (m.live) {
    const vc = renderVisitChecklist(report);
    if (vc) {
      vc.id = 'visitChecklist';
      const its = buildVisitChecklist(report);
      const hiN = its.filter((i) => i.pri === 'high').length;
      // 펼치지 않고도 얼마나 확인했는지 보이게 — 접힌 머리에 진행 링을 단다
      const cks = [...vc.querySelectorAll('.vc-tbl .vr-ck')];
      const doneN = cks.filter((c) => c.checked).length;
      const hiLeft = cks.filter((c) => !c.checked && c.closest('.vr').querySelector('.vc-pri-high')).length;
      root.appendChild(foldSec('check', '방문 전 확인필요', `확인사항 ${its.length}건${hiN ? ` · 필수 ${hiN}` : ''} ${vcRingHtml(doneN, cks.length, hiLeft)}`, vc));
    }
  }

  // 데이터 출처 배너
  if (m.live) {
    // '실데이터 — data.go.kr 공공 API 조회 결과' 배너는 뺐다 — 출처는 리포트 맨 아래 한 줄로(srcFoot)
    // 금융위 법인 미검색(개인사업자·법인명 불일치) → 상호명 기반 조회임을 안내
    if (m.no_corp) {
      root.appendChild(el('div', 'gennote',
        ic('tri') + '<b>금융위 법인 정보를 찾지 못했습니다</b> — 개인사업자이거나 등록 법인명이 검색어와 다른 경우입니다. ' +
        '상호명으로 <b>식약처·국민연금·공장등록·회수이력 등은 조회</b>했으나, <b>법인등록번호·재무·국세청 상태</b>는 법인 매칭이 안 돼 비어 있습니다. ' +
        '정확한 <b>법인명</b> 또는 <b>(주)</b> 포함 명칭으로 다시 검색해 보세요.'));
    }
    // 📡 소스별 조회 상태 — 무엇이 왜 비었는지 + 체크 해제 시 리포트에서 제외
    if (Array.isArray(m.src_status) && m.src_status.length) {
      const excluded = getExcluded();
      // 기본은 접어둔다 — 소스가 십수 개라 늘 펼쳐두면 정작 봐야 할 리포트가 밀린다.
      // 닫힌 상태에서도 성공/실패 건수는 보이게 해, 열어볼지 말지 판단할 수 있게 한다.
      const sp = el('details', 'srcstat');
      const nOk = m.src_status.filter((x) => x.ok && !(x.key && excluded.has(x.key))).length;
      const nNo = m.src_status.filter((x) => !x.ok && !(x.key && excluded.has(x.key))).length;
      const nEx = m.src_status.filter((x) => x.key && excluded.has(x.key)).length;
      const sum = el('summary', 'srchead');
      sum.innerHTML = `${ic('signal')}데이터 소스 상태 <b class="sscnt">`
        + `<u class="ok">${ic('check')}${nOk}</u>${nNo ? `<u class="no">${ic('x')}${nNo}</u>` : ''}${nEx ? `<u class="ex">⊘ ${nEx}</u>` : ''}</b>`
        + `<span>눌러서 펼치기 · 체크박스 해제 시 리포트에서 제외</span>`;
      sp.appendChild(sum);
      // 사용자가 한 번 펼쳤으면 재렌더(제외 토글) 후에도 열린 상태를 유지한다
      if (_srcOpen) sp.open = true;
      sp.addEventListener('toggle', () => { _srcOpen = sp.open; });
      m.src_status.forEach((s) => {
        const canToggle = !!s.key;
        const ex = canToggle && excluded.has(s.key);
        const row = el('label', 'ss ' + (ex ? 'excl' : (s.warn ? 'warn' : (s.ok ? 'ok' : 'no'))));
        const mark = ex ? '⊘' : ic(s.ok ? 'check' : 'x');
        const detail = ex ? '제외됨 — 사용자 설정' : (s.detail || '');
        row.innerHTML =
          `<input type="checkbox" ${ex ? '' : 'checked'} ${canToggle ? '' : 'disabled'}>` +
          `<em>${mark}</em><span class="ssn">${esc(s.name)}</span><i>${esc(detail)}</i>`;
        if (canToggle) {
          row.querySelector('input').addEventListener('change', () => {
            toggleExcluded(s.key);
            render(currentReport); // 즉시 반영 (재조회 없이 표시만 갱신)
          });
        }
        sp.appendChild(row);
      });
      root.appendChild(sp);
    }
  } else if (m.generated) {
    root.appendChild(el('div', 'gennote',
      ic('sliders') + '<b>자동 생성 데모 데이터</b> — 예시 업체(리니어코스메틱·샘플뷰티랩) 외 입력은 UI 검증용으로 이름 기반 합성됩니다. ' +
      '실데이터는 우측 상단 <b>실데이터 연결</b>에 <b>프록시 주소</b>(/api/proxy)를 넣으면 됩니다.'));
  }

  // 확인사항은 위 '방문 전 확인필요' 표 하나로 모았다. 여기 남는 것은 그 근거 —
  // 기사 타임라인·웹 언급처럼 '읽어 볼 원문'이지 체크할 항목이 아니다.
  if (!excl.has('news')) {
    const chkW = renderCheckWeb(report);
    if (chkW) {
      const nW = ((report.insights && report.insights.timeline) || []).length + (report.oem_trace || []).length + (report.news || []).length;
      root.appendChild(foldSec('web', '최근 활동 · 웹 자료', nW ? `관련 자료 ${nW}건` : '관련 자료 없음', chkW));
    }
  }

  const blocks = el('div', 'blocks');
  // 🧑‍🏭 채용공고 추적 — 재무 뒤(재무가 오래된 업체의 '현재 활동'을 보는 자리이므로 나란히)
  if (!excl.has('hiring')) {
    const hb = renderHiring(report.hiring);
    if (hb) blocks.appendChild(hb);
  }
  // 🔎 홈페이지 추적 — 실데이터일 때만, 지연 로드(첫 렌더 이후 비동기). 결과는 report에 캐시.
  if (m.live) {
    const hpBox = el('div', 'hpbox');
    blocks.appendChild(hpBox);
    // 심층분석 결과를 그린 뒤, 수동 주소 입력 UI에 이벤트를 다시 연결(innerHTML 교체로 리스너가 날아감)
    const paintDeep = (state, step) => {
      const bar = step && sdBox.querySelector('.sd-ocr');
      if (bar) { bar.outerHTML = ocrBlockHtml(state); const say = document.querySelector('[data-hp-ocr]'); if (say) say.textContent = state.ocrBusy || ''; return; }   // 진행 표시만 바꾼다 — 읽던 탭이 처음으로 돌아가지 않게
      const tab = (sdBox.querySelector('.sd-tab.on') || { dataset: {} }).dataset.tab;
      renderSiteDeepInto(sdBox, state);
      // 탭 전환(인증/설비/생산CAPA/기타) — innerHTML 교체 후 매번 다시 연결
      sdBox.querySelectorAll('.sd-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.tab;
          sdBox.querySelectorAll('.sd-tab').forEach((b) => b.classList.toggle('on', b === btn));
          sdBox.querySelectorAll('.sd-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === id));
        });
      });
      { const t = tab && sdBox.querySelector(`.sd-tab[data-tab="${tab}"]`); if (t) t.click(); }
      // 이미지 글자 읽기(OCR) — 진행 상황을 같은 자리에서 보여 주고, 끝나면 결과에 「이미지」 근거로 합친다
      const ocrBtn = sdBox.querySelector('.sd-ocr-run');
      if (ocrBtn) ocrBtn.addEventListener('click', () => {
        const st = report._siteDeep; if (!st || st.ocrBusy) return;
        st.ocrErr = null; st.ocrBusy = 'OCR 엔진을 불러오는 중…'; st.ocrPct = 4; paintDeep(st);
        Object.defineProperty(st, '_ocrLive', { configurable: true, writable: true, value: true });   // 저장본에는 남지 않는 표식
        runSiteOcr(st.ocrCands || [], (i, n, msg) => { st.ocrBusy = msg; st.ocrPct = n ? Math.round(8 + (i / n) * 88) : 6; sdLive(report, st, true); })
          .then((imgs) => {
            st.ocrBusy = null;
            if (!imgs.length) { st.ocrErr = '글자를 읽을 만한 이미지를 받지 못했습니다(이미지 차단·작은 그림뿐)'; }
            else { mergeOcrIntoDeep(st, imgs); reconcileDeep(st, report); }
            sdDone(report, st);
          })
          .catch((e) => { st.ocrBusy = null; st.ocrErr = (e && e.message) || 'OCR 실패'; sdLive(report, st); });
      });
      const go = sdBox.querySelector('.sd-go');
      const inp = sdBox.querySelector('.sd-url');
      if (!go || !inp) return;
      const submit = () => {
        let u = inp.value.trim();
        if (!u) { inp.focus(); return; }
        u = hpUrlOf(u);      // 스킴 생략 허용
        if (!u) { inp.setCustomValidity('주소 형식을 확인하세요'); inp.reportValidity(); return; }
        setHomepage(report, u);
      };
      go.addEventListener('click', submit);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    };
    // url 인자를 주면 그 주소로, 없으면 추적된 홈페이지로 분석
    Object.defineProperty(report, '_paintDeep', { configurable: true, writable: true, value: paintDeep });
    Object.defineProperty(report, '_runDeep', { configurable: true, writable: true, value: (u, auto) => runDeep(u, auto) });
    const runDeep = (url, auto) => {
      const L = { loading: true, _live: true };
      Object.defineProperty(L, '_live', { enumerable: false, value: true });
      report._siteDeep = L;
      paintDeep(L);
      if (typeof sheetSync === 'function') sheetSync(report, ['hp']);
      // 확인된 사이트만 읽는다 — 근거가 모자란 후보를 대신 읽었다가 업계 신문의 창간 연도가 업체 설립일로 들어간 일이 있다
      const hp = report._homepage;
      const pickC = (hp && hp.proposed) || null;
      const hpUrl = url || (pickC ? pickC.url : '');
      // 검색결과가 가리킨 실제 내용 페이지(origLink)를 씨앗으로 — 루트가 프레임셋이어도 본문 확보
      const seeds = [];
      if (!url && pickC && pickC.origLink && pickC.origLink !== pickC.url) seeds.push(pickC.origLink);
      if (hp && Array.isArray(hp.candidates)) {
        hp.candidates.forEach((c) => {
          if (c.origLink && pickC && c.host === pickC.host && !seeds.includes(c.origLink)) seeds.push(c.origLink);
        });
      }
      siteDeepAnalyze(report.meta.vendor_name, hpUrl, seeds, { noLlm: !!auto })
        .then((state) => {
          const to = sdOwner(report, L); if (to._siteDeep !== L) return;   // 그 사이 다른 주소로 다시 돌렸으면 버린다
          const st = reconcileDeep(state, to);   // 공식 API와 대조해 모순을 표시
          to._siteDeep = st;
          sdDone(to, st);
          // 설비·인증 그림이 있거나 본문이 적은(이미지 위주·SPA) 사이트는 이미지 글자 읽기를 바로 이어서 돌린다.
          // 첫 실행에 인식 모델 10MB를 받으므로 데이터 절약 모드이거나, 휴대폰에서 본문이 충분하면 버튼으로 남긴다
          const hv = st.harvest, C = st.ocrCands || [];
          const thin = hv && (hv.thin || (hv.siteType && (hv.siteType.imgHeavy || hv.siteType.spa)) || (hv.chars || 0) < 3000);
          const save = navigator.connection && navigator.connection.saveData, wide = window.matchMedia('(min-width: 768px)').matches;
          if (C.length && !st.ocr && !st.ocrBusy && !save && (thin || (wide && C.some((c) => c.score >= 4)))) setTimeout(() => { const b = document.querySelector('.sdbox .sd-ocr-run'); if (b && currentReport && currentReport._siteDeep === st) b.click(); }, 300);
        })
        .catch((e) => { const to = sdOwner(report, L), st = { err: e && e.message ? e.message : String(e), base: hpUrl }; if (to._siteDeep !== L) return; to._siteDeep = st; sdLive(to, st); if (typeof sheetSync === 'function') sheetSync(to, ['hp']); });
    };
    if (report._homepage !== undefined && !(report._homepage && report._homepage.wait)) {
      renderHomepageInto(hpBox, report._homepage);
    } else {
      hpBox.innerHTML = '<h4>홈페이지 추적 <span>검색 중…</span></h4>';
      const getV = (k) => { const f = report.basic.find((x) => x.key === k); return f && f.value; };
      // 채용사이트 기업정보에서 뽑아 둔 홈페이지 주소를 후보로 함께 넘긴다
      const hints = (report.hiring && report.hiring.hpHints) || [];
      // 늦은 자료로 리포트를 다시 그려도 홈페이지 검색은 한 번만 — 진행 중인 검색을 이어받는다
      if (!report._hpP) {
        Object.defineProperty(report, '_hpP', { configurable: true, value: findHomepage(report.meta.vendor_name,
          { rep: getV('대표자'), addr: getV('본점주소'), bzno: getV('사업자등록번호'), factoryHomepage: report.meta.factory_homepage,
            addrs: reportAddrs(report), tels: ownHireContacts(report.hiring && report.hiring.contacts, report.meta.vendor_name, [report.meta.factory_homepage]).tels.map((t) => t.v) },
          hints) });
      }
      report._hpP
        .then((hp) => { const u = hpPickOf(report), was = report._homepage && report._homepage.proposed; report._homepage = u ? hpWithPick(hp, u) : hp || null; if (u && was && was.url === u && was.contact) report._homepage.proposed.contact = was.contact; hpPickContact(report); if (hpBox.isConnected) renderHomepageInto(hpBox, report._homepage); refreshContact(report); if (currentReport === report) saveLastReport(report); })
        .catch(() => { const u = hpPickOf(report); report._homepage = u ? hpWithPick(null, u) : null; hpPickContact(report); if (hpBox.isConnected) renderHomepageInto(hpBox, null); refreshContact(report); if (currentReport === report) saveLastReport(report); });
    }
    // 🔬 홈페이지 심층분석 — 버튼 실행(비용/시간 소요). 결과 캐시.
    const sdBox = el('div', 'sdbox');
    blocks.appendChild(sdBox);
    // 저장본에 '조사 중'이 남은 채 다시 열렸으면 처음부터 다시 돌린다
    if (report._siteDeep && report._siteDeep.loading && !report._siteDeep._live) delete report._siteDeep;
    if (report._siteDeep && report._siteDeep.loading) paintDeep(report._siteDeep);
    else if (report._siteDeep && (report._siteDeep.data || report._siteDeep.err)) {
      // 읽는 도중 저장된 리포트를 다시 열면 '읽는 중'이 멈춘 채 남는다 — 다시 누를 수 있게 푼다
      if (report._siteDeep.ocrBusy && !report._siteDeep._ocrLive) report._siteDeep.ocrBusy = null;
      paintDeep(report._siteDeep);
    } else {
      sdBox.innerHTML = '<h4>홈페이지 심층분석 <span>사이트 유형(정적·JS·이미지) 무관 키워드 추출 · API키 불필요</span></h4>';
      const btn = el('button', 'sd-run', '심층분석 실행');
      btn.addEventListener('click', () => runDeep());
      sdBox.appendChild(btn);
      // 홈페이지를 찾았으면 무료 분석은 바로 돌린다 — 버튼을 눌러야만 설비·인증이 보이던 것을 없앤다(업체당 한 번)
      const autoDeep = () => {
        const hp = report._homepage;
        const okHp = hp && hp.proposed;
        if (!okHp || report._deepAuto || report._siteDeep || currentReport !== report || !getProxy() || !sdBox.isConnected) return;
        Object.defineProperty(report, '_deepAuto', { configurable: true, value: true });
        runDeep(undefined, true);
      };
      if (report._homepage !== undefined) setTimeout(autoDeep, 0);
      else if (report._hpP) report._hpP.then(() => setTimeout(autoDeep, 50)).catch(() => {});
      const man = el('div');
      man.innerHTML = sdManualRow('');
      sdBox.appendChild(man);
      const go = man.querySelector('.sd-go'); const inp = man.querySelector('.sd-url');
      const submit = () => {
        let u = inp.value.trim(); if (!u) { inp.focus(); return; }
        u = hpUrlOf(u); if (!u) return;
        setHomepage(report, u);
      };
      go.addEventListener('click', submit);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    }
  }

  // 예시 리포트의 '직전 버전 대비' — 실데이터는 판정 아래 재조회 비교로 대신한다
  if (!m.live) { const diffBlock = renderDiff(report.diff_from_prev); if (diffBlock) blocks.appendChild(diffBlock); }
  // 근거 링크 모음 — 보고·감사용으로 원문 주소를 한곳에
  const evl = m.live ? evidenceLinks(report) : [];
  if (evl.length) {
    const eb = el('div', 'block evlinks');
    eb.appendChild(el('h3', null, `근거 링크 모음<span class="cnt">${evl.length}건</span>`));
    eb.appendChild(el('ul', 'ev-list', evl.map((l) => `<li><span class="ev-k">${esc(l.kind)}</span><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title || l.url)}</a><small>${esc((() => { try { return new URL(l.url).hostname.replace(/^www\./, ''); } catch { return ''; } })())}</small></li>`).join('')));
    blocks.appendChild(eb);
  }
  root.appendChild(foldSec('more', '채용공고 · 홈페이지 · 근거 링크', '', blocks));

  // 상세는 카테고리 순서로 다시 놓는다 — 확인할 것 → 회사 → 생산 → 웹 활동 → 근거 자료 → 조회 정보
  ['check', 'core', 'prod', 'web', 'more'].forEach((id) => { const d = root.querySelector(`:scope > details.rsec[data-fold="${id}"]`); if (d) root.appendChild(d); });
  ['.srcstat', '.metaline'].forEach((q) => { const x = root.querySelector(`:scope > ${q}`); if (x) root.appendChild(x); });
  // 출처 — 맨 아래 한 줄로 간략히
  if (report.meta && report.meta.live) {
    const at = report.meta.query_at ? new Date(report.meta.query_at) : null;
    root.appendChild(el('div', 'srcfoot', `출처: 공공데이터포털(data.go.kr) 식약처·금융위·국민연금·국세청·산업단지공단 API, 의약품안전나라, 국토부 건축물대장, 네이버·카카오 검색`
      + (at && !isNaN(at) ? ` · 조회 ${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')} ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}` : '')
      + ' · 값이 없는 항목은 「자료 없음」으로 표시'));
  }

  // 리포트 내용을 '사전검증 리포트' 탭으로 감싸고 옆에 '근처 업체' 탭을 붙인다(nearby.js)
  // 보고서 배치(sheet.js) — 구분 | 확인 결과 줄로 다시 놓는다. 못 놓으면 위에서 그린 예전 배치가 그대로 남는다
  let band = null;
  if (typeof sheetLayout === 'function') { try { band = sheetLayout(root, report, actions); } catch (e) { console.error('[배치]', e); } }
  if (typeof mountReportTabs === 'function') mountReportTabs(root, report, actions, areaTab);
  if (band) sheetAfterTabs(root, band, actions);

  // 조회 리포트 저장 — 새로고침/재방문 시 복원용 (새 조회 전까지 유지)
  saveLastReport(report);

  // 인쇄 첫 장 요약(화면에는 숨김)
  // 인쇄 첫 장 요약(화면에는 숨김) — 실제 인쇄는 brief.js가 인쇄 직전에 A안 실사 브리프로 바꿔 넣는다
  if (m.live) { try { root.prepend(printSummary(report)); } catch { /* 요약을 못 만들어도 리포트는 그대로 인쇄된다 */ } }
  if (!opts.noScroll) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  countUpIn(root);
  hookLateReport(report);
}

// 먼저 그린 리포트(finishLive의 _late)가 완성되면 같은 업체를 보고 있을 때만 바꿔 그린다.
// 그 사이 사용자가 한 일(홈페이지 추적·심층분석·면적 수정·직접 입력)은 새 리포트로 옮긴다.
const LIVE_SRC_NAME = { finance: '금융위 재무', rpt: '식약처 보고품목', nps: '국민연금', maker: '식약처 제조업', nedrug: '의약품안전나라 제조소', gmp: '식약처 CGMP',
  factory: '산단공 공장등록', recall: '식약처 회수·판매중지', nts: '국세청 사업자상태', bizWeb: '웹 사업자정보', admin: '식약처 행정처분', court: '법원 회생·파산 공고', naverNews: '뉴스', cgmpNews: 'CGMP 기사', oemTrace: '웹 언급',
  hiring: '채용공고', ntsVal: '국세청 진위확인', insure: '고용·산재보험', air: '대기배출시설' };
// 홈페이지 분석(10초~1분)이 도는 사이에 리포트가 완성본으로 바뀌면, 결과를 지금 화면의 리포트에 붙인다.
// 예전에는 먼저 그린 리포트에만 적혀 '조사 중'에 멈추거나 「심층분석 실행」 버튼만 남았다(비앤씨화장품).
const sdOwner = (report, st) => (currentReport && currentReport !== report && currentReport._siteDeep === st ? currentReport : report);
function sdLive(report, st, step) { const R = sdOwner(report, st); if (R._siteDeep === st && R === currentReport && R._paintDeep) R._paintDeep(st, step); }
function sdDone(report, st) {
  const R = sdOwner(report, st);
  sdLive(R, st);
  if (typeof refreshBrief === 'function') refreshBrief(R);   // 역량 요약의 설비·인증·CAPA
  refreshProductLines(R);    // 홈페이지 제품 분류를 생산 제품군 카드의 '추정' 근거로
  refreshVisitChecklist(R);  // 인증·제형·설비 확인항목을 체크리스트에 반영
  if (typeof sheetSync === 'function') sheetSync(R);
  if (currentReport === R) saveLastReport(R);
}
function hookLateReport(report) {
  if (!report || !report._late || report._lateHooked) return;
  Object.defineProperty(report, '_lateHooked', { value: true });
  report._late.then((fin) => {
    if (!fin || currentReport !== report) return;
    if (report._homepage !== undefined) fin._homepage = report._homepage;
    if (report._hpP) Object.defineProperty(fin, '_hpP', { configurable: true, value: report._hpP });
    if (report._siteDeep) fin._siteDeep = report._siteDeep;
    const M = report.meta || {}, F = fin.meta || {};
    if (M.bldManual) F.bldManual = M.bldManual;
    if (M.bldUser) {
      F.bld = M.bld; F.bldUser = true;
      ['공장 건축면적 (건평)', '실제 공장 소재지 (선정)'].forEach((k) => {
        const o = (report.capacity || []).find((x) => x.key === k);
        const i = (fin.capacity || []).findIndex((x) => x.key === k);
        if (o && i >= 0) fin.capacity[i] = o;
      });
    }
    const y = window.scrollY;
    render(fin, { noScroll: true, stay: true });
    window.scrollTo(0, y);
  });
}

function renderDiff(diff) {
  if (!diff || !diff.length) return null;
  const b = el('div', 'block');
  b.appendChild(el('h3', null, `직전 버전 대비 변경<span class="cnt">${diff.length}건</span>`));
  diff.forEach((d) => {
    const row = el('div', 'field');
    row.appendChild(el('div', 'k', esc(d.key)));
    const cell = el('div');
    cell.style.flex = '1';
    cell.appendChild(el('div', 'v', `${esc(d.before)} <span style="color:var(--faint)">→</span> <b>${esc(d.after)}</b>`));
    row.appendChild(cell);
    b.appendChild(row);
  });
  return b;
}

// ── 최근 검색 (검색창 아래 최대 3개) ──
const RECENT_KEY = 'vs_recent';
const getRecent = () => { try { return JSON.parse(_ls(RECENT_KEY) || '[]'); } catch { return []; } };
function pushRecent(q) {
  q = (q || '').trim();
  if (!q) return;
  const list = getRecent().filter((x) => x !== q);
  list.unshift(q);
  _sls(RECENT_KEY, JSON.stringify(list.slice(0, 3)));
}

// ── 마지막 조회 리포트 유지 (새로고침·탭 복귀·재방문 시 복원, 새 조회 전까지 표시) ──
const LAST_KEY = 'vs_last_report';
function saveLastReport(report) {
  try { if (report && report.meta) { const j = JSON.stringify(report); _sls(LAST_KEY, j); hsSave(report, j); } } catch { /* 용량초과 등 무시 */ }
}
function loadLastReport() {
  try {
    const s = _ls(LAST_KEY);
    if (!s) return null;
    const r = JSON.parse(s);
    // DART 연동을 제거하기 전에 저장된 리포트에는 dart 항목이 남아 있다.
    // 그대로 두면 출처 목록에 조회하지도 않는 소스가 유령처럼 표시되므로 걷어낸다.
    if (r && r.meta && Array.isArray(r.meta.src_status)) {
      r.meta.src_status = r.meta.src_status.filter((x) => x && x.key !== 'dart');
    }
    if (r) delete r.dart;
    return r;
  } catch { return null; }
}
// ── 조회 이력 ── 조회가 끝난 리포트를 최근 10곳까지 이 브라우저에 둔다. 대시보드를 보고 와도, 다른 업체를
// 조회한 뒤에도 다시 조회하지 않고 바로 연다. 사용자가 골라 담는 「저장업체」와는 다른 저장소다.
const HS = { DB: 'vs_hist', ST: 'reports', MAX: 10 };
let _hsDbP = null, _hsList = [], _hsQ = '', _hsT = 0, _hsWait = null;
function hsReq(mode, fn) {
  if (!_hsDbP) {
    _hsDbP = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('IndexedDB 없음')); return; }
      const r = indexedDB.open(HS.DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(HS.ST, { keyPath: 'key' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    _hsDbP.catch(() => { _hsDbP = null; });
  }
  return _hsDbP.then((db) => new Promise((res, rej) => { const tx = db.transaction(HS.ST, mode), q = fn(tx.objectStore(HS.ST)); tx.oncomplete = () => res(q ? q.result : undefined); tx.onerror = tx.onabort = () => rej(tx.error); }));
}
const hsMeta = ({ key, name, at, seen, q }) => ({ key, name, at, seen, q });
const hsLoad = () => hsReq('readonly', (st) => st.getAll()).then((a) => {
  const w = _hsWait; _hsList = (a || []).map(hsMeta).sort((x, y) => y.seen - x.seen);
  if (w) { const o = _hsList.find((x) => x.key === w.key); if (o && !w.q) w.q = o.q; _hsList = [hsMeta(w), ..._hsList.filter((x) => x.key !== w.key)]; }   // 읽는 사이에 복원된 리포트
  renderRecent();
}).catch(() => {});
// 늦게 오는 자료(홈페이지 분석 등)로 자주 불리므로 잠깐 모았다가 한 번만 쓴다. 업체가 바뀌면 앞의 것을 먼저 쓴다
function hsSave(report, json) {
  const M = report.meta || {}; if (!M.live || !M.vendor_name) return;
  const key = svKey(M.vendor_name), was = _hsList.find((x) => x.key === key), at = M.query_at || '';
  if (was && String(was.at) > String(at)) return;                 // 저장업체에서 연 옛 결과가 새 결과를 덮지 않게
  const rec = { key, name: M.vendor_name, at, seen: was && _hsWait && _hsWait.key === key ? was.seen : Date.now(), q: _hsQ || (was && was.q) || '', json };
  if (_hsWait && _hsWait.key !== key) hsFlush();
  _hsWait = rec; _hsList = [hsMeta(rec), ..._hsList.filter((x) => x.key !== key)]; renderRecent();
  clearTimeout(_hsT); _hsT = setTimeout(hsFlush, 700);
}
function hsFlush() {
  clearTimeout(_hsT); const rec = _hsWait; _hsWait = null; if (!rec) return;
  const old = _hsList.slice(HS.MAX); _hsList = _hsList.slice(0, HS.MAX);
  hsReq('readwrite', (st) => { old.forEach((x) => st.delete(x.key)); return st.put(rec); }).catch(() => {});
}
// 이력에서 열기 — 방금 보던 리포트는 화면에 그대로 있으니 다시 그리지 않고 펼친다
async function hsOpen(key) {
  const cur = currentReport && currentReport.meta && svKey(currentReport.meta.vendor_name) === key;
  if (cur && showReport()) return;
  const wait = _hsWait && _hsWait.key === key ? _hsWait : null, rec = wait || await hsReq('readonly', (st) => st.get(key)).catch(() => null);
  let r = null; try { r = rec && JSON.parse(rec.json); } catch { /* 아래에서 다시 조회 */ }
  if (!r) { const x = _hsList.find((y) => y.key === key); if (x) { $('#q').value = x.name; lookup(x.name); } return; }
  $('#q').value = rec.name; const bz = $('#bno'); if (bz) bz.value = '';
  _hsQ = rec.q || ''; render(r, { histAt: rec.at });
}
let _repY = 0;
function showReport() {
  const root = $('#report'); if (!root || !currentReport) return false;
  if (!root.querySelector('.rtabs')) { render(currentReport, { noScroll: true }); return true; }   // 그 자리에 저장업체 목록이 열려 있었다
  if (root.classList.contains('hidden')) { root.classList.remove('hidden'); navMark('rep'); $('#q').value = currentReport.meta.vendor_name || ''; window.scrollTo(0, _repY); renderRecent(); }
  else root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}
// 브라우저 뒤로 가기 — 대시보드와 리포트를 오간다
const navNow = () => (history.state && history.state.vs) || '';
function navMark(v, first) { try { if (first) history.replaceState({ vs: v }, ''); else if (navNow() !== v) history.pushState({ vs: v }, ''); } catch { /* 이동 기록을 못 써도 화면은 바뀐다 */ } }
const hsWhen = (at) => { const d = new Date(at); if (isNaN(d)) return ''; const p = (n) => String(n).padStart(2, '0'); return d.toDateString() === new Date().toDateString() ? `${p(d.getHours())}:${p(d.getMinutes())}` : `${d.getMonth() + 1}.${d.getDate()}`; };
function renderRecent() {
  const box = $('#recent');
  if (!box) return;
  const H = _hsList.slice(0, HS.MAX), has = new Set(H.flatMap((x) => [x.key, svKey(x.q || '')])), list = getRecent().filter((q) => !has.has(svKey(q)));
  if (!list.length && !H.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const ck = currentReport && currentReport.meta ? svKey(currentReport.meta.vendor_name) : '';
  box.classList.remove('hidden');
  box.innerHTML = (H.length ? '<span class="rc-lbl">조회한 업체</span>' + H.map((x) => `<button type="button" class="rc-chip${x.key === ck ? ' cur' : ''}" data-h="${esc(x.key)}" title="다시 조회하지 않고 그때 결과를 엽니다">${esc(x.name)}<small>${esc(hsWhen(x.at))}</small></button>`).join('')
      + '<button type="button" class="rc-clr" data-hs-clear>이력 지우기</button>' : '')
    + (list.length ? '<span class="rc-lbl">최근 검색</span>' + list.map((q) => `<button type="button" class="rc-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('') : '');
}
async function hsClear() {
  hsFlush();
  const all = await hsReq('readonly', (st) => st.getAll()).catch(() => []), rq = _ls(RECENT_KEY);
  await hsReq('readwrite', (st) => st.clear()).catch(() => {}); _hsList = []; _sls(RECENT_KEY, ''); renderRecent();
  svToast('조회 이력을 지웠습니다', async () => { await hsReq('readwrite', (st) => { all.forEach((x) => st.put(x)); }); _sls(RECENT_KEY, rq); return hsLoad(); });
}
function mountHistory() {
  const box = $('#recent');
  if (box) box.addEventListener('click', (e) => {
    const h = e.target.closest('[data-h]'); if (h) { hsOpen(h.dataset.h); return; }
    if (e.target.closest('[data-hs-clear]')) { hsClear(); return; }
    const c = e.target.closest('[data-q]'); if (c) { $('#q').value = c.dataset.q; lookup(c.dataset.q); }
  });
  window.addEventListener('popstate', () => { if (navNow() === 'rep') { const n = $('#report'); if (n && n.firstChild && n.classList.contains('hidden')) { n.classList.remove('hidden'); window.scrollTo(0, _repY); } } else if (navNow() === 'home') goHome(null, true); });
  window.addEventListener('pagehide', hsFlush);
  hsLoad();
}

// ── 옛 코드로 도는지 확인 ──
// 캐시 사슬: 브라우저에 index.html이 남아 있으면 그 안의 옛 주소(app.js?v=118)를 다시 요청하고,
// 그 주소는 7일 캐시라 옛 파일이 그대로 나온다. 또 탭을 열어 둔 채 배포가 나가면 새로고침 전까지
// 옛 코드가 계속 돈다 — 실제로 v156 배포 뒤에 v154 코드로 만든 리포트가 올라왔다(없앤 산단공
// 면적 호출 오류가 그대로 찍혀 있었다). 그래서 페이지를 열 때만이 아니라 탭에 돌아올 때와
// 실데이터 조회 직전에도 확인한다. index.html만 캐시 없이 받아 배포 번호와 대조한다.
let _staleCheckedAt = 0;
async function liveBuild() {
  try {
    const r = await Promise.race([
      fetch(`index.html?_=${Date.now()}`, { cache: 'no-store' }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2500)),   // 느리면 기다리지 않는다
    ]);
    if (!r.ok) return null;
    const live = Number((((await r.text()).match(/app\.js\?v=(\d+)/)) || [])[1]);
    return isFinite(live) ? live : null;
  } catch { return null; }   // file:// · 오프라인 — 확인할 방법이 없으니 조용히 넘어간다
}
const freshUrl = (extra = '') => `${location.pathname}?r=${Date.now()}${extra}`;
async function showStaleBar() {
  const live = await liveBuild();
  if (!live || live <= BUILD || document.querySelector('.stalebar')) return;
  const bar = el('div', 'stalebar',
    `<b>옛 버전으로 실행 중입니다</b> 화면은 v${BUILD}, 배포된 최신은 v${live}입니다. `
    + `이대로 조회하면 옛 코드의 결과가 나옵니다.`
    + `<button type="button" id="stReload">최신으로 새로고침</button>`);
  document.body.appendChild(bar);
  // 주소에 값을 붙여 index.html을 새로 받게 하면, 그 안의 새 ?v= 주소는 캐시에 없어 스크립트도 새로 받는다
  bar.querySelector('#stReload').addEventListener('click', () => location.replace(freshUrl()));
}
// 실데이터 조회 직전 — 옛 코드면 입력값을 들고 새로고침한 뒤 이어서 조회한다(1분에 한 번만 확인)
async function reloadIfStale(q, bno) {
  if (Date.now() - _staleCheckedAt < 60000) return false;
  _staleCheckedAt = Date.now();
  const live = await liveBuild();
  if (!live || live <= BUILD) return false;
  // 배포 직후 CDN이 아직 옛 파일을 주면 새로고침해도 또 옛 코드다 — 1분 안에 두 번은 하지 않는다
  let last = 0; try { last = Number(sessionStorage.getItem('vs_stale_reload') || 0); } catch {}
  if (Date.now() - last < 60000) { showStaleBar(); return false; }
  try { sessionStorage.setItem('vs_stale_reload', String(Date.now())); } catch {}
  location.replace(freshUrl(`&q=${encodeURIComponent(q || '')}&bno=${encodeURIComponent(bno || '')}`));
  return true;
}

// ── 기다리는 동안 볼 업계 소식 ──
// 실시간 조회는 수십 초가 걸린다. 빈 '조회 중…' 한 줄 대신 화장품 제조업 최신 기사를 넘겨 보게 한다.
// 네이버 뉴스(프록시)에서 업계 키워드로 모아 3시간 보관하고, 페이지를 열 때 미리 받아 둔다.
// 기사는 새 탭에서 열려 조회가 끊기지 않는다.
const TREND_KEY = 'vs_trend_v1', TREND_TTL = 3 * 3600e3;
const TREND_QS = ['화장품 ODM', '화장품 제조', 'K뷰티 수출', '화장품 트렌드', '화장품 원료'];
const TREND_TOPICS = [['수출', /수출|해외|미국|중국|일본|유럽|아마존|글로벌/], ['ODM·OEM', /ODM|OEM|위탁|제조사|코스맥스|한국콜마|코스메카/i],
  ['규제·인증', /식약처|규제|인증|CGMP|MoCRA|NMPA|법|허가|금지/i], ['원료·기술', /원료|소재|성분|특허|기술|연구/],
  ['실적·투자', /실적|매출|영업이익|투자|상장|인수|증설|공장/], ['트렌드', /트렌드|유행|인기|소비자|MZ|신제품|출시/]];
let _trendP = null;
const trendDecode = (s) => { const t = document.createElement('textarea'); t.innerHTML = String(s || '').replace(/<\/?b>/g, ''); return t.value; };
function trendNews() {
  try { const c = JSON.parse(localStorage.getItem(TREND_KEY) || 'null'); if (c && Date.now() - c.at < TREND_TTL && c.items.length) return Promise.resolve(c.items); } catch { /* 없음 */ }
  if (_trendP) return _trendP;
  _trendP = (async () => {
    const got = await mapLimit(TREND_QS, 3, async (q) => { try { return await proxyOnlyGet('naverNews', { query: q, display: '20', sort: 'date' }); } catch { return null; } });
    const seen = new Set(), items = [];
    got.forEach((d) => ((d && d.items) || []).forEach((it) => {
      const title = trendDecode(it.title), desc = trendDecode(it.description);
      if (!/화장품|뷰티|코스메틱|K-?뷰티/i.test(title + desc)) return;
      const k = title.replace(/[^가-힣A-Za-z0-9]/g, '').slice(0, 24);
      if (!k || seen.has(k)) return; seen.add(k);
      const link = it.originallink || it.link || '';
      let host = ''; try { host = new URL(link).hostname.replace(/^(www|m|news)\./, ''); } catch { /* 무시 */ }
      const topic = (TREND_TOPICS.find(([, re]) => re.test(title)) || TREND_TOPICS.find(([, re]) => re.test(desc)) || ['업계'])[0];
      items.push({ title, desc: desc.slice(0, 150), link, host, at: Date.parse(it.pubDate) || 0, topic });
    }));
    items.sort((a, b) => b.at - a.at);
    const out = items.slice(0, 15);
    if (out.length) { try { localStorage.setItem(TREND_KEY, JSON.stringify({ at: Date.now(), items: out })); } catch { /* 저장 못 해도 표시 */ } }
    _trendP = null;
    return out;
  })();
  return _trendP;
}
const trendWhen = (t) => {
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return `${Math.max(1, m)}분 전`;
  if (m < 24 * 60) return `${Math.round(m / 60)}시간 전`;
  const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};
// 로딩 화면 — 진행 문구 + 업계 소식 자리
function loadingHtml(msg) {
  return `<div class="empty loadmsg"><span class="ld-spin" aria-hidden="true"></span>${msg}</div>`
    + `<div class="ld-prog" data-ld-prog>${liveProgHtml()}</div>`
    + (getProxy() ? '<div class="trend" data-trend aria-live="off"><div class="tr-h">기다리는 동안 — 화장품 제조업 최신 소식</div><div class="tr-wait">소식을 불러오는 중…</div></div>' : '');
}
function mountTrend(root) {
  const box = root && root.querySelector('[data-trend]');
  if (!box) return;
  trendNews().then((items) => {
    if (!box.isConnected) return;
    if (!items.length) { box.remove(); return; }
    let i = 0, paused = false;
    const feat = items.slice(0, 6), rest = items.slice(6, 12);
    const paint = () => {
      const a = feat[i];
      box.innerHTML = '<div class="tr-h">기다리는 동안 — 화장품 제조업 최신 소식 <small>기사는 새 탭에서 열려요 · 조회는 계속됩니다</small></div>'
        + `<a class="tr-card" href="${esc(a.link)}" target="_blank" rel="noopener"><span class="tr-topic">${esc(a.topic)}</span>`
        + `<b class="tr-title">${esc(a.title)}</b><span class="tr-desc">${esc(a.desc)}</span>`
        + `<span class="tr-meta">${esc([a.host, trendWhen(a.at)].filter(Boolean).join(' · '))} · 원문 읽기 ↗</span></a>`
        + `<div class="tr-nav"><button type="button" class="tr-btn" data-tr="-1" aria-label="이전 기사">‹</button>`
        + feat.map((_, k) => `<button type="button" class="tr-dot${k === i ? ' on' : ''}" data-tr-go="${k}" aria-label="${k + 1}번째 기사"></button>`).join('')
        + `<button type="button" class="tr-btn" data-tr="1" aria-label="다음 기사">›</button></div>`
        + (rest.length ? '<ul class="tr-list">' + rest.map((r) => `<li><span class="tr-topic sm">${esc(r.topic)}</span>`
          + `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.title)}</a><small>${esc(trendWhen(r.at))}</small></li>`).join('') + '</ul>' : '');
    };
    paint();
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tr]'); if (b) { i = (i + Number(b.dataset.tr) + feat.length) % feat.length; paint(); return; }
      const g = e.target.closest('[data-tr-go]'); if (g) { i = Number(g.dataset.trGo); paint(); }
    });
    box.addEventListener('pointerenter', () => { paused = true; });
    box.addEventListener('pointerleave', () => { paused = false; });
    box.addEventListener('focusin', () => { paused = true; });
    box.addEventListener('focusout', () => { paused = false; });
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setInterval(() => {
      if (!box.isConnected) { clearInterval(t); return; }
      if (paused || reduce || document.hidden) return;
      i = (i + 1) % feat.length; paint();
    }, 7000);
  }).catch(() => { if (box.isConnected) box.remove(); });
}

// ── 관련기사 탭 ── 로딩 화면에 넘겨 보이던 업계 소식을 전체 목록으로 다시 본다(같은 자료·3시간 보관).
// 주제로 거를 수 있고, 다시 받기를 누르면 보관분을 버리고 새로 조회한다.
function mountTrendPane(pane) {
  if (!pane) return;
  const st = { topic: null, busy: false, open: null };
  const paint = (items, err) => {
    if (!pane.isConnected) return;
    if (err) { pane.innerHTML = `<div class="trp"><div class="gr-empty">최신 소식을 불러오지 못했습니다 — ${esc(err)}</div></div>`; return; }
    if (!items) { pane.innerHTML = '<div class="trp"><div class="gr-empty">소식을 불러오는 중…</div></div>'; return; }
    if (!items.length) { pane.innerHTML = '<div class="trp"><div class="gr-empty">최근 화장품 제조업 기사를 찾지 못했습니다.</div></div>'; return; }
    const cnt = {};
    items.forEach((x) => { cnt[x.topic] = (cnt[x.topic] || 0) + 1; });
    if (st.topic && !cnt[st.topic]) st.topic = null;
    const rows = st.topic ? items.filter((x) => x.topic === st.topic) : items;
    pane.innerHTML = '<div class="trp">'
      + `<div class="trp-h"><b>화장품 제조업 최신 소식</b><small>네이버 뉴스 · ODM·제조·K뷰티 수출·트렌드·원료 검색 · 기사 ${items.length}건</small>`
      + `<button type="button" class="nb-btn sm" data-trp-reload${st.busy ? ' disabled' : ''}>${st.busy ? '불러오는 중…' : '다시 받기'}</button></div>`
      + `<div class="mk-chips"><button type="button" class="mk-chip${st.topic ? '' : ' on'}" data-trp-topic="">전체 ${items.length}</button>`
      + Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<button type="button" class="mk-chip${st.topic === k ? ' on' : ''}" data-trp-topic="${esc(k)}">${esc(k)} ${v}</button>`).join('')
      + '</div><ul class="trp-list">'
      // 제목만 보이고, 누르면 그 자리에서 펼쳐진다(요약 + 원문 읽기). 원문을 읽으면 아래 기사들이 밀려난다.
      + rows.map((a) => {
        const open = st.open === a.link;
        return `<li class="${open ? 'on' : ''}">`
          + `<button type="button" class="trp-t" data-trp-open="${esc(a.link)}" aria-expanded="${open}">`
          + `<span class="tr-topic sm">${esc(a.topic)}</span><b>${esc(a.title)}</b>`
          + `<span class="trp-m">${esc([a.host, trendWhen(a.at)].filter(Boolean).join(' · '))}</span><span class="trp-c" aria-hidden="true"></span></button>`
          + (open ? '<div class="trp-body">'
            + (a.desc ? `<p class="trp-d">${esc(a.desc)}</p>` : '')
            + `<div class="trp-acts"><a class="nb-btn sm dark" href="${esc(a.link)}" target="_blank" rel="noopener">원문 보기 ↗</a></div>`
            + '</div>' : '')
          + '</li>';
      }).join('')
      + '</ul><p class="gr-foot">업체별 기사가 아니라 <b>업종 전체</b> 소식입니다. 이 업체 관련 기사는 「사전검증 리포트」 탭의 「최근 활동 · 웹 자료」에서 봅니다. '
      + '받아 둔 소식은 3시간 동안 다시 쓰고, 「다시 받기」를 누르면 새로 조회합니다.</p></div>';
  };
  const load = (fresh) => {
    if (fresh) { try { localStorage.removeItem(TREND_KEY); } catch { /* 지우지 못해도 조회는 된다 */ } }
    st.busy = !!fresh;
    trendNews().then((items) => { st.busy = false; paint(items); }).catch((e) => { st.busy = false; paint(null, e.message); });
  };
  const repaint = () => trendNews().then(paint).catch(() => {});
  pane.addEventListener('click', (e) => {
    const t = e.target.closest('[data-trp-topic]');
    if (t) { st.topic = t.dataset.trpTopic || null; repaint(); return; }
    if (e.target.closest('[data-trp-reload]') && !st.busy) { st.open = null; paint(null); load(true); return; }
    const o = e.target.closest('[data-trp-open]');
    if (o) { const u = o.dataset.trpOpen; st.open = st.open === u ? null : u; repaint(); return; }
  });
  paint(null);
  load(false);
}
window.mountTrendPane = mountTrendPane;

function lookup(name, bno) {
  const nm = (name || '').trim();
  const bz = (bno || '').replace(/\D/g, '');                 // 사업자번호 10자리(선택)
  const bzDisp = bz.length === 10 ? bz.replace(/(\d{3})(\d{2})(\d{5})/, '$1-$2-$3') : '';
  const key = nm || bzDisp;                                  // 표시·최근검색용 라벨
  if (!key) return;
  pushRecent(key); _hsQ = key; renderRecent(); navMark('rep');
  const db = window.VENDOR_SAMPLES || {};
  // 샘플/정적 데이터는 업체명 기준으로만 매칭(사업자번호만 있으면 실시간 조회로)
  let report = nm ? db[nm] : null;
  if (!report && nm) {
    // 부분 일치 시도
    const hit = Object.keys(db).find((k) => k.includes(nm) || nm.includes(k));
    report = hit ? db[hit] : null;
  }
  // 식약처 실데이터(빌드타임): Actions가 시크릿으로 구운 정적 JSON에 있으면 실데이터 렌더
  if (!report && nm) {
    const hit = staticHit(nm);
    if (hit) {
      const root = $('#report');
      root.classList.remove('hidden');
      root.innerHTML = `<div class="empty">식약처 실데이터 불러오는 중… 「${esc(hit.name)}」</div>`;
      fetch(`data/mfds/${hit.id}.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((rep) => render(rep))
        .catch((e) => { root.innerHTML = `<div class="empty">불러오기 실패: ${esc(e.message)}</div>`; });
      return;
    }
  }

  // (선택) 실시간 모드: 기준정보 → (동명업체 선택) → 나머지 카테고리 (키 직접 또는 프록시)
  if (isConnected() && !report) {
    const root = $('#report');
    root.classList.remove('hidden');
    liveProgReset();
    root.innerHTML = loadingHtml(`금융위·식약처 실시간 조회 중… 「${esc(key)}${nm && bz ? ` · 사업자 ${bzDisp}` : ''}」`);
    mountTrend(root);
    // 업체명 + 사업자번호 병기 → liveLookup이 사업자번호 일치 법인만 선별(교집합)
    const liveQuery = [nm, bz].filter(Boolean).join(' ');
    // 옛 코드 확인과 조회를 동시에 시작한다 — 옛 코드면 어차피 새로고침되고, 아니면 기다린 만큼 손해다
    const liveP = liveLookup(liveQuery);
    liveP.catch(() => {});
    reloadIfStale(nm, bz).then((stale) => stale ? new Promise(() => {}) : liveP)
      .then((res) => { if (res.candidates) renderCandidates(res.name, res.candidates, res.source, res.similar); else render(res.report); })
      .catch((e) => {
        root.innerHTML =
          `<div class="empty">실데이터 조회 실패: ${esc(e.message)}<br>` +
          `<span style="font-size:12.5px">프록시 주소·키·API 승인을 확인하세요. 데모 데이터로 대체하려면 아래를 누르세요.</span><br><br>` +
          `<button class="act" id="fallbackBtn">데모 리포트 보기</button></div>`;
        const fb = $('#fallbackBtn');
        if (fb) fb.addEventListener('click', () => render(window.generateReport(nm || key)));
      });
    return;
  }
  // 범용성: 미등록 업체명은 이름 기반으로 데모 리포트 자동 생성
  if (!report && window.generateReport) report = window.generateReport(nm || key);
  if (!report) {
    const root = $('#report');
    root.classList.remove('hidden');
    root.innerHTML = `<div class="empty">업체명을 입력하세요.</div>`;
    return;
  }
  render(report);
}

// 고정 머리줄 높이 → 리포트 탭 줄이 그 바로 아래에 붙도록(--topbar-h). 탭 줄이 붙으면 그림자를 준다.
const RN_H = 36;   // 스크롤할 때 탭 줄 위에 붙는 업체명 줄 높이(styles.css의 --rn-h와 같은 값)
function trackStickyBars() {
  const tb = document.querySelector('.topbar');
  const setH = () => document.documentElement.style.setProperty('--topbar-h', `${tb ? tb.offsetHeight : 0}px`);
  setH();
  if (tb && window.ResizeObserver) new ResizeObserver(setH).observe(tb);
  const onScroll = () => {
    const bar = document.querySelector('#report .rtabs');
    if (!bar) return;
    const topH = (tb ? tb.offsetHeight : 0) + RN_H, rn = document.querySelector('.rname');
    const on = bar.getBoundingClientRect().top <= topH + 0.5 && window.scrollY > 0;
    bar.classList.toggle('stuck', on); if (rn) rn.classList.toggle('on', on);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// 첫 화면(대시보드)으로 — 리포트는 지우지 않고 감춘다(최근 검색에서 다시 열 수 있다)
// ═══ 저장 업체 ═══
// 리포트(조회 결과 통째)나 대시보드 「제조업 등록 현황」의 업체를 저장해 두고, 상단 「저장업체」에서
// 목록과 당시 조회 결과를 다시 본다. 리포트는 수백 KB라 localStorage(약 5MB) 대신 IndexedDB에 둔다.
// 이 브라우저에만 저장된다 — 다른 기기·다른 사람과는 공유되지 않는다.
const SV = { DB: 'vs_saved', ST: 'firms' };
let _svDbP = null;
const svKeys = new Set();                         // 버튼 상태를 바로 그리기 위한 저장 키 목록(메모리)
const svKey = (name) => stripCorp(name).replace(/\s/g, '').toLowerCase();
function svDb() {
  if (!_svDbP) {
    _svDbP = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('이 브라우저는 저장소(IndexedDB)를 쓸 수 없습니다')); return; }
      const r = indexedDB.open(SV.DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(SV.ST)) r.result.createObjectStore(SV.ST, { keyPath: 'key' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error || new Error('저장소를 열지 못했습니다'));
    });
    _svDbP.catch(() => { _svDbP = null; });
  }
  return _svDbP;
}
async function svReq(mode, fn) {
  const db = await svDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(SV.ST, mode);
    const q = fn(tx.objectStore(SV.ST));
    tx.oncomplete = () => res(q ? q.result : undefined);
    tx.onerror = () => rej(tx.error || new Error('저장 실패'));
    tx.onabort = () => rej(tx.error || new Error('저장 취소됨(저장 공간 부족일 수 있음)'));
  });
}
const svAll = () => svReq('readonly', (st) => st.getAll()).then((a) => (a || []).sort((x, y) => String(y.savedAt).localeCompare(String(x.savedAt))));
const svGet = (key) => svReq('readonly', (st) => st.get(key));
async function svPut(rec) { await svReq('readwrite', (st) => st.put(rec)); svKeys.add(rec.key); svChanged(); }
async function svDel(key) { await svReq('readwrite', (st) => st.delete(key)); svKeys.delete(key); svChanged(); }
function svChanged() {
  const b = $('#savedBtn'); if (b) b.innerHTML = `${ic('star')}<span class="sv-lbl">저장업체</span>${svKeys.size ? ` <b>${svKeys.size}</b>` : ''}`;
  document.querySelectorAll('[data-sv-key]').forEach((x) => svPaintBtn(x));
  if (typeof mkState !== 'undefined' && mkState.repaint) mkState.repaint();
  if (typeof growthState !== 'undefined' && growthState.repaint) growthState.repaint();
}
function svPaintBtn(b) {
  const on = svKeys.has(b.dataset.svKey);
  b.classList.toggle('on', on);
  if (b.dataset.svKind === 'report') {
    // 별이 채워지며 돌고(아이콘 변신), 옆에 「목록 보기」가 펼쳐진다(펼쳐지는 버튼)
    const was = b.dataset.svOn === '1';
    b.innerHTML = '<svg class="sv-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>'
      + `<span>${on ? '저장됨' : '저장'}</span>`;
    b.dataset.svOn = on ? '1' : '';
    if (on && !was && b.isConnected && b.dataset.svPainted) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    b.dataset.svPainted = '1';
    const more = b.nextElementSibling && b.nextElementSibling.classList.contains('sv-more') ? b.nextElementSibling : null;
    if (more) { more.classList.toggle('on', on); more.tabIndex = on ? 0 : -1; more.setAttribute('aria-hidden', String(!on)); }
    b.title = on ? '누르면 지금 보고 있는 조회 결과로 저장본을 바꿉니다' : '이 조회 결과를 저장 — 상단 「저장업체」에서 다시 볼 수 있습니다';
  }
}
// 알림 — undo를 주면 5초 동안 「되돌리기」 버튼을 함께 띄운다(확인 창 대신 지우고 되살리기)
function svToast(t, undo) {
  let x = document.getElementById('svToast');
  if (!x) { x = el('div', 'sv-toast'); x.id = 'svToast'; x.setAttribute('role', 'status'); document.body.appendChild(x); }
  x.innerHTML = `<span>${esc(t)}</span>${undo ? '<button type="button" class="sv-undo">되돌리기</button><i class="sv-drain"></i>' : ''}`;
  x.classList.toggle('undo', !!undo);
  x.classList.remove('on'); void x.offsetWidth; x.classList.add('on');
  const close = () => { x.classList.remove('on'); x.classList.remove('undo'); };
  if (undo) x.querySelector('.sv-undo').addEventListener('click', () => { clearTimeout(x._t); close(); Promise.resolve(undo()).catch((e) => svToast(`되돌리지 못했습니다 — ${e.message}`)); });
  clearTimeout(x._t); x._t = setTimeout(close, undo ? 5000 : 2600);
}
const svRegion = (a) => (String(a || '').match(/^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청북|충청남|충북|충남|전라북|전라남|전북|전남|경상북|경상남|경북|경남|제주)[가-힣]*\s*([가-힣]+(?:시|군|구))?/) || [''])[0];
// 리포트 저장(같은 업체면 지금 결과로 바꿔 쓴다)
async function svSaveReport(report) {
  const m = report.meta || {};
  const key = svKey(m.vendor_name);
  const B = report.basic || [];
  const bv = (k) => { const x = B.find((y) => y.key === k); return x && x.value ? String(x.value) : ''; };
  const old = await svGet(key).catch(() => null);
  const now = new Date().toISOString();
  await svPut({ ...(old || {}), key, name: m.vendor_name, savedAt: (old && old.savedAt) || now, updatedAt: now,
    region: svRegion(firstSite(bv('공장/제조소 소재지')) || bv('본점주소')), grade: m.overall_grade || null, queryAt: m.query_at || now,
    report: JSON.parse(JSON.stringify(report)) });
  svToast(old && old.report ? `「${m.vendor_name}」 저장본을 지금 조회 결과로 바꿨습니다` : `「${m.vendor_name}」을(를) 저장했습니다 — 상단 「저장업체」에서 볼 수 있습니다`);
}
// 대시보드(제조업 등록 현황) 업체 저장 — 조회 전이라 허가 정보만. 이미 저장돼 있으면 빼기.
async function svToggleFirm(r, from = '제조업 등록 현황') {
  const key = svKey(r.n);
  if (svKeys.has(key)) {
    const old = await svGet(key).catch(() => null);
    await svDel(key);
    svToast(`「${r.n}」 저장을 해제했습니다${old && old.report ? ' — 저장된 조회 결과도 지웠습니다' : ''}`, old ? () => svPut(old) : null);
    return;
  }
  const now = new Date().toISOString();
  await svPut({ key, name: r.n, savedAt: now, updatedAt: now, region: svRegion(r.ad || r.a) || r.a || '', grade: null, report: null,
    info: { permit: r.p || null, addr: r.ad || r.a || '', gmp: r.gmp ?? null, nps: r.nps ?? null, from, note: r.note || null } });
  svToast(`「${r.n}」을(를) 저장했습니다 — 상단 「저장업체」에서 조회하세요`);
}
// 내보내기 — 저장 업체 전부(조회 결과 포함)를 JSON 파일 하나로
function svExport(list) {
  const d = new Date(), ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const blob = new Blob([JSON.stringify({ app: 'vendor-scout', kind: 'saved-firms', v: 1, exportedAt: d.toISOString(), items: list })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `vendor-scout-saved-${ymd}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  svToast(`${list.length}곳을 파일로 내보냈습니다`);
}
// 가져오기 — 같은 업체는 더 최근에 저장(갱신)한 쪽을 남긴다
async function svImport(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('JSON 파일이 아닙니다'); }
  const items = Array.isArray(j) ? j : (j && Array.isArray(j.items) ? j.items : null);
  if (!items || (j && j.app && j.app !== 'vendor-scout')) throw new Error('vendor-scout 저장업체 파일이 아닙니다');
  const r = { added: 0, updated: 0, skipped: 0, bad: 0 };
  for (const it of items) {
    if (!it || typeof it.name !== 'string' || !it.name.trim()) { r.bad++; continue; }
    const key = svKey(it.name);
    const old = await svGet(key).catch(() => null);
    const t = (x) => Date.parse((x && (x.updatedAt || x.savedAt)) || 0) || 0;
    if (old && t(old) >= t(it)) { r.skipped++; continue; }
    await svPut({ ...it, key });
    if (old) r.updated++; else r.added++;
  }
  return r;
}

// 저장업체 화면 — 리포트 자리에 목록을 그린다(대시보드는 자동으로 숨는다)
async function svOpenList() {
  const root = $('#report');
  root.classList.remove('hidden'); navMark('rep');
  root.innerHTML = '<div class="empty">저장 업체를 불러오는 중…</div>';
  let list;
  try { list = await svAll(); } catch (e) { root.innerHTML = `<div class="empty">저장 업체를 불러오지 못했습니다 — ${esc(e.message)}</div>`; return; }
  const fmt = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const box = el('div', 'svl');
  const paint = () => {
    box.innerHTML = `<div class="svl-head"><h2>저장 업체 <small>${list.length}곳 · 이 브라우저에 저장</small></h2>`
      + '<div class="svl-io"><button type="button" class="nb-btn sm" data-sv-export' + (list.length ? '' : ' disabled') + '>내보내기</button>'
      + '<button type="button" class="nb-btn sm" data-sv-import>가져오기</button><input type="file" accept="application/json,.json" data-sv-file hidden></div>'
      + '<p class="svl-hint">다른 PC·동료와 나누려면 「내보내기」로 받은 파일을 그쪽에서 「가져오기」하세요. 같은 업체는 더 최근에 저장한 쪽을 남깁니다.</p></div>'
      + (list.length ? '<div class="svl-list">' + list.map((r) => {
        const rep = r.report, info = r.info || {};
        const meta = [r.region, rep ? `조회 ${fmt(r.queryAt)}` : (info.permit ? `제조업 허가 ${info.permit}` : ''), !rep && info.note ? info.note : '', `저장 ${fmt(r.savedAt).slice(0, 10)}`].filter(Boolean).join(' · ');
        const badges = (rep && r.grade ? `<span class="vd-badge-mini badge-${esc(r.grade)}">${esc(r.grade)}</span>` : '')
          + (rep ? '<span class="mk-b ok">조회 결과 저장됨</span>' : `<span class="mk-b dim">${esc(info.from || '업체만 저장')} · 조회 전</span>`)
          + (info.gmp === true ? '<span class="mk-b ok">CGMP 적합</span>' : '');
        return `<div class="svl-row"><div class="svl-main"><b class="mk-nm">${esc(r.name)}</b>${badges}<small>${esc(meta)}</small></div>`
          + '<div class="svl-acts">'
          + (rep ? `<button type="button" class="nb-btn sm dark" data-sv-open="${esc(r.key)}">당시 결과 보기</button>` : '')
          + `<button type="button" class="nb-btn sm${rep ? '' : ' dark'}" data-sv-look="${esc(r.name)}">${rep ? '다시 조회' : '사전검증 조회'}</button>`
          + `<button type="button" class="nb-btn sm" data-sv-del="${esc(r.key)}" aria-label="${esc(r.name)} 저장 삭제">삭제</button></div></div>`;
      }).join('') + '</div>'
        : '<div class="gr-empty">저장한 업체가 없습니다. 사전검증 리포트 위쪽의 「저장」이나 대시보드 「제조업 등록 현황」의 「저장」으로 추가하세요.</div>');
  };
  paint();
  box.addEventListener('change', async (e) => {
    const f = e.target.closest('[data-sv-file]');
    if (!f || !f.files || !f.files[0]) return;
    try {
      const r = await svImport(await f.files[0].text());
      list = await svAll(); paint();
      svToast(`가져오기 — 추가 ${r.added} · 갱신 ${r.updated}${r.skipped ? ` · 이미 최신 ${r.skipped}` : ''}${r.bad ? ` · 형식 오류 ${r.bad}` : ''}`);
    } catch (er) { svToast(`가져오지 못했습니다 — ${er.message}`); }
    f.value = '';
  });
  box.addEventListener('click', async (e) => {
    if (e.target.closest('[data-sv-export]')) { svExport(list); return; }
    if (e.target.closest('[data-sv-import]')) { const f = box.querySelector('[data-sv-file]'); if (f) f.click(); return; }
    const o = e.target.closest('[data-sv-open]');
    if (o) { const r = list.find((x) => x.key === o.dataset.svOpen); if (r && r.report) render(r.report, { savedAt: r.queryAt || r.updatedAt }); return; }
    const l = e.target.closest('[data-sv-look]');
    if (l) { const q = $('#q'); if (q) q.value = l.dataset.svLook; const bz = $('#bno'); if (bz) bz.value = ''; lookup(l.dataset.svLook, ''); return; }
    const d = e.target.closest('[data-sv-del]');
    if (d) {
      const i = list.findIndex((x) => x.key === d.dataset.svDel), r = list[i];
      if (!r) return;
      // 확인 창 없이 바로 지우고 5초 동안 되돌리기 — 줄은 접히며 사라진다
      const row = d.closest('.svl-row');
      await svDel(r.key);
      const done = () => { list = list.filter((x) => x.key !== r.key); paint(); };
      if (row && !matchMedia('(prefers-reduced-motion: reduce)').matches) { row.style.height = `${row.offsetHeight}px`; void row.offsetHeight; row.classList.add('gone'); setTimeout(done, 300); } else done();
      svToast(`「${r.name}」을(를) 지웠습니다${r.report ? ' — 저장된 조회 결과 포함' : ''}`, async () => {
        await svPut(r);
        if (!list.some((x) => x.key === r.key)) list.splice(Math.min(i, list.length), 0, r);
        paint();
        const back = box.querySelector(`[data-sv-del="${CSS.escape(r.key)}"]`);
        const br = back && back.closest('.svl-row');
        if (br && br.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) br.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,.7,.2,1)' });
      });
    }
  });
  root.innerHTML = ''; root.appendChild(box);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome(e, back) {
  const root = $('#report');
  if (root && !root.classList.contains('hidden')) { _repY = window.scrollY; root.classList.add('hidden'); }
  if (!back) navMark('home');
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const g = document.getElementById('growth');
  if (g) { g.classList.remove('enter'); void g.offsetWidth; g.classList.add('enter'); }
}

document.addEventListener('DOMContentLoaded', () => {
  trackStickyBars();
  // 로딩 화면용 업계 소식을 미리 받아 둔다(3시간 보관) — 조회를 누른 순간 바로 보이게
  if (getProxy()) setTimeout(() => { trendNews().catch(() => {}); }, 2500);
  const hb = $('#homeBtn');
  if (hb) hb.addEventListener('click', goHome);
  const sb = $('#savedBtn');
  if (sb) sb.addEventListener('click', () => svOpenList());
  svAll().then((l) => { l.forEach((r) => svKeys.add(r.key)); svChanged(); }).catch(() => { if (sb) sb.title = '이 브라우저에서는 저장 기능을 쓸 수 없습니다'; });
  const logo = document.querySelector('.topbar .logo');
  if (logo) { logo.style.cursor = 'pointer'; logo.title = '첫 화면 대시보드로'; logo.addEventListener('click', goHome); }
  loadStaticIndex(); // 식약처 실데이터 인덱스 미리 로드 (있으면)

  // ?proxy= 로 들어오면 저장 (프록시 자동 연결)
  const pParam = new URLSearchParams(location.search).get('proxy');
  if (pParam !== null) { setProxy(pParam.trim()); }

  // 테마 버튼 — 밝게 / 어둡게 / 기기 설정 따름
  document.querySelectorAll('[data-set-theme]').forEach((b) => {
    b.addEventListener('click', () => setTheme(b.getAttribute('data-set-theme')));
  });
  syncThemeUI();

  const proxyBtn = $('#proxyBtn');
  if (proxyBtn) {
    proxyBtn.addEventListener('click', () => {
      const cur = getProxy();
      const next = window.prompt(
        '실데이터 연결 — 프록시 주소 입력:\n' +
        '같은 도메인이면  /api/proxy\n' +
        '다른 도메인이면  https://…/api/proxy\n\n' +
        '※ API 키는 프록시 서버(환경변수)에만 두세요. 여기엔 넣지 않습니다.\n' +
        '비우고 확인하면 데모 모드로 돌아갑니다.',
        cur
      );
      if (next === null) return; // 취소
      setProxy(next.trim());
      setProxyUI();
      const q = $('#q').value.trim();
      const bnoEl2 = $('#bno');
      const bz2 = bnoEl2 ? bnoEl2.value.trim() : '';
      if (q || bz2) lookup(q, bz2);
    });
    setProxyUI();
  }

  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('#q').value.trim();
    const bnoEl = $('#bno');
    const bz = bnoEl ? bnoEl.value.trim() : '';
    if (!q && !bz) { // 빈 검색 = 초기화(저장 리포트 삭제 후 초기 화면)
      _sls(LAST_KEY, '');
      currentReport = null;
      const root = $('#report'); root.classList.add('hidden'); root.innerHTML = '';
      return;
    }
    lookup(q, bz);
  });
  mountHistory(); renderRecent(); // 조회한 업체·최근 검색 칩

  // 실행 중인 스크립트 빌드를 화면에 남긴다 — 배포했는데 브라우저가 옛 캐시를 쓰는 경우를
  // 눈으로 구분하지 못해 원인 추적이 여러 번 헛돌았다. 자기 <script src>에서 버전을 읽는다.
  // 지금까지는 <script src>의 ?v=를 읽어 찍었다. 그런데 그 번호는 '요청한 주소'일 뿐,
  // 돌고 있는 코드가 아니다. 이 파일 안에 박은 상수라야 실제로 실행 중인 코드를 가리킨다.
  const stamp = $('#buildStamp');
  if (stamp) stamp.textContent = `build v${BUILD}`;

  // ── 옛 코드가 도는지 스스로 확인한다 ──
  // 캐시 사슬이 이렇게 이어진다: 브라우저에 index.html이 남아 있으면 그 안의 옛 주소
  // (app.js?v=118)를 다시 요청하고, 그 주소는 7일 캐시라 옛 파일이 그대로 나온다. 배포는
  // 됐는데 화면만 예전인 상태가 되고, 겉으로는 구분이 안 된다 — 실제로 v119를 올린 뒤
  // 4시간 반이 지난 조회에서도 v118 결과가 나왔다. index.html만 캐시 없이 다시 받아
  // 배포된 번호와 대조하면 이 상태를 잡아낼 수 있다.
  showStaleBar();
  // 탭을 오래 열어 두면 그사이 배포가 나간다 — 탭으로 돌아올 때마다 다시 확인
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showStaleBar(); });

  // 조회 직전 새로고침으로 넘어온 경우 — 입력했던 업체를 그대로 이어서 조회한다
  const qp = new URLSearchParams(location.search);
  if (qp.get('q') || qp.get('bno')) {
    const q0 = qp.get('q') || '', b0 = qp.get('bno') || '';
    $('#q').value = q0; const be = $('#bno'); if (be) be.value = b0;
    history.replaceState({ vs: 'home' }, '', location.pathname);
    lookup(q0, b0);
    return;
  }

  // 마지막 조회 리포트 복원 — 새로고침·탭 복귀·재방문 시 그대로 표시(새 업체 조회 시 교체)
  const last = loadLastReport();
  if (last && last.meta && last.meta.vendor_name) {
    $('#q').value = last.meta.vendor_name;
    navMark('rep', true); render(last, { noScroll: true });
  } else navMark('home', true);
});
