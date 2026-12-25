// ═══ 첫 화면 — 업체 지도 탭 · 사전검증과 같은 배치 ═══
// growth.js가 그린 두 탭(급성장 신호 · 제조업 등록 현황)을 사전검증 리포트와 같은 머리띠와 「구분 | 내용」 줄로 다시 놓는다.
// 값과 버튼은 growth.js가 만든 것을 그대로 옮기기만 한다. ?dash=new 로 열었을 때만 켜진다(DASH_NEW_DEFAULT를 true로 바꾸면 모두에게).
const DASH_NEW_DEFAULT = false;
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
const DM = { F: ['전체', '급성장 20점 이상', '최근 1년 허가', 'CGMP 적합'], ID: 0, N: 1, ADDR: 2, AREA: 3, P: 4, SC: 5, GMP: 6, CUR: 7, DIF: 8, BZ: 9, X: 10, Y: 11 };
const dmSt = { f: 0, mode: 1, sido: null, sgg: null, sel: null, spot: null, view: null, q: '', box: null, load: null, A: [], B: [], R: [], meta: null, raf: 0 };
try { if (localStorage.getItem('vs_dmap_mode') === '0') dmSt.mode = 0; } catch { /* 기본은 숫자 묶음 */ }
const dmN = (n) => Number(n).toLocaleString('ko-KR');
const dmD8 = (() => { const d = new Date(Date.now() - 365 * 864e5); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; })();
const dmPass = (r, f = dmSt.f) => (f === 0 ? true : f === 1 ? r[DM.SC] >= 20 : f === 2 ? r[DM.P] >= dmD8 : !!r[DM.GMP]);
const dmAreas = () => (dmSt.sido ? dmSt.B.filter((x) => x.s === dmSt.sido) : dmSt.A);
const dmArea = () => dmSt.B.find((x) => x.s === dmSt.sido && x.n === dmSt.sgg);
const dmFirms = () => dmArea().rows.filter((r) => dmPass(r));
const dmQ = (s) => document.querySelector(`#dmap ${s}`);

