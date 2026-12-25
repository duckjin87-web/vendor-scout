// api/proxy.js — Vercel Serverless Function (공공 API 프록시)
//
// Vercel 환경변수(Settings → Environment Variables):
//   DATA_GO_KR_API_KEY   — data.go.kr 인증키 (필수)
//   NAVER_CLIENT_ID       — 네이버 개발자 Client ID (선택, 뉴스)
//   NAVER_CLIENT_SECRET   — 네이버 개발자 Client Secret (선택, 뉴스)

const DATAGO = {
  corp:      'https://apis.data.go.kr/1160100/service/GetCorpBasicInfoService_V2/getCorpOutline_V2',
  finance:   'https://apis.data.go.kr/1160100/service/GetFinaStatInfoService_V2/getSummFinaStat_V2',
  // 같은 서비스의 다른 오퍼레이션 — 요약재무에 없는 연도를 계정과목 단위로 보완
  financeBs: 'https://apis.data.go.kr/1160100/service/GetFinaStatInfoService_V2/getBs_V2',       // 재무상태표
  financeIs: 'https://apis.data.go.kr/1160100/service/GetFinaStatInfoService_V2/getIncoStat_V2', // 손익계산서
  rpt:       'https://apis.data.go.kr/1471000/FtnltCosmRptPrdlstInfoService/getRptPrdlstInq',
  npsSearch: 'https://apis.data.go.kr/B552015/NpsBplcInfoInqireServiceV2/getBassInfoSearchV2',
  npsDetail: 'https://apis.data.go.kr/B552015/NpsBplcInfoInqireServiceV2/getDetailInfoSearchV2',
  maker:     'https://apis.data.go.kr/1471000/CsmtcsMfcrtrInfoService02/getCsmtcsMfcrtrInfoList02',
  gmp:       'https://apis.data.go.kr/1471000/CsmtcsGmpStbltCompInfo/getCsmtcsGmpStbltCompInfo',
  factory:   'https://apis.data.go.kr/B550624/fctryRegistInfo/getFctryPrdctnService_v2', // 산단공 공장등록 생산정보 v2 — cmpnyNm 검색
  // 같은 서비스의 다른 오퍼레이션 — '생산정보'에는 면적이 없다(주요생산품·종업원수까지).
  // 공장등록대장은 기본·용지·시설·생산으로 나뉘어 있고 건축면적은 용지/시설 쪽에 있다.
  // 금융위 재무를 요약+계정과목으로 보완하는 것과 같은 구조다.
  factoryBass:  'https://apis.data.go.kr/B550624/fctryRegistInfo/getFctryBassService_v2',
  factoryLand:  'https://apis.data.go.kr/B550624/fctryRegistInfo/getFctryLandService_v2',
  factoryFclty: 'https://apis.data.go.kr/B550624/fctryRegistInfo/getFctryFcltyService_v2',
  recall:    'https://apis.data.go.kr/1471000/CsmtcsRtrvlSleStpgeInfo/getCsmtcsRtrvlSleStpgeInfo', // 식약처 화장품 회수·판매중지 정보
  // 근로복지공단 고용·산재보험 가입 사업장 — 사업자번호 10자리(v_saeopjaDrno), 보험구분(opaBoheomFg 1=산재·2=고용). XML 응답.
  insure:    'https://apis.data.go.kr/B490001/gySjbPstateInfoService/getGySjBoheomBsshItem',
  // 행정안전부 대기오염물질 배출시설 설치 신고 — cond[필드::EQ|LIKE] 필터, returnType=json
  air:       'https://apis.data.go.kr/1741000/air_pollution_facility_installation/info',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const JSON_HDR = { ...CORS, 'Content-Type': 'application/json; charset=utf-8' };

const jsonRes = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: JSON_HDR });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 상류가 5xx인데 HTML 점검/오류페이지를 주면 지저분한 원문 대신 사람이 읽을 문구로 정규화
function cleanUpstreamDetail(body, status) {
  const b = String(body || '');
  if (/<!DOCTYPE|<html/i.test(b)) {
    if (status === 503) return '상대(공공데이터) 서버 점검·과부하(503) — 일시적 오류. 잠시 후 자동 정상화됩니다';
    if (status === 502 || status === 504) return `상대 서버 응답 지연(${status}) — 일시적`;
    return `상대 서버 오류(HTTP ${status})`;
  }
  return b.slice(0, 250);
}

