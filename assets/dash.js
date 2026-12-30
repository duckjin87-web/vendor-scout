// ═══ 첫 화면 — 업체 지도 탭 · 사전검증과 같은 배치 ═══
// growth.js가 그린 두 탭(급성장 신호 · 제조업 등록 현황)을 사전검증 리포트와 같은 머리띠와 「구분 | 내용」 줄로 다시 놓는다.
// 값과 버튼은 growth.js가 만든 것을 그대로 옮기기만 한다. 예전 모양은 ?dash=old(이번만) 또는 ?layout=old 로 볼 수 있다.
const DASH_NEW_DEFAULT = true;
const dashNew = (() => {
  let q = null;
  try { q = new URLSearchParams(location.search).get('dash'); } catch { /* 기본값 */ }
  const on = q === 'new' || (q !== 'old' && DASH_NEW_DEFAULT && sheetOn());
  return () => on;
})();

// 그래프를 그릴 너비 — 왼쪽 구분 칸과 여백을 뺀다
const dashCw = (box, w) => (dashNew() ? Math.max(260, box.clientWidth - (window.innerWidth <= 640 ? 24 : window.innerWidth <= 1000 ? 132 : 160)) : w);

function dashNoteBtn() {
  const b = el('button', 'sv-btn ds-note', '설명 보기'); b.type = 'button';
  b.setAttribute('aria-pressed', String(document.body.classList.contains('sh-notes')));
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    const on = !document.body.classList.contains('sh-notes');
    document.body.classList.toggle('sh-notes', on);
    document.querySelectorAll('.ds-note, .sh-note').forEach((x) => x.setAttribute('aria-pressed', String(on)));
    try { localStorage.setItem(SH_NOTE_KEY, on ? '1' : '0'); } catch { /* 이번만 */ }
  });
  return b;
}

function dashSheet(box, kind) {
  if (!dashNew()) return;
  const head = box.querySelector(':scope > .gr-head'); if (!head) return;
  box.classList.add('ds');
  // 머리띠 — 제목 · 기준 · 단추
  const h2 = head.querySelector('h2'), small = h2.querySelector('small');
  const band = el('header', 'sh-top ds-top'), t = el('div'), act = el('div', 'sh-act');
  const h1 = el('h1'); h1.textContent = (h2.firstChild && h2.firstChild.textContent || '').trim();
  t.appendChild(h1);
  const p = el('p'), sub = head.querySelector('.gr-sub'); if (sub) p.innerHTML = sub.innerHTML; else if (small) p.textContent = small.textContent;
  t.appendChild(p);
  const req = head.querySelector('.gr-req');
  if (req) {
    const meta = req.querySelector(':scope > small'); if (meta) { const m = el('p'); m.textContent = meta.textContent; t.appendChild(m); }
    req.querySelectorAll(':scope > button').forEach((b) => { b.className = 'sv-btn'; act.appendChild(b); });
  }
  act.appendChild(dashNoteBtn());
  band.append(t, act);
  const msg = req && req.querySelector('.gr-reqmsg');

  const sh = el('div', 'sh ds-sh');
  const row = (name, note) => { const r = el('div', 'sh-row'); r.innerHTML = `<div class="sh-c1"><div><h2>${esc(name)}</h2>${note ? `<p>${esc(note)}</p>` : ''}</div></div><div class="sh-c2"></div>`; sh.appendChild(r); return r.lastChild; };
  const full = (name) => { const r = el('div', 'sh-full'); r.innerHTML = `<h2>${esc(name)}</h2><div></div>`; sh.appendChild(r); return r.lastChild; };
  const rest = [...box.children].filter((x) => x !== head && !x.classList.contains('gr-tip'));
  let list = null, crit = null, gone = null, mon = null;
  const LIST = { score: '점수 순 업체', jobs: '채용공고가 는 업체', newhire: '신규 허가 업체 채용' }[growthState.period] || '인원이 급증한 업체';
  const toList = (x) => { list = list || full(kind === 'growth' ? LIST : '새로 들어온 업체'); list.appendChild(x); };
  rest.forEach((x) => {
    const c = x.classList;
    if (c.contains('gr-tiles')) { row(kind === 'growth' ? '보기 선택' : '명단 요약', kind === 'growth' ? '누르면 아래가 바뀝니다' : '').appendChild(x); return; }
    if (c.contains('gr-foot')) { c.add('sh-nt'); const last = sh.lastChild; ((last && last.lastChild) || full('안내')).appendChild(x); return; }
    if (kind === 'growth') {
      if (c.contains('gr-ind')) { row('전체 추이', '허가 업체 가입자').appendChild(x); return; }
      if (c.contains('gr-tools') || (c.contains('sc-cov') && !list)) { crit = crit || row('조건'); crit.appendChild(x); return; }
      toList(x); return;
    }
    if (c.contains('mk-ned')) { const s = sh.querySelector('.sh-c2'); (s || row('명단 요약')).appendChild(x); return; }
    if (c.contains('mk-chart')) { (mon || row('월별 신규 허가')).appendChild(x); return; }
    if (c.contains('mk-loss') || c.contains('mk-gone')) { gone = gone || full('명단에서 빠진 업체'); gone.appendChild(x); return; }
    if (c.contains('mk-sec')) {                       // 소제목은 구분 칸으로 옮겨졌으니 설명만 남긴다
      const i = x.querySelector('i'); if (i && !mon) mon = row('월별 신규 허가', i.textContent);
      return;
    }
    toList(x);
  });
  if (msg) { const m = el('div', `ds-msg${msg.classList.contains('err') ? ' err' : ''}`); m.setAttribute('role', 'status'); m.innerHTML = msg.innerHTML; band.after(m); sh.prepend(m); }
  // 좁은 화면에서는 「연.월」끼리 맞닿는다 — 월만(최근 13개월이라고 옆에 적혀 있다)
  if (window.innerWidth <= 640) { const m = [...sh.querySelectorAll('.mk-bars text')].filter((x) => /^\d\d\.\d\d$/.test(x.textContent)); m.forEach((x) => { x.textContent = x.textContent.slice(3); }); }
  head.replaceWith(band, sh);
}

// ═══ 업체 지도 ═══
// 전국 → 시·도 → 시·군·구 → 업체. 업체 수는 주소로 세고, 점은 좌표가 확인된 업체만 찍는다.
// 자료: data/growth/map-areas.json(경계) · map-firms.json(업체, 매일 — scripts/build-map.mjs)
const DM = { F: ['전체', '급성장 20점 이상', '최근 1년 허가', 'CGMP 적합', '협력생산팀 등록처'], ID: 0, N: 1, ADDR: 2, AREA: 3, P: 4, SC: 5, GMP: 6, CUR: 7, DIF: 8, BZ: 9, X: 10, Y: 11 };
const dmSt = { f: 0, mode: 1, sido: null, sgg: null, sel: null, spot: null, view: null, free: null, q: '', box: null, drag: null, pts: new Map(), load: null, A: [], B: [], R: [], meta: null, raf: 0 };
// 보기 0 업체 수 · 1 최근 3개월 인원 증감 · 2 최근 1년 신규 허가. 1·2는 전국에서도 시·군·구로 칠한다
const DM_V = ['업체 수', '3개월 인원 증감', '신규 허가', '협력생산팀 등록처'];
dmSt.vw = 0; try { const v = Number(localStorage.getItem('vs_dmap_view')); dmSt.vw = DM_V[v] ? v : 0; } catch { /* 업체 수부터 */ }
const dmVal = (x) => (dmSt.vw === 1 ? x.dv : x.v[2]), dmSg = (n) => `${n > 0 ? '+' : ''}${dmN(n)}`, dmTx = (n) => (dmSt.vw === 1 ? `${dmSg(n)}명` : `${dmN(n)}곳`);
const dmNm = (x) => (x.n === '세종시' ? '세종시' : `${x.s} ${x.n}`);
const dmDay = (p) => (p && p.length === 8 ? `${p.slice(0, 4)}-${p.slice(4, 6)}-${p.slice(6)}` : '');
try { if (localStorage.getItem('vs_dmap_mode') === '0') dmSt.mode = 0; } catch { /* 기본은 숫자 묶음 */ }
const dmN = (n) => Number(n).toLocaleString('ko-KR');
const dmD8 = (() => { const d = new Date(Date.now() - 365 * 864e5); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; })();
const dmPass = (r, f = dmSt.f) => (f === 0 ? true : f === 1 ? r[DM.SC] >= 20 : f === 2 ? r[DM.P] >= dmD8 : f === 3 ? !!r[DM.GMP] : dmReg.has(r[DM.ID]));
// 지금 세는 조건 — 「협력생산팀 등록처」 보기에서는 등록한 업체만
const dmF = () => (dmSt.vw === 3 ? 4 : dmSt.f);
const dmAreas = () => (dmSt.sido ? dmSt.B.filter((x) => x.s === dmSt.sido) : dmSt.A);
const dmArea = () => dmSt.B.find((x) => x.s === dmSt.sido && x.n === dmSt.sgg);
const dmFirms = () => { const L = dmArea().rows, v = dmSt.vw; return v === 3 ? L.filter((r) => dmPass(r, 4)) : v === 1 ? L.filter((r) => r[DM.DIF]).sort((a, b) => b[DM.DIF] - a[DM.DIF]) : v === 2 ? L.filter((r) => dmPass(r, 2)).sort((a, b) => b[DM.P].localeCompare(a[DM.P])) : L.filter((r) => dmPass(r)); };
const dmQ = (s) => document.querySelector(`#dmap ${s}`);

