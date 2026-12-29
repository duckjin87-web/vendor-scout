// ═══ 공장 부지 공간정보 (브이월드 · 프록시 service=vworld) ═══
// 공장 면적 탭을 보강한다 — 건물 윤곽 겹쳐 보기 · 주소 좌표 대조 · 용도지역 · 진입 도로 · 마당 회차 ·
// 증설 여력 · 부지 공시가 · 산업단지. 리포트를 그릴 때 한 번 받아 meta.geo에 담고(저장 리포트에도 남는다),
// 끝나면 리포트를 다시 그린다. 한국콜마 기준 부지는 30일 동안 브라우저에 보관한다.

const SG_REF_KEY = 'vs_sg_ref1';
const SG_TTL = 30 * 864e5;
const _sgBusy = new Map();

// 브이월드 점검(프록시가 503 '서비스 점검 중'으로 알린다)이면 표시해 둔다 — 좌표 변환 실패를 점검 탓으로 알리기 위해
let _sgMaint = false;
const sgVw = (p) => proxyOnlyGet('vworld', p).catch((e) => { if (/점검/.test(String(e && e.message))) _sgMaint = true; throw e; });
const sgFeats = (j) => (j && j.response && j.response.result && j.response.result.featureCollection && j.response.result.featureCollection.features) || [];
// 좌표는 소수 6자리(약 10cm)까지만 — 저장 리포트 크기를 줄인다
const sgR6 = (v) => Math.round(v * 1e6) / 1e6;
const sgRing = (g) => {
  if (!g || !g.coordinates) return null;
  const c = g.type === 'MultiPolygon' ? g.coordinates[0] && g.coordinates[0][0] : g.type === 'Polygon' ? g.coordinates[0] : null;
  return c && c.length > 2 ? c.map(([x, y]) => [sgR6(x), sgR6(y)]) : null;
};
// 상세(층·호·괄호)를 떼고 '○○로 12' 또는 '○○리 123-4'까지만
const sgClean = (a) => String(a || '').replace(/\([^)]*\)/g, ' ').split(',')[0].replace(/\s+/g, ' ').trim();

async function sgGeocode(addr) {
  const a = sgClean(addr);
  if (!a || !/\d/.test(a)) return null;
  for (const type of ['road', 'parcel']) {
    try {
      const j = await sgVw({ op: 'address', request: 'getcoord', type, address: a, refine: 'true', simple: 'false' });
      const p = j && j.response && j.response.status === 'OK' && j.response.result && j.response.result.point;
      if (p && isFinite(+p.x) && isFinite(+p.y)) return { lng: +p.x, lat: +p.y, src: '브이월드' };
    } catch { /* 다음 방식 */ }
  }
  // 분구·신설 도로 등으로 브이월드가 못 찾으면 카카오(번지까지 맞은 것만)
  try { const k = await kakaoGeocode(a, { exact: true }); if (k) return { ...k, src: '카카오' }; } catch { /* 없음 */ }
  return null;
}

// 점이 다각형 안에 있는가(경도·위도 그대로)
function sgInside(pt, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
// 닫힌 고리(처음 = 끝)는 끝점을 한 번 빼고, 꼭짓점 평균이 아니라 테두리 상자 가운데를 쓴다(그림 가운데 맞춤용)
const sgCentroid = (ring) => {
  const r = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
  const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};
// 경도·위도 → 기준점에서 동·북 방향 미터
const sgM = (o) => { const kx = Math.cos(o[1] * Math.PI / 180) * 111320, ky = 110540; return ([x, y]) => [(x - o[0]) * kx, (y - o[1]) * ky]; };
const sgArea = (pts) => Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const sgKm = (a, b) => { const R = 6371, d = (x) => x * Math.PI / 180; const h = Math.sin(d(b.lat - a.lat) / 2) ** 2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(d(b.lng - a.lng) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

// 건축물대장 필지의 고유번호(PNU) — 대장 키 '시군구+법정동(10)-대지구분-본번-부번'에서 만든다(대장 0=대지·1=산 → PNU 1·2)
// 도로명·건물명으로 이어진 필지는 키에 부번이 없어 대장 지번 글자('도당동 183-5')에서 본번·부번을 읽는다
const sgPnuOf = (p) => {
  const k = String((p && p.key) || '').match(/^(\d{10})-([01])-/), j = String((p && p.jibun) || '').match(/(\d{1,4})(?:-(\d{1,4}))?\s*(?:번지)?\s*$/);
  return k && j ? `${k[1]}${Number(k[2]) + 1}${j[1].padStart(4, '0')}${(j[2] || '0').padStart(4, '0')}` : null;
};
const sgPnus = (B) => (!B || !B.arch ? [] : [...new Set([B, ...(B.parts || [])].map(sgPnuOf).filter(Boolean))]);
// 지도에서 받은 필지가 대장의 필지와 다른 땅인지 — 지번도 다르고 넓이도 크게 다를 때만 다른 땅으로 본다.
// 도로명 좌표는 길 쪽 이웃 필지에 떨어질 수 있다(한국콜마 부천: 대장은 도당동 183-5 1,305평 1동인데 좌표는 옆 땅 181에 떨어져 24동·마당 6,615평이 나왔다)
function sgWrongLot(S, B) {
  const ps = sgPnus(B), P = S && S.parcel;
  if (!ps.length || !P || !P.pnu || ps.includes(String(P.pnu))) return false;
  if (!P.ring || !B.plat) return true;
  const a = sgArea(P.ring.map(sgM(sgCentroid(P.ring))));
  return a > B.plat * 1.4 || a < B.plat * 0.6;
}

// 한 지점의 필지·용도·건물 — pt {lng,lat}. 대장 필지번호(pnu)를 알면 그 필지를 먼저 찾고, 없을 때만 좌표가 떨어진 필지를 쓴다
async function sgSiteAt(pt, pnu) {
  const lot = { op: 'data', data: 'LP_PA_CBND_BUBUN', size: '1', geometry: 'true', attribute: 'true', crs: 'EPSG:4326' };
  let pf = null;
  if (pnu) pf = sgFeats(await sgVw({ ...lot, attrFilter: `pnu:=:${pnu}` }).catch(() => null))[0] || null;
  const own = pf && sgRing(pf.geometry);
  if (own) { const c = sgCentroid(own); pt = { ...pt, lng: c[0], lat: c[1] }; } else pf = null;
  const P = `POINT(${pt.lng} ${pt.lat})`;
  if (!pf) pf = sgFeats(await sgVw({ ...lot, geomFilter: P }))[0];
  const parcel = pf ? { pnu: pf.properties.pnu, addr: String(pf.properties.addr || '').replace(/\s+/g, ' ').trim(), jiga: Number(pf.properties.jiga) || null,
    gosi: `${pf.properties.gosi_year || ''}${pf.properties.gosi_month ? `-${pf.properties.gosi_month}` : ''}`, ring: sgRing(pf.geometry) } : null;
  let uses = [];
  if (parcel && parcel.pnu) {
    try {
      const l = await sgVw({ op: 'landuse', pnu: parcel.pnu, numOfRows: '60' });
      const seen = new Set();
      uses = ((l && l.landUses && l.landUses.field) || []).map((x) => ({ name: x.prposAreaDstrcCodeNm || '', rel: x.cnflcAtNm || '' }))
        .filter((x) => x.name && !seen.has(x.name + x.rel) && seen.add(x.name + x.rel));
    } catch { /* 용도 없이 */ }
  }
  // 건물 — 필지 테두리 상자로 부르고 중심이 필지 안에 있는 것만(옆 필지 건물 제외)
  let bldgs = [], bldErr = null;
  try {
    const ring = parcel && parcel.ring;
    const box = ring ? `BOX(${Math.min(...ring.map((p) => p[0]))},${Math.min(...ring.map((p) => p[1]))},${Math.max(...ring.map((p) => p[0]))},${Math.max(...ring.map((p) => p[1]))})` : P;
    const bj = await sgVw({ op: 'data', data: 'LT_C_SPBD', geomFilter: box, size: '100', geometry: 'true', attribute: 'true', crs: 'EPSG:4326' });
    bldgs = sgFeats(bj).map((f) => ({ name: (f.properties.buld_nm || '').trim(), floors: Number(f.properties.gro_flo_co) || null, ring: sgRing(f.geometry) }))
      .filter((b) => b.ring && (!ring || sgInside(sgCentroid(b.ring), ring)));
  } catch (e) { bldErr = (e && e.message ? e.message : '건물 윤곽 조회 실패').slice(0, 80); }
  // 건물 조회가 실패했으면 표시해 둔다 — 예전엔 빈 목록으로 저장돼 다시 받지 않았고, 3D 비교가 소리 없이 사라졌다
  return { pt: { lng: sgR6(pt.lng), lat: sgR6(pt.lat) }, parcel, uses, bldgs, ...(bldErr ? { bldErr } : {}) };
}

// ── 판정 ──
const SG_ZONES = /(제[12]종전용주거지역|제[123]종일반주거지역|준주거지역|중심상업지역|일반상업지역|근린상업지역|유통상업지역|전용공업지역|일반공업지역|준공업지역|보전녹지지역|생산녹지지역|자연녹지지역|보전관리지역|생산관리지역|계획관리지역|농림지역|자연환경보전지역)/;
// 법정 건폐율 상한(%) — 지자체 조례·산업단지 관리계획으로 더 낮을 수 있다
const SG_BCR = { 전용공업지역: 70, 일반공업지역: 70, 준공업지역: 70, 계획관리지역: 40, 생산관리지역: 20, 보전관리지역: 20, 자연녹지지역: 20, 생산녹지지역: 20,
  보전녹지지역: 20, 농림지역: 20, 자연환경보전지역: 20, 중심상업지역: 90, 일반상업지역: 80, 근린상업지역: 70, 유통상업지역: 80,
  제1종전용주거지역: 50, 제2종전용주거지역: 50, 제1종일반주거지역: 60, 제2종일반주거지역: 60, 제3종일반주거지역: 50, 준주거지역: 70 };
function sgZone(uses) {
  const names = uses.filter((u) => u.rel !== '접함').map((u) => u.name);
  const zone = names.map((n) => (n.match(SG_ZONES) || [])[1]).find(Boolean) || null;
  const park = names.find((n) => /산업단지|농공단지/.test(n)) || null;
  const limits = names.filter((n) => /개발제한구역|상수원보호구역|수변구역|특별대책지역/.test(n));
  let level = 'unk', text = '용도지역을 찾지 못했습니다 — 토지이음(eum.go.kr)에서 확인하세요';
  if (zone || park) {
    if (/공업지역|계획관리지역/.test(zone || '') || park) { level = 'ok'; text = `${zone || '산업단지'} — 공장이 들어설 수 있는 땅입니다`; }
    else if (/생산관리|보전관리|녹지지역|농림|자연환경보전/.test(zone)) { level = 'warn'; text = `${zone} — 소규모 공장만 허용되는 지역입니다. 증설 제약과 실제 시설 규모를 확인하세요`; }
    else if (/주거지역|상업지역/.test(zone)) { level = 'bad'; text = `${zone} — 공장이 들어서기 어려운 지역입니다. 사무실만 두고 제조업으로 등록했거나 위탁 생산일 수 있어 실제 생산지를 확인하세요`; }
  }
  return { zone, park, limits, level, text, bcr: zone ? SG_BCR[zone] || null : null };
}
// 접한 도시계획도로 중 가장 넓은 것 — '중로2류(폭 15m~20m)(접함)'
function sgRoad(uses) {
  const roads = uses.filter((u) => u.rel === '접함' && /[대중소]로\d류/.test(u.name)).map((u) => {
    const m = u.name.match(/폭\s*([\d.]+)\s*m?\s*~\s*([\d.]+)?/) || u.name.match(/폭\s*([\d.]+)\s*m?\s*미만/);
    const lo = m ? Number(m[1]) : null, hi = m && m[2] ? Number(m[2]) : lo;
    return { name: u.name.replace(/\(접함\)/, '').trim(), lo: /미만/.test(u.name) ? 0 : lo, hi };
  }).filter((r) => r.hi != null);
  return roads.sort((a, b) => b.hi - a.hi)[0] || null;
}
// 도로 폭으로 들어갈 수 있는 가장 큰 차 — 경험치(양방향 진입·회전 기준)
function sgRoadMax(road) {
  if (!road) return null;
  const w = road.lo || road.hi;
  return w >= 15 ? { idx: 6, text: '40ft 컨테이너까지 진입 무난' } : w >= 12 ? { idx: 5, text: '18톤 장축까지 진입 무난 · 컨테이너는 회전 확인' }
    : w >= 8 ? { idx: 4, text: '11톤까지 무난 · 18톤은 회전 반경 확인 · 컨테이너는 곤란' } : { idx: 3, strict: true, text: '도로가 좁습니다(8m 미만) — 5톤 이하 위주, 11톤 이상 곤란' };
}

// 마당 — 필지에서 건물(지도 윤곽 + 지도에 없는 대장 동의 추정 상자)을 뺀 빈 땅을 격자로 나눠 잰다.
// 대지 − 건평 계산은 건물 사이 좁은 틈·담장 옆 띠까지 마당으로 쳐서 실제보다 넓게 나온다(피엘코스메틱 고잔동 642-14:
// 대지 − 건평 1,035㎡인데 실제 마당은 협소). 그래서 폭 SG_LANE_W(6m) 미만인 띠는 '차가 쓸 수 없는 땅'으로 따로 뺀다.
// g: 미터 모형 { parcel:[[x,y]..], bldgs:[{pts}] } — sgMineModel 결과
const SG_LANE_W = 6;
const _sgYardMemo = new WeakMap();
function sgYard(g) {
  if (!g || !g.parcel || g.parcel.length < 3) return null;
  if (_sgYardMemo.has(g)) return _sgYardMemo.get(g);
  const P = g.parcel, Bs = g.bldgs.map((b) => b.pts);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0;
  const cell = Math.max(0.5, Math.max(W, H) / 220);
  const nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1, N = nx * ny;
  const free = new Uint8Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const pt = [x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell];
    free[j * nx + i] = sgInside(pt, P) && !Bs.some((b) => sgInside(pt, b)) ? 1 : 0;
  }
  // 두 번 훑는 챔퍼 거리(3-4, 셀 단위 × 3) — seed 칸에서의 거리
  const cham = (seed) => {
    const d = new Float32Array(N);
    for (let k = 0; k < N; k++) d[k] = seed(k) ? 0 : 1e9;
    const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? 0 : d[j * nx + i]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (d[k]) d[k] = Math.min(d[k], at(i - 1, j) + 3, at(i, j - 1) + 3, at(i - 1, j - 1) + 4, at(i + 1, j - 1) + 4); }
    for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (d[k]) d[k] = Math.min(d[k], at(i + 1, j) + 3, at(i, j + 1) + 3, at(i + 1, j + 1) + 4, at(i - 1, j + 1) + 4); }
    return d;
  };
  const dObs = cham((k) => !free[k]);           // 빈 칸 → 가장 가까운 건물·경계
  let best = 0, bk = 0;
  for (let k = 0; k < N; k++) if (dObs[k] > best) { best = dObs[k]; bk = k; }
  // 폭 6m 원이 들어가는 칸(중심) → 그 원들이 덮는 칸 = 차가 쓸 수 있는 마당(형태학적 열림)
  const rc = (SG_LANE_W / 2 / cell) * 3;
  const dC = cham((k) => free[k] && dObs[k] >= rc);
  const use = new Uint8Array(N);
  let nFree = 0, nUse = 0;
  for (let k = 0; k < N; k++) if (free[k]) { nFree++; if (dC[k] <= rc) { use[k] = 1; nUse++; } }
  // 그리기용 — 한 줄씩 이어진 칸을 직사각형 하나로 묶는다 [x0, x1, y0, y1, 1=쓸 수 있음 / 0=좁은 띠]
  const runs = [];
  for (let j = 0; j < ny; j++) {
    let i = 0;
    while (i < nx) {
      const k = j * nx + i;
      if (!free[k]) { i++; continue; }
      const u = use[k]; let e = i;
      while (e + 1 < nx && free[j * nx + e + 1] && use[j * nx + e + 1] === u) e++;
      runs.push([x0 + i * cell, x0 + (e + 1) * cell, y0 + j * cell, y0 + (j + 1) * cell, u]);
      i = e + 1;
    }
  }
  const out = { cell, free: nFree * cell * cell, usable: nUse * cell * cell, parcel: sgArea(P), runs,
    turn: { r: Math.round((best / 3) * cell * 10) / 10, c: [x0 + ((bk % nx) + 0.5) * cell, y0 + (Math.floor(bk / nx) + 0.5) * cell] } };
  _sgYardMemo.set(g, out);
  return out;
}
// 조회 업체 부지의 미터 모형 — 브이월드 윤곽에, 지도에 없는 대장 동(같은 필지)을 빈 땅에 추정 상자로 채운다.
// 3D 그림과 마당 계산이 같은 모형을 쓴다(그림에 보이는 건물이 마당 계산에서도 빠진다).
const _sgMineMemo = new WeakMap();
function sgMineModel(S, B) {
  if (!S || !(S.bldgs || []).length || sgWrongLot(S, B)) return null;
  // 대장 동 — 이 필지 동만(여러 필지를 합친 대장이면 지번으로 거른다. 지번이 없는 동은 남긴다)
  const tail = String((S.parcel && S.parcel.addr) || '').trim().split(/\s+/).slice(-2).join(' ');
  const multi = B && B.parts && B.parts.length > 1;
  let reg = B && !B.unit && Array.isArray(B.bldgs) ? B.bldgs.filter((b) => !multi || !b.lot || (tail && String(b.lot).replace(/\s+/g, ' ').endsWith(tail))) : [];
  // 동별 목록이 비었으면(표제부 조회 실패 등) 대장 건평과 지도 윤곽의 차이만큼을 '지도에 없는 건물' 하나로 본다
  if (!reg.length && B && !B.unit && B.arch && !multi) {
    const mapFoot = S.bldgs.reduce((a, b) => { const r = b.ring.map(sgM(sgCentroid(b.ring))); return a + sgArea(r); }, 0);
    const diff = B.arch - mapFoot;
    if (diff > Math.max(30, mapFoot * 0.1)) {
      reg = S.bldgs.map((b, i) => ({ dong: `지도 ${i + 1}`, arch: sgArea(b.ring.map(sgM(sgCentroid(b.ring)))), floors: b.floors || null }))
        .concat([{ dong: '지도에 없는 건물', name: '지도에 없는 건물', arch: diff, floors: B.tot ? Math.max(1, Math.min(15, Math.round(B.tot / B.arch))) : 1 }]);
    }
  }
  // 기억해 둔 모형은 대장 동 구성이 같을 때만 다시 쓴다(대장이 늦게 오거나 바뀌면 새로 만든다)
  const key = `${reg.map((b) => `${b.dong || b.name}:${b.arch}:${b.floors}`).join('|')}`;
  const hit = _sgMineMemo.get(S); if (hit && hit.key === key) return hit.g;
  const open = (ring) => (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring);
  const ring = S.parcel && S.parcel.ring;
  const o = sgCentroid(ring || S.bldgs.flatMap((b) => b.ring)), toM = sgM(o);
  const g = { o, parcel: ring ? open(ring).map(toM) : null, bldgs: S.bldgs.map((b) => ({ pts: open(b.ring).map(toM), floors: b.floors || null })) };
  g.mapN = g.bldgs.length;
  const est = g.parcel && reg.length ? sgFillFromRegister(g, { bldgs: reg }) : [];
  // 짝지은 동은 대장 층수로(지도 층수는 비거나 오래된 경우가 많다)
  g.bldgs.forEach((b) => { const f = b.regOf ? b.regOf.floors : g.mainOf ? g.mainOf.floors : null; if (f) { if (b.floors && f !== b.floors) b.mapFloors = b.floors; b.floors = f; } });
  g.estN = est.length;
  g.bldgs = g.bldgs.concat(est);
  _sgMineMemo.set(S, { key, g });
  return g;
}
// 차종별 회차에 필요한 원 반경(m) — 최소 회전반경에 차체 여유를 더한 경험치. TRUCKS 순서와 같다
const SG_TURN_R = [5.5, 7, 7.5, 8.5, 10.5, 12, 13.5];