// 상류 호출 공통 — 타임아웃·네트워크오류·비정상응답을 항상 CORS JSON으로 정규화(플랫폼 500 크래시 방지).
// 느린 공공 API에는 넉넉한 타임아웃(첫 시도 우선), 빠르게 실패하는 5xx·네트워크오류만 재시도.
// 타임아웃(느린 응답)은 재시도해도 예산만 소모하므로 재시도하지 않는다.
async function relay(target, label, init) {
  const TRANSIENT = new Set([502, 503, 504, 429]);
  const ATTEMPTS = 3, PER_MS = 19000; // 시도당 최대 19초 — data.go 느린 응답(GMP 500건 등) 수용
  const DEADLINE = Date.now() + 23000; // Edge 실행한도(≈25초) 안에서 총예산 23초
  let lastStatus = 0, lastBody = '', lastErr = '';
  for (let i = 0; i < ATTEMPTS; i++) {
    const remaining = DEADLINE - Date.now();
    if (remaining < 2000) break; // 남은 예산 부족 → 중단
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(PER_MS, remaining));
    let upstream;
    try {
      upstream = await fetch(target, { ...init, signal: ctrl.signal });
    } catch (e) {
      clearTimeout(timer);
      const aborted = e && e.name === 'AbortError';
      lastStatus = aborted ? 504 : 0;
      lastErr = aborted ? '타임아웃(응답 지연)' : String(e && e.message || e);
      // 네트워크 오류(즉시 실패)만 재시도. 타임아웃은 예산 크게 소모하므로 즉시 반환.
      if (!aborted && Date.now() + 1500 < DEADLINE) { await sleep(500); continue; }
      return jsonRes({ error: `${label} 상류 호출 실패`, detail: lastErr }, aborted ? 504 : 502);
    }
    clearTimeout(timer);
    const body = await upstream.text().catch(() => '');
    if (upstream.ok) return new Response(body, { status: 200, headers: JSON_HDR });
    lastStatus = upstream.status; lastBody = body;
    // 빠르게 실패하는 일시적 5xx·429만 백오프 후 재시도(점검/과부하 blip), 그 외(4xx 등)는 즉시 반환
    if (TRANSIENT.has(upstream.status) && Date.now() + 1500 < DEADLINE) { await sleep(700); continue; }
    break;
  }
  return jsonRes({ error: `${label} 상류 HTTP ${lastStatus || ''}`.trim(), upstreamStatus: lastStatus, detail: cleanUpstreamDetail(lastBody, lastStatus) }, 502);
}

// ── 건축물대장(국토교통부) — 공장 건축면적·연면적·대지면적 ──
// 산단공 공장등록 API는 우리가 받을 수 있는 오퍼레이션(생산정보)에 면적이 없다. 건축물대장은
// 주소(법정동코드+지번)만 있으면 공장등록 여부와 상관없이 어느 건물이든 면적을 준다.
// 국토부가 서비스를 '건축HUB'로 옮기는 중이라 새 주소를 먼저 부르고, 실패하면 옛 주소로 한 번 더.
const BLD = {
  bldTitle: ['https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo', 'https://apis.data.go.kr/1613000/BldRgstService_v2/getBrTitleInfo'],
  bldRecap: ['https://apis.data.go.kr/1613000/BldRgstHubService/getBrRecapTitleInfo', 'https://apis.data.go.kr/1613000/BldRgstService_v2/getBrRecapTitleInfo'],
  // 전유부(호실별 전유·공용 면적) — 지식산업센터 입주사는 건물 전체가 아니라 자기 호실 면적을 봐야 한다
  bldExpos: ['https://apis.data.go.kr/1613000/BldRgstHubService/getBrExposPubuseAreaInfo', 'https://apis.data.go.kr/1613000/BldRgstService_v2/getBrExposPubuseAreaInfo'],
  // 층별개요(동·층마다 용도·구조·면적) — 공장 면적 탭의 층별 단면·예상 배치도
  bldFlr: ['https://apis.data.go.kr/1613000/BldRgstHubService/getBrFlrOulnInfo', 'https://apis.data.go.kr/1613000/BldRgstService_v2/getBrFlrOulnInfo'],
};
async function handleBld(url, service, env) {
  if (!env.DATA_GO_KR_API_KEY) return jsonRes({ error: 'DATA_GO_KR_API_KEY 미설정' }, 500);
  const q = new URLSearchParams();
  for (const k of ['sigunguCd', 'bjdongCd', 'platGbCd', 'bun', 'ji', 'dongNm', 'hoNm', 'numOfRows', 'pageNo']) {
    const v = url.searchParams.get(k); if (v) q.set(k, v);
  }
  if (!/^\d{5}$/.test(q.get('sigunguCd') || '') || !/^\d{5}$/.test(q.get('bjdongCd') || '')) return jsonRes({ error: '시군구코드·법정동코드(각 5자리) 필요' }, 400);
  q.set('serviceKey', env.DATA_GO_KR_API_KEY);
  q.set('_type', 'json');
  if (!q.has('numOfRows')) q.set('numOfRows', '100');
  if (!q.has('pageNo')) q.set('pageNo', '1');
  let last = null;
  for (const base of BLD[service]) {
    const r = await relay(`${base}?${q}`, `건축물대장(${service})`);
    const body = await r.clone().text().catch(() => '');
    // 200이어도 본문이 미승인·오류일 수 있다 — 정상 코드가 보일 때만 채택
    const okBody = r.status === 200 && /"resultCode"\s*:\s*"?(00|0)"?\s*[,}]|<resultCode>00<\/resultCode>/.test(body);
    if (okBody) return r;
    // 옛 주소가 '서비스 없음'이면 새 주소(건축HUB)의 실패 내용을 돌려준다 — 원인이 그쪽이다
    if (last && /NO_OPENAPI_SERVICE/.test(body)) break;
    last = r;
  }
  return last;
}

// json 지정에 `type` 파라미터를 쓰는 서비스(식약처 1471000 · 산단공 공장등록 v2).
const NEEDS_TYPE = new Set(['rpt', 'maker', 'gmp', 'factory', 'factoryBass', 'factoryLand', 'factoryFclty', 'recall']);
// 국민연금은 V2(camelCase) 엔드포인트 사용 — V1(getBassInfoSearch)은 폐기되어 500.
// V2는 json 지정에 `dataType` 파라미터를 쓴다(resultType/type 아님).
const NPS = new Set(['npsSearch', 'npsDetail']);