function dmLoad(bust) {
  if (dmSt.load && !bust) return dmSt.load;
  const get = (f, v) => fetch(`data/growth/${f}?v=${v}`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
  dmSt.load = Promise.all([get('map-areas.json', BUILD), get('map-firms.json', `${BUILD}-${bust || new Date().toISOString().slice(0, 10)}`)]).then(([m, r]) => {
    dmSt.A = m.filter((x) => x.t === 'sido'); dmSt.B = m.filter((x) => x.t === 'sgg'); dmSt.P = m.find((x) => x.t === 'proj');
    dmSt.meta = r[0]; dmSt.base = r.slice(1); dmMerge();
  }).catch((e) => { dmSt.load = null; throw e; });
  return dmSt.load;
}
// 주소 앞 두 마디로 지도 칸을 정한다(scripts/build-map.mjs의 areaOf와 같은 규칙)
const DM_SIDO = { 서울: '서울', 부산: '부산', 대구: '대구', 인천: '인천', 대전: '대전', 울산: '울산', 세종: '세종', 경기: '경기', 강원: '강원', 충청북: '충북', 충북: '충북', 충청남: '충남', 충남: '충남', 전북: '전북', 전라북: '전북', 전남: '전남광주', 전라남: '전남광주', 광주: '전남광주', 경상북: '경북', 경북: '경북', 경상남: '경남', 경남: '경남', 제주: '제주' };
function dmAreaIdx(addr) {
  const w = String(addr || '').trim().split(/\s+/), sd = DM_SIDO[Object.keys(DM_SIDO).sort((a, b) => b.length - a.length).find((k) => (w[0] || '').startsWith(k))]; let n = w[1] || '', s = sd;
  if (sd === '세종') n = '세종시';
  if (sd === '인천') n = /^(서구|서해구|검단구)$/.test(n) ? '서해구·검단구' : /^(중구|동구|제물포구|영종구)$/.test(n) ? '제물포구·영종구' : n === '남구' ? '미추홀구' : n;
  if (sd === '전남광주' && /구$/.test(n)) n = `광주 ${n}`;
  if (n === '군위군') s = '대구';
  return dmSt.B.findIndex((x) => x.s === s && x.n === n);
}
// 제조업 등록 현황 탭의 「현시점 대조」로 찾은 신규 업체를 지도에도 더한다(다음 집계 전까지). 이미 있는 업체는 건너뛴다
function dmMerge() {
  const L = typeof mkState !== 'undefined' && mkState.live && mkState.live.added ? mkState.live : null, ids = new Set(dmSt.base.map((r) => r[0]));
  dmSt.live = (L ? L.added : []).filter((r) => !ids.has(r.id)).map((r) => { const k = dmAreaIdx(r.a), c = (dmSt.geo || (dmSt.geo = {}))[r.id] || [null, null]; return k < 0 ? null : [r.id, r.n, r.a.split(/\s+/).slice(1).join(' '), k, String(r.p || '').replace(/\D/g, ''), 0, 0, null, null, r.bz || '', c[0], c[1]]; }).filter(Boolean);
  dmSt.liveAt = L && dmSt.live.length ? L.at : null;
  dmSt.R = [...dmSt.base, ...dmSt.live];
  dmSt.B.forEach((x) => { x.rows = []; });
  dmSt.R.forEach((x) => dmSt.B[x[DM.AREA]].rows.push(x));
  const cnt = (rs) => DM.F.map((_, f) => rs.filter((x) => dmPass(x, f)).length);
  dmSt.B.forEach((x) => { x.rows.sort((a, b) => b[DM.SC] - a[DM.SC] || (b[DM.CUR] || 0) - (a[DM.CUR] || 0) || a[DM.N].localeCompare(b[DM.N], 'ko')); x.v = cnt(x.rows); x.dv = x.cu = x.up = x.dn = 0; x.rows.forEach((q) => { const d = q[DM.DIF] || 0; if (q[DM.DIF] != null) x.cu += q[DM.CUR] || 0; x.dv += d; if (d > 0) x.up++; else if (d < 0) x.dn++; }); });
  dmSt.A.forEach((a) => { a.v = DM.F.map((_, f) => dmSt.B.filter((x) => x.s === a.n).reduce((t, x) => t + x.v[f], 0)); });
}
// 명단이 바뀌었을 때(현시점 대조가 끝남 · 새 집계가 올라옴) 지도를 맞춘다. bust면 파일을 새로 받는다
async function dmSync(bust) {
  if (!dmSt.load && !bust) return;
  try { await dmLoad(bust); } catch { return; }
  const old = dmSt.sel && dmSt.sel[0]; dmMerge(); dmSt.spot = null; dmSt.sel = old ? dmSt.R.find((r) => r[0] === old) || null : null;
  const draw = () => { const V = dmQ('.dm-v'); if (V && V.clientWidth) { dmSt.box = dmTarget(); dmAll(); } };
  draw();
  // 새 업체의 위치(번지까지 맞은 결과만)
  const P = dmSt.P, todo = dmSt.live.filter((r) => r[DM.X] == null && !(r[0] in dmSt.geo)).slice(0, 40);
  if (!P || !todo.length || !getProxy()) return;
  await mapLimit(todo, 4, async (r) => {
    dmSt.geo[r[0]] = [null, null];
    try {
      const full = mkState.live.added.find((x) => x.id === r[0]).a.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(), q = (full.match(/^(.*?\S(?:로|길)\s*\d+(?:-\d+)?)/) || [full, full])[1];
      const j = await proxyOnlyGet('kakaoGeocode', { query: q }), d = (j.documents || []).find((x) => /^(ROAD|REGION)_ADDR$/.test(x.address_type || '') && Number(x.x) && Number(x.y));
      if (d) dmSt.geo[r[0]] = [P.k * d.x * Math.PI / 180 + P.tx, P.ty - P.k * Math.log(Math.tan(Math.PI / 4 + d.y * Math.PI / 360))];
    } catch { /* 위치 없이 목록에만 */ }
  });
  dmMerge(); draw();
}

function dmFit(b, pad = 1.12) {
  const V = dmQ('.dm-v'), k = V.clientWidth / V.clientHeight;
  let w = Math.max(1.5, (b[2] - b[0]) * pad), h = Math.max(1.5, (b[3] - b[1]) * pad);
  if (w / h < k) w = h * k; else h = w / k;
  return [(b[0] + b[2] - w) / 2, (b[1] + b[3] - h) / 2, w, h];
}
// 시·도는 본토 테두리에 맞추되, 업체가 있는 섬 쪽 구역(인천 영종 등)의 숫자가 화면 밖으로 나가지 않게 넓힌다
const dmSidoBox = (n) => dmSt.B.filter((x) => x.s === n && x.v[0]).reduce((b, x) => [Math.min(b[0], x.x - 3), Math.min(b[1], x.y - 3), Math.max(b[2], x.x + 3), Math.max(b[3], x.y + 3)], dmSt.A.find((x) => x.n === n).b);
const dmLevel = () => dmFit(dmSt.sgg ? dmArea().b : dmSt.sido ? dmSidoBox(dmSt.sido) : [100, 10, 640, 850]);
const dmTarget = () => (dmSt.free ? (([x, y, w], V) => [x, y, w, w * V.clientHeight / V.clientWidth])(dmSt.free, dmQ('.dm-v')) : dmFit(dmSt.view || (dmSt.sgg ? dmArea().b : dmSt.sido ? dmSidoBox(dmSt.sido) : [100, 10, 640, 850])));

// 가까운 업체끼리 한 묶음 — 화면에서 26px 안
function dmCluster(rows, u) {
  const out = [], R = 26 * u;
  rows.forEach((r) => {
    if (r[DM.X] == null) return;
    const c = out.find((o) => Math.hypot(o.x - r[DM.X], o.y - r[DM.Y]) < R);
    if (c) { c.rows.push(r); c.x += (r[DM.X] - c.x) / c.rows.length; c.y += (r[DM.Y] - c.y) / c.rows.length; } else out.push({ x: r[DM.X], y: r[DM.Y], rows: [r] });
  });
  return out;
}
// 겹친 원은 서로 밀어내 떨어뜨린다
function dmPush(C, u, n = 160) {
  for (let t = 0; t < n; t++) {
    let hit = false;
    C.forEach((a, i) => {
      for (let k = i + 1; k < C.length; k++) {
        const b = C[k], dx = b.x - a.x || u * 0.01, dy = b.y - a.y || u * 0.01, d = Math.hypot(dx, dy), g = a.r + b.r + 1.5 * u - d;
        if (g > 0) { const w = b.r / (a.r + b.r); a.x -= dx / d * g * w; a.y -= dy / d * g * w; b.x += dx / d * g * (1 - w); b.y += dy / d * g * (1 - w); hit = true; }
      }
    });
    if (!hit) break;
  }
}

// 인원 증감 · 신규 허가 — 시·군·구를 색의 진하기로. 늘면 파랑, 줄면 붉은색
function dmMapV(V, u) {
  const { sido, box } = dmSt, rs = dmSt.B.filter((x) => !sido || x.s === sido), mx = Math.max(1, ...rs.map((x) => Math.abs(dmVal(x))));
  let h = sido ? dmSt.A.filter((x) => x.n !== sido).map((x) => `<path class="dm-a dm-bg" data-dm-s="${esc(x.n)}" d="${x.d}"/>`).join('') : '';
  h += rs.map((x) => { const v = dmVal(x); return `<path class="dm-nil" d="${x.d}"/><path class="dm-a" tabindex="0" role="button" aria-label="${esc(dmNm(x))} ${dmTx(v)}" ${sido ? `data-dm-a="${esc(x.n)}"` : `data-dm-g="${esc(`${x.s}|${x.n}`)}"`} style="fill:${v < 0 ? 'var(--sh-bad)' : '#256df1'};fill-opacity:${v ? (0.14 + 0.8 * Math.sqrt(Math.abs(v) / mx)).toFixed(2) : 0}" d="${x.d}"/>`; }).join('');
  if (!sido) h += dmSt.A.map((x) => `<path class="dm-sd" d="${x.d}"/>`).join('');
  const on = rs.filter((x) => dmVal(x)).sort((a, b) => dmVal(b) - dmVal(a)), pick = sido ? on.sort((a, b) => Math.abs(dmVal(b)) - Math.abs(dmVal(a))) : [...on.slice(0, 8), ...(dmSt.vw === 1 ? on.slice(-3).filter((x) => x.dv < 0) : [])], put = [];
  pick.forEach((x) => {
    const t = dmSt.vw === 1 ? dmSg(x.dv) : dmN(x.v[2]), L = `${x.n} ${t}`, w = [...L].reduce((a, c) => a + (/[가-힣]/.test(c) ? 6.6 : 4), 0) * u;
    for (const [dx, dy] of [[0, 4], [0, -10], [0, 18], [0, -24], [0, 32], [-40, 4], [40, 4], [-56, -12], [56, -12], [-56, 18], [56, 18], [0, 46], [0, -38], [-80, 4], [80, 4]]) {
      const X = x.x + dx * u, Y = x.y + dy * u, q = [X - w, Y - 11 * u, X + w, Y + 3 * u];
      if (q[0] < box[0] || q[2] > box[0] + box[2] || q[1] < box[1] || q[3] > box[1] + box[3] || put.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) continue;
      put.push(q); if (Math.hypot(dx, dy) > 30) h += `<line class="dm-ln" x1="${x.x}" y1="${x.y}" x2="${Math.max(q[0], Math.min(q[2], x.x))}" y2="${dy < 0 ? q[3] : q[1]}"/>`;
      h += `<text class="dm-t" x="${X}" y="${Y}" font-size="${13 * u}" fill="var(--text)" stroke="var(--panel)" stroke-width="${3 * u}" style="font-weight:600">${esc(L)}</text>`; break;
    }
  });
  V.innerHTML = h; dmQ('.dm-lg').innerHTML = dmSt.vw === 1 ? '<span><i class="up"></i>늘어난 곳</span><span><i class="dn"></i>줄어든 곳</span><span>진할수록 많이</span>' : '진할수록 새 허가가 많은 곳'; dmZoomUi();
}

function dmMap() {
  const V = dmQ('.dm-v'), { mode, sido, sgg, sel, box } = dmSt, f = dmF(), u = box[2] / V.clientWidth, rs = dmAreas(), mx = Math.max(1, ...rs.map((x) => x.v[f]));
  // 색 단계는 업체 수 순서로 다섯 — 경기처럼 아주 많은 곳이 있어도 나머지의 차이가 보인다
  const uniq = [...new Set(rs.map((x) => x.v[f]).filter(Boolean))].sort((a, b) => a - b), k5 = Math.min(5, uniq.length);
  const cut = Array.from({ length: k5 }, (_, i) => uniq[Math.floor(i * uniq.length / k5)]), cls = (v) => (v ? cut.filter((c) => v >= c).length + 5 - k5 : 0);
  const txt = (x, y, s, size, c, w = 600) => `<text class="dm-t" x="${x}" y="${y}" font-size="${size * u}" ${c ? `fill="${c}"` : `fill="var(--text)" stroke="var(--panel)" stroke-width="${3 * u}"`} style="font-weight:${w}">${esc(s)}</text>`;
  V.setAttribute('viewBox', box.join(' '));
  const vw = dmSt.vw; if ((vw === 1 || vw === 2) && !sgg) { dmMapV(V, u); return; }
  let h = sido ? dmSt.A.filter((x) => x.n !== sido).map((x) => `<path class="dm-a dm-bg" data-dm-s="${esc(x.n)}" d="${x.d}"/>`).join('') : '';
  let legend = '';
  if (sgg) {
    h += dmSt.B.filter((x) => x.s === sido).map((x) => (x.n === sgg ? `<path class="dm-on" d="${x.d}"/>` : `<path class="dm-a dm-bg" data-dm-a="${esc(x.n)}" d="${x.d}"/>`)).join('');
    const C = dmCluster(dmFirms(), u); dmSt.C = C;
    C.forEach((c) => { c.r = (c.rows.length > 1 ? 11 + 12 * Math.min(1, Math.sqrt(c.rows.length / 40)) : c.rows[0][DM.SC] >= 20 ? 7 : 5.5) * u; });
    dmPush(C, u, 60);
    C.forEach((c, i) => {
      const one = c.rows.length === 1 && c.rows[0], on = sel && c.rows.includes(sel), d = vw === 1 ? c.rows.reduce((t, r) => t + r[DM.DIF], 0) : 0, hot = vw === 1 ? d > 0 : vw === 2 || c.rows.some((r) => r[DM.SC] >= 20), dn = d < 0 ? ' dn' : '';
      h += one ? `<circle class="dm-p${hot ? ' up' : ''}${dn}${on ? ' sel' : ''}" data-dm-p="${esc(one[0])}" cx="${c.x}" cy="${c.y}" r="${on ? 9 * u : c.r}" stroke-width="${1.3 * u}"/>`
        : `<circle class="dm-b${hot ? '' : ' lo'}${dn}${on ? ' sel' : ''}" data-dm-c="${i}" cx="${c.x}" cy="${c.y}" r="${c.r}" stroke-width="${1.5 * u}"/>${txt(c.x, c.y + 4.6 * u, vw === 1 ? dmSg(d) : c.rows.length, 13, '#fff')}`;
    });
    legend = vw === 1 ? '<span><i class="up"></i>늘어난 업체</span><span><i class="dn"></i>줄어든 업체</span>' : vw === 2 ? '<span><i class="up"></i>최근 1년 새 허가</span>' : '<span><i class="up"></i>급성장 20점 이상 포함</span><span><i></i>그 밖</span>';
  } else {
    h += rs.map((x) => `<path class="dm-a" tabindex="0" role="button" aria-label="${esc(x.n)} ${dmN(x.v[f])}곳" data-dm-a="${esc(x.n)}" style="fill:var(--dm${mode ? 0 : cls(x.v[f])})${mode ? ';stroke:var(--sh-ln)' : ''}" d="${x.d}"/>`).join('');
    const put = [], hit = (q) => put.some((p) => q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]);
    // 붙일 자리가 없으면(세종처럼 큰 원 사이에 낀 곳) 조금 떨어진 빈자리에 쓰고 선으로 잇는다
    const far = (cx, cy, r, w, L, O = []) => {
      const H = L.length * 15 * u, cross = (x1, y1, x2, y2) => O.some((o) => { const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((o.x - x1) * dx + (o.y - y1) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x1 + dx * t - o.x, y1 + dy * t - o.y) < o.r + u; });
      for (let d = 10; d <= (sido ? 40 : 110); d += 6) for (let k = 0; k < 16; k++) {
        const t = k * Math.PI / 8, X = cx + Math.cos(t) * (r + d * u + w * Math.abs(Math.cos(t))), Y = cy + Math.sin(t) * (r + d * u) + H / 2 - 3 * u, q = [X - w, Y - H + 4 * u, X + w, Y + 3 * u];
        if (hit(q) || q[0] < box[0] || q[2] > box[0] + box[2] || q[1] < box[1] || q[3] > box[1] + box[3]) continue;
        const ex = Math.max(q[0], Math.min(q[2], cx)), ey = Math.max(q[1], Math.min(q[3], cy)), D = Math.hypot(ex - cx, ey - cy) || 1;
        if ((sido || d < 80) && cross(cx, cy, ex, ey)) continue;   // 선이 다른 원을 지나면 어느 원의 이름인지 헷갈린다
        put.push(q);
        h += `<line class="dm-ln" x1="${cx + (ex - cx) / D * r}" y1="${cy + (ey - cy) / D * r}" x2="${ex}" y2="${ey}"/>` + L.map(([s, z, b], i) => txt(X, Y - (L.length - 1 - i) * 15 * u, s, z, '', b)).join(''); return;
      }
    };
    const on = rs.filter((x) => x.v[f] || (!sido && vw !== 3)).sort((a, b) => b.v[f] - a.v[f]);   // 전국에서는 0곳인 시·도도 이름을 남긴다
    if (mode) {
      const C = on.map((x) => ({ x: x.x, y: x.y, r: (11 + 15 * Math.sqrt(x.v[f] / mx)) * u, o: x }));
      dmPush(C, u);
      C.forEach((c) => { put.push([c.x - c.r, c.y - c.r * 0.9, c.x + c.r, c.y + c.r * 0.9]); h += `<circle class="dm-b" data-dm-a="${esc(c.o.n)}" cx="${c.x}" cy="${c.y}" r="${c.r}" stroke-width="${1.5 * u}"/>${txt(c.x, c.y + 4.6 * u, dmN(c.o.v[f]), 13, '#fff')}`; });
      C.forEach((c) => {
        const w = c.o.n.length * 6.6 * u; let done = false;
        for (const [X, Y] of [[c.x, c.y + c.r + 13 * u], [c.x, c.y - c.r - 4 * u], [c.x + c.r + w + 3 * u, c.y + 5 * u], [c.x - c.r - w - 3 * u, c.y + 5 * u]]) {
          const q = [X - w, Y - 11 * u, X + w, Y + 3 * u]; if (hit(q) || q[0] < box[0] || q[2] > box[0] + box[2]) continue;
          put.push(q); h += txt(X, Y, c.o.n, 13); done = true; break;
        }
        if (!done) far(c.x, c.y, c.r, w, [[c.o.n, 13]], C.filter((o) => o !== c));
      });
      legend = vw === 3 ? (on.length ? '원이 클수록 등록처가 많은 곳' : '') : '원이 클수록 업체가 많은 곳';
    } else {
      on.forEach((x) => {
        const t = dmN(x.v[f]), w = Math.max(x.n.length * 6.8, t.length * 4.4) * u; let done = false;
        for (const [dx, dy] of [[0, 0], [0, -12], [0, 12], [0, -24], [0, 24], [-26, 0], [26, 0], [-34, -14], [-34, 14], [34, -14], [34, 14], [0, -38], [0, 38], [-52, 0], [52, 0]]) {
          const X = x.x + dx * u, y = x.y + dy * u, q = [X - w, y - 13 * u, X + w, y + 14 * u]; if (hit(q)) continue;
          put.push(q);
          const c = cls(x.v[f]) >= 4 && !dx && !dy && (x.b[2] - x.b[0]) > w * 2.6 && !(!sido && x.n === '인천') ? 'var(--panel)' : '';
          h += txt(X, y - 2 * u, x.n, 13, c) + txt(X, y + 13 * u, t, 14, c, 700); done = true; break;
        }
        if (!done) far(x.x, x.y, 2 * u, w, [[x.n, 13], [t, 14, 700]]);
      });
      legend = cut.map((c, i) => `<b><i style="background:var(--dm${i + 6 - k5})"></i>${dmN(c)}~</b>`).join('');
    }
  }
  V.innerHTML = h; dmQ('.dm-lg').innerHTML = legend; dmZoomUi();
}