function dmLoad() {
  if (dmSt.load) return dmSt.load;
  const get = (f, v) => fetch(`data/growth/${f}?v=${v}`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
  dmSt.load = Promise.all([get('map-areas.json', BUILD), get('map-firms.json', `${BUILD}-${new Date().toISOString().slice(0, 10)}`)]).then(([m, r]) => {
    dmSt.A = m.filter((x) => x.t === 'sido'); dmSt.B = m.filter((x) => x.t === 'sgg');
    dmSt.meta = r[0]; dmSt.R = r.slice(1);
    dmSt.B.forEach((x) => { x.rows = []; });
    dmSt.R.forEach((x) => dmSt.B[x[DM.AREA]].rows.push(x));
    const cnt = (rs) => DM.F.map((_, f) => rs.filter((x) => dmPass(x, f)).length);
    dmSt.B.forEach((x) => { x.rows.sort((a, b) => b[DM.SC] - a[DM.SC] || (b[DM.CUR] || 0) - (a[DM.CUR] || 0) || a[DM.N].localeCompare(b[DM.N], 'ko')); x.v = cnt(x.rows); });
    dmSt.A.forEach((a) => { a.v = DM.F.map((_, f) => dmSt.B.filter((x) => x.s === a.n).reduce((t, x) => t + x.v[f], 0)); });
  }).catch((e) => { dmSt.load = null; throw e; });
  return dmSt.load;
}

function dmFit(b, pad = 1.12) {
  const V = dmQ('.dm-v'), k = V.clientWidth / V.clientHeight;
  let w = Math.max(1.5, (b[2] - b[0]) * pad), h = Math.max(1.5, (b[3] - b[1]) * pad);
  if (w / h < k) w = h * k; else h = w / k;
  return [(b[0] + b[2] - w) / 2, (b[1] + b[3] - h) / 2, w, h];
}
// 시·도는 본토 테두리에 맞추되, 업체가 있는 섬 쪽 구역(인천 영종 등)의 숫자가 화면 밖으로 나가지 않게 넓힌다
const dmSidoBox = (n) => dmSt.B.filter((x) => x.s === n && x.v[0]).reduce((b, x) => [Math.min(b[0], x.x - 3), Math.min(b[1], x.y - 3), Math.max(b[2], x.x + 3), Math.max(b[3], x.y + 3)], dmSt.A.find((x) => x.n === n).b);
const dmTarget = () => dmFit(dmSt.view || (dmSt.sgg ? dmArea().b : dmSt.sido ? dmSidoBox(dmSt.sido) : [100, 10, 640, 850]));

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

function dmMap() {
  const V = dmQ('.dm-v'), { f, mode, sido, sgg, sel, box } = dmSt, u = box[2] / V.clientWidth, rs = dmAreas(), mx = Math.max(1, ...rs.map((x) => x.v[f]));
  // 색 단계는 업체 수 순서로 다섯 — 경기처럼 아주 많은 곳이 있어도 나머지의 차이가 보인다
  const uniq = [...new Set(rs.map((x) => x.v[f]).filter(Boolean))].sort((a, b) => a - b), k5 = Math.min(5, uniq.length);
  const cut = Array.from({ length: k5 }, (_, i) => uniq[Math.floor(i * uniq.length / k5)]), cls = (v) => (v ? cut.filter((c) => v >= c).length + 5 - k5 : 0);
  const txt = (x, y, s, size, c, w = 600) => `<text class="dm-t" x="${x}" y="${y}" font-size="${size * u}" ${c ? `fill="${c}"` : `fill="var(--text)" stroke="var(--panel)" stroke-width="${3 * u}"`} style="font-weight:${w}">${esc(s)}</text>`;
  V.setAttribute('viewBox', box.join(' '));
  let h = sido ? dmSt.A.filter((x) => x.n !== sido).map((x) => `<path class="dm-bg" d="${x.d}"/>`).join('') : '';
  let legend = '';
  if (sgg) {
    h += dmSt.B.filter((x) => x.s === sido).map((x) => (x.n === sgg ? `<path class="dm-on" d="${x.d}"/>` : `<path class="dm-a dm-bg" data-dm-a="${esc(x.n)}" d="${x.d}"/>`)).join('');
    const C = dmCluster(dmFirms(), u); dmSt.C = C;
    C.forEach((c) => { c.r = (c.rows.length > 1 ? 11 + 12 * Math.min(1, Math.sqrt(c.rows.length / 40)) : c.rows[0][DM.SC] >= 20 ? 7 : 5.5) * u; });
    dmPush(C, u, 60);
    C.forEach((c, i) => {
      const one = c.rows.length === 1 && c.rows[0], on = sel && c.rows.includes(sel), hot = c.rows.some((r) => r[DM.SC] >= 20);
      h += one ? `<circle class="dm-p${hot ? ' up' : ''}${on ? ' sel' : ''}" data-dm-p="${esc(one[0])}" cx="${c.x}" cy="${c.y}" r="${on ? 9 * u : c.r}" stroke-width="${1.3 * u}"/>`
        : `<circle class="dm-b${hot ? '' : ' lo'}${on ? ' sel' : ''}" data-dm-c="${i}" cx="${c.x}" cy="${c.y}" r="${c.r}" stroke-width="${1.5 * u}"/>${txt(c.x, c.y + 4.6 * u, c.rows.length, 13, '#fff')}`;
    });
    legend = '<span><i class="up"></i>급성장 20점 이상 포함</span><span><i></i>그 밖</span>';
  } else {
    h += rs.map((x) => `<path class="dm-a" tabindex="0" role="button" aria-label="${esc(x.n)} ${dmN(x.v[f])}곳" data-dm-a="${esc(x.n)}" style="fill:var(--dm${mode ? 0 : cls(x.v[f])})${mode ? ';stroke:var(--sh-ln)' : ''}" d="${x.d}"/>`).join('');
    const put = [], hit = (q) => put.some((p) => q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]);
    const on = rs.filter((x) => x.v[f]).sort((a, b) => b.v[f] - a.v[f]);
    if (mode) {
      const C = on.map((x) => ({ x: x.x, y: x.y, r: (11 + 15 * Math.sqrt(x.v[f] / mx)) * u, o: x }));
      dmPush(C, u);
      C.forEach((c) => { put.push([c.x - c.r, c.y - c.r * 0.9, c.x + c.r, c.y + c.r * 0.9]); h += `<circle class="dm-b" data-dm-a="${esc(c.o.n)}" cx="${c.x}" cy="${c.y}" r="${c.r}" stroke-width="${1.5 * u}"/>${txt(c.x, c.y + 4.6 * u, dmN(c.o.v[f]), 13, '#fff')}`; });
      C.forEach((c) => {
        const w = c.o.n.length * 6.6 * u;
        for (const [X, Y] of [[c.x, c.y + c.r + 13 * u], [c.x, c.y - c.r - 4 * u], [c.x + c.r + w + 3 * u, c.y + 5 * u], [c.x - c.r - w - 3 * u, c.y + 5 * u]]) {
          const q = [X - w, Y - 11 * u, X + w, Y + 3 * u]; if (hit(q)) continue;
          put.push(q); h += txt(X, Y, c.o.n, 13); break;
        }
      });
      legend = '원이 클수록 업체가 많은 곳';
    } else {
      on.forEach((x) => {
        const t = dmN(x.v[f]), w = Math.max(x.n.length * 6.8, t.length * 4.4) * u;
        for (const [dx, dy] of [[0, 0], [0, -12], [0, 12], [0, -24], [0, 24], [-26, 0], [26, 0]]) {
          const X = x.x + dx * u, y = x.y + dy * u, q = [X - w, y - 13 * u, X + w, y + 14 * u]; if (hit(q)) continue;
          put.push(q);
          const c = cls(x.v[f]) >= 4 && !dx && !dy && (x.b[2] - x.b[0]) > w * 2.6 && !(!sido && x.n === '인천') ? 'var(--panel)' : '';
          h += txt(X, y - 2 * u, x.n, 13, c) + txt(X, y + 13 * u, t, 14, c, 700); break;
        }
      });
      legend = cut.map((c, i) => `<b><i style="background:var(--dm${i + 6 - k5})"></i>${dmN(c)}~</b>`).join('');
    }
  }
  V.innerHTML = h; dmQ('.dm-lg').innerHTML = legend;
}