function handleDataGo(url, service, env) {
  if (!env.DATA_GO_KR_API_KEY) return jsonRes({ error: 'DATA_GO_KR_API_KEY 미설정' }, 500);
  const q = new URLSearchParams();
  for (const [k, v] of url.searchParams) if (k !== 'service' && v) q.set(k, v);
  q.set('serviceKey', env.DATA_GO_KR_API_KEY);
  if (NPS.has(service)) {
    if (!q.has('dataType'))  q.set('dataType', 'json');
    if (!q.has('pageNo'))    q.set('pageNo', '1');
    if (!q.has('numOfRows')) q.set('numOfRows', '100');
  } else if (service === 'insure') {
    // XML 전용 — 다른 형식 파라미터를 붙이지 않는다(프론트 parseDataGo가 <item>을 파싱)
    if (!q.has('pageNo'))     q.set('pageNo', '1');
    if (!q.has('numOfRows'))  q.set('numOfRows', '50');
  } else if (service === 'air') {
    if (!q.has('returnType')) q.set('returnType', 'json');
    if (!q.has('pageNo'))     q.set('pageNo', '1');
    if (!q.has('numOfRows'))  q.set('numOfRows', '50');
  } else {
    if (!q.has('resultType')) q.set('resultType', 'json');
    if (NEEDS_TYPE.has(service) && !q.has('type')) q.set('type', 'json');
    if (!q.has('pageNo'))     q.set('pageNo', '1');
    if (!q.has('numOfRows'))  q.set('numOfRows', '30');
  }
  return relay(`${DATAGO[service]}?${q}`, `data.go(${service})`);
}

// 카카오 지도 SDK가 이 도메인에서 동작하는지 서버가 대신 확인한다.
// 브라우저는 <script>의 HTTP 상태를 읽을 수 없어 '키가 없는 건지, 도메인 미등록인지,
// 한도 초과인지'를 구분하지 못한다. 카카오는 Referer로 도메인을 검사하므로 그대로 실어 보낸다.
async function handleKakaoSdkCheck(url, env) {
  if (!env.KAKAO_JS_KEY) return jsonRes({ ok: false, code: 'nokey', detail: 'KAKAO_JS_KEY 환경변수가 없습니다' });
  const origin = String(url.searchParams.get('origin') || '').slice(0, 200);
  const ref = origin ? (origin.endsWith('/') ? origin : origin + '/') : '';
  const target = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(env.KAKAO_JS_KEY)}&autoload=false`;
  try {
    const r = await fetch(target, { headers: ref ? { Referer: ref } : {}, signal: AbortSignal.timeout(12000) });
    const body = (await r.text()).slice(0, 400);
    // 정상 응답은 SDK 자바스크립트다. 오류는 상태코드나 본문 문구로 온다.
    const limit = /limit\s*has\s*been\s*exceeded|quota/i.test(body);
    const denied = r.status === 401 || r.status === 403 || /not\s*allowed|unauthorized|도메인/i.test(body);
    const code = limit ? 'limit' : denied ? 'domain' : r.status >= 400 ? 'http' : 'ok';
    return jsonRes({ ok: code === 'ok', code, status: r.status, origin: ref || null,
      keyTail: String(env.KAKAO_JS_KEY).slice(-4), detail: code === 'ok' ? null : body.replace(/\s+/g, ' ').slice(0, 200) });
  } catch (e) {
    return jsonRes({ ok: false, code: 'net', detail: String(e && e.message || e) });
  }
}

// 네이버 검색(news/webkr/local) — kind로 엔드포인트 선택
function handleNaver(url, env, kind) {
  if (!env.NAVER_CLIENT_ID || !env.NAVER_CLIENT_SECRET) return jsonRes({ error: 'NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 미설정' }, 500);
  const q = new URLSearchParams();
  for (const [k, v] of url.searchParams) if (k !== 'service' && v) q.set(k, v);
  if (kind === 'news' && !q.has('sort')) q.set('sort', 'date');
  if (!q.has('display')) q.set('display', kind === 'news' ? '5' : '10');
  const path = kind === 'webkr' ? 'webkr' : kind === 'local' ? 'local' : 'news';
  return relay(`https://openapi.naver.com/v1/search/${path}.json?${q}`, `네이버 ${kind}`, {
    headers: { 'X-Naver-Client-Id': env.NAVER_CLIENT_ID, 'X-Naver-Client-Secret': env.NAVER_CLIENT_SECRET },
  });
}