const dmRow = (r, where) => {
  const on = svKeys.has(svKey(r[DM.N])), rg = dmReg.has(r[DM.ID]), v3 = dmSt.vw === 3, id = esc(r[DM.ID]);
  return `<li class="dm-f${dmSt.sel === r ? ' sel' : ''}" data-dm-p="${id}"><div><button type="button" class="dm-nm">${esc(r[DM.N])}</button>${r[DM.SC] >= 20 ? `<span class="dm-tag">급성장 ${r[DM.SC]}점</span>` : ''}${dmSt.live.includes(r) ? '<span class="dm-tag ok">방금 확인한 신규</span>' : dmPass(r, 2) ? '<span class="dm-tag">신규 허가</span>' : ''}${r[DM.GMP] ? '<span class="dm-tag ok">CGMP</span>' : ''}${v3 ? '' : `<button type="button" class="dm-rg" data-dm-reg="${id}" aria-pressed="${rg}">${rg ? '등록처 해제' : '등록처로 추가'}</button>`}</div>`
    + `<p>${where ? `${esc(dmSt.B[r[DM.AREA]].s)} ` : ''}${esc(r[DM.ADDR])}<br>${dmSt.vw === 2 ? `허가 ${dmDay(r[DM.P])} · ` : ''}${r[DM.CUR] == null ? '국민연금 자료 없음' : `국민연금 ${dmN(r[DM.CUR])}명${r[DM.DIF] ? ` (3개월 ${r[DM.DIF] > 0 ? '+' : ''}${r[DM.DIF]})` : ''}`}</p>`
    + `<div class="dm-act"><button type="button" class="nb-btn sm" data-dm-go="${id}">사전검증</button>${v3 ? `<button type="button" class="nb-btn sm" data-dm-reg="${id}">등록 해제</button>` : `<button type="button" class="nb-btn sm mk-sv${on ? ' on' : ''}" data-dm-save="${id}">${ic('star')}${on ? '저장됨' : '저장'}</button>`}</div></li>`;
};
function dmList() {
  const L = dmQ('.dm-l'), { sido, sgg, sel, spot, vw } = dmSt, f = dmF(), q = dmSt.q.trim().toLowerCase(), all3 = vw === 3 && !sgg && dmSt.by === 1;
  dmQ('.dm-q').hidden = !(sgg || (all3 && dmReg.size)); dmRegUi();
  if (all3) { dmRegList(L, q); return; }
  if (sgg) {
    const all = dmFirms(), rows = (spot || all).filter((r) => !q || r[DM.N].toLowerCase().includes(q)), loc = all.filter((r) => r[DM.X] != null).length;
    dmQ('.dm-lt').textContent = spot ? `고른 묶음 ${dmN(rows.length)}곳` : `${sgg} ${['업체', '인원이 바뀐 업체', '신규 허가 업체', '등록처'][vw]} ${dmN(rows.length)}곳`;
    dmQ('.dm-ls').textContent = spot ? `${sgg} 전체를 보려면 위의 「${sgg}」를 누르세요` : loc < all.length ? `지도에는 위치가 확인된 ${dmN(loc)}곳만 표시됩니다` : ['급성장 점수가 높은 순, 다음은 인원순', '많이 늘어난 순', '최근에 허가받은 순', '급성장 점수가 높은 순, 다음은 인원순'][vw];
    L.innerHTML = rows.map((r) => dmRow(r)).join('') || `<li class="dm-no">${vw === 3 ? (q ? '이름이 맞는 등록처가 없습니다.' : '이 지역에는 등록처가 없습니다. 「업체 추가」로 등록하세요.') : vw === 1 ? '최근 3개월 새 인원이 바뀐 업체가 없습니다.' : vw === 2 ? '최근 1년 새 허가받은 업체가 없습니다.' : '조건에 맞는 업체가 없습니다. 위에서 다른 조건을 골라 보세요.'}</li>`;
    return;
  }
  if (vw === 1 || vw === 2) {
    const L0 = dmSt.B.filter((x) => (!sido || x.s === sido) && dmVal(x)).sort((a, b) => dmVal(b) - dmVal(a)), m = Math.max(1, ...L0.map((x) => Math.abs(dmVal(x)))), t = L0.reduce((a, x) => a + dmVal(x), 0);
    const row = (x) => { const v = dmVal(x), b = x.cu - x.dv; return `<li><button type="button" class="dm-r" ${sido ? `data-dm-a="${esc(x.n)}"` : `data-dm-g="${esc(`${x.s}|${x.n}`)}"`}><b>${esc(sido ? x.n : dmNm(x))}</b><i${v < 0 ? ' class="dn"' : ''} style="width:${Math.abs(v) / m * 100}%"></i><em>${vw === 1 ? dmSg(v) : dmN(v)}</em><small>${vw === 1 ? (b > 0 ? `${(v / b * 100).toFixed(Math.abs(v / b) < 0.1 ? 1 : 0)}%` : '') : `${Math.round(v / x.v[0] * 100)}%`}</small></button></li>`; };
    const up = L0.filter((x) => dmVal(x) > 0), dn = L0.filter((x) => dmVal(x) < 0).reverse(), hd = (s) => `<li class="dm-hd">${s}</li>`;
    dmQ('.dm-lt').textContent = vw === 1 ? `${sido || '전국'} 3개월 인원 ${dmTx(t)}` : `${sido || '전국'} 신규 허가 ${dmTx(t)}`;
    dmQ('.dm-ls').textContent = vw === 1 ? '오른쪽 %는 3개월 전 인원에 견준 증감률입니다. 누르면 업체가 열립니다' : '오른쪽 %는 그 지역 업체 중 신규 비율입니다. 누르면 업체가 열립니다';
    L.innerHTML = !L0.length ? '<li class="dm-no">해당하는 지역이 없습니다.</li>' : vw === 1 ? (up.length ? hd(`늘어난 곳 ${up.length}`) + up.map(row).join('') : '') + (dn.length ? hd(`줄어든 곳 ${dn.length}`) + dn.map(row).join('') : '') : up.map(row).join('');
    return;
  }
  const rs = [...dmAreas()].sort((a, b) => b.v[f] - a.v[f]), t = rs.reduce((a, x) => a + x.v[f], 0), m = Math.max(1, rs[0].v[f]);
  dmQ('.dm-lt').textContent = `${sido ? `${sido} 시·군·구별` : '시·도별'} ${vw === 3 ? '등록처 ' : ''}${dmN(t)}곳`;
  dmQ('.dm-ls').textContent = sido ? '누르면 업체 목록이 열립니다' : '누르면 시·군·구로 들어갑니다';
  if (vw === 3 && !t) { dmQ('.dm-ls').textContent = ''; L.innerHTML = `<li class="dm-no">${dmReg.size ? '이 지역에는 등록처가 없습니다.' : '아직 등록한 업체가 없습니다. 위의 「업체 추가」를 눌러 업체명을 찾거나, 엑셀에서 업체명 열을 복사해 붙여 넣으세요.'}</li>`; return; }
  L.innerHTML = rs.filter((x) => vw !== 3 || x.v[f]).map((x) => `<li><button type="button" class="dm-r" data-dm-a="${esc(x.n)}"><b>${esc(x.n)}</b><i style="width:${x.v[f] / m * 100}%"></i><em>${dmN(x.v[f])}</em><small>${t ? (x.v[f] / t * 100).toFixed(x.v[f] / t < 0.1 ? 1 : 0) : 0}%</small></button></li>`).join('');
}