// ── 불러오기 ──
async function sgRefSite(ref) {
  // 필지와 건물 윤곽이 다 있는 것만 보관·사용한다 — 반쯤 실패한 기준 부지가 30일 동안 남아 3D 비교를 막지 않게
  const good = (x) => x && x.parcel && x.parcel.ring && (x.bldgs || []).length && !x.bldErr;
  try { const c = JSON.parse(localStorage.getItem(SG_REF_KEY) || 'null'); if (c && Date.now() - c.at < SG_TTL && good(c.site)) return c.site; } catch { /* 없음 */ }
  const pt = ref && ref.lat ? { lng: ref.lng, lat: ref.lat } : await sgGeocode((ref && ref.addr) || KOLMAR_ADDR);
  if (!pt) return null;
  const site = await sgSiteAt(pt);
  if (good(site)) { try { localStorage.setItem(SG_REF_KEY, JSON.stringify({ at: Date.now(), site })); } catch { /* 저장 못 해도 동작 */ } }
  return site;
}
// 주소 후보들을 좌표로 바꿔 제조소와의 거리를 잰다
async function sgAddrCheck(M, basePt, baseAddr) {
  // 다른 제조소(제조업 허가)는 원래 떨어져 있는 공장이라 '주소 충돌'로 재지 않는다 — 본점·공장등록·연금·지도 장소만
  const cands = ((M.site && M.site.cands) || []).filter((c) => c.full && c.addr && c.state !== 'pick' && c.src !== 'maker');
  // 기준 주소와 글자가 같은 후보는 부르지 않고 0m로 — 그래야 '모두 같은 곳'도 판정에 남는다
  const base0 = sgClean(baseAddr), seen = new Set();
  const list = cands.filter((c) => { const k = sgClean(c.addr); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
  const rows = await mapLimit(list, 2, async (c) => {
    if (sgClean(c.addr) === base0) return { label: c.label, addr: c.addr, m: 0, src: '같은 주소' };
    const p = await sgGeocode(c.addr).catch(() => null);
    return { label: c.label, addr: c.addr, m: p ? Math.round(sgKm(basePt, p) * 1000) : null, src: p ? p.src : null };
  });
  return rows;
}
const SG_TIER = (m) => (m == null ? { lv: 'unk', t: '좌표 없음' } : m <= 50 ? { lv: 'ok', t: '일치' } : m < 1000 ? { lv: 'info', t: '같은 단지' }
  : m < 10000 ? { lv: 'warn', t: '분리 의심' } : { lv: 'bad', t: '본사·공장 분리' });
const sgFmtM = (m) => (m == null ? '—' : m < 1000 ? `${m}m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)}km`);

// 리포트를 그릴 때 부른다 — 이미 있으면 그대로, 없으면 받아서 meta.geo에 담고 다시 그린다
// 부분 실패(건물 윤곽·기준 부지를 못 받음)인지 — 3D 비교가 빠지는 원인이라 짧게 기다렸다 다시 받는다
const sgGeoPartial = (G) => !!(G && !G.err && (!G.site || G.site.bldErr || !G.ref || G.ref.bldErr || !(G.ref.bldgs || []).length));
const _sgDone = new Map();   // 같은 업체를 다시 조회하는 동안 받은 결과를 새 리포트에도 넘겨 준다
function sgEnsure(report, opt) {
  const M = report && report.meta;
  if (!M) return;
  const force = opt && opt.force;
  // 실패한 결과(점검·장애)는 10분, 부분 실패는 1분(최대 3번)이 지나면 다시 받는다 — 예전엔 실패가 리포트에 저장돼 복구 뒤에도 계속 빠졌다
  if (M.geo && M.geo.err && (force || Date.now() - (M.geo.at || 0) > 10 * 60 * 1000)) delete M.geo;
  if (M.geo && sgGeoPartial(M.geo) && (force || ((M.geoTry || 0) < 3 && Date.now() - (M.geo.at || 0) > 60 * 1000))) delete M.geo;
  // 대장과 다른 땅의 필지를 받아 둔 결과(예전 저장본 포함)는 대장 필지번호로 한 번 다시 받는다
  const wrong = (G) => !!(G && G.site && !G.lotTried && sgWrongLot(G.site, M.bld));
  if (M.geo && getProxy() && wrong(M.geo)) delete M.geo;
  if (!M.live || M.geo || !getProxy()) return;
  const key = M.vendor_id || M.vendor_name;
  const addr = (M.bld && M.bld.queried) || M.visit_addr || '';
  // 같은 업체·같은 주소를 방금 받았으면 그대로 쓴다(다시 검색해도 브이월드를 또 부르지 않는다)
  const prev = _sgDone.get(key);
  if (prev && prev.geo.addr === addr && Date.now() - prev.geo.at < 30 * 60 * 1000 && !prev.geo.err && !sgGeoPartial(prev.geo) && !wrong(prev.geo)) {
    M.geo = JSON.parse(JSON.stringify(prev.geo)); sgPatchCross(report); return;
  }
  // 앞선 조회가 아직 진행 중이면 끝난 뒤 지금 리포트로 다시 그린다 — 예전엔 그냥 돌아가 버려,
  // 느린 망(휴대폰)에서 다시 검색하면 새 리포트에 공간정보가 영영 붙지 않아 3D 비교가 사라졌다
  if (_sgBusy.has(key)) { _sgBusy.get(key).then(() => { if (typeof currentReport !== 'undefined' && currentReport === report && !M.geo) render(report, { noScroll: true }); }); return; }
  M.geoTry = (M.geoTry || 0) + 1;
  const job = (async () => {
    let pt = await sgGeocode(addr).catch(() => null);
    if (!pt && M.visit_coord) pt = { lng: M.visit_coord.lng, lat: M.visit_coord.lat, src: '카카오' };
    if (!pt) { M.geo = { err: _sgMaint ? '브이월드 서비스 점검 중' : '공장 주소를 좌표로 바꾸지 못했습니다', at: Date.now() }; return; }
    const [site, ref, addrs] = await Promise.all([
      sgSiteAt(pt, sgPnus(M.bld)[0]), sgRefSite(M.ref_point).catch(() => null), sgAddrCheck(M, pt, addr).catch(() => []),
    ]);
    M.geo = { at: Date.now(), addr, src: pt.src, site, ref, addrs, ...(sgPnus(M.bld).length ? { lotTried: true } : {}) };
    if (!site && _sgMaint) M.geo = { err: '브이월드 서비스 점검 중', at: Date.now() };
  })().catch((e) => {
    // 키 미설정·차단은 조용히 넘어간다(탭은 예전처럼 동작)
    M.geo = { err: e && e.message ? e.message.slice(0, 120) : '공간정보 조회 실패', at: Date.now() };
  }).finally(() => {
    _sgBusy.delete(key);
    if (M.geo && !M.geo.err) _sgDone.set(key, { geo: M.geo });
    sgPatchCross(report);
    try { saveLastReport(report); } catch { /* 저장 못 해도 동작 */ }
    if (typeof currentReport !== 'undefined' && currentReport === report) render(report, { noScroll: true });
    // 부분 실패면 1분 뒤 한 번 더(최대 3번)
    if (sgGeoPartial(M.geo) && (M.geoTry || 0) < 3) setTimeout(() => { if (typeof currentReport !== 'undefined' && currentReport === report) render(report, { noScroll: true }); }, 61 * 1000);
  });
  _sgBusy.set(key, job);
}
// 3D 비교를 못 그리는 이유 — 화면에 그대로 알린다(예전엔 카드가 육면체로만 바뀌어 사라진 것처럼 보였다)
function sg3dWhy(report, B) {
  const M = report.meta || {}, G = M.geo;
  if (B && B.unit) return null;
  if (!G) return _sgBusy.has(M.vendor_id || M.vendor_name) ? { busy: true, text: '브이월드에서 부지·건물 윤곽을 받는 중입니다…' } : { text: '부지·건물 윤곽(브이월드)을 아직 받지 못했습니다.' };
  if (G.err) return { text: `부지·건물 윤곽을 받지 못했습니다 — ${G.err}` };
  if (!G.ref || !(G.ref.bldgs || []).length) return { text: `비교 기준(한국콜마 세종) 건물 윤곽을 받지 못했습니다${G.ref && G.ref.bldErr ? ` — ${G.ref.bldErr}` : ''}.` };
  if (G.site && G.site.bldErr) return { text: `이 공장의 건물 윤곽 조회가 실패했습니다 — ${G.site.bldErr}` };
  if (G.site && sgWrongLot(G.site, B)) return { text: `지도의 필지(${(G.site.parcel && G.site.parcel.addr) || '지번 미상'})가 건축물대장 필지(${B.jibun || ''})와 달라 실제 모양 비교는 하지 않습니다. 대장 면적의 육면체로 비교합니다.`, none: !!G.lotTried };
  if (G.site && !(G.site.bldgs || []).length) return { text: '지도(브이월드 도로명주소 건물)에 이 필지의 건물 윤곽이 없습니다 — 육면체로만 비교합니다.', none: true };
  return null;
}
// 교차 진단의 '주소 정합성'을 좌표 거리로 다시 판정한다(글자만 다른 같은 건물의 오경보를 걷어 낸다)
function sgPatchCross(report) {
  const G = report.meta && report.meta.geo;
  if (!G || G.err || !report.cross_diag) return;
  const items = report.cross_diag.items || (report.cross_diag.items = []);
  // 용도지역 — 주거·상업지역 제조소는 위험 신호로 올린다
  const Z = G.site ? sgZone(G.site.uses || []) : null;
  if (Z && Z.level !== 'unk') {
    const zi = { label: '용도지역', status: Z.level === 'ok' ? 'match' : 'warn', severe: Z.level === 'bad', detail: `${Z.text}${Z.park ? ` · ${Z.park}` : ''}`, geo: true };
    const k = items.findIndex((x) => x.label === '용도지역');
    if (k >= 0) items[k] = zi; else items.push(zi);
    if (Z.level === 'bad' && Array.isArray(report.risk_flags) && !report.risk_flags.some((f) => f.type === '용도지역')) {
      report.risk_flags.push({ type: '용도지역', detail: Z.text });
    }
  }
  if (!G.addrs || !G.addrs.length) { report.cross_diag.warnCount = items.filter((x) => x.status === 'warn').length; return; }
  const i = items.findIndex((x) => x.label === '주소 정합성');
  const rows = G.addrs.filter((r) => r.m != null && !/^제조업 허가/.test(r.label));
  if (!rows.length) return;
  const worst = rows.reduce((a, r) => (r.m > a.m ? r : a));
  const tier = SG_TIER(worst.m);
  const detail = `공장(제조소) 기준 좌표 거리 — ${rows.map((r) => `${r.label} ${sgFmtM(r.m)}(${SG_TIER(r.m).t})`).join(' · ')}`
    + (tier.lv === 'ok' ? ' — 같은 건물(주소 표기만 다름)' : tier.lv === 'info' ? ' — 같은 단지 안' : tier.lv === 'warn' ? ' — 근무지·생산지가 떨어져 있을 수 있음, 방문 때 확인' : ' — 본사와 공장이 분리됐거나 이전한 것으로 보임');
  const item = { label: '주소 정합성', status: tier.lv === 'ok' || tier.lv === 'info' ? 'match' : 'warn', severe: tier.lv === 'bad', detail, geo: true };
  if (i >= 0) items[i] = item; else items.push(item);
  // 글자 비교로 붙었던 '주소 상이' 위험 신호는 좌표로 같은 곳이면 걷는다
  if (item.status === 'match' && Array.isArray(report.risk_flags)) report.risk_flags = report.risk_flags.filter((f) => f.type !== '주소 상이');
  report.cross_diag.warnCount = items.filter((x) => x.status === 'warn').length;
}

// ── 화면 ──
// 공장 면적 탭은 카테고리 카드로 묶는다. 아래 함수들은 카드 본문(html)과, 「!」 버튼 안에 숨길 출처·설명(src)을 따로 돌려준다.
const sgChip = (lv, t) => `<span class="sg-chip ${lv}">${esc(t)}</span>`;
const sgPy = (m2) => Math.round(m2 / 3.305785).toLocaleString();

// 입지 · 부지 — 용도지역 판정 · 산업단지 · 접한 도로 · 공시가 · 증설 여력 · 주소 위치 대조
function sgPlace(report, B) {
  const M = report.meta || {}, G = M.geo;
  if (!M.live) return null;
  if (!G) return getProxy() ? { html: '<p class="at-wait">브이월드에서 용도지역·부지 경계·건물 윤곽을 불러오는 중…</p>', src: [], badge: '' } : null;
  if (G.err) return { html: `<p class="at-wait">${/점검/.test(G.err) ? `브이월드(국토부 공간정보) 서비스가 점검 중이라 입지·부지 정보를 받지 못했습니다. 점검이 끝나면 다시 열 때 자동으로 조회합니다.` : `공간정보를 불러오지 못했습니다 — ${esc(G.err)} (10분 뒤 다시 열면 재조회)`}</p>`, src: [], badge: '' };
  const S = G.site || {}, Z = sgZone(S.uses || []), road = sgRoad(S.uses || []);
  const unit = B && B.unit, plat = B && B.plat;
  const facts = [];
  facts.push(`<div class="sg-f"><span>용도지역</span><b>${esc(Z.zone || '미확인')}</b>${sgChip(Z.level, { ok: '정상 제조소', warn: '확인 필요', bad: '제조소 의심', unk: '미확인' }[Z.level])}</div>`);
  if (Z.park) facts.push(`<div class="sg-f"><span>산업단지</span><b>${esc(Z.park.replace(/\(.*\)/, ''))}</b>${sgChip('ok', '입주')}</div>`);
  facts.push(`<div class="sg-f"><span>접한 도로</span><b>${road ? esc(road.name.replace(/\(폭.*$/, '')) : '도시계획도로 없음'}</b><small>${road ? `폭 ${road.lo ? `${road.lo}~` : ''}${road.hi}m` : '현장 확인'}</small></div>`);
  if (S.parcel && S.parcel.jiga && plat && !unit) {
    const v = S.parcel.jiga * plat;
    facts.push(`<div class="sg-f"><span>부지 공시가 (참고)</span><b>약 ${v >= 1e8 ? `${Math.round(v / 1e8).toLocaleString()}억` : `${Math.round(v / 1e4).toLocaleString()}만`} 원</b><small>${S.parcel.jiga.toLocaleString()}원/㎡</small></div>`);
  }
  if (Z.bcr && plat && B.arch && !unit) {
    const cur = (B.arch / plat) * 100, room = Math.max(0, (Z.bcr / 100) * plat - B.arch);
    facts.push(`<div class="sg-f"><span>증설 여력 (건폐율)</span><b>${room > 0 ? `약 ${sgPy(room)}평` : '여유 없음'}</b><small>현재 ${cur.toFixed(0)}% / 상한 ${Z.bcr}%</small></div>`);
  }
  const lim = Z.limits.length ? `<p class="sg-warn">${ic('tri')}${esc(Z.limits.join(', '))} 저촉 — 증설·폐수 배출에 제약이 있을 수 있습니다</p>` : '';
  const rows = (G.addrs || []).filter((r) => !/^제조업 허가/.test(r.label));      // 예전 저장분에 섞인 다른 제조소
  // 주소 위치 대조는 짧은 막대로 줄여 칸들 오른쪽에 붙인다. 거리가 크게 벌어진 줄은 음영
  const addr = rows.length ? `<div class="sg-addr"><p class="sg-addrh">주소 위치 대조 <small>공장 좌표 기준 거리</small></p><div class="sg-dist">`
    + rows.map((r) => { const t = SG_TIER(r.m); const w = r.m == null ? 0 : Math.max(2, Math.min(100, (Math.log10(Math.max(r.m, 1)) / 5) * 100));
      return `<div class="sg-drow${t.lv === 'warn' || t.lv === 'bad' ? ` hl ${t.lv}` : ''}" title="${esc(r.addr)}"><span>${esc(r.label)}</span><span class="sg-dbar"><i class="${t.lv}" style="width:${w.toFixed(0)}%"></i></span><span class="sg-dm">${sgFmtM(r.m)}</span>${sgChip(t.lv, t.t)}</div>`; }).join('')
    + '</div></div>' : '';
  const uses = S.uses && S.uses.length ? `<details class="sg-uses"><summary>토지이용계획 전체 ${S.uses.length}건</summary><p>${S.uses.map((u) => `${esc(u.name)}<small>(${esc(u.rel)})</small>`).join(' · ')}</p></details>` : '';
  const src = [
    `용도지역·도로·산업단지: 브이월드 토지이용계획 (필지 ${esc((S.parcel && S.parcel.addr) || '미확인')})`,
    S.parcel && S.parcel.jiga ? `공시지가: 브이월드 연속지적도 ${esc(S.parcel.gosi || '')} 공시 × 건축물대장 대지면적 — 시세가 아닌 참고값` : '',
    Z.bcr ? `건폐율 상한 ${Z.bcr}%는 법정 기준입니다 — 지자체 조례·산업단지 관리계획으로 더 낮을 수 있습니다` : '',
    rows.length ? '주소 위치 대조: 후보 주소를 브이월드 지오코딩(못 찾으면 카카오)으로 좌표로 바꿔 거리를 쟀습니다 · 50m 이내 일치 / 1km 미만 같은 단지 / 10km 미만 분리 의심 / 그 이상 본사·공장 분리 · 막대는 로그 눈금' : '',
    `좌표 출처: ${esc(G.src || '브이월드')}`,
  ].filter(Boolean);
  // 칸들과 주소 위치 대조를 한 줄에 나란히 — 칸은 남은 폭에 맞춰 줄고, 대조는 오른쪽 고정 폭
  return { html: `<div class="sg-ttl"><h4 class="at-sub">입지 · 부지</h4><p class="sg-lead ${Z.level}">${esc(Z.text)}</p></div>`
      + `<div class="sg-top${addr ? ' has-addr' : ''}"><div class="sg-facts">${facts.join('')}</div>${addr}</div>${lim}${uses}`, src, titled: true,
    badge: sgChip(Z.level, Z.zone || '용도 미확인') };
}

// 시설 규모 · 연식 — 건축물대장(이미 받은 값)으로. 칸(면적 칸과 같은 모양)과 방문 확인 질문을 따로 준다
function sgScaleInfo(B) {
  if (!B || !B.arch || B.unit) return null;
  const bl = B.bldgs || [];
  const aprs = bl.map((b) => String(b.apr || '')).filter((a) => /^\d{8}$/.test(a)).sort();
  const y0 = aprs.length ? Number(aprs[0].slice(0, 4)) : null, y1 = aprs.length ? Number(aprs[aprs.length - 1].slice(0, 4)) : null;
  const age = y0 ? new Date().getFullYear() - y0 : null;
  const tot = B.factoryTot || B.tot || 0;
  const tier = tot >= 20000 ? '대형' : tot >= 5000 ? '중형' : tot >= 1000 ? '중소형' : tot ? '소형' : '—';
  const floors = Math.max(0, ...bl.map((b) => b.floors || 0)) || null;
  const strct = [...new Set(bl.map((b) => b.strct).filter(Boolean))].slice(0, 2).join('·');
  return { y0, y1, age, tot, tier, floors, strct };
}
function sgScaleStats(B) {
  const I = sgScaleInfo(B);
  if (!I) return [];
  return [
    ['시설 연식', I.age != null ? `${I.age}년` : '—', I.y0 ? `${I.y0} 사용승인${I.y1 && I.y1 !== I.y0 ? ` · 최근 ${I.y1}` : ''}` : '사용승인일 없음'],
    ['층 구성', I.floors ? `지상 ${I.floors}층` : '—', I.strct || '구조 미상'],
    ['규모 구간', I.tier, `${B.factoryTot ? '공장 ' : ''}연면적 기준`],
  ];
}
function sgScaleAsks(B) {
  const I = sgScaleInfo(B);
  if (!I) return '';
  const asks = [];
  if (I.age != null && I.age >= 15) asks.push(`${I.y0}년 준공 ${I.age}년차 — 공조·정제수·배관 설비 교체 이력`);
  if (I.y1 && I.y0 && I.y1 - I.y0 >= 3) asks.push(`${I.y1}년 증축(최초 ${I.y0}년) — 당시 늘린 물량·고객사`);
  if (I.floors && I.floors >= 3) asks.push(`지상 ${I.floors}층 — 층별 공정 배치와 화물 엘리베이터 용량`);
  if (I.tot) asks.push(`대장 연면적 ${Math.round(I.tot).toLocaleString()}㎡ — 실제 생산 라인 수와 일 생산량`);
  return asks.length ? `<div class="sg-askbox"><b>방문 때 확인</b><ul class="sg-asks">${asks.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : '';
}

// 화물차 예상에 붙일 보강 — 진입 도로 · 마당 회차 원
function sgTruckExtra(report) {
  const G = report.meta && report.meta.geo;
  if (!G || !G.site) return null;
  const road = sgRoad(G.site.uses || []), rm = sgRoadMax(road);
  const B = report.meta.bld && report.meta.bld.arch ? report.meta.bld : null;
  const g = B && B.unit ? null : sgMineModel(G.site, B);
  const yard = g ? sgYard(g) : null;
  return { road, rm, turn: yard ? yard.turn : null, yard, est: g ? g.bldgs.filter((b) => b.est) : [] };
}

// ── 3D 규모 비교 ── 브이월드 건물 윤곽을 지상 층수만큼 세워 한국콜마 세종 건물과 같은 축척으로 나란히(또는 겹쳐) 본다.
// 라이브러리 없이 캔버스에 직교 투영으로 그린다. 끌면 돌아가고, 위아래로 끌면 내려다보는 각도가 바뀐다.
const SG_FLOOR_M = 4.5;          // 공장 한 층 높이 가정
const SG_Z0 = 1;                 // 처음 배율 — 전체가 다 보이게 맞춘다. 크게 보이도록 확대 대신 화면(캔버스)을 키웠다
// 지도(브이월드)에 없는 동을 건축물대장으로 채운다 — 한국콜마 세종 관정리 732는 도로명주소 건물 윤곽(LT_C_SPBD)에
// 3동만 있고, GIS건물통합정보(WFS)에는 이 필지 건물이 아예 없다(2026-11 확인). 대장에는 동마다 건축면적·층수가 있으므로
// 지도에 그려진 동과 면적으로 짝을 짓고, 짝이 없는 동은 부지의 빈 땅에 같은 면적·층수의 상자로 세운다(위치는 추정 → 점선).
function sgFillFromRegister(g, reg) {
  if (!g || !g.parcel || !reg || !Array.isArray(reg.bldgs)) return [];
  const list = reg.bldgs.filter((b) => b.arch >= 20).map((b) => ({ ...b, used: false })).sort((a, b) => b.arch - a.arch);
  // ⓪ 지도 윤곽을 다 더해도 대장의 가장 큰 동보다 작으면, 그 윤곽들은 큰 동 하나가 여러 조각으로 그려진 것이다
  //    (한국콜마 세종: 지도 3조각 1,839평 = 대장 '공장동' 3,791평의 일부). 큰 동을 또 세우면 이중으로 센다.
  const mapSum = g.bldgs.reduce((a, d) => a + sgArea(d.pts), 0);
  if (list[0] && mapSum < list[0].arch * 1.2) { list[0].used = true; g.mainOf = { name: list[0].dong || list[0].name || '주 건물', arch: list[0].arch, floors: list[0].floors || null, cover: mapSum / list[0].arch }; }
  // ① 지도에 있는 동과 짝 — 면적 차이 35% 이내, 층수가 같으면 우선
  g.bldgs.forEach((d) => {
    if (g.mainOf && sgArea(d.pts) > list[0].arch * 0.5) return;   // 큰 동의 조각
    const a = sgArea(d.pts);
    let best = null, bs = Infinity;
    list.forEach((r) => {
      if (r.used) return;
      const diff = Math.abs(r.arch - a) / Math.max(r.arch, a);
      if (diff > 0.35) return;
      const sc = diff + (r.floors && d.floors && r.floors !== d.floors ? 0.15 : 0);
      if (sc < bs) { bs = sc; best = r; }
    });
    if (best) { best.used = true; d.regOf = best; }
  });
  const miss = list.filter((r) => !r.used);
  if (!miss.length) return [];
  // ② 부지를 가장 큰 동의 방향으로 돌려 격자를 만들고, 건물(+여유 4m)이 없는 칸에 직사각형을 넣는다
  const big = g.bldgs.slice().sort((a, b) => sgArea(b.pts) - sgArea(a.pts))[0];
  let th = 0;
  if (big) { let L = 0; big.pts.forEach((p, i) => { const q = big.pts[(i + 1) % big.pts.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > L) { L = l; th = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); }
  const c = Math.cos(-th), sn = Math.sin(-th), rot = ([x, y]) => [x * c - y * sn, x * sn + y * c];
  const back = ([x, y]) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)];
  const P = g.parcel.map(rot), Bs = g.bldgs.map((b) => b.pts.map(rot));
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0;
  const cell = Math.max(1, Math.max(W, H) / 160), nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1;
  const inside = (pt, poly) => { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ins = !ins; } return ins; };
  const occ = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const pt = [x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell];
    occ[j * nx + i] = !inside(pt, P) || Bs.some((b) => inside(pt, b)) ? 1 : 0;
  }
  const grow = (k) => { // 건물 둘레 여유(통로) — 막힌 칸을 k칸 넓힌다
    const o2 = occ.slice();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (occ[j * nx + i]) for (let dj = -k; dj <= k; dj++) for (let di = -k; di <= k; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < nx && b < ny) o2[b * nx + a] = 1; }
    return o2;
  };
  let free = grow(Math.max(1, Math.round(4 / cell)));
  const cen = Bs.length ? Bs.flat().reduce((s2, p) => [s2[0] + p[0], s2[1] + p[1]], [0, 0]).map((v) => v / Bs.flat().length) : [x0 + W / 2, y0 + H / 2];
  const out = [];
  miss.forEach((r) => {
    // 미리 합(누적합)으로 직사각형 안에 막힌 칸이 있는지 바로 센다
    const S = new Int32Array((nx + 1) * (ny + 1));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S[(j + 1) * (nx + 1) + i + 1] = free[j * nx + i] + S[j * (nx + 1) + i + 1] + S[(j + 1) * (nx + 1) + i] - S[j * (nx + 1) + i];
    const blocked = (i, j, w, h) => S[(j + h) * (nx + 1) + i + w] - S[j * (nx + 1) + i + w] - S[(j + h) * (nx + 1) + i] + S[j * (nx + 1) + i];
    let hit = null;
    for (const [asp, k] of [[1.6, 1], [1.6, 0], [1, 1], [2.4, 1], [1, 0.85], [1.6, 0.7]]) {
      for (const swap of [false, true]) {
        const A = r.arch * k * k, wm = Math.sqrt(A * asp), hm = A / wm;
        const w = Math.max(1, Math.round((swap ? hm : wm) / cell)), h = Math.max(1, Math.round((swap ? wm : hm) / cell));
        if (w >= nx || h >= ny) continue;
        let bd = Infinity;
        for (let j = 0; j + h <= ny; j++) for (let i = 0; i + w <= nx; i++) {
          if (blocked(i, j, w, h)) continue;
          const d = Math.hypot(x0 + (i + w / 2) * cell - cen[0], y0 + (j + h / 2) * cell - cen[1]);
          if (d < bd) { bd = d; hit = { i, j, w, h, k }; }
        }
        if (hit) break;
      }
      if (hit) break;
    }
    if (!hit) return;
    for (let j = hit.j; j < hit.j + hit.h; j++) for (let i = hit.i; i < hit.i + hit.w; i++) occ[j * nx + i] = 1;
    free = grow(Math.max(1, Math.round(4 / cell)));
    const ax = x0 + hit.i * cell, ay = y0 + hit.j * cell, bx = ax + hit.w * cell, by = ay + hit.h * cell;
    out.push({ pts: [[ax, ay], [bx, ay], [bx, by], [ax, by]].map(back), floors: r.floors || 1, est: true, name: r.dong || r.name || '', purpose: r.purpose, arch: r.arch, shrunk: hit.k < 1 });
  });
  return out;
}
function sg3dData(report, B) {
  const G = report.meta && report.meta.geo;
  if (!G || !G.site || !G.ref || !(G.ref.bldgs || []).length) return null;
  const R = G.ref, S = G.site, unit = B && B.unit;
  const open = (ring) => (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring);
  const ro = sgCentroid(R.parcel && R.parcel.ring ? R.parcel.ring : R.bldgs.flatMap((b) => b.ring)), rM = sgM(ro);
  const ref = { o: ro, parcel: R.parcel && R.parcel.ring ? open(R.parcel.ring).map(rM) : null,
    bldgs: R.bldgs.map((b) => ({ pts: open(b.ring).map(rM), floors: b.floors || 1 })) };
  // 지도에 없는 동은 건축물대장 면적·층수로 채운다(위치 추정)
  const regRef = typeof refBldCached === 'function' ? refBldCached() : null;
  const est = sgFillFromRegister(ref, regRef);
  ref.mapN = ref.bldgs.length; ref.estN = est.length; ref.mainOf = ref.mainOf || null;
  // 층수는 대장이 기준이다 — 지도(도로명주소 건물) 층수는 오래됐거나 일부 동만 반영된다
  // (한국콜마 세종 공장동: 지도 3층 ↔ 대장 지상 4층). 큰 동의 조각은 그 동의 대장 층수로, 짝지은 동은 짝의 층수로 맞춘다.
  ref.bldgs.forEach((b) => {
    if (b.est) return;
    const f = b.regOf ? b.regOf.floors : ref.mainOf ? ref.mainOf.floors : null;
    if (f && f !== b.floors) { b.mapFloors = b.floors; b.floors = f; }
  });
  ref.bldgs = ref.bldgs.concat(est);
  let mine;
  if (unit) {
    const a = unit.area && unit.area.excl;
    if (!a) return null;
    const s = Math.sqrt(a) / 2;
    mine = { o: null, parcel: null, unit: true, bldgs: [{ pts: [[-s, -s], [s, -s], [s, s], [-s, s]], floors: 1 }] };
  } else {
    const g0 = sgMineModel(S, B);
    if (!g0) return null;
    // 브이월드 층수가 비면(전부 1층 이하·대장 짝 없음) 건축물대장의 평균 층수(연면적 ÷ 건축면적)로 채운다
    const avgF = B && B.arch && B.tot ? Math.max(1, Math.min(15, Math.round(B.tot / B.arch))) : 1;
    const noF = g0.bldgs.filter((b) => !b.est).every((b) => !b.floors || b.floors <= 1) && avgF > 1;
    mine = { ...g0, estF: noF ? avgF : null, bldgs: g0.bldgs.map((b) => ({ ...b, floors: b.est ? b.floors || 1 : noF ? avgF : (b.floors || 1) })) };
    mine.yard = sgYard(g0);
  }
  const sum = (g) => g.bldgs.reduce((a, b) => a + sgArea(b.pts), 0);
  const gfa = (g) => g.bldgs.reduce((a, b) => a + sgArea(b.pts) * (b.floors || 1), 0);
  const top = (g) => Math.max(...g.bldgs.map((b) => b.floors || 1));
  const regTop = regRef && Array.isArray(regRef.bldgs) ? Math.max(0, ...regRef.bldgs.map((b) => b.floors || 0)) : 0;
  return { ref, mine, stat: { refFoot: sum(ref), myFoot: sum(mine), refGfa: gfa(ref), myGfa: gfa(mine), refTop: Math.max(top(ref), regTop), myTop: top(mine) } };
}
function sg3dHtml(report, B) {
  const D = sg3dData(report, B);
  if (!D) return null;
  const nm = stripCorp(report.meta.vendor_name || '') || '조회 업체', unit = B && B.unit;
  // 숫자는 건축물대장 기준으로 맞춘다. 브이월드 건물 윤곽은 도로명주소가 붙은 동만 있어 일부가 빠진다
  // (한국콜마 세종 관정리 732: 지도 3동 1,839평 ↔ 대장 건축면적 3,832평 · 연면적 10,813평 — 절반 이하).
  // 그림은 지도에 있는 동으로 그리고, 바닥·연면적 비교와 '콜마 대비 %'는 대장 값으로 낸다(직육면체 비교와 같은 기준).
  const reg = typeof refBldCached === 'function' ? refBldCached() : null;
  const st = { ...D.stat };
  const cov = reg && reg.arch ? D.ref.bldgs.filter((b) => !b.est).reduce((a, b) => a + sgArea(b.pts), 0) / reg.arch : null;
  if (reg && reg.arch) { st.refFoot = reg.arch; st.refGfa = reg.tot || D.stat.refGfa; }
  if (!unit && B && B.arch) { st.myFoot = B.arch; st.myGfa = B.tot || D.stat.myGfa; }
  const estB = D.ref.bldgs.filter((b) => b.est), mapFoot = D.ref.bldgs.filter((b) => !b.est).reduce((a, b) => a + sgArea(b.pts), 0);
  // 그림을 어떻게 세웠는지 — 기본은 접어 두고, 펼치면 한 줄씩 풀어 쓴다
  const covNote = estB.length
    ? `<details class="s3-cov"><summary>한국콜마 그림은 건축물대장 ${estB.length + (D.ref.mainOf ? 1 : D.ref.mapN)}동 기준 · 점선 ${estB.length}동은 위치 추정 <span>자세히</span></summary><ul>`
      + `<li><b>기준 자료</b> — 한국콜마 세종(관정리 732) 필지의 건축물대장에는 ${estB.length + (D.ref.mainOf ? 1 : D.ref.mapN)}개 동이 올라 있습니다. 그림의 동 수·바닥 면적·층수는 이 대장 값을 따릅니다.</li>`
      + (D.ref.mainOf ? `<li><b>본동</b> — 지도(브이월드)에는 건물 윤곽이 ${D.ref.mapN}조각으로 나뉘어 그려져 있는데, 이 조각들은 대장의 <b>${esc(D.ref.mainOf.name)}</b>(건축면적 ${sgPy(D.ref.mainOf.arch)}평${D.ref.mainOf.floors ? `, 지상 ${D.ref.mainOf.floors}층` : ''}) 한 동으로 봤습니다. 지도 윤곽은 이 동 건축면적의 ${Math.round(D.ref.mainOf.cover * 100)}%만 덮고 있어, 실제 건물은 그림보다 넓습니다.</li>` : '')
      + `<li><b>지도에 없는 동</b> — ${estB.map((b) => `${esc(b.name || '부속동')}(${sgPy(b.arch || sgArea(b.pts))}평 · ${b.floors}층)`).join(', ')}은 지도에 윤곽이 없습니다. 대장의 건축면적과 층수만큼의 상자를 부지 안 빈 땅에 세웠습니다.</li>`
      + '<li><b>점선 상자</b> — 크기와 높이는 대장 값이지만, 놓인 위치와 모양은 추정입니다. 실제 배치는 위성 사진이나 방문 때 확인하세요.</li>'
      + `<li><b>숫자</b> — 오른쪽의 바닥 면적·연면적·「콜마 대비 %」는 그림이 아니라 대장 값으로 계산합니다.</li></ul></details>`
    : cov != null && cov < 0.8 ? `<details class="s3-cov"><summary>지도에 그려진 한국콜마 건물은 대장 건축면적의 ${Math.round(cov * 100)}% <span>자세히</span></summary><ul><li>지도에는 ${D.ref.bldgs.length}동 ${sgPy(D.stat.refFoot)}평만 그려져 있고, 건축물대장 건축면적은 ${sgPy(reg.arch)}평입니다.</li><li>그림은 지도에 있는 동만 보여 주고, 숫자는 대장 기준입니다.</li></ul></details>` : '';
  const pct = (a, b) => (b ? `${Math.max(1, Math.round((a / b) * 100))}%` : '—');
  const bar = (lab, a, b, unitTxt) => {
    const mx = Math.max(a, b) || 1;
    return `<div class="s3-row"><span class="s3-l">${lab}</span><div class="s3-bars"><div class="s3-b m"><i style="width:${Math.max(1.5, (a / mx) * 100).toFixed(1)}%"></i><em>${unitTxt(a)}</em></div>`
      + `<div class="s3-b k"><i style="width:${Math.max(1.5, (b / mx) * 100).toFixed(1)}%"></i><em>${unitTxt(b)}</em></div></div></div>`;
  };
  const html = `<div class="s3"><div class="s3-stage"><canvas class="s3-cv" role="img" aria-label="${esc(nm)} 건물과 한국콜마 세종 건물을 같은 축척 3D로 나란히 세운 그림"></canvas>`
    + `<div class="s3-ctl"><button type="button" class="nb-btn sm" data-s3="side" aria-pressed="true">위아래로</button><button type="button" class="nb-btn sm" data-s3="over" aria-pressed="false">겹쳐 보기</button><button type="button" class="nb-btn sm" data-s3="reset">처음 시점</button>${D.mine.yard ? '<button type="button" class="nb-btn sm" data-s3="yard">마당 보기</button>' : ''}<button type="button" class="nb-btn sm dark" data-s3="explode">층별로 펼쳐 보기</button></div>`
    + `<div class="s3-zoom"><button type="button" class="nb-btn sm" data-s3="in" aria-label="확대">+</button><button type="button" class="nb-btn sm" data-s3="out" aria-label="축소">−</button></div>`
    + `<span class="s3-hint">끌어서 돌리기 · 누르면 층별로 펼쳐 보기 · +− 확대</span></div>`
    + `<div class="s3-side"><p class="s3-head"><b>${esc(nm)}</b>의 바닥 면적은 한국콜마 세종의 <em>${pct(st.myFoot, st.refFoot)}</em>${unit ? ` (${esc(unitName(unit))})` : ''}</p>`
    + `<div class="s3-legend"><span><i class="s3-sw m"></i>${esc(nm)}${unit ? ` ${esc(unitName(unit))}` : ` ${D.mine.bldgs.length}동`}</span><span><i class="s3-sw k"></i>한국콜마 세종 ${D.ref.bldgs.length}동${D.ref.estN ? ` <small>(점선 ${D.ref.estN}동 위치 추정)</small>` : ''}</span>`
    + (D.mine.yard ? `<span><i class="s3-sw y"></i>마당 · 차가 쓸 수 있는 트인 땅 약 ${sgPy(D.mine.yard.usable)}평</span><span><i class="s3-sw n"></i>좁은 띠(폭 ${SG_LANE_W}m 미만) 약 ${sgPy(D.mine.yard.free - D.mine.yard.usable)}평 · 점선 원 = 회차 반경 ${D.mine.yard.turn.r}m</span>` : '')
    + (D.mine.estN ? `<span><small>${esc(nm)} 점선 ${D.mine.estN}동 — 지도에 없는 대장 동(위치 추정)</small></span>` : '') + '</div>'
    + bar('바닥 면적', st.myFoot, st.refFoot, (v) => `${sgPy(v)}평`)
    + bar(reg ? '연면적' : '추정 연면적', st.myGfa, st.refGfa, (v) => `${sgPy(v)}평`)
    + bar('최고 층수', st.myTop, st.refTop, (v) => `${v}층`)
    + covNote + '</div></div>';
  const src = ['건물 모양·지상 층수: 브이월드 건물 윤곽(도로명주소 건물) — 도로명주소가 없는 동(부속 창고 등)은 지도에 없어, 한국콜마는 건축물대장의 동별 건축면적·층수로 빈 땅에 세워 채웠습니다(점선 = 위치 추정)',
    `바닥 면적·연면적 수치: ${reg ? '건축물대장(총괄표제부) 기준 — 직육면체 비교와 같은 값' : '브이월드 윤곽 기준(대장 기준값을 아직 받지 못함)'}`,
    '한국콜마 기준: 세종 산단길 22-17(관정리 732) 필지의 모든 동(건축물대장 기준)', `높이는 층수 × ${SG_FLOOR_M}m로 가정했습니다`,
    D.ref.bldgs.some((b) => b.mapFloors) ? `한국콜마 층수는 건축물대장 기준입니다(지도 ${[...new Set(D.ref.bldgs.filter((b) => b.mapFloors).map((b) => b.mapFloors))].join('·')}층 → 대장 지상 ${[...new Set(D.ref.bldgs.filter((b) => b.mapFloors).map((b) => b.floors))].join('·')}층)` : '',
    unit ? `오피스형 건물 입주사라 건물 전체 대신 ${unit.fl ? '입주 층 바닥면적' : '호실 전용면적'}만큼의 한 층짜리 상자로 그렸습니다` : '',
    D.mine.yard ? `마당: 필지 경계에서 건물(지도 윤곽 + 지도에 없는 대장 동의 추정 상자)을 뺀 빈 땅. 주황 = 폭 ${SG_LANE_W}m 원이 지나가는 트인 땅(차가 서고 돌 수 있는 곳), 회색 = 건물 사이·담장 옆 좁은 띠. 겹쳐 보기에서는 숨깁니다` : '',
    D.mine.estF ? `브이월드에 층수가 없어 건축물대장 평균 층수(연면적 ÷ 건축면적 ≈ ${D.mine.estF}층)로 세웠습니다` : ''].filter(Boolean);
  return { html, src, D, badge: sgChip('info', `콜마 대비 ${pct(st.myFoot, st.refFoot)}`) };
}
// 위성영상 — 무리(g)의 부지·건물을 덮는 브이월드 위성 타일을 한 장으로 이어 붙인다(프록시 service=vwTile).
// 지붕과 마당에 실제 사진을 입혀 '상자'가 아니라 그 공장처럼 보이게 한다. 못 받으면 단색으로 그린다.
async function sg3dSat(g) {
  if (!g || !g.o || g.unit || typeof buildProxyUrl !== 'function' || !getProxy()) return null;
  const pts = (g.parcel || []).concat(g.bldgs.flatMap((b) => b.pts));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const pad = 12, mx0 = Math.min(...xs) - pad, mx1 = Math.max(...xs) + pad, my0 = Math.min(...ys) - pad, my1 = Math.max(...ys) + pad;
  const kx = Math.cos(g.o[1] * Math.PI / 180) * 111320, ky = 110540;
  const lonOf = (mx) => g.o[0] + mx / kx, latOf = (my) => g.o[1] + my / ky;
  const z = Math.max(mx1 - mx0, my1 - my0) > 700 ? 17 : 18;
  const W2 = 256 * 2 ** z;
  const wx = (lon) => ((lon + 180) / 360) * W2;
  const wy = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * W2; };
  const tx0 = Math.floor(wx(lonOf(mx0)) / 256), tx1 = Math.floor(wx(lonOf(mx1)) / 256);
  const ty0 = Math.floor(wy(latOf(my1)) / 256), ty1 = Math.floor(wy(latOf(my0)) / 256);
  const nX = tx1 - tx0 + 1, nY = ty1 - ty0 + 1;
  if (nX * nY > 40) return null;
  const cv = document.createElement('canvas'); cv.width = nX * 256; cv.height = nY * 256;
  const cx = cv.getContext('2d');
  const jobs = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) jobs.push([tx, ty]);
  let ok = 0;
  await mapLimit(jobs, 6, async ([tx, ty]) => {
    try {
      const r = await fetch(buildProxyUrl({ service: 'vwTile', z: String(z), x: String(tx), y: String(ty) }));
      if (!r.ok || !/image/.test(r.headers.get('content-type') || '')) return;
      const bm = await createImageBitmap(await r.blob());
      cx.drawImage(bm, (tx - tx0) * 256, (ty - ty0) * 256); ok++;
    } catch { /* 빈 칸 */ }
  });
  if (!ok) return null;
  // 미터(동·북) → 이미지 픽셀은 이 좁은 범위에서 직선 관계다 — 원점 값과 1m당 변화량만 둔다
  const X0 = wx(lonOf(0)) - tx0 * 256, Y0 = wy(latOf(0)) - ty0 * 256;
  return { cv, X0, Y0, ax: wx(lonOf(1)) - wx(lonOf(0)), ay: wy(latOf(1)) - wy(latOf(0)) };
}
// 캔버스 그리기 — st: { yaw, pitch, mode, zoom }
function sg3dDraw(cv, D, st) {
  const W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const css = getComputedStyle(cv), col = (v, d) => (css.getPropertyValue(v).trim() || d);
  const rgb = (h) => { const m = String(h).match(/^#([0-9a-f]{6})$/i); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : [128, 128, 128]; };
  const kRGB = [148, 152, 160], mRGB = rgb(col('--accent', '#2f6df6')), line = col('--faint', '#9aa1ab'), txt = col('--text', '#1a1d21');
  const bb = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
  const all = (g) => g.bldgs.flatMap((b) => b.pts).concat(g.parcel || []);
  const rb = bb(all(D.ref)), mb = bb(all(D.mine));
  const over = st.mode === 'over';
  let off;
  if (over) {
    // 겹쳐 보기 — 업체 건물들의 가운데를 한국콜마에서 가장 큰 건물의 가운데에 포갠다
    const big = (D.ref.bldgs.filter((b) => !b.est).length ? D.ref.bldgs.filter((b) => !b.est) : D.ref.bldgs).slice().sort((a, b) => sgArea(b.pts) - sgArea(a.pts))[0];
    const kb = bb(big.pts), vb = bb(D.mine.bldgs.flatMap((b) => b.pts));
    off = [(kb[0] + kb[1]) / 2 - (vb[0] + vb[1]) / 2, (kb[2] + kb[3]) / 2 - (vb[2] + vb[3]) / 2];
  } else {
    // 위아래 — 콜마를 위(북쪽), 업체를 아래(남쪽)에 가운데 맞춰 둔다
    off = [(rb[0] + rb[1]) / 2 - (mb[0] + mb[1]) / 2, rb[2] - mb[3] - Math.max(14, (rb[3] - rb[2]) * 0.12)];
  }
  const groups = [{ g: D.ref, o: [0, 0], rgbc: kRGB, a: 1, key: 'k', sat: D._sat && D._sat.k }, { g: D.mine, o: off, rgbc: mRGB, a: over ? 0.62 : 0.95, key: 'm', sat: D._sat && D._sat.m }];
  const allX = [rb[0], rb[1], ...(over ? [] : [mb[0] + off[0], mb[1] + off[0]])], allY = [rb[2], rb[3], ...(over ? [] : [mb[2] + off[1], mb[3] + off[1]])];
  const fx = (Math.min(...allX) + Math.max(...allX)) / 2, fy = (Math.min(...allY) + Math.max(...allY)) / 2;
  const Rxy = Math.max(...allX.map((x) => Math.abs(x - fx)), ...allY.map((y) => Math.abs(y - fy))) * 1.08 || 50;
  // 확대할수록 화면 가운데를 조회 업체 쪽으로 옮긴다 — 크게 볼 때 보고 싶은 건 업체 건물이다
  const zm = st.zoom || SG_Z0, pull = zm > SG_Z0 ? Math.min(1, (zm / SG_Z0 - 1) * 1.2) : 0;
  const cx0 = fx + ((mb[0] + mb[1]) / 2 + off[0] - fx) * pull, cy0 = fy + ((mb[2] + mb[3]) / 2 + off[1] - fy) * pull;
  const maxZ = Math.max(...[D.ref, D.mine].flatMap((g) => g.bldgs.map((b) => (b.floors || 1) * SG_FLOOR_M)));
  const ct = Math.cos(st.yaw), sn = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
  const scale = Math.min(W / (2 * Rxy), H / (2 * Rxy * sp + maxZ * cp)) * 0.96 * zm;
  const P = ([x, y, z]) => { const X = x - cx0, Y = y - cy0; const xr = X * ct - Y * sn, yr = X * sn + Y * ct;
    return { x: W / 2 + xr * scale, y: H / 2 - (yr * sp + z * cp - maxZ * cp / 2) * scale, d: yr * cp - z * sp }; };
  const path = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
  const poly = (pts, fill, stroke, dash) => { path(pts); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.setLineDash(dash || []); c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); c.setLineDash([]); } };
  const shade = (rgbc, k, a) => `rgba(${rgbc.map((v) => Math.round(Math.min(255, v * k))).join(',')},${a})`;
  // 위성 사진을 높이 z의 평면에 붙인다 — 이미지 픽셀 → 화면의 아핀 변환을 만들어 clip 안에 그린다
  const texture = (S, o, z, clipPts, alpha) => {
    if (!S) return;
    const mOf = (ix, iy) => [(ix - S.X0) / S.ax + o[0], (iy - S.Y0) / S.ay + o[1]];
    const p00 = P([...mOf(0, 0), z]), p10 = P([...mOf(1, 0), z]), p01 = P([...mOf(0, 1), z]);
    c.save(); path(clipPts); c.clip();
    c.globalAlpha = alpha;
    c.setTransform(dpr * (p10.x - p00.x), dpr * (p10.y - p00.y), dpr * (p01.x - p00.x), dpr * (p01.y - p00.y), dpr * p00.x, dpr * p00.y);
    c.drawImage(S.cv, 0, 0);
    c.restore(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // 땅 — 부지(위성 사진, 없으면 옅은 색)와 경계. 겹쳐 보기에서는 업체 부지는 그리지 않는다(콜마 위에 포개므로)
  groups.forEach(({ g, o, rgbc, sat, key }) => {
    if (!g.parcel || (over && key === 'm')) return;
    const gp = g.parcel.map(([x, y]) => P([x + o[0], y + o[1], 0]));
    if (sat) texture(sat, o, 0, gp, 0.9); else poly(gp, shade(rgbc, 1.6, 0.1), null);
    poly(gp, null, key === 'm' ? shade(mRGB, 1, 0.9) : line, [4, 3]);
  });
  // 마당 — 조회 업체 부지의 빈 땅. 차가 쓸 수 있는 트인 땅(주황)과 좁은 띠(빗금 회색), 회차 원(점선)
  const Y = D.mine.yard;
  if (Y && !over && st.yard !== false) {
    const o = off;
    const fillRuns = (u, style) => {
      c.beginPath();
      Y.runs.forEach((r) => { if (r[4] !== u) return; const q = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(([x, y]) => P([x + o[0], y + o[1], 0.05]));
        c.moveTo(q[0].x, q[0].y); c.lineTo(q[1].x, q[1].y); c.lineTo(q[2].x, q[2].y); c.lineTo(q[3].x, q[3].y); c.closePath(); });
      c.fillStyle = style; c.fill();
    };
    fillRuns(0, 'rgba(120,126,136,0.38)');
    fillRuns(1, 'rgba(245,158,11,0.5)');
    if (Y.turn && Y.turn.r > 0.5) {
      const pts = []; for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; pts.push(P([Y.turn.c[0] + o[0] + Math.cos(a) * Y.turn.r, Y.turn.c[1] + o[1] + Math.sin(a) * Y.turn.r, 0.1])); }
      poly(pts, null, 'rgba(180,83,9,0.95)', [5, 3]);
    }
  }
  // 건물 — 먼 것부터. 겹쳐 보기에서는 콜마를 다 그린 뒤 업체를 위에 반투명으로
  const L = [Math.cos(-0.8), Math.sin(-0.8)];
  const mk = ({ g, o, rgbc, a, key, sat }) => g.bldgs.map((b) => {
    const pts = b.pts.map(([x, y]) => [x + o[0], y + o[1]]), floors = b.floors || 1, h = floors * SG_FLOOR_M;
    const cen = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
    return { pts, h, floors, rgbc, a: b.est ? a * 0.72 : a, key, sat, o, d: P([cen[0], cen[1], 0]).d, dash: (key === 'm' && D.mine.unit) || !!b.est };
  });
  const sortD = (arr) => arr.sort((p, q) => q.d - p.d);
  const bl = over ? [...sortD(mk(groups[0])), ...sortD(mk(groups[1]))] : sortD([...mk(groups[0]), ...mk(groups[1])]);
  bl.forEach((b) => {
    const edge = shade(b.rgbc, 0.45, Math.min(1, b.a + 0.1));
    const walls = b.pts.map((p, i) => { const q = b.pts[(i + 1) % b.pts.length];
      const quad = [P([p[0], p[1], 0]), P([q[0], q[1], 0]), P([q[0], q[1], b.h]), P([p[0], p[1], b.h])];
      const nx = q[1] - p[1], ny = -(q[0] - p[0]), nl = Math.hypot(nx, ny) || 1;
      return { p, q, quad, d: quad.reduce((s, v) => s + v.d, 0) / 4, k: 0.62 + 0.3 * Math.abs((nx * L[0] + ny * L[1]) / nl) };
    }).sort((p, q) => q.d - p.d);
    walls.forEach((w) => {
      poly(w.quad, shade(b.rgbc, w.k, b.a), edge, b.dash ? [4, 3] : null);
      // 층마다 가는 줄 — 몇 층짜리인지 눈으로 센다
      if (b.floors > 1 && !b.dash) {
        c.strokeStyle = shade(b.rgbc, 0.55, 0.35 * b.a); c.lineWidth = 0.7; c.beginPath();
        for (let f = 1; f < b.floors; f++) { const z = f * SG_FLOOR_M, a1 = P([w.p[0], w.p[1], z]), a2 = P([w.q[0], w.q[1], z]); c.moveTo(a1.x, a1.y); c.lineTo(a2.x, a2.y); }
        c.stroke();
      }
    });
    const roof = b.pts.map(([x, y]) => P([x, y, b.h]));
    if (b.sat && !b.dash) {
      poly(roof, shade(b.rgbc, 1.1, b.a), null);
      texture(b.sat, b.o, b.h, roof, b.key === 'm' && over ? 0.75 : 0.95);
      // 업체 지붕은 파란 기운을 남겨 콜마와 구분한다
      if (b.key === 'm') poly(roof, shade(mRGB, 1, over ? 0.35 : 0.22), null);
      poly(roof, null, edge);
    } else poly(roof, shade(b.rgbc, 1.18, b.a), edge, b.dash ? [4, 3] : null);
  });
  // 이름표 — 무리마다 가장 높은 건물 위
  c.font = '600 12px system-ui, sans-serif'; c.textAlign = 'center';
  [['k', '한국콜마 세종'], ['m', st.label || '조회 업체']].forEach(([key, t]) => {
    const g = bl.filter((b) => b.key === key); if (!g.length) return;
    const hi = g.reduce((a, b) => (b.h > a.h ? b : a));
    const cen = hi.pts.reduce((s, p) => [s[0] + p[0] / hi.pts.length, s[1] + p[1] / hi.pts.length], [0, 0]);
    const pt = P([cen[0], cen[1], hi.h]);
    const y = Math.max(14, pt.y - 8 - (over && key === 'm' ? 18 : 0));
    const w = c.measureText(t).width + 10;
    c.fillStyle = 'rgba(255,255,255,.82)'; c.fillRect(pt.x - w / 2, y - 12, w, 16);
    c.fillStyle = key === 'm' ? shade(mRGB, 0.8, 1) : '#1a1d21'; c.fillText(t, pt.x, y);
  });
  // 축척 막대
  const bar = [10, 20, 50, 100, 200].find((v) => v * scale >= 50) || 200;
  c.fillStyle = txt; c.fillRect(12, H - 14, bar * scale, 3); c.font = '11px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(`${bar}m`, 12, H - 19);
}
function sgBind3d(root, D, label) {
  const cv = root.querySelector('.s3-cv'); if (!cv || !D) return;
  const st = { yaw: -0.18, pitch: 0.95, mode: 'side', label, zoom: SG_Z0 };
  const draw = () => sg3dDraw(cv, D, st);
  let drag = null;
  const openEx = () => { const R = typeof currentReport !== 'undefined' ? currentReport : null; if (R && typeof exOpen === 'function') exOpen(R); };
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, moved: 0 }; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y)); st.yaw = drag.yaw + (e.clientX - drag.x) * 0.01; st.pitch = Math.max(0.2, Math.min(1.5, drag.pitch - (e.clientY - drag.y) * 0.008)); draw(); });
  const end = () => { drag = null; cv.classList.remove('drag'); };
  // 끌지 않고 누르기만 하면 층별 분해 보기로 펼친다
  cv.addEventListener('pointerup', () => { const tap = drag && drag.moved < 5; end(); if (tap) openEx(); }); cv.addEventListener('pointercancel', end);
  root.querySelectorAll('[data-s3]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.s3;
    if (k === 'explode') { openEx(); return; }
    // 마당 보기 — 조회 업체 부지를 화면 가득 키워 거의 위에서 내려다본다
    if (k === 'yard') {
      st.mode = 'side'; root.querySelectorAll('[data-s3="side"],[data-s3="over"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.s3 === 'side')));
      const ext = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
      const all = (g) => g.bldgs.flatMap((b) => b.pts).concat(g.parcel || []);
      const rM = ext(all(D.ref)), mM = ext(all(D.mine)) || 1;
      st.zoom = Math.max(1.5, Math.min(6, (rM + mM) / mM * 0.8)); st.pitch = 1.35; st.yaw = 0; draw(); return;
    }
    if (k === 'in' || k === 'out') st.zoom = Math.max(0.6, Math.min(6, st.zoom * (k === 'in' ? 1.4 : 1 / 1.4)));
    else if (k === 'reset') { st.yaw = -0.18; st.pitch = 0.95; st.zoom = SG_Z0; } else { st.mode = k; root.querySelectorAll('[data-s3="side"],[data-s3="over"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.s3 === k))); }
    draw();
  }));
  if (window.ResizeObserver) new ResizeObserver(draw).observe(cv);
  // 숨은 탭에서 그리면 크기가 0이다 — 보이게 되면 다시 그린다
  if (window.IntersectionObserver) new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) draw(); }).observe(cv);
  draw();
  // 위성 사진은 한 번만 받아 D에 붙여 둔다(다시 그려도 재사용)
  if (!D._satP) D._satP = Promise.all([sg3dSat(D.ref), sg3dSat(D.mine)]).then(([k, m]) => { D._sat = { k, m }; }).catch(() => { D._sat = {}; });
  D._satP.then(() => { if (cv.isConnected) draw(); });
}

// ── 3D 비교 → 층별 분해 보기(A안: 분해 아이소메트릭) ──
// 3D 비교 그림을 누르면 화면 전체로 펼쳐지고, 건축물대장 층별개요로 층판을 위로 벌려 보여 준다.
//   층고: 표제부 높이(heit) ÷ 지상 층수 — 층별 높이는 대장에 없어 평균 층고로 그린다. 높이가 비면 4.5m로 가정하고 알린다.
//   층판 크기: 그 층 면적이 가장 넓은 층 대비 얼마인지로 줄인다(일부 층·중층은 작게).
//   그릴 수 없을 때(층별개요 없음·호실 입주·조회 실패)는 그 이유를 문구로 띄운다.
// three.js는 처음 펼칠 때만 받는다(cdnjs r128).
const EX_COL = { mfg: '#2f6fd6', fill: '#1f9e9a', store: '#c98a2e', office: '#2f9a6a', qc: '#8156c9', mech: '#7d8790', food: '#d4557e', tour: '#9bb4c9', etc: '#b4bcc4' };
const EX_NAME = { mfg: '제조', fill: '충전·포장', store: '보관·창고', office: '사무·탈갱의', qc: 'QC·연구', mech: '기계·공조', food: '식당', tour: '복도·견학', etc: '기타' };
const exKind = (t) => { const s = String(t || '');
  return /제조/.test(s) ? 'mfg' : /충전|포장/.test(s) ? 'fill' : /QC|시험|연구|실험/i.test(s) ? 'qc' : /공조|기계|전기|보일러|설비/.test(s) ? 'mech'
    : /보관|창고|자재/.test(s) ? 'store' : /사무|탈갱의|갱의|휴게/.test(s) ? 'office' : /식당/.test(s) ? 'food' : /복도|견학|로비/.test(s) ? 'tour' : 'etc'; };
let _exThree = null;
const exThree = () => _exThree || (_exThree = new Promise((ok, no) => {
  if (window.THREE) return ok(window.THREE);
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  s.onload = () => (window.THREE ? ok(window.THREE) : no(new Error('3D 엔진을 불러오지 못했습니다'))); s.onerror = () => { _exThree = null; no(new Error('3D 엔진을 불러오지 못했습니다(네트워크)')); };
  document.head.appendChild(s);
}));
const _exCache = new Map();
// 한 주소의 주건축물 층별 모형 — { name, dong, heit, grnd, ugrnd, fh, fhEst, floors:[{k,lv,area,zones:[{kind,label,area}]}], notes:[] }
async function exModel(addr, nm) {
  if (!addr) throw new Error('주소가 없어 건축물대장을 찾을 수 없습니다');
  if (_exCache.has(addr)) return _exCache.get(addr);
  const p = (async () => {
    const k = await bldAddrKey(addr);
    if (!k) throw new Error(`주소를 지번으로 바꾸지 못했습니다 — ${addr}`);
    const base = { sigunguCd: k.sigunguCd, bjdongCd: k.bjdongCd, platGbCd: k.platGbCd, bun: k.bun, ji: k.ji, rows: '200' };
    const items = (d) => listOf(d, ['response.body.items.item', 'body.items.item', 'body.items']).filter((x) => x && typeof x === 'object');
    const [tR, fR] = await Promise.allSettled([proxyGet('bldTitle', base), proxyGet('bldFlr', base)]);
    const titles = tR.status === 'fulfilled' ? items(tR.value) : [];
    const flrs = fR.status === 'fulfilled' ? items(fR.value) : [];
    if (!titles.length && !flrs.length) throw new Error(fR.status === 'rejected' ? `건축물대장 조회 실패 — ${fR.reason && fR.reason.message}` : '이 지번에 건축물대장이 없습니다');
    const num = (v) => Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')) || 0;
    // 주건축물 가운데 연면적이 가장 큰 동(공장 용도 우선)
    const main = titles.slice().sort((a, b) => ((b.mainAtchGbCdNm === '주건축물') - (a.mainAtchGbCdNm === '주건축물')) || ((/공장|제조/.test(b.mainPurpsCdNm + b.etcPurps)) - (/공장|제조/.test(a.mainPurpsCdNm + a.etcPurps))) || (num(b.totArea) - num(a.totArea)))[0] || null;
    const dong = main ? String(main.dongNm || '').trim() : '';
    // 층별개요를 주건축물에 묶는다 — 대장 고유번호(mgmBldrgstPk)가 가장 정확하다. 없으면 동 이름으로(같은 필지 다른 동이 섞이지 않게)
    const pk = main && main.mgmBldrgstPk;
    const rows = pk && flrs.some((x) => x.mgmBldrgstPk) ? flrs.filter((x) => x.mgmBldrgstPk === pk)
      : flrs.filter((x) => (dong ? String(x.dongNm || '').trim() === dong : titles.length <= 1));
    const by = new Map();
    rows.forEach((x) => {
      const under = /지하/.test(x.flrGbCdNm || '');
      const no = Number(x.flrNo) || Number(String(x.flrNoNm || '').replace(/\D/g, '')) || 1;
      const lv = under ? -no : no;
      if (!by.has(lv)) by.set(lv, { lv, k: under ? `지하${no}층` : `${no}층`, zones: [] });
      const label = String(x.etcPurps || x.mainPurpsCdNm || '').trim();
      by.get(lv).zones.push({ kind: exKind(label), label, area: num(x.area) });
    });
    const floors = [...by.values()].map((f) => ({ ...f, area: f.zones.reduce((a, z) => a + z.area, 0) })).filter((f) => f.area > 0).sort((a, b) => a.lv - b.lv);
    const heit = main ? num(main.heit) : 0, grnd = main ? Number(main.grndFlrCnt) || 0 : 0, ugrnd = main ? Number(main.ugrndFlrCnt) || 0 : 0;
    const notes = [];
    let fh = grnd && heit ? heit / grnd : null, fhEst = false;
    if (fh && (fh < 2.4 || fh > 15)) { notes.push(`대장 높이 ${heit}m ÷ ${grnd}층 = ${fh.toFixed(1)}m로 층고로 보기 어려워 4.5m로 가정했습니다`); fh = null; }
    if (!fh) { if (!notes.length) notes.push(heit ? '지상 층수가 비어 층고를 4.5m로 가정했습니다' : '건축물대장에 건물 높이가 없어 층고를 4.5m(공장 평균)로 가정했습니다'); fh = 4.5; fhEst = true; }
    if (!floors.length) notes.unshift(`건축물대장에 이 건물의 층별개요가 없어 층별로 펼칠 수 없습니다${grnd ? ` — 표제부상 지상 ${grnd}층${ugrnd ? `·지하 ${ugrnd}층` : ''}만 확인됩니다` : ''}`);
    const sumF = floors.reduce((a, f) => a + f.area, 0), tot = main ? num(main.totArea) : 0;
    if (floors.length && tot && Math.abs(sumF - tot) / tot > 0.03) notes.push(`층별 면적 합계 ${Math.round(sumF).toLocaleString()}㎡가 대장 연면적 ${Math.round(tot).toLocaleString()}㎡와 다릅니다(대장 자체의 차이)`);
    return { name: nm, dong: dong || (main && main.bldNm) || '', purpose: main ? `${main.mainPurpsCdNm || ''}${main.etcPurps ? ` · ${main.etcPurps}` : ''}` : '', strct: main ? main.strctCdNm || '' : '',
      apr: main ? String(main.useAprDay || '').replace(/^(\d{4})(\d{2}).*/, '$1.$2') : '', arch: main ? num(main.archArea) : 0, tot, heit, grnd, ugrnd, fh, fhEst, floors, notes, others: titles.length - 1 };
  })();
  _exCache.set(addr, p);
  p.catch(() => _exCache.delete(addr));
  return p;
}
function exOpen(report) {
  const M = report.meta || {};
  const nm = stripCorp(M.vendor_name || '') || '조회 업체';
  const unit = M.bld && M.bld.unit;
  const myAddr = (M.bld && M.bld.queried) || M.visit_addr || '';
  const targets = [{ id: 'mine', label: unit && unit.fl ? `${nm} (${unitName(unit)} 입주 건물)` : nm, addr: unit && !unit.fl ? null : myAddr, blocked: unit && !unit.fl ? '오피스형 건물(지식산업센터 등)의 호실 입주라 건물 전체를 층별로 펼치는 것은 의미가 없어 표시하지 않습니다' : (!myAddr ? '공장 주소가 확인되지 않아 건축물대장을 찾을 수 없습니다' : null) },
    { id: 'ref', label: '한국콜마 세종', addr: KOLMAR_ADDR }];
  let ov = document.getElementById('exOv');
  if (!ov) {
    ov = el('div', 'ex-ov'); ov.id = 'exOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    document.body.appendChild(ov);
  }
  ov.innerHTML = `<div class="ex-h"><h3>층별로 펼쳐 보기</h3><div class="ex-tabs">${targets.map((t, i) => `<button type="button" data-ex="${t.id}" aria-pressed="${i === 0}">${esc(t.label)}</button>`).join('')}</div><button type="button" class="ex-x">닫기</button></div>`
    + '<div class="ex-b"><div class="ex-view"><div class="ex-stage"></div><div class="ex-lbs"></div><p class="ex-msg" hidden></p><span class="ex-cap">끌어서 돌리기 · 휠 확대 · 층을 누르면 앞으로</span></div><div class="ex-side"></div></div>';
  requestAnimationFrame(() => ov.classList.add('open'));
  const stage = ov.querySelector('.ex-stage'), side = ov.querySelector('.ex-side'), msg = ov.querySelector('.ex-msg'), lbs = ov.querySelector('.ex-lbs');
  let ctx = null, alive = true;
  const close = () => { alive = false; ov.classList.remove('open'); if (ctx) ctx.dispose(); setTimeout(() => { if (!ov.classList.contains('open')) ov.innerHTML = ''; }, 260); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.querySelector('.ex-x').addEventListener('click', close);
  const say = (t) => { msg.hidden = !t; msg.innerHTML = t || ''; };
  const show = async (id) => {
    ov.querySelectorAll('[data-ex]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ex === id)));
    const T = targets.find((t) => t.id === id);
    if (ctx) { ctx.dispose(); ctx = null; }
    lbs.innerHTML = ''; stage.innerHTML = '';
    if (T.blocked) { say(esc(T.blocked)); side.innerHTML = `<h4>${esc(T.label)}</h4><p class="ex-m">층별 분해 보기를 할 수 없습니다.</p>`; return; }
    say('건축물대장 층별개요를 불러오는 중…'); side.innerHTML = `<h4>${esc(T.label)}</h4>`;
    let Mo, THREE;
    try { [Mo, THREE] = await Promise.all([exModel(T.addr, T.label), exThree()]); }
    catch (e) { if (alive) { say(`층별로 펼칠 수 없습니다 — ${esc(e && e.message || e)}`); side.innerHTML = `<h4>${esc(T.label)}</h4><p class="ex-m">${esc(T.addr || '')}</p>`; } return; }
    if (!alive || !ov.querySelector(`[data-ex="${id}"][aria-pressed="true"]`)) return;
    exSide(side, Mo, -99);
    if (!Mo.floors.length) { say(esc(Mo.notes[0])); return; }
    say(Mo.notes.length ? Mo.notes.map(esc).join('<br>') : '');
    msg.classList.toggle('note', true);
    ctx = exScene(THREE, stage, lbs, Mo, (i) => exSide(side, Mo, i));
  };
  ov.querySelector('.ex-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-ex]'); if (b) show(b.dataset.ex); });
  show('mine');   // 업체 쪽을 펼칠 수 없어도 그 이유부터 보여 준다(한국콜마 탭은 옆에)
}
function exSide(side, Mo, sel) {
  const f = Mo.floors[sel];
  const head = `<h4>${esc(Mo.name)}${Mo.dong ? ` · ${esc(Mo.dong)}` : ''}</h4><p class="ex-m">${esc([Mo.strct, Mo.grnd ? `지상 ${Mo.grnd}층${Mo.ugrnd ? `·지하 ${Mo.ugrnd}층` : ''}` : '', Mo.heit ? `높이 ${Mo.heit}m` : '', `층고 ${Mo.fhEst ? '약 4.5m(가정)' : `약 ${Mo.fh.toFixed(1)}m(평균)`}`, Mo.apr ? `사용승인 ${Mo.apr}` : ''].filter(Boolean).join(' · '))}</p>`;
  if (f) {
    side.innerHTML = head + `<p class="ex-fl"><b>${esc(f.k)}</b> · ${Math.round(f.area).toLocaleString()}㎡ (약 ${Math.round(f.area / 3.3058).toLocaleString()}평) · 층고 ${Mo.fhEst ? '약 4.5m(가정)' : `약 ${Mo.fh.toFixed(1)}m`}</p>`
      + f.zones.map((z) => `<div class="ex-z"><span><i style="background:${EX_COL[z.kind]}"></i>${esc(z.label || EX_NAME[z.kind])}</span><span>${z.area.toLocaleString()}㎡</span></div>`).join('')
      + '<p class="ex-m">층을 다시 누르면 전체로 돌아갑니다.</p>';
    return;
  }
  side.innerHTML = head + Mo.floors.slice().reverse().map((x) => `<div class="ex-z"><span><b>${esc(x.k)}</b> ${esc([...new Set(x.zones.map((z) => EX_NAME[z.kind]))].join(' · '))}</span><span>${Math.round(x.area).toLocaleString()}㎡</span></div>`).join('')
    + (Mo.floors.length ? '<p class="ex-m">층 안의 색 구역은 대장 면적 비율로 나눈 표현이며 실제 실(室) 위치가 아닙니다. 건물은 건축면적과 같은 넓이의 직사각형으로 단순화했습니다.</p>' : '');
}
function exScene(THREE, stage, lbs, Mo, onPick) {
  const S = 0.1, fh = Mo.fh, maxA = Math.max(...Mo.floors.map((f) => f.area));
  const foot = Mo.arch || maxA, LW = Math.sqrt(foot * 2), LD = foot / LW;          // 2:1 직사각형
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true }); ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  stage.appendChild(ren.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 2000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c2cc, 0.95)); const sun = new THREE.DirectionalLight(0xffffff, 0.55); sun.position.set(-20, 40, 25); scene.add(sun);
  const edge = new THREE.LineBasicMaterial({ color: 0x1d2731, transparent: true, opacity: 0.5 });
  const g0 = new THREE.Mesh(new THREE.PlaneGeometry(LW * S * 2.2, LD * S * 3), new THREE.MeshLambertMaterial({ color: 0xeef0ec, transparent: true, opacity: 0.85 }));
  g0.rotation.x = -Math.PI / 2; g0.position.y = -0.01; scene.add(g0);
  const plate = fh * S * 0.82;                                                           // 층고 비례 두께(층 사이 18%는 벌어진 틈)
  const gap = Math.max(fh * S * 0.9, LW * S * 0.06);
  const floors = Mo.floors.map((f, i) => {
    const g = new THREE.Group(); const k = Math.sqrt(f.area / maxA); const w = LW * S * Math.max(0.3, k), d = LD * S * Math.max(0.3, k);
    let x = -w / 2;
    f.zones.forEach((z) => { const zw = w * (z.area / f.area); const geo = new THREE.BoxGeometry(Math.max(0.02, zw - 0.03), plate, d);
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: EX_COL[z.kind] })); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge)); m.position.set(x + zw / 2, 0, (LD * S - d) / -2 * (k < 1 ? 1 : 0)); g.add(m); x += zw; });
    const base = i * fh * S + plate / 2;
    g.userData = { base, i, w }; g.position.y = base; scene.add(g); return g;
  });
  const H = Mo.floors.length * (fh * S + gap);
  let yaw = -0.75, pitch = 0.5, dist = Math.max(LW * S * 2.2, H * 2.4), tDist = dist * 0.82, sel = -1, t0 = performance.now(), raf = 0, drag = null;
  const LB = Mo.floors.map((f) => { const d = el('div', 'ex-lb'); d.innerHTML = `${esc(f.k)}<i>${esc([...new Set(f.zones.map((z) => EX_NAME[z.kind]))].join(' · '))}</i>`; lbs.appendChild(d); return d; });
  const v = new THREE.Vector3();
  const size = () => { const W = stage.clientWidth, Hh = stage.clientHeight; if (!W || !Hh) return; ren.setSize(W, Hh, false); ren.domElement.style.width = `${W}px`; ren.domElement.style.height = `${Hh}px`; cam.aspect = W / Hh; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(stage); size();
  const cv = ren.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y)); yaw = drag.yaw - (e.clientX - drag.x) * 0.006; pitch = Math.max(0.12, Math.min(1.3, drag.pitch + (e.clientY - drag.y) * 0.004)); });
  const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
  cv.addEventListener('pointerup', (e) => {
    const was = drag; drag = null; if (!was || was.moved > 5) return;
    const r = cv.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mv, cam);
    const hit = ray.intersectObjects(floors.flatMap((g) => g.children))[0]; if (!hit) return;
    const i = floors.indexOf(hit.object.parent); sel = sel === i ? -1 : i; onPick(sel);
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); tDist = Math.max(dist * 0.3, Math.min(dist * 3, tDist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
  let cur = dist;
  const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = (now) => {
    const ex = reduce ? 1 : ease((now - t0) / 1400);
    floors.forEach((g, i) => { const ty = g.userData.base + ex * i * gap; g.position.y += (ty - g.position.y) * 0.12; g.position.z += ((sel === i ? LD * S * 0.35 : 0) - g.position.z) * 0.12; });
    if (!drag && !reduce) yaw += 0.0016;
    cur += (tDist - cur) * 0.08;
    const cy = (H / 2) * ex + 0.5;
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * cur, Math.sin(pitch) * cur + cy, Math.cos(yaw) * Math.cos(pitch) * cur); cam.lookAt(0, cy, 0);
    ren.render(scene, cam);
    const W = stage.clientWidth, Hh = stage.clientHeight;
    floors.forEach((g, i) => { v.set(g.userData.w / 2, g.position.y, g.position.z).project(cam); LB[i].style.left = `${(v.x + 1) / 2 * W}px`; LB[i].style.top = `${(1 - v.y) / 2 * Hh}px`; LB[i].classList.toggle('on', ex > 0.6); });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { dispose: () => { cancelAnimationFrame(raf); ro.disconnect(); ren.dispose(); cv.remove(); } };
}
window.exOpen = exOpen;