// 임의 페이지 텍스트 취득 — 홈페이지 대조·심층분석용. http(s)만, 400KB 상한(SPA 임베드 JSON 수용).
// 홈페이지 이미지(OCR용)·PDF(service=doc, 12MB까지) — 화장품 업체 홈페이지는 설비·인증·생산능력을 글자 대신 이미지로 올리는 곳이 많다.
// 브라우저가 남의 도메인 이미지 픽셀을 읽을 수 없어(CORS) 여기서 받아 그대로 돌려준다. 이미지 형식·4MB까지만.
async function handleImg(url, kind) {
  const doc = kind === 'doc';
  const target = url.searchParams.get('url');
  if (!target || !/^https?:\/\//i.test(target)) return jsonRes({ error: 'url 파라미터(http/https) 필요' }, 400);
  let host = '';
  try { host = new URL(target).hostname; } catch { return jsonRes({ error: '잘못된 url' }, 400); }
  if (/^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|::1$)/i.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) return jsonRes({ error: '내부 호스트 접근 불가' }, 400);
  let up;
  try {
    up = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(doc ? 45000 : 15000), headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept': doc ? 'application/pdf,*/*;q=0.5' : 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8', 'Referer': new URL(target).origin + '/' } });
  } catch (e) { return jsonRes({ error: '이미지 호출 실패', detail: String(e && e.message || e) }, 502); }
  const ct = (up.headers.get('content-type') || '').toLowerCase();
  if (!up.ok) return jsonRes({ error: `이미지 HTTP ${up.status}` }, 502);
  if (doc ? !/^application\/(pdf|octet-stream)/.test(ct) : !/^image\/(png|jpe?g|gif|webp|bmp)/.test(ct)) return jsonRes({ error: doc ? 'PDF 형식 아님' : '이미지 형식 아님', type: ct.slice(0, 40) }, 415);
  // 회사소개서 PDF는 12MB를 넘는 것이 흔하다(코스크리에타) — 넓은 화면은 max=45까지 요청하고, 받는 대로 흘려보낸다
  const lim = doc ? Math.min(45, Math.max(1, Number(url.searchParams.get('max')) || 12)) : 4;
  if (Number(up.headers.get('content-length')) > lim * 1048576) return jsonRes({ error: `파일이 너무 큼(${lim}MB 초과)` }, 413);
  if (doc && up.body) {
    const rd = up.body.getReader(), first = await rd.read();
    if (first.done || new TextDecoder().decode(first.value.slice(0, 5)) !== '%PDF-') { rd.cancel().catch(() => {}); return jsonRes({ error: 'PDF 아님' }, 415); }
    let n = first.value.byteLength;
    const out = new ReadableStream({
      start(c) { c.enqueue(first.value); },
      async pull(c) {
        const r = await rd.read(); if (r.done) return c.close();
        n += r.value.byteLength;
        if (n > lim * 1048576) { rd.cancel().catch(() => {}); return c.error(new Error('파일이 너무 큼')); }
        c.enqueue(r.value);
      },
      cancel() { rd.cancel().catch(() => {}); },
    });
    return new Response(out, { status: 200, headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' } });
  }
  const buf = await up.arrayBuffer();
  if (buf.byteLength > lim * 1024 * 1024) return jsonRes({ error: `파일이 너무 큼(${lim}MB 초과)` }, 413);
  return new Response(buf, { status: 200, headers: { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' } });
}
async function handleFetchPage(url) {
  const target = url.searchParams.get('url');
  if (!target || !/^https?:\/\//i.test(target)) return jsonRes({ error: 'url 파라미터(http/https) 필요' }, 400);
  // SSRF 최소 방어 — 내부/사설 호스트 차단
  let host = '';
  try { host = new URL(target).hostname; } catch { return jsonRes({ error: '잘못된 url' }, 400); }
  if (/^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|::1$)/i.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
    return jsonRes({ error: '내부 호스트 접근 불가' }, 400);
  }
  const ctrl = new AbortController();
  // 12초로는 사람인 기업정보가 매번 중간에 끊겼다(호출 7회 전부 aborted). 조금 더 기다린다.
  const timer = setTimeout(() => ctrl.abort(), 20000);
  let up;
  try {
    // 일반 브라우저처럼 부른다 — 인크루트는 봇 표식이 붙은 요청에 빈 본문(698자)을 줬다
    up = await fetch(target, { redirect: 'follow', signal: ctrl.signal, headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.6' } });
  } catch (e) {
    clearTimeout(timer);
    // Edge fetch가 일부 사이트에 즉시 'internal error'로 끊긴다(2026-12-21) — Node 함수(api/page.js)로 한 번 더
    try {
      const q = new URLSearchParams({ url: target }); if (url.searchParams.get('dbg')) q.set('dbg', '1');
      const r = await fetch(new URL(`/api/page?${q}`, url), { signal: AbortSignal.timeout(24000) });
      return new Response(await r.text(), { status: r.status, headers: JSON_HDR });
    } catch (e2) {
      return jsonRes({ error: '페이지 호출 실패', detail: String(e && e.message || e), node: String(e2 && e2.message || e2) }, 502);
    }
  }
  clearTimeout(timer);
  // 통째로 읽기(arrayBuffer)가 실패하는 사이트가 있다(인크루트 — 응답 스트림이 끝에서 끊긴다).
  // 조각씩 읽고, 중간에 끊겨도 받은 만큼은 쓴다. 600KB까지만.
  let buf = null, readErr = '';
  try {
    const rd = up.body && up.body.getReader();
    if (rd) {
      const parts = []; let n = 0;
      for (;;) {
        let r;
        try { r = await rd.read(); } catch (e) { readErr = String(e && e.message || e); break; }
        if (r.done) break;
        parts.push(r.value); n += r.value.byteLength;
        if (n > 600000) { try { rd.cancel(); } catch { /* 무시 */ } break; }
      }
      const all = new Uint8Array(n); let o = 0; parts.forEach((p2) => { all.set(p2, o); o += p2.byteLength; });
      buf = all.buffer;
    } else buf = await up.arrayBuffer();
  } catch (e) { readErr = readErr || String(e && e.message || e); }
  // 문자셋을 따른다 — 인크루트·옛 기업 페이지는 EUC-KR이라 UTF-8로 풀면 글자가 깨졌다
  let cs = ((up.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1] || '';
  if (!cs && buf) cs = (new TextDecoder('latin1').decode(new Uint8Array(buf).slice(0, 4000)).match(/charset=["']?([\w-]+)/i) || [])[1] || '';
  cs = /euc-?kr|ks_c_5601|cp949|ms949/i.test(cs) ? 'euc-kr' : 'utf-8';
  let text = '';
  if (buf) { try { text = new TextDecoder(cs, { fatal: false }).decode(buf); } catch { text = new TextDecoder('utf-8', { fatal: false }).decode(buf); } }
  text = text.slice(0, 400000);
  // 진단용 — 빈 본문이 오면 받은 바이트·머리글을 함께 본다
  if (url.searchParams.get('dbg')) return jsonRes({ status: up.status, url: up.url, bytes: buf ? buf.byteLength : null, readErr, cs, ct: up.headers.get('content-type'), ce: up.headers.get('content-encoding'), len: text.length, head: text.slice(0, 300) });
  return jsonRes({ status: up.status, url: up.url, text });
}

// 국세청 odcloud POST 공통 — 상태조회(status)·진위확인(validate)이 같은 서비스·같은 키를 쓴다.
// odcloud는 간헐적으로 500 "EOF"/503을 반환 → 고정길이 바이트 전송 + 지수 백오프 재시도.
async function odcloudPost(env, op, payload) {
  if (!env.DATA_GO_KR_API_KEY) return jsonRes({ error: 'DATA_GO_KR_API_KEY 미설정' }, 500);
  const q = new URLSearchParams({ serviceKey: env.DATA_GO_KR_API_KEY });
  const target = `https://api.odcloud.kr/api/nts-businessman/v1/${op}?${q}`;
  const bodyBytes = new TextEncoder().encode(JSON.stringify(payload));
  let lastStatus = 0, lastBody = '', lastErr = '';
  // 최대 4회, 각 5초 + 지수 백오프(0.6→1.2→2.4s). 500(EOF)·503·네트워크오류·타임아웃 모두 재시도.
  // 지수 백오프로 회복 중인 상류(odcloud 간헐 503)를 더 잘 포착. 총예산 Edge 한도(~25초) 내.
  const ATTEMPTS = 4, DEADLINE = Date.now() + 23000;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (DEADLINE - Date.now() < 2000) break;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(5000, DEADLINE - Date.now()));
    let up;
    try {
      up = await fetch(target, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'Content-Length': String(bodyBytes.length) },
        body: bodyBytes,
      });
    } catch (e) {
      clearTimeout(timer);
      lastStatus = 0; lastErr = (e && e.name === 'AbortError') ? '타임아웃(5초)' : String(e && e.message || e);
      if (attempt < ATTEMPTS - 1 && DEADLINE - Date.now() > 2000) { await sleep(600 * (attempt + 1)); continue; }
      break;
    }
    clearTimeout(timer);
    const body = await up.text().catch(() => '');
    if (up.ok) return new Response(body, { status: 200, headers: JSON_HDR });
    lastStatus = up.status; lastBody = body;
    if ((up.status >= 500 || up.status === 429) && attempt < ATTEMPTS - 1 && DEADLINE - Date.now() > 2000) { await sleep(600 * (attempt + 1)); continue; }
    break; // 4xx 등은 즉시 종료
  }
  return jsonRes({ error: lastStatus ? `국세청 상류 HTTP ${lastStatus}` : `국세청 호출 실패(${lastErr || '알수없음'})`, detail: (lastBody || lastErr || '').slice(0, 300) }, 502);
}