function dmHead() {
  const { A, B, sido, sgg, meta } = dmSt, f = dmF(), c = (n) => A.find((x) => x.n === n).v[f], t = A.reduce((a, x) => a + x.v[f], 0);
  dmQ('.dm-h').innerHTML = `${f ? `${DM.F[f]} 업체` : '화장품 제조업체'} ${dmN(t)}곳 중 <span class="dm-nw">${t ? Math.round((c('서울') + c('인천') + c('경기')) / t * 100) : 0}%가</span> 수도권에 있습니다`;
  dmQ('.dm-s').textContent = `명단 ${meta.at} 기준${dmSt.liveAt ? `에 ${mkHm(dmSt.liveAt)} 대조로 찾은 신규 ${dmSt.live.length}곳을 더했습니다` : ''}. 시·군·구로는 ${[...B].sort((a, b) => b.v[f] - a.v[f]).slice(0, 3).map((x) => `${x.s} ${x.n} ${dmN(x.v[f])}곳`).join(', ')} 순입니다`;
  const vw = dmSt.vw, bar = (q, o) => { dmQ(q).hidden = !o; };
  dmQ('.dm-vw').innerHTML = DM_V.map((n, i) => `<button type="button" data-dm-w="${i}" aria-pressed="${vw === i}">${n}</button>`).join(''); bar('.dm-flt', !vw); bar('.dm-md', !vw || vw === 3);
  if (vw === 3) dmRegHead();
  dmStats();
  if (vw === 1 || vw === 2) {
    const T = [...B].sort((a, b) => dmVal(b) - dmVal(a)), lo = T[T.length - 1], sum = (k) => B.reduce((a, x) => a + k(x), 0), nw = sum((x) => x.v[2]), ga = (x) => { const c = x.n.charCodeAt(x.n.length - 1) - 0xac00; return `${dmNm(x)}${c >= 0 && c < 11172 && c % 28 ? '이' : '가'}`; };
    dmQ('.dm-h').textContent = vw === 1 ? `최근 3개월 동안 인원은 ${dmNm(T[0])}에서 가장 많이 늘었습니다` : `최근 1년 새 허가는 ${ga(T[0])} ${dmN(T[0].v[2])}곳으로 가장 많습니다`;
    dmQ('.dm-s').textContent = vw === 1 ? `${dmNm(T[0])} ${dmTx(T[0].dv)}, ${dmNm(T[1])} ${dmTx(T[1].dv)}${lo.dv < 0 ? `이 늘고 ${dmNm(lo)}은 ${dmTx(lo.dv)}입니다`.replace(/(.)은 /, (m0, c) => ((c.charCodeAt(0) - 0xac00) % 28 ? m0 : `${c}는 `)) : '입니다'}. 전국 합계는 ${dmTx(sum((x) => x.dv))}이며, 늘어난 업체 ${dmN(sum((x) => x.up))}곳, 줄어든 업체 ${dmN(sum((x) => x.dn))}곳입니다`
      : `전국 ${dmN(nw)}곳으로 전체 업체의 ${Math.round(nw / sum((x) => x.v[0]) * 100)}%입니다. 다음은 ${T.slice(1, 4).map((x) => `${dmNm(x)} ${dmN(x.v[2])}곳`).join(', ')} 순입니다`;
  }
  dmQ('.dm-flt').innerHTML = DM.F.slice(0, 4).map((n, i) => `<button type="button" data-dm-f="${i}" aria-pressed="${f === i}">${n} ${dmN(A.reduce((a, x) => a + x.v[i], 0))}</button>`).join('');
  document.querySelectorAll('#dmap [data-dm-m]').forEach((b) => b.setAttribute('aria-pressed', String(dmSt.mode === Number(b.dataset.dmM))));
  const deep = dmSt.view || dmSt.spot;
  // 뒤로 단추는 늘 같은 자리에 — 한 단계 위의 이름을 적는다. 하위 구역이 하나뿐인 세종은 바로 전국으로
  const one = sido && dmAreas().length === 1, back = !sido ? '' : deep && sgg ? [2, `${sgg} 전체로`] : sgg && !one ? [1, `${sido} 전체로`] : [0, '전국으로'];
  dmQ('.dm-cr').innerHTML = !sido ? '<b>전국</b><span class="dm-hint">지역을 누르거나 확대하면 안쪽이 열립니다</span>'
    : `<button type="button" class="dm-bk" data-dm-up="${back[0]}">${ic('chev-l')}${esc(back[1])}</button><span class="dm-path"><button type="button" data-dm-up="0">전국</button><i>›</i>${sgg && !one ? `<button type="button" data-dm-up="1">${esc(sido)}</button><i>›</i>` : ''}${deep && sgg ? `<button type="button" data-dm-up="2">${esc(sgg)}</button><i>›</i><b>확대한 곳</b>` : `<b>${esc(sgg || sido)}</b>`}</span>`;
  dmQ('.dm-src').textContent = `${!vw && f === 3 && meta.gmpN && meta.gmpCo ? `CGMP: 식약처 명단 ${meta.gmpN}건은 한 회사가 제조소마다 따로 올라 있어 회사로는 ${meta.gmpCo}곳입니다. 지도는 그 회사의 제조업 허가를 세므로 숫자가 다릅니다. ` : ''}출처: 식약처 화장품 제조업 허가 명단(${meta.at}) · 국민연금 ${grYm(meta.npsYm)} · 급성장 점수 ${meta.scoreAt}. 업체 수는 허가 주소로 셉니다. 점은 번지까지 위치가 확인된 ${dmN(meta.located)}곳만 찍으며 나머지는 매일 모아 채웁니다. 허가 주소는 실제 생산 공장과 다를 수 있습니다. 경계는 통계청 2018년 자료라 인천의 서해구·검단구, 제물포구·영종구는 합쳐서 셉니다.${vw === 3 ? ' 등록처 명단은 이 브라우저에만 저장되며 서버로 보내지 않습니다.' : ''}${vw === 1 ? ` 인원 증감은 국민연금 가입 인원이 확인된 ${dmN(dmSt.R.filter((r) => r[DM.CUR] != null).length)}곳만 더한 값이며, 화장품 외 사업 인원이 섞인 회사도 있습니다.` : ''}`;
}
const dmAll = () => { dmHead(); dmMap(); dmList(); };
function dmGo() {
  const a = dmSt.box;
  dmQ('.dm-tip').hidden = true; dmSt.quiet = 0; cancelAnimationFrame(dmSt.raf);
  dmSt.box = dmTarget(); dmAll(); dmQ('.dm-l').scrollTop = 0; dmEase(a);
}
// a에서 지금 자리까지 부드럽게
function dmEase(a) {
  const V = dmQ('.dm-v'), b = dmSt.box, t0 = performance.now();
  if (!a || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cancelAnimationFrame(dmSt.raf); dmSt.quiet = Infinity;                              // 움직이는 동안에는 말풍선을 띄우지 않는다
  const st = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 320)), e = 1 - (1 - k) ** 3; V.setAttribute('viewBox', a.map((v, i) => v + (b[i] - v) * e).join(' ')); if (k < 1) dmSt.raf = requestAnimationFrame(st); else { dmSt.quiet = performance.now() + 150; dmQ('.dm-tip').hidden = true; } };
  V.setAttribute('viewBox', a.join(' ')); dmSt.raf = requestAnimationFrame(st);
}
function dmOpenArea(n) {
  if (!dmSt.sido) dmSt.sido = n; else dmSt.sgg = n;
  // 하위 구역이 하나뿐인 곳(세종)은 바로 업체로
  if (!dmSt.sgg) { const s = dmAreas(); if (s.length === 1) dmSt.sgg = s[0].n; }
  Object.assign(dmSt, { sel: null, spot: null, view: null, free: null, q: '' }); dmQ('.dm-q').value = ''; dmGo();
}
function dmOpenG(k) { [dmSt.sido, dmSt.sgg] = k.split('|'); Object.assign(dmSt, { sel: null, spot: null, view: null, free: null, q: '' }); dmQ('.dm-q').value = ''; dmGo(); }
function dmUp(k) {
  if (k === 0) { dmSt.sido = null; dmSt.sgg = null; } else if (k === 1) { dmSt.sgg = null; if (dmAreas().length === 1) dmSt.sido = null; }
  Object.assign(dmSt, { sel: null, spot: null, view: null, free: null }); if (k < 2) { dmSt.q = ''; dmQ('.dm-q').value = ''; }
  dmGo();
}
function dmPick(id, fromMap) {
  dmSt.sel = dmSt.R.find((r) => r[0] === id); if (fromMap) dmSt.spot = null;
  if (!dmSt.sgg && dmSt.sel) {   // 전국 등록처 목록에서 고르면 그 업체가 있는 시·군·구로 간다
    const k = dmSt.B[dmSt.sel[DM.AREA]]; Object.assign(dmSt, { sido: k.s, sgg: k.n, spot: null, view: null, free: null, q: '' }); dmQ('.dm-q').value = ''; dmGo();
    const L = dmQ('.dm-l'), e = L.querySelector('.sel'); if (e) L.scrollTop = e.offsetTop - L.offsetTop - 60; return;
  }
  dmHead(); dmMap(); dmList();
  if (fromMap) { const L = dmQ('.dm-l'), e = L.querySelector('.sel'); if (e) L.scrollTop = e.offsetTop - L.offsetTop - 60; }
}
function dmOpenCluster(c) {
  const xs = c.rows.map((r) => r[DM.X]), ys = c.rows.map((r) => r[DM.Y]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  dmSt.sel = null;
  // 같은 건물(지식산업센터 등)이거나 더 확대할 수 없으면 목록에 그 업체들만
  if (Math.max(b[2] - b[0], b[3] - b[1]) < 0.05 || dmSt.box[2] < 2) { dmSt.spot = c.rows; dmHead(); dmMap(); dmList(); dmQ('.dm-l').scrollTop = 0; return; }
  const p = Math.max(0.15, (b[2] - b[0]) * 0.25, (b[3] - b[1]) * 0.25);
  dmSt.free = null; dmSt.view = [b[0] - p, b[1] - p, b[2] + p, b[3] + p]; dmSt.spot = c.rows; dmGo();
}

// ── 협력생산팀 등록처 ──
// 거래처 명단은 공개 저장소나 서버에 두지 않고 이 브라우저(localStorage)에만 저장한다. 팀원에게는 파일로 전한다.
// 열쇠는 제조업 허가번호 — 같은 회사라도 제조소마다 따로 등록한다.
const DMR = 'vs_dmap_reg';
const dmReg = new Map();
function dmRegRead() {
  let L = []; try { L = JSON.parse(localStorage.getItem(DMR) || '[]'); } catch { /* 빈 명단 */ }
  dmReg.clear(); (Array.isArray(L) ? L : []).forEach((x) => { if (x && x.id) dmReg.set(String(x.id), x); });
}
dmRegRead(); dmSt.by = 0; dmSt.add = false;
function dmRegWrite() {
  try { localStorage.setItem(DMR, JSON.stringify([...dmReg.values()])); return true; } catch { svToast('이 브라우저에 저장할 수 없어 창을 닫으면 사라집니다'); return false; }
}
function dmRegCount() {
  dmSt.B.forEach((x) => { x.v[4] = x.rows.filter((r) => dmPass(r, 4)).length; });
  dmSt.A.forEach((a) => { a.v[4] = dmSt.B.reduce((t, x) => t + (x.s === a.n ? x.v[4] : 0), 0); });
}
function dmRegDraw() {
  dmRegCount(); const L = dmQ('.dm-l'), y = L.scrollTop;
  if (dmSt.vw === 3 && dmSt.spot) { dmSt.spot = dmSt.spot.filter((r) => dmPass(r, 4)); if (!dmSt.spot.length) dmSt.spot = null; }
  if (dmSt.vw === 3 && dmSt.sel && !dmPass(dmSt.sel, 4)) dmSt.sel = null;
  dmAll(); L.scrollTop = y; if (dmSt.add) dmRegFind();
}
const dmRegRec = (r) => ({ id: r[DM.ID], n: r[DM.N], a: `${dmSt.B[r[DM.AREA]].s} ${r[DM.ADDR]}`, bz: r[DM.BZ] || '', at: new Date().toISOString().slice(0, 10) });
function dmRegAdd(rows) {
  dmRegRead(); const nw = rows.filter((r) => !dmReg.has(r[DM.ID])); nw.forEach((r) => dmReg.set(r[DM.ID], dmRegRec(r))); const ok = dmRegWrite(); dmRegDraw();
  if (ok) svToast(nw.length === 1 ? `「${nw[0][DM.N]}」을(를) 등록처에 추가했습니다` : nw.length ? `${nw.length}곳을 등록처에 추가했습니다` : '이미 모두 등록되어 있습니다');
}
function dmRegDel(id) {
  dmRegRead(); const x = dmReg.get(id); if (!x) { dmRegDraw(); return; }
  dmReg.delete(id); const ok = dmRegWrite(); dmRegDraw();
  if (ok) svToast(`「${x.n}」을(를) 등록처에서 뺐습니다`, () => { dmRegRead(); dmReg.set(id, x); dmRegWrite(); dmRegDraw(); });
}
const dmRegRows = () => dmSt.R.filter((r) => dmPass(r, 4));
// 등록했지만 지금 허가 명단에 없는 곳 — 폐업이나 허가번호 변경일 수 있다
const dmRegGone = () => { const ids = new Set(dmSt.R.map((r) => r[DM.ID])); return [...dmReg.values()].filter((x) => !ids.has(x.id)); };

// 한 줄(업체명, 또는 엑셀·CSV의 한 행)이 어느 업체인지 — 허가번호 → 사업자번호 → 업체명 순으로 본다
function dmRegMatch(line) {
  const cells = (line.includes('\t') ? line.split('\t') : [...line.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => (m[1] != null ? m[1].replace(/""/g, '"') : m[2]))).map((x) => x.trim()).filter(Boolean);
  if (!cells.length) return null;
  const { ix } = dmSt, dig = cells.map((x) => (/^[\d\s-]+$/.test(x) ? x.replace(/\D/g, '') : ''));
  for (const d of dig) if (ix.id.has(d)) return { line, hit: [ix.id.get(d)] };
  for (const d of dig) if (d.length === 10 && ix.bz.has(d)) return { line, hit: ix.bz.get(d) };
  for (const c of [...cells, line.trim()]) { const k = svKey(c); if (k && ix.nm.has(k)) return { line: c, hit: ix.nm.get(k) }; }
  const name = cells.find((x, i) => !dig[i] && x.length > 1) || cells[0], k = svKey(name);
  return { line: name, hit: [], near: k.length > 1 ? dmSt.R.filter((r) => { const t = svKey(r[DM.N]); return t.includes(k) || (t.length > 2 && k.includes(t)); }).slice(0, 5) : [] };
}
function dmRegIndex() {
  if (dmSt.ix && dmSt.ix.R === dmSt.R) return;
  const id = new Map(), bz = new Map(), nm = new Map(), put = (m, k, r) => { if (k) { if (m.has(k)) m.get(k).push(r); else m.set(k, [r]); } };
  dmSt.R.forEach((r) => { id.set(r[DM.ID], r); put(bz, r[DM.BZ], r); put(nm, svKey(r[DM.N]), r); });
  dmSt.ix = { R: dmSt.R, id, bz, nm };
}
const dmRegCand = (r) => { const on = dmReg.has(r[DM.ID]); return `<li><span><b>${esc(r[DM.N])}</b><small>${esc(dmSt.B[r[DM.AREA]].s)} ${esc(r[DM.ADDR])}</small></span><button type="button" class="nb-btn sm" data-dm-in="${esc(r[DM.ID])}"${on ? ' disabled' : ''}>${on ? '등록됨' : '등록'}</button></li>`; };
// 붙여 넣은 글에서 업체를 찾아 보여준다. 이름이 정확히 한 곳과 맞을 때만 「모두 등록」에 넣는다
function dmRegFind() {
  const box = dmQ('.dm-fd'), T = dmQ('.dm-ta'); if (!box || !T) return; dmRegIndex();
  const lines = [...new Set(T.value.split(/\r?\n/).map((x) => x.trim()).filter((x) => x && !/^\ufeff?"?(업체명|회사명|상호|제조업체|허가번호)"?\s*([,\t]|$)/.test(x)))].slice(0, 1000);
  if (!lines.length) { box.innerHTML = ''; return; }
  if (lines.length === 1) {
    const m = dmRegMatch(lines[0]), k = svKey(lines[0]), L = m && m.hit.length ? [...m.hit, ...dmSt.R.filter((r) => !m.hit.includes(r) && k.length > 1 && svKey(r[DM.N]).includes(k))] : k ? dmSt.R.filter((r) => svKey(r[DM.N]).includes(k)) : [];
    box.innerHTML = L.length ? `<p>${L.length > 30 ? `${dmN(L.length)}곳 중 30곳만 보입니다. 이름을 더 입력하세요` : `${dmN(L.length)}곳`}</p><ul>${L.slice(0, 30).map(dmRegCand).join('')}</ul>` : '<p>제조업 허가 명단에서 찾지 못했습니다. 법인명으로 다시 찾아보세요.</p>'; return;
  }
  const M = lines.map(dmRegMatch).filter(Boolean), one = [...new Set(M.filter((m) => m.hit.length === 1).map((m) => m.hit[0]))], nw = one.filter((r) => !dmReg.has(r[DM.ID])), many = M.filter((m) => m.hit.length > 1), near = M.filter((m) => !m.hit.length && m.near.length), none = M.filter((m) => !m.hit.length && !m.near.length);
  dmSt.found = nw;
  const grp = (t, G, f) => (G.length ? `<h3>${t} ${dmN(G.length)}건</h3>${G.map((m) => `<p>${esc(m.line)}</p><ul>${f(m).map(dmRegCand).join('')}</ul>`).join('')}` : '');
  box.innerHTML = `<div class="dm-fa"><span>${dmN(lines.length)}줄 중 <b>${dmN(one.length)}곳</b>을 정확히 찾았습니다${one.length > nw.length ? ` (이미 등록 ${dmN(one.length - nw.length)}곳)` : ''}</span><button type="button" class="nb-btn sm dark" data-dm-all${nw.length ? '' : ' disabled'}>${dmN(nw.length)}곳 모두 등록</button></div>`
    + grp('제조소가 여러 곳이라 골라야 하는 업체', many, (m) => m.hit) + grp('이름이 비슷한 업체', near, (m) => m.near)
    + (none.length ? `<h3>찾지 못한 업체 ${dmN(none.length)}건</h3><p>${none.map((m) => esc(m.line)).join(', ')}</p><p>제조업 허가가 없거나 이름이 다르게 등록된 곳일 수 있습니다.</p>` : '');
}
// 목록 위 단추 줄과 추가 칸
function dmRegUi() {
  const T = dmQ('.dm-rt'), A = dmQ('.dm-ad'), on = dmSt.vw === 3; T.hidden = !on; A.hidden = !(on && dmSt.add); if (!on) return;
  T.innerHTML = `${dmSt.sgg ? '' : `<div class="dm-seg" role="group" aria-label="목록 보기"><button type="button" data-dm-by="0" aria-pressed="${dmSt.by !== 1}">지역별</button><button type="button" data-dm-by="1" aria-pressed="${dmSt.by === 1}">업체별</button></div>`}<button type="button" class="nb-btn sm${dmSt.add ? '' : ' dark'}" data-dm-add aria-expanded="${dmSt.add}">${dmSt.add ? '추가 닫기' : '업체 추가'}</button><button type="button" class="nb-btn sm" data-dm-out${dmReg.size ? '' : ' disabled'}>엑셀로 내보내기</button><button type="button" class="nb-btn sm" data-dm-imp>가져오기</button>`;
  if (dmSt.add && !A.firstChild) A.innerHTML = '<label for="dmTa">업체명을 입력하거나, 엑셀에서 여러 줄을 복사해 붙여 넣으세요</label><textarea id="dmTa" class="dm-ta" rows="3" spellcheck="false" placeholder="예: 한국콜마"></textarea><div class="dm-fd" aria-live="polite"></div>';
}
function dmRegList(L, q) {
  const s = dmSt.sido, all = dmRegRows().filter((r) => !s || dmSt.B[r[DM.AREA]].s === s).sort((a, b) => a[DM.N].localeCompare(b[DM.N], 'ko')), rows = all.filter((r) => !q || r[DM.N].toLowerCase().includes(q)), gone = s || q ? [] : dmRegGone();
  dmQ('.dm-lt').textContent = `${s || '전국'} 등록처 ${dmN(rows.length)}곳`; dmQ('.dm-ls').textContent = all.length ? '이름순입니다. 업체를 누르면 지도에서 위치를 보여줍니다' : '';
  L.innerHTML = (gone.length ? `<li class="dm-hd">지금 허가 명단에 없는 곳 ${gone.length}</li>${gone.map((x) => `<li class="dm-f dm-gone"><div><b>${esc(x.n)}</b></div><p>${esc(x.a || '')}<br>폐업했거나 허가번호가 바뀌었을 수 있습니다</p><div class="dm-act"><button type="button" class="nb-btn sm" data-dm-reg="${esc(x.id)}">등록 해제</button></div></li>`).join('')}<li class="dm-hd">허가 명단에 있는 곳 ${rows.length}</li>` : '')
    + (rows.map((r) => dmRow(r, true)).join('') || `<li class="dm-no">${q ? '이름이 맞는 등록처가 없습니다.' : '등록한 업체가 없습니다. 위의 「업체 추가」로 등록하세요.'}</li>`);
}
const dmMid = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2)) : 0; };
function dmRegHead() {
  const s = dmSt.sido, L = dmRegRows().filter((r) => !s || dmSt.B[r[DM.AREA]].s === s), n = L.length, gone = dmRegGone().length;
  if (!n) { dmQ('.dm-h').textContent = s && dmReg.size ? `${s}에는 협력생산팀 등록처가 없습니다` : '협력생산팀 등록처를 추가하면 분포와 통계를 보여줍니다'; dmQ('.dm-s').textContent = gone ? `등록한 ${gone}곳은 지금 허가 명단에 없습니다. 「업체별」에서 확인하세요` : '업체명을 찾아 하나씩 넣거나, 엑셀 명단을 붙여 넣어 한꺼번에 등록할 수 있습니다'; return; }
  const cap = L.filter((r) => ['서울', '인천', '경기'].includes(dmSt.B[r[DM.AREA]].s)).length, cu = L.filter((r) => r[DM.CUR] != null), sum = cu.reduce((t, r) => t + r[DM.CUR], 0), dv = cu.reduce((t, r) => t + (r[DM.DIF] || 0), 0);
  dmQ('.dm-h').innerHTML = s ? `협력생산팀 등록처 ${dmN(n)}곳이 ${esc(s)}에 있습니다` : !cap || cap === n ? `협력생산팀 등록처 ${dmN(n)}곳${cap ? '이 모두 수도권에 있습니다' : '은 모두 수도권 밖에 있습니다'}` : `협력생산팀 등록처 ${dmN(n)}곳 중 <span class="dm-nw">${Math.round(cap / n * 100)}%가</span> 수도권에 있습니다`;
  dmQ('.dm-s').textContent = `${cu.length ? `인원이 확인된 ${dmN(cu.length)}곳의 합계는 ${dmN(sum)}명, 중앙값은 ${dmN(dmMid(cu.map((r) => r[DM.CUR])))}명이며 최근 3개월 동안 ${dv ? `${dmSg(dv)}명 바뀌었습니다` : '변동이 없습니다'}` : '국민연금 인원이 확인된 곳은 없습니다'}${gone && !s ? `. 허가 명단에 없는 ${gone}곳은 셈에서 뺐습니다` : ''}`;
}
// 등록처의 구성을 같은 범위의 전체 업체와 견준다. 파란 막대는 등록처, 주황 선은 전체 업체의 비중
function dmStats() {
  const S = dmQ('.dm-st'), s = dmSt.sido, inn = (r) => !s || dmSt.B[r[DM.AREA]].s === s, all = dmSt.R.filter(inn), L = all.filter((r) => dmPass(r, 4)); S.hidden = !(dmSt.vw === 3 && L.length); if (S.hidden) return;
  const pc = (a, b) => (b ? a / b * 100 : 0), P = (v) => `${v && v < 10 ? v.toFixed(1) : Math.round(v)}%`;
  const tb = (t, rows) => `<div><h2>${t}</h2><table><thead><tr><th scope="col">구분</th><th scope="col"><span class="dm-hid">비중 막대</span></th><th scope="col">등록처</th><th scope="col">비중</th><th scope="col">전체 업체</th></tr></thead><tbody>${rows.map(([n, fn]) => { const a = L.filter(fn).length, x = pc(a, L.length), y = pc(all.filter(fn).length, all.length); return `<tr><th scope="row">${esc(n)}</th><td class="b"><i style="width:${x}%"></i><s style="left:${Math.min(99, y)}%"></s></td><td>${dmN(a)}곳</td><td>${P(x)}</td><td>${P(y)}</td></tr>`; }).join('')}</tbody></table></div>`;
  const cu = (a, b) => (r) => r[DM.CUR] != null && r[DM.CUR] >= a && r[DM.CUR] < b, ar = (s ? dmSt.B.filter((x) => x.s === s) : dmSt.A).filter((x) => x.v[4]).sort((a, b) => b.v[4] - a.v[4]);
  S.innerHTML = `<p class="dm-sl"><span class="a">등록처</span><span class="b">${s ? `${esc(s)} ` : ''}전체 업체 ${dmN(all.length)}곳</span></p><div class="dm-sg">`
    + tb(s ? '시·군·구' : '시·도', ar.map((x) => [x.n, (r) => { const k = dmSt.B[r[DM.AREA]]; return s ? k.n === x.n : k.s === x.n; }]))
    + tb('인원 규모', [['300명 이상', cu(300, 1e9)], ['100~299명', cu(100, 300)], ['50~99명', cu(50, 100)], ['10~49명', cu(10, 50)], ['10명 미만', cu(0, 10)], ['자료 없음', (r) => r[DM.CUR] == null]])
    + tb('특징', [['CGMP 적합', (r) => dmPass(r, 3)], ['급성장 20점 이상', (r) => dmPass(r, 1)], ['최근 1년 허가', (r) => dmPass(r, 2)], ['3개월 인원 증가', (r) => r[DM.DIF] > 0], ['3개월 인원 감소', (r) => r[DM.DIF] < 0]]) + '</div>';
}
function dmRegOut() {
  const by = new Map(dmSt.R.map((r) => [r[DM.ID], r])), q = (v) => { const t = String(v == null ? '' : v); return `"${(/^[=+@\t\r]/.test(t) || /^-\D/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
  const rows = [...dmReg.values()].map((x) => { const r = by.get(x.id); return r ? [r[DM.N], r[DM.BZ], `${dmSt.B[r[DM.AREA]].s} ${r[DM.ADDR]}`, x.id, dmDay(r[DM.P]), r[DM.GMP] ? '적합' : '', r[DM.CUR], r[DM.DIF], r[DM.SC], x.at, ''] : [x.n, x.bz, x.a, x.id, '', '', '', '', '', x.at, '허가 명단에 없음']; });
  const csv = [['업체명', '사업자번호', '소재지', '허가번호', '허가일', 'CGMP', '국민연금 인원', '3개월 증감', '급성장 점수', '등록일', '비고'], ...rows].map((r) => r.map(q).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv' })); a.download = `협력생산팀-등록처-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); svToast(`${dmReg.size}곳을 파일로 내보냈습니다`);
}
// 파일은 바로 등록하지 않고 추가 칸에 펼쳐 무엇이 맞았는지 먼저 보여준다
async function dmRegImport(f) {
  if (/\.xlsx?$/i.test(f.name)) { svToast('엑셀 파일은 업체명 열을 복사해 「업체 추가」에 붙여 넣거나 CSV로 저장해 가져오세요'); return; }
  const b = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('euc-kr').decode(b); }
  dmSt.add = true; dmRegUi(); dmQ('.dm-ta').value = t.replace(/^\ufeff/, '').trim(); dmRegFind();
}
function dmRegClick(c) {
  let x;
  if ((x = c('[data-dm-reg]'))) { const id = x.dataset.dmReg; if (dmReg.has(id)) dmRegDel(id); else dmRegAdd(dmSt.R.filter((r) => r[DM.ID] === id)); }
  else if ((x = c('[data-dm-in]'))) dmRegAdd(dmSt.R.filter((r) => r[DM.ID] === x.dataset.dmIn));
  else if (c('[data-dm-all]')) dmRegAdd(dmSt.found || []);
  else if (c('[data-dm-add]')) { dmSt.add = !dmSt.add; dmRegUi(); const n = dmQ(dmSt.add ? '.dm-ta' : '[data-dm-add]'); if (n) n.focus({ preventScroll: true }); }
  else if ((x = c('[data-dm-by]'))) { dmSt.by = Number(x.dataset.dmBy); dmSt.q = ''; dmQ('.dm-q').value = ''; dmList(); dmQ('.dm-l').scrollTop = 0; const n = dmQ(`[data-dm-by="${dmSt.by}"]`); if (n) n.focus({ preventScroll: true }); }
  else if (c('[data-dm-out]')) dmRegOut();
  else if (c('[data-dm-imp]')) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.txt,.tsv,text/csv,text/plain'; i.onchange = () => { if (i.files[0]) dmRegImport(i.files[0]).catch((e) => svToast(`가져오지 못했습니다 — ${e.message}`)); }; i.click(); }
  else return !!(c('.dm-gone') || c('.dm-ad') || c('.dm-rt'));
  return true;
}
function dmRegMount(box) {
  let t = 0; box.addEventListener('input', (e) => { if (e.target.closest('.dm-ta')) { clearTimeout(t); t = setTimeout(dmRegFind, 150); } });
  window.addEventListener('storage', (e) => { if (e.key === DMR) { dmRegRead(); if (dmSt.meta && dmSt.box && dmQ('.dm-v').clientWidth) dmRegDraw(); else if (dmSt.meta) dmRegCount(); } });   // 다른 창에서 고친 명단
}