function dmList() {
  const L = dmQ('.dm-l'), { f, sido, sgg, sel, spot } = dmSt, q = dmSt.q.trim().toLowerCase();
  dmQ('.dm-q').hidden = !sgg;
  if (sgg) {
    const all = dmFirms(), rows = (spot || all).filter((r) => !q || r[DM.N].toLowerCase().includes(q)), loc = all.filter((r) => r[DM.X] != null).length;
    dmQ('.dm-lt').textContent = spot ? `고른 묶음 ${dmN(rows.length)}곳` : `${sgg} 업체 ${dmN(rows.length)}곳`;
    dmQ('.dm-ls').textContent = spot ? `${sgg} 전체를 보려면 위의 「${sgg}」를 누르세요` : loc < all.length ? `지도에는 위치가 확인된 ${dmN(loc)}곳만 표시됩니다` : '급성장 점수가 높은 순, 다음은 인원순';
    L.innerHTML = rows.map((r) => {
      const on = svKeys.has(svKey(r[DM.N]));
      return `<li class="dm-f${sel === r ? ' sel' : ''}" data-dm-p="${esc(r[0])}"><div><button type="button" class="dm-nm">${esc(r[DM.N])}</button>${r[DM.SC] >= 20 ? `<span class="dm-tag">급성장 ${r[DM.SC]}점</span>` : ''}${dmPass(r, 2) ? '<span class="dm-tag">신규 허가</span>' : ''}${r[DM.GMP] ? '<span class="dm-tag ok">CGMP</span>' : ''}</div>`
        + `<p>${esc(r[DM.ADDR])}<br>${r[DM.CUR] == null ? '국민연금 자료 없음' : `국민연금 ${dmN(r[DM.CUR])}명${r[DM.DIF] ? ` (3개월 ${r[DM.DIF] > 0 ? '+' : ''}${r[DM.DIF]})` : ''}`}</p>`
        + `<div class="dm-act"><button type="button" class="nb-btn sm" data-dm-go="${esc(r[0])}">사전검증</button><button type="button" class="nb-btn sm mk-sv${on ? ' on' : ''}" data-dm-save="${esc(r[0])}">${ic('star')}${on ? '저장됨' : '저장'}</button></div></li>`;
    }).join('') || '<li class="dm-no">조건에 맞는 업체가 없습니다. 위에서 다른 조건을 골라 보세요.</li>';
    return;
  }
  const rs = [...dmAreas()].sort((a, b) => b.v[f] - a.v[f]), t = rs.reduce((a, x) => a + x.v[f], 0), m = Math.max(1, rs[0].v[f]);
  dmQ('.dm-lt').textContent = `${sido ? `${sido} 시·군·구별` : '시·도별'} ${dmN(t)}곳`;
  dmQ('.dm-ls').textContent = sido ? '누르면 업체 목록이 열립니다' : '누르면 시·군·구로 들어갑니다';
  L.innerHTML = rs.map((x) => `<li><button type="button" class="dm-r" data-dm-a="${esc(x.n)}"><b>${esc(x.n)}</b><i style="width:${x.v[f] / m * 100}%"></i><em>${dmN(x.v[f])}</em><small>${t ? (x.v[f] / t * 100).toFixed(x.v[f] / t < 0.1 ? 1 : 0) : 0}%</small></button></li>`).join('');
}