// 사업자 상태조회 — 계속사업자/휴업/폐업
function handleNtsStatus(url, env) {
  const bno = (url.searchParams.get('b_no') || '').replace(/\D/g, '');
  if (bno.length !== 10) return jsonRes({ error: '사업자번호 10자리 필요' }, 400);
  return odcloudPost(env, 'status', { b_no: [bno] });
}

// 사업자등록 진위확인 — 사업자번호 + 개업일 + 대표자명이 국세청 등록증과 일치하는지 검증.
// 상태조회와 동일 서비스(국세청_사업자등록정보 진위확인 및 상태조회)라 추가 활용신청이 대개 불필요.
function handleNtsValidate(url, env) {
  const bno = (url.searchParams.get('b_no') || '').replace(/\D/g, '');
  const startDt = (url.searchParams.get('start_dt') || '').replace(/\D/g, '').slice(0, 8);
  const pNm = (url.searchParams.get('p_nm') || '').trim();
  if (bno.length !== 10) return jsonRes({ error: '사업자번호 10자리 필요' }, 400);
  if (startDt.length !== 8 || !pNm) return jsonRes({ error: '개업일(YYYYMMDD)·대표자명 필요' }, 400);
  return odcloudPost(env, 'validate', { businesses: [{ b_no: bno, start_dt: startDt, p_nm: pNm }] });
}

// 카카오 — 주소검색(좌표) / 길찾기(실측 거리·시간). 둘 다 REST 키 헤더 인증.
function handleKakao(url, env, kind) {
  if (!env.KAKAO_REST_KEY) return jsonRes({ error: 'KAKAO_REST_KEY 미설정' }, 500);
  const q = new URLSearchParams();
  for (const [k, v] of url.searchParams) if (k !== 'service' && v) q.set(k, v);
  // keyword: 좌표 주변 장소 검색(근처 업체 탭). 주소검색과 같은 카카오 로컬 API라 키·승인이 같다.
  const base = kind === 'geocode'
    ? 'https://dapi.kakao.com/v2/local/search/address.json'
    : kind === 'keyword'
      ? 'https://dapi.kakao.com/v2/local/search/keyword.json'
      : 'https://apis-navi.kakaomobility.com/v1/directions';
  const label = kind === 'geocode' ? '카카오 주소검색' : kind === 'keyword' ? '카카오 장소검색' : '카카오 길찾기';
  return relay(`${base}?${q}`, label, {
    headers: { Authorization: `KakaoAK ${env.KAKAO_REST_KEY}` },
  });
}