// ── 확대·축소·이동 ──
// 지도 안에서 휠·두 손가락·단추로 확대하고 끌어서 옮긴다. 한 지역이 화면을 채울 만큼 확대하면 그 안쪽 단계로,
// 지역이 화면보다 한참 작아지게 줄이면 바깥 단계로 저절로 넘어간다(전국 ↔ 시·도 ↔ 시·군·구).
const dmAt = (e) => { const r = dmQ('.dm-v').getBoundingClientRect(), b = dmSt.box; return [b[0] + (e.clientX - r.left) / r.width * b[2], b[1] + (e.clientY - r.top) / r.height * b[3]]; };
const dmMaxW = () => dmFit([100, 10, 640, 850])[2];
function dmClamp(b) { const c = (v, a, z) => Math.min(z, Math.max(a, v)); return [c(b[0] + b[2] / 2, 100, 740) - b[2] / 2, c(b[1] + b[3] / 2, 0, 860) - b[3] / 2, b[2], b[3]]; }
function dmZoom(k, p) {
  const b = dmSt.box, mx = dmMaxW(), w = Math.min(mx, Math.max(1.2, b[2] * k)); if (Math.abs(w - b[2]) < 1e-6) return false;
  p = p || [b[0] + b[2] / 2, b[1] + b[3] / 2]; const z = w / b[2];
  cancelAnimationFrame(dmSt.raf); dmSt.quiet = 0; dmQ('.dm-tip').hidden = true;
  const { sido, sgg } = dmSt;
  if (w >= mx * 0.999) { if (sido) { dmUp(0); return true; } dmSt.free = null; dmSt.box = dmTarget(); dmMap(); return true; }
  dmSt.box = dmSt.free = dmClamp([p[0] - (p[0] - b[0]) * z, p[1] - (p[1] - b[1]) * z, w, b[3] * z]);
  if (k < 1 && !sgg) {
    const V = dmQ('.dm-v'), q = V.createSVGPoint(); [q.x, q.y] = p;
    const hit = [...V.querySelectorAll('path[data-dm-a], path[data-dm-g]')].find((x) => x.isPointInFill(q)), n = hit && (hit.dataset.dmA || hit.dataset.dmG.split('|')[0]);
    if (n) { const fit = dmFit(sido ? dmSt.B.find((x) => x.s === sido && x.n === n).b : dmSidoBox(n))[2]; if (w < fit * 1.15) { dmEnter(n); return true; } }
  } else if (k > 1 && sido && w > dmLevel()[2] * 1.7) {
    if (sgg) { dmSt.sgg = null; if (dmAreas().length === 1) dmSt.sido = null; } else dmSt.sido = null;
    Object.assign(dmSt, { sel: null, spot: null, view: null, q: '' }); dmQ('.dm-q').value = ''; dmAll(); return true;
  }
  if (!dmSt.zr) dmSt.zr = requestAnimationFrame(() => { dmSt.zr = 0; dmMap(); });
  return true;
}
// 보던 자리를 그대로 둔 채 안쪽 단계로
function dmEnter(n) {
  if (!dmSt.sido) dmSt.sido = n; else dmSt.sgg = n;
  if (!dmSt.sgg) { const s = dmAreas(); if (s.length === 1) dmSt.sgg = s[0].n; }
  Object.assign(dmSt, { sel: null, spot: null, view: null, q: '' }); dmQ('.dm-q').value = ''; dmAll(); dmQ('.dm-l').scrollTop = 0;
}
function dmZoomUi() {
  const Z = dmQ('.dm-z'); if (!Z || !dmSt.box) return;
  Z.querySelector('[data-dm-z="out"]').disabled = dmSt.box[2] >= dmMaxW() * 0.999; Z.querySelector('[data-dm-z="in"]').disabled = dmSt.box[2] <= 1.21; Z.querySelector('[data-dm-z="fit"]').disabled = !dmSt.free && !dmSt.view;
  dmQ('.dm-v').classList.toggle('free', !!(dmSt.free || dmSt.view));
}
function dmGestures(V) {
  V.addEventListener('wheel', (e) => { if (!dmSt.box || !dmSt.meta) return; if (dmZoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0035), dmAt(e))) e.preventDefault(); }, { passive: false });
  V.addEventListener('pointerdown', (e) => { if (e.button || !dmSt.box) return; dmSt.pts.set(e.pointerId, [e.clientX, e.clientY]); if (dmSt.pts.size === 1) dmSt.drag = { x: e.clientX, y: e.clientY, b: dmSt.box, on: false }; else if (dmSt.drag) dmSt.drag.on = true; });
  V.addEventListener('pointermove', (e) => {
    const P = dmSt.pts, o = P.get(e.pointerId), D = dmSt.drag; if (!o || !D) return;
    if (P.size === 2) {
      const [a, b] = [...P.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); P.set(e.pointerId, [e.clientX, e.clientY]);
      const [c, d] = [...P.values()], d1 = Math.hypot(c[0] - d[0], c[1] - d[1]); if (d0 > 8 && d1 > 8) dmZoom(d0 / d1, dmAt({ clientX: (c[0] + d[0]) / 2, clientY: (c[1] + d[1]) / 2 }));
      D.x = null; return;
    }
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (D.x == null) { D.x = e.clientX; D.y = e.clientY; D.b = dmSt.box; }
    const dx = e.clientX - D.x, dy = e.clientY - D.y;
    if (!D.on) { if (Math.hypot(dx, dy) < 6 || dmSt.box[2] >= dmMaxW() * 0.999) return; D.on = true; cancelAnimationFrame(dmSt.raf); try { V.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 손가락 */ } V.classList.add('grab'); dmQ('.dm-tip').hidden = true; dmSt.quiet = Infinity; }
    const u = dmSt.box[2] / V.clientWidth; dmSt.box = dmSt.free = dmClamp([D.b[0] - dx * u, D.b[1] - dy * u, dmSt.box[2], dmSt.box[3]]); V.setAttribute('viewBox', dmSt.box.join(' '));
  });
  const end = (e) => {
    if (!dmSt.pts.delete(e.pointerId) || dmSt.pts.size) return;
    if (dmSt.drag && dmSt.drag.on) { dmSt.moved = performance.now(); dmSt.quiet = performance.now() + 150; V.classList.remove('grab'); dmZoomUi(); } dmSt.drag = null;
  };
  V.addEventListener('pointerup', end); V.addEventListener('pointercancel', end);
}
function dmMount() {
  const box = document.getElementById('dmap'); if (!box) return;
  box.innerHTML = '<header class="sh-top"><div><h1 class="dm-h">업체 지도</h1><p class="dm-s">명단을 불러오는 중입니다</p></div></header>'
    + '<div class="dm-bar"><div class="dm-seg dm-vw" role="group" aria-label="보기"></div><div class="dm-seg dm-flt" role="group" aria-label="조건"></div><div class="dm-seg dm-md" role="group" aria-label="표시 방식"><button type="button" data-dm-m="1">숫자 묶음</button><button type="button" data-dm-m="0">색 분포도</button></div></div>'
    + `<div class="dm-g"><div class="dm-m"><div class="dm-cr"></div><svg class="dm-v" role="group" aria-label="업체 분포 지도"></svg><div class="dm-lg"></div><div class="dm-z" role="group" aria-label="확대와 축소"><button type="button" data-dm-z="in" aria-label="확대">${ic('plus')}</button><button type="button" data-dm-z="out" aria-label="축소">${ic('minus')}</button><button type="button" data-dm-z="fit" class="dm-zt">맞춤</button></div><div class="dm-tip" hidden></div></div>`
    + '<div class="dm-side"><h2 class="dm-lt"></h2><p class="dm-ls"></p><div class="dm-rt" hidden></div><div class="dm-ad" hidden></div><input class="dm-q" type="search" aria-label="업체명 찾기" placeholder="업체명 찾기" hidden><ol class="dm-l"></ol></div></div><section class="dm-st" aria-label="등록처 통계" hidden></section><p class="dm-src"></p>';
  const V = dmQ('.dm-v'), tip = dmQ('.dm-tip');
  box.addEventListener('click', (e) => {
    const c = (s) => e.target.closest(s); let x;
    if (performance.now() - (dmSt.moved || 0) < 300 && c('svg.dm-v')) return;   // 끌고 난 손을 뗀 것은 누른 것이 아니다
    const byId = (id) => dmSt.R.find((r) => r[0] === id);
    if (c('[data-dm-retry]')) dmShow();
    else if (dmRegClick(c)) { /* 등록처 단추 */ }
    else if ((x = c('[data-dm-go]'))) { const r = byId(x.dataset.dmGo), q = $('#q'), b = $('#bno'); if (q) q.value = r[DM.N]; if (b) b.value = r[DM.BZ]; lookup(r[DM.N], r[DM.BZ]); }
    else if ((x = c('[data-dm-save]'))) {
      const r = byId(x.dataset.dmSave), p = r[DM.P];
      svToggleFirm({ n: r[DM.N], a: `${dmSt.sido} ${r[DM.ADDR]}`, p: p.length === 8 ? `${p.slice(0, 4)}-${p.slice(4, 6)}-${p.slice(6)}` : null, gmp: r[DM.GMP] ? true : null, nps: r[DM.CUR] }, '업체 지도')
        .then(() => { const y = dmQ('.dm-l').scrollTop; dmList(); dmQ('.dm-l').scrollTop = y; }).catch((er) => svToast(`저장하지 못했습니다 — ${er.message}`));
    } else if ((x = c('[data-dm-f]'))) { dmSt.f = Number(x.dataset.dmF); dmSt.sel = null; dmSt.spot = null; dmAll(); }
    else if ((x = c('[data-dm-m]'))) { dmSt.mode = Number(x.dataset.dmM); try { localStorage.setItem('vs_dmap_mode', String(dmSt.mode)); } catch { /* 이번만 */ } dmAll(); }
    else if ((x = c('[data-dm-w]'))) { dmSt.vw = Number(x.dataset.dmW); try { localStorage.setItem('vs_dmap_view', String(dmSt.vw)); } catch { /* 이번만 */ } Object.assign(dmSt, { sel: null, spot: null }); dmAll(); dmQ('.dm-l').scrollTop = 0; const n = dmQ(`[data-dm-w="${dmSt.vw}"]`); if (n) n.focus({ preventScroll: true }); }
    else if ((x = c('[data-dm-g]'))) dmOpenG(x.dataset.dmG);
    else if ((x = c('[data-dm-up]'))) dmUp(Number(x.dataset.dmUp));
    else if ((x = c('[data-dm-z]'))) {
      if (x.dataset.dmZ === 'fit') { Object.assign(dmSt, { free: null, view: null, spot: null }); dmGo(); } else { const a = dmSt.box; dmZoom(x.dataset.dmZ === 'in' ? 0.6 : 1 / 0.6); dmEase(a); }
    } else if ((x = c('[data-dm-s]'))) { dmSt.sido = null; dmSt.sgg = null; dmOpenArea(x.dataset.dmS); }
    else if ((x = c('[data-dm-c]'))) dmOpenCluster(dmSt.C[Number(x.dataset.dmC)]);
    else if ((x = c('[data-dm-p]'))) dmPick(x.dataset.dmP, !!c('svg.dm-v'));
    else if ((x = c('[data-dm-a]'))) dmOpenArea(x.dataset.dmA);
  });
  dmGestures(V); dmRegMount(box);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden && box.offsetParent && dmSt.sido && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') && !document.querySelector('dialog[open], [role="dialog"]:not([hidden])')) { const b = dmQ('.dm-bk'); if (b) b.click(); } });
  V.addEventListener('keydown', (e) => { const x = e.target.closest('[data-dm-a], [data-dm-g]'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (x.dataset.dmG) dmOpenG(x.dataset.dmG); else dmOpenArea(x.dataset.dmA); } });
  dmQ('.dm-q').addEventListener('input', (e) => { dmSt.q = e.target.value; dmList(); });
  box.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || performance.now() < dmSt.quiet) return;
    box.querySelectorAll('.hot').forEach((n) => n.classList.remove('hot'));
    const o1 = e.target.closest('[data-dm-s]'); if (o1) { tip.textContent = `${o1.dataset.dmS} 보기`; tip.hidden = false; return; }
    const x = e.target.closest('[data-dm-a], [data-dm-g], .dm-v [data-dm-p], .dm-v [data-dm-c]'); if (!x) { tip.hidden = true; return; }
    if (x.dataset.dmG) {
      const g = x.dataset.dmG, o = dmSt.B.find((a) => `${a.s}|${a.n}` === g); box.querySelectorAll('[data-dm-g]').forEach((n) => { if (n.dataset.dmG === g) n.classList.add('hot'); });
      tip.textContent = `${dmNm(o)} ${dmTx(dmVal(o))}`;
    } else if (x.dataset.dmA) {
      const o = (dmSt.sgg ? dmSt.B.filter((b) => b.s === dmSt.sido) : dmAreas()).find((a) => a.n === x.dataset.dmA);
      box.querySelectorAll('[data-dm-a]').forEach((n) => { if (n.dataset.dmA === o.n) n.classList.add('hot'); });
      tip.textContent = `${o.n} ${dmSt.vw === 1 || dmSt.vw === 2 ? dmTx(dmVal(o)) : `${dmN(o.v[dmF()])}곳`}`;
    } else if (x.dataset.dmC) { const c = dmSt.C[Number(x.dataset.dmC)]; tip.textContent = `${c.rows[0][DM.N]} 등 ${c.rows.length}곳`; } else { const r = dmSt.R.find((y) => y[0] === x.dataset.dmP); tip.textContent = r[DM.N]; }
    tip.hidden = !e.target.closest('svg.dm-v');
  });
  box.addEventListener('pointerleave', () => { tip.hidden = true; });
  V.addEventListener('pointermove', (e) => { const b = V.parentNode.getBoundingClientRect(), h = tip.offsetWidth / 2 + 4; tip.style.left = `${Math.min(b.width - h, Math.max(h, e.clientX - b.left))}px`; tip.style.top = `${e.clientY - b.top}px`; });
  if (window.ResizeObserver) new ResizeObserver(() => { if (!dmSt.meta || !V.clientWidth) return; cancelAnimationFrame(dmSt.raf); dmSt.quiet = 0; dmSt.box = dmTarget(); dmMap(); }).observe(V);
}
// 탭을 처음 열 때 자료를 받는다(경계와 명단을 합쳐 압축 약 300KB)
function dmShow() {
  dmLoad().then(() => { dmSync(); if (dmQ('.dm-v').clientWidth) { dmSt.box = dmTarget(); dmAll(); } })
    .catch((e) => { dmQ('.dm-s').textContent = '지도 자료를 불러오지 못했습니다'; dmQ('.dm-l').innerHTML = `<li class="dm-no">${esc(/Failed to fetch|NetworkError/i.test(e.message) ? '연결이 끊겼습니다.' : e.message)} <button type="button" class="nb-btn sm" data-dm-retry>다시 시도</button></li>`; });
}