function dmHead() {
  const { A, B, f, sido, sgg, meta } = dmSt, c = (n) => A.find((x) => x.n === n).v[f], t = A.reduce((a, x) => a + x.v[f], 0);
  dmQ('.dm-h').innerHTML = `${f ? `${DM.F[f]} 업체` : '화장품 제조업체'} ${dmN(t)}곳 중 <span class="dm-nw">${t ? Math.round((c('서울') + c('인천') + c('경기')) / t * 100) : 0}%가</span> 수도권에 있습니다`;
  dmQ('.dm-s').textContent = `명단 ${meta.at} 기준. 시·군·구로는 ${[...B].sort((a, b) => b.v[f] - a.v[f]).slice(0, 3).map((x) => `${x.s} ${x.n} ${dmN(x.v[f])}곳`).join(', ')} 순입니다`;
  dmQ('.dm-flt').innerHTML = DM.F.map((n, i) => `<button type="button" data-dm-f="${i}" aria-pressed="${f === i}">${n} ${dmN(A.reduce((a, x) => a + x.v[i], 0))}</button>`).join('');
  document.querySelectorAll('#dmap [data-dm-m]').forEach((b) => b.setAttribute('aria-pressed', String(dmSt.mode === Number(b.dataset.dmM))));
  const deep = dmSt.view || dmSt.spot;
  dmQ('.dm-cr').innerHTML = !sido ? '<b>전국</b>' : `<button type="button" data-dm-up="0">전국</button><i>›</i>${sgg ? `<button type="button" data-dm-up="1">${esc(sido)}</button><i>›</i>${deep ? `<button type="button" data-dm-up="2">${esc(sgg)}</button><i>›</i><b>확대한 곳</b>` : `<b>${esc(sgg)}</b>`}` : `<b>${esc(sido)}</b>`}`;
  dmQ('.dm-src').textContent = `출처: 식약처 화장품 제조업 허가 명단(${meta.at}) · 국민연금 ${grYm(meta.npsYm)} · 급성장 점수 ${meta.scoreAt}. 업체 수는 허가 주소로 셉니다. 점은 번지까지 위치가 확인된 ${dmN(meta.located)}곳만 찍으며 나머지는 매일 모아 채웁니다. 허가 주소는 실제 생산 공장과 다를 수 있습니다. 경계는 통계청 2018년 자료라 인천의 서해구·검단구, 제물포구·영종구는 합쳐서 셉니다.`;
}
const dmAll = () => { dmHead(); dmMap(); dmList(); };
function dmGo() {
  const V = dmQ('.dm-v'), a = dmSt.box, b = dmTarget(), t0 = performance.now();
  dmQ('.dm-tip').hidden = true; dmSt.quiet = 0; cancelAnimationFrame(dmSt.raf);
  dmSt.box = b; dmAll(); dmQ('.dm-l').scrollTop = 0;
  if (!a || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  dmSt.quiet = Infinity;                              // 움직이는 동안에는 말풍선을 띄우지 않는다
  const st = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 320)), e = 1 - (1 - k) ** 3; V.setAttribute('viewBox', a.map((v, i) => v + (b[i] - v) * e).join(' ')); if (k < 1) dmSt.raf = requestAnimationFrame(st); else { dmSt.quiet = performance.now() + 150; dmQ('.dm-tip').hidden = true; } };
  V.setAttribute('viewBox', a.join(' ')); dmSt.raf = requestAnimationFrame(st);
}
function dmOpenArea(n) {
  if (!dmSt.sido) dmSt.sido = n; else dmSt.sgg = n;
  // 하위 구역이 하나뿐인 곳(세종)은 바로 업체로
  if (!dmSt.sgg) { const s = dmAreas(); if (s.length === 1) dmSt.sgg = s[0].n; }
  Object.assign(dmSt, { sel: null, spot: null, view: null, q: '' }); dmQ('.dm-q').value = ''; dmGo();
}
function dmUp(k) {
  if (k === 0) { dmSt.sido = null; dmSt.sgg = null; } else if (k === 1) { dmSt.sgg = null; if (dmAreas().length === 1) dmSt.sido = null; }
  Object.assign(dmSt, { sel: null, spot: null, view: null }); if (k < 2) { dmSt.q = ''; dmQ('.dm-q').value = ''; }
  dmGo();
}
function dmPick(id, fromMap) {
  dmSt.sel = dmSt.R.find((r) => r[0] === id); if (fromMap) dmSt.spot = null;
  dmHead(); dmMap(); dmList();
  if (fromMap) { const L = dmQ('.dm-l'), e = L.querySelector('.sel'); if (e) L.scrollTop = e.offsetTop - L.offsetTop - 60; }
}
function dmOpenCluster(c) {
  const xs = c.rows.map((r) => r[DM.X]), ys = c.rows.map((r) => r[DM.Y]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  dmSt.sel = null;
  // 같은 건물(지식산업센터 등)이거나 더 확대할 수 없으면 목록에 그 업체들만
  if (Math.max(b[2] - b[0], b[3] - b[1]) < 0.05 || dmSt.box[2] < 2) { dmSt.spot = c.rows; dmHead(); dmMap(); dmList(); dmQ('.dm-l').scrollTop = 0; return; }
  const p = Math.max(0.15, (b[2] - b[0]) * 0.25, (b[3] - b[1]) * 0.25);
  dmSt.view = [b[0] - p, b[1] - p, b[2] + p, b[3] + p]; dmSt.spot = c.rows; dmGo();
}

function dmMount() {
  const box = document.getElementById('dmap'); if (!box) return;
  box.innerHTML = '<header class="sh-top"><div><h1 class="dm-h">업체 지도</h1><p class="dm-s">명단을 불러오는 중입니다</p></div></header>'
    + '<div class="dm-bar"><div class="dm-seg dm-flt" role="group" aria-label="조건"></div><div class="dm-seg" role="group" aria-label="표시 방식"><button type="button" data-dm-m="1">숫자 묶음</button><button type="button" data-dm-m="0">색 분포도</button></div></div>'
    + '<div class="dm-g"><div class="dm-m"><div class="dm-cr"></div><svg class="dm-v" role="group" aria-label="업체 분포 지도"></svg><div class="dm-lg"></div><div class="dm-tip" hidden></div></div>'
    + '<div class="dm-side"><h2 class="dm-lt"></h2><p class="dm-ls"></p><input class="dm-q" type="search" aria-label="업체명 찾기" placeholder="업체명 찾기" hidden><ol class="dm-l"></ol></div></div><p class="dm-src"></p>';
  const V = dmQ('.dm-v'), tip = dmQ('.dm-tip');
  box.addEventListener('click', (e) => {
    const c = (s) => e.target.closest(s); let x;
    const byId = (id) => dmSt.R.find((r) => r[0] === id);
    if (c('[data-dm-retry]')) dmShow();
    else if ((x = c('[data-dm-go]'))) { const r = byId(x.dataset.dmGo), q = $('#q'), b = $('#bno'); if (q) q.value = r[DM.N]; if (b) b.value = r[DM.BZ]; lookup(r[DM.N], r[DM.BZ]); }
    else if ((x = c('[data-dm-save]'))) {
      const r = byId(x.dataset.dmSave), p = r[DM.P];
      svToggleFirm({ n: r[DM.N], a: `${dmSt.sido} ${r[DM.ADDR]}`, p: p.length === 8 ? `${p.slice(0, 4)}-${p.slice(4, 6)}-${p.slice(6)}` : null, gmp: r[DM.GMP] ? true : null, nps: r[DM.CUR] }, '업체 지도')
        .then(() => { const y = dmQ('.dm-l').scrollTop; dmList(); dmQ('.dm-l').scrollTop = y; }).catch((er) => svToast(`저장하지 못했습니다 — ${er.message}`));
    } else if ((x = c('[data-dm-f]'))) { dmSt.f = Number(x.dataset.dmF); dmSt.sel = null; dmSt.spot = null; dmAll(); }
    else if ((x = c('[data-dm-m]'))) { dmSt.mode = Number(x.dataset.dmM); try { localStorage.setItem('vs_dmap_mode', String(dmSt.mode)); } catch { /* 이번만 */ } dmAll(); }
    else if ((x = c('[data-dm-up]'))) dmUp(Number(x.dataset.dmUp));
    else if ((x = c('[data-dm-c]'))) dmOpenCluster(dmSt.C[Number(x.dataset.dmC)]);
    else if ((x = c('[data-dm-p]'))) dmPick(x.dataset.dmP, !!c('svg.dm-v'));
    else if ((x = c('[data-dm-a]'))) dmOpenArea(x.dataset.dmA);
  });
  V.addEventListener('keydown', (e) => { const x = e.target.closest('[data-dm-a]'); if (x && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); dmOpenArea(x.dataset.dmA); } });
  dmQ('.dm-q').addEventListener('input', (e) => { dmSt.q = e.target.value; dmList(); });
  box.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || performance.now() < dmSt.quiet) return;
    box.querySelectorAll('.hot').forEach((n) => n.classList.remove('hot'));
    const x = e.target.closest('[data-dm-a], .dm-v [data-dm-p], .dm-v [data-dm-c]'); if (!x) { tip.hidden = true; return; }
    if (x.dataset.dmA) {
      const o = (dmSt.sgg ? dmSt.B.filter((b) => b.s === dmSt.sido) : dmAreas()).find((a) => a.n === x.dataset.dmA);
      box.querySelectorAll('[data-dm-a]').forEach((n) => { if (n.dataset.dmA === o.n) n.classList.add('hot'); });
      tip.textContent = `${o.n} ${dmN(o.v[dmSt.f])}곳`;
    } else if (x.dataset.dmC) { const c = dmSt.C[Number(x.dataset.dmC)]; tip.textContent = `${c.rows[0][DM.N]} 등 ${c.rows.length}곳`; } else { const r = dmSt.R.find((y) => y[0] === x.dataset.dmP); tip.textContent = r[DM.N]; }
    tip.hidden = !e.target.closest('svg.dm-v');
  });
  box.addEventListener('pointerleave', () => { tip.hidden = true; });
  V.addEventListener('pointermove', (e) => { const b = V.parentNode.getBoundingClientRect(), h = tip.offsetWidth / 2 + 4; tip.style.left = `${Math.min(b.width - h, Math.max(h, e.clientX - b.left))}px`; tip.style.top = `${e.clientY - b.top}px`; });
  if (window.ResizeObserver) new ResizeObserver(() => { if (!dmSt.meta || !V.clientWidth) return; cancelAnimationFrame(dmSt.raf); dmSt.quiet = 0; dmSt.box = dmTarget(); dmMap(); }).observe(V);
}
// 탭을 처음 열 때 자료를 받는다(경계와 명단을 합쳐 압축 약 300KB)
function dmShow() {
  dmLoad().then(() => { if (dmQ('.dm-v').clientWidth) { dmSt.box = dmTarget(); dmAll(); } })
    .catch((e) => { dmQ('.dm-s').textContent = '지도 자료를 불러오지 못했습니다'; dmQ('.dm-l').innerHTML = `<li class="dm-no">${esc(/Failed to fetch|NetworkError/i.test(e.message) ? '연결이 끊겼습니다.' : e.message)} <button type="button" class="nb-btn sm" data-dm-retry>다시 시도</button></li>`; });
}