// 홈페이지 심층분석 — 회사 홈페이지를 웹검색·조사해 '실제 생산 CAPA·인증'을 구조화 추출.
// LLM(Anthropic)을 프록시(서버)에서 호출 → API 키는 서버 환경변수에만(브라우저 비노출).
// 공식 data.go.kr 자료와 별개의 '홈페이지 게재 정보(참고)'. 근거 없으면 null(추측 금지).
const SITE_SCHEMA = `{"company_name":null,"business_type":null,"product_categories":null,"production_items":null,"quality_certifications":null,"production_sites":null,"equipment":null,"rnd_centers":null,"export_markets":null,"hq_address":null,"phone":null,"notable":null}`;
async function handleSiteExtract(url, env) {
  if (!env.ANTHROPIC_API_KEY) return jsonRes({ error: 'ANTHROPIC_API_KEY 미설정 — Vercel 환경변수에 추가하세요(홈페이지 심층분석용)' }, 501);
  const name = (url.searchParams.get('name') || '').slice(0, 80);
  const site = (url.searchParams.get('url') || '').slice(0, 300);
  if (!name && !site) return jsonRes({ error: 'name 또는 url 필요' }, 400);
  const target = site ? `회사 홈페이지: ${site} (회사명: ${name || '미상'})` : `회사명: ${name}`;
  const prompt =
`너는 화장품 OEM/ODM 제조사 정보 추출기다. 다음 대상을 웹 검색으로 조사해라. ${target}
회사소개·사업(생산)·설비·R&D·품질경영·인증 페이지를 우선 확인한다. 화장품 제조 역량 파악이 목적이다.
- business_type: ["ODM","OEM","OBM"] 중 해당하는 것들의 배열.
- product_categories: 취급 제형 카테고리(스킨케어, 색조, 마스크팩, 선케어 등) 배열.
- production_items: 대표 생산품·출시/수상 사례 등 구체 품목 배열.
- quality_certifications: CGMP, ISO22716, ISO9001, 비건, 할랄, 특허 등 인증 배열(가장 중요).
- production_sites: 생산 사업장/공장 위치·규모 배열.
- equipment: 생산설비·라인 종류/수량 배열.
- rnd_centers: R&D 연구소/기업부설연구소 배열.
- export_markets: 수출국 배열.
- hq_address, phone: 문자열.
- notable: 특이사항(대형 브랜드 납품 등) 배열.
아래 JSON 스키마 필드만 채운다. 근거 없는 필드는 반드시 null(배열도 없으면 null). 추측 금지, 확인된 사실만.
JSON만 출력. 설명·마크다운·코드펜스 금지.
${SITE_SCHEMA}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  let up;
  try {
    up = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
        tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }],
      }),
    });
  } catch (e) {
    clearTimeout(timer);
    return jsonRes({ error: '심층분석 호출 실패', detail: (e && e.name === 'AbortError') ? '시간 초과(55초)' : String(e && e.message || e) }, 502);
  }
  clearTimeout(timer);
  const body = await up.text().catch(() => '');
  if (!up.ok) return jsonRes({ error: `심층분석 상류 HTTP ${up.status}`, detail: cleanUpstreamDetail(body, up.status) }, 502);
  let text = '';
  try {
    const j = JSON.parse(body);
    text = (j.content || []).filter((b) => b && b.type === 'text').map((b) => b.text).join('\n');
  } catch { return jsonRes({ error: '심층분석 응답 파싱 실패' }, 502); }
  const mm = text.replace(/```json|```/g, '').match(/\{[\s\S]*\}/);
  if (!mm) return jsonRes({ error: '심층분석 결과에 JSON 없음', detail: text.slice(0, 200) }, 502);
  let obj;
  try { obj = JSON.parse(mm[0]); } catch { return jsonRes({ error: '심층분석 JSON 파싱 실패' }, 502); }
  return jsonRes({ ok: true, data: obj });
}

// ── 브이월드(국토부 공간정보) — 건물 윤곽·지적(부지 경계)·용도지역·지오코딩 ──
// 키(VWORLD_KEY)는 Vercel 환경변수에만 둔다. 브이월드는 등록한 서비스 URL(domain)과 대조하므로 함께 보낸다.
// 아무 주소나 대신 불러 주지 않도록 쓰는 엔드포인트·레이어·파라미터만 열어 둔다.
const VW_LAYERS = new Set(['LT_C_SPBD', 'LP_PA_CBND_BUBUN', 'LT_C_UQ111', 'LT_C_UQ112', 'LT_C_UQ113', 'LT_C_UQ114', 'LT_C_UQ121', 'LT_C_UQ123', 'LT_C_UQ128', 'LT_C_UQ129']);
const VW_OPS = {
  data: { url: 'https://api.vworld.kr/req/data', keys: ['data', 'geomFilter', 'attrFilter', 'size', 'page', 'columns', 'geometry', 'attribute', 'crs', 'buffer'], fixed: { service: 'data', request: 'GetFeature', format: 'json' } },
  address: { url: 'https://api.vworld.kr/req/address', keys: ['request', 'type', 'address', 'point', 'crs', 'refine', 'simple'], fixed: { service: 'address', format: 'json' } },
  landuse: { url: 'https://api.vworld.kr/ned/data/getLandUseAttr', keys: ['pnu', 'cnflcAt', 'numOfRows', 'pageNo'], fixed: { format: 'json' } },
  // GIS건물통합정보(국토부 NED WFS) — 도로명주소가 없는 부속동·창고까지 필지의 모든 건물 윤곽(LT_C_SPBD는 주소 붙은 동만)
  bldg: { url: 'https://api.vworld.kr/ned/wfs/', keys: ['typename', 'bbox', 'pnu', 'maxFeatures', 'srsName', 'resultType'], fixed: { output: 'application/json' } },
};
const VW_WFS = new Set(['getBuildingUseWFS', 'getBldgisSpceWFS', 'getBuildingAgeWFS']);
async function handleVworld(url, env) {
  if (!env.VWORLD_KEY) return jsonRes({ error: 'VWORLD_KEY 미설정' }, 501);
  const op = VW_OPS[url.searchParams.get('op')];
  if (!op) return jsonRes({ error: 'op는 data·address·landuse·bldg 중 하나' }, 400);
  const q = new URLSearchParams(op.fixed);
  for (const k of op.keys) { const v = url.searchParams.get(k); if (v) q.set(k, v.slice(0, 600)); }
  if (url.searchParams.get('op') === 'data' && !VW_LAYERS.has(q.get('data') || '')) return jsonRes({ error: '허용하지 않은 레이어' }, 400);
  let base = op.url;
  if (url.searchParams.get('op') === 'bldg') {
    const fn = url.searchParams.get('fn') || 'getBldgisSpceWFS';
    if (!VW_WFS.has(fn)) return jsonRes({ error: '허용하지 않은 WFS' }, 400);
    if (q.get('typename') && !/^dt_d\d{3}$/.test(q.get('typename'))) return jsonRes({ error: '허용하지 않은 typename' }, 400);
    base += fn;
  }
  q.set('key', env.VWORLD_KEY);
  q.set('domain', env.VWORLD_DOMAIN || 'https://vendor-scout-gilt.vercel.app');
  // 브이월드는 점검·장애 때 모든 API를 서비스 공지 페이지로 302 보낸다(2026-11-27 확인). 따라가면 홈페이지 HTML이 와서
  // 화면에서 알 수 없는 파싱 오류가 났다 — 리다이렉트를 따라가지 않고 '점검 중'으로 알린다.
  const r = await relay(`${base}?${q}`, '브이월드', { redirect: 'manual' });
  if (r.status === 502) {
    const j = await r.clone().json().catch(() => null);
    if (j && [301, 302, 303, 307, 308].includes(j.upstreamStatus)) return jsonRes({ error: '브이월드 서비스 점검 중', detail: '브이월드가 API 요청을 서비스 공지 페이지로 돌리고 있습니다 — 점검이 끝나면 다시 조회됩니다', maintenance: true }, 503);
  }
  const t = await r.clone().text().catch(() => '');
  if (/^\s*<!DOCTYPE|^\s*<html/i.test(t)) return jsonRes({ error: '브이월드 서비스 점검 중', detail: 'JSON 대신 안내 페이지가 왔습니다', maintenance: true }, 503);
  return r;
}

// 브이월드 위성영상 타일(3D 규모 비교의 지붕·마당 질감) — 키는 서버에서만 붙이고 이미지만 돌려준다
async function handleVwTile(url, env) {
  if (!env.VWORLD_KEY) return jsonRes({ error: 'VWORLD_KEY 미설정' }, 501);
  const z = Number(url.searchParams.get('z')), x = Number(url.searchParams.get('x')), y = Number(url.searchParams.get('y'));
  if (![z, x, y].every(Number.isInteger) || z < 6 || z > 19 || x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) return jsonRes({ error: '타일 좌표 오류' }, 400);
  const dom = env.VWORLD_DOMAIN || 'https://vendor-scout-gilt.vercel.app';
  let r;
  try { r = await fetch(`https://api.vworld.kr/req/wmts/1.0.0/${env.VWORLD_KEY}/Satellite/${z}/${y}/${x}.jpeg`, { headers: { Referer: `${dom}/` }, signal: AbortSignal.timeout(15000) }); }
  catch (e) { return jsonRes({ error: '위성영상 상류 호출 실패' }, 502); }
  const ct = r.headers.get('content-type') || '';
  if (!r.ok || !/image/.test(ct)) return jsonRes({ error: `위성영상 HTTP ${r.status}`, detail: (await r.text().catch(() => '')).slice(0, 160) }, 502);
  return new Response(r.body, { status: 200, headers: { ...CORS, 'Content-Type': ct, 'Cache-Control': 'public, max-age=2592000' } });
}

// ── 급성장 집계 조회 요청 ──
// 대시보드 버튼 → GitHub Actions growth.yml 실행. 토큰(GH_DISPATCH_TOKEN, 이 저장소 Actions 쓰기 권한만 준
// fine-grained 토큰)은 Vercel 환경변수에만 둔다. 누구나 누를 수 있는 버튼이라 돌고 있거나 30분 안에 돈 적이
// 있으면 새로 돌리지 않는다. 포털 파일이 지난번과 같으면 작업 자체도 내려받기 없이 바로 끝난다.
const GH_REPO_DEFAULT = 'duckjin87-web/vendor-scout';
async function ghApi(env, pathname, init = {}) {
  const repo = env.GH_REPO || GH_REPO_DEFAULT;
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'vendor-scout-proxy', 'X-GitHub-Api-Version': '2022-11-28' };
  if (env.GH_DISPATCH_TOKEN) headers.Authorization = `Bearer ${env.GH_DISPATCH_TOKEN}`;
  return fetch(`https://api.github.com/repos/${repo}${pathname}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
}
async function growthLastRun(env) {
  const r = await ghApi(env, '/actions/workflows/growth.yml/runs?per_page=1');
  if (!r.ok) return { err: `GitHub HTTP ${r.status}` };
  const j = await r.json();
  const run = j.workflow_runs && j.workflow_runs[0];
  return run ? { status: run.status, conclusion: run.conclusion, createdAt: run.created_at, updatedAt: run.updated_at, url: run.html_url } : { status: 'none' };
}
async function handleGrowth(env, op) {
  const actionsUrl = `https://github.com/${env.GH_REPO || GH_REPO_DEFAULT}/actions/workflows/growth.yml`;
  const last = await growthLastRun(env).catch((e) => ({ err: String(e && e.message || e) }));
  // canRun: 버튼으로 바로 돌릴 수 있는가(토큰 유무만 알린다 — 토큰 값은 내려 주지 않는다)
  if (op === 'status') return jsonRes({ ok: true, last, actionsUrl, canRun: !!env.GH_DISPATCH_TOKEN });
  if (!env.GH_DISPATCH_TOKEN) return jsonRes({ error: 'GH_DISPATCH_TOKEN 미설정 — GitHub Actions 화면에서 직접 실행하세요', actionsUrl, last }, 501);
  if (last && (last.status === 'queued' || last.status === 'in_progress')) return jsonRes({ ok: true, started: false, reason: '이미 집계 중입니다', last, actionsUrl });
  if (last && last.createdAt && Date.now() - Date.parse(last.createdAt) < 30 * 60 * 1000) return jsonRes({ ok: true, started: false, reason: '30분 안에 이미 요청됐습니다', last, actionsUrl });
  const d = await ghApi(env, '/actions/workflows/growth.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }), headers: { 'Content-Type': 'application/json' } });
  if (d.status !== 204) return jsonRes({ error: `실행 요청 실패(GitHub HTTP ${d.status})`, detail: (await d.text()).slice(0, 200), actionsUrl }, 502);
  return jsonRes({ ok: true, started: true, actionsUrl });
}


// ── OpenDART — Edge에서는 opendart 호출이 'internal error'로 끊겨 Node.js 함수(api/dart.js)로 넘긴다 ──
async function handleDart(req, url) {
  const q = new URLSearchParams(url.searchParams); q.delete('service');
  try {
    const r = await fetch(new URL(`/api/dart?${q}`, req.url), { signal: AbortSignal.timeout(24000) });
    return new Response(await r.text(), { status: r.status, headers: JSON_HDR });
  } catch (e) { return jsonRes({ error: 'DART 중계 함수 호출 실패', detail: String(e && e.message || e) }, 502); }
}

export default async function handler(req) {
  try {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'GET') return jsonRes({ error: 'method not allowed' }, 405);

    const url = new URL(req.url);
    const service = url.searchParams.get('service');
    const env = process.env;

    // 카카오맵 지도(JavaScript SDK)용 키. JavaScript 키는 원래 브라우저에서 쓰는 공개 키라 내려 준다 —
    // 대신 카카오 개발자 콘솔에 등록한 도메인에서만 동작한다. 저장소에는 두지 않고 Vercel 환경변수에만 둔다.
    if (service === 'growthRefresh')   return handleGrowth(env, 'refresh');
    if (service === 'growthStatus')    return handleGrowth(env, 'status');
    if (service === 'kakaoMapKey')     return env.KAKAO_JS_KEY ? jsonRes({ key: env.KAKAO_JS_KEY }) : jsonRes({ error: 'KAKAO_JS_KEY 미설정 — 오픈스트리트맵으로 표시' }, 404);
    if (service === 'kakaoSdkCheck')   return handleKakaoSdkCheck(url, env);
    if (service === 'naverNews')       return handleNaver(url, env, 'news');
    if (service === 'naverWeb')        return handleNaver(url, env, 'webkr');
    if (service === 'naverLocal')      return handleNaver(url, env, 'local');
    if (service === 'dart')            return handleDart(req, url);
    if (service === 'fetchPage')       return handleFetchPage(url);
    if (service === 'img')             return handleImg(url);
    if (service === 'doc')             return handleImg(url, 'doc');   // 회사소개서·카탈로그 PDF(심층분석)
    if (service === 'ntsStatus')       return handleNtsStatus(url, env);
    if (service === 'ntsValidate')     return handleNtsValidate(url, env);
    if (service === 'siteExtract')     return handleSiteExtract(url, env);
    if (service === 'vworld')          return handleVworld(url, env);
    if (service === 'vwTile')          return handleVwTile(url, env);
    if (service === 'kakaoGeocode')    return handleKakao(url, env, 'geocode');
    if (service === 'kakaoDirections') return handleKakao(url, env, 'directions');
    if (service === 'kakaoKeyword')    return handleKakao(url, env, 'keyword');
    if (BLD[service])                  return handleBld(url, service, env);
    if (DATAGO[service])               return handleDataGo(url, service, env);

    return jsonRes({ error: `unknown service: ${service}` }, 400);
  } catch (e) {
    // 어떤 경우에도 플랫폼 크래시(FUNCTION_INVOCATION_FAILED) 대신 읽을 수 있는 JSON을 돌려준다
    return jsonRes({ error: '프록시 내부 오류', detail: String(e && e.message || e) }, 500);
  }
}

// 서울(icn1)에서만 실행 — 브이월드는 해외 IP를 막는다(미국 엣지에서 부르면 502). 다른 공공 API도 국내라 가깝다
export const config = { runtime: 'edge', regions: ['icn1'] };
