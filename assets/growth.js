// growth.js — 첫 화면 「급성장 신호」 패널
// GitHub Actions(growth.yml)가 달마다 만드는 data/growth/latest.json을 읽어, 국민연금 가입자 기준으로
// 최근 1·2·3개월 전과 작년 같은 달 대비 인원이 급증한 화장품 제조업체를 보여 준다.
//   시계열 s[0..12] = 기준월 12개월 전 ~ 기준월 가입자수(공공데이터포털 '과거 데이터'의 월별 파일)
//   증감 = s[12] − s[12 − n]   (n = 1, 2, 3, 작년 같은 달은 12)
// 리포트를 보고 있을 때는 숨기고, 머리줄 「대시보드」 버튼으로 돌아오면 다시 보인다.
// app.js의 $, esc, lookup, BUILD를 쓴다(이 파일은 app.js 뒤에 로드된다).

const GR = {
  PERIODS: [
    { id: '1', back: 1, label: '최근 1개월', rate: 0.10 },
    { id: '2', back: 2, label: '최근 2개월', rate: 0.15 },
    { id: '3', back: 3, label: '최근 3개월', rate: 0.20 },
    { id: 'y', back: 12, label: '작년 같은 달 대비', rate: 0.30 },
  ],
  MIN_NET: 3,          // 급증 — 증가 3명 이상이면서 기간별 증가율 이상
  BIG_NET: 20,         //        또는 증가 20명 이상(큰 사업장은 비율이 작아도 의미가 크다)
  SMALL_BASE: 5,       // 비교 시점 인원 5명 미만은 '소규모' — 한두 명으로 비율이 크게 튄다
  SHOW: 30,
};
const growthState = { data: null, period: 'score', scMin: 0, scLead: false, sort: 'net', onlyCos: false, hideTemp: true, open: null, err: null, req: null };
const GR_ACTIONS = 'https://github.com/duckjin87-web/vendor-scout/actions/workflows/growth.yml';
const grWhen = (iso) => { if (!iso) return ''; const t = new Date(iso); return `${t.getMonth() + 1}월 ${t.getDate()}일 ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };
// 조회 요청 줄 — 집계는 매일 아침 자동으로 돌고, 이 버튼은 지금 바로 확인할 때 쓴다
// meta: 버튼 아래 줄 — 기본은 국민연금 집계 시각, 명단 변동 패널은 자기 집계 시각을 넘긴다
function grReqHtml(st, meta) {
  const d = st.data || {}, q = st.req || {};
  const fd = d.fileDate ? d.fileDate.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : '';
  // 프록시에 실행 토큰이 없으면(canRun false) 버튼 대신 GitHub 실행 화면으로 보낸다 — 빨간 오류 대신 할 일을 안내
  // 버튼은 늘 같은 자리 — 누르면 포털의 최신 파일과 지금 집계를 바로 대조하고, 새 파일이 있으면 집계를 돌린다
  const btn = q.busy ? `<button type="button" class="nb-btn sm" disabled>${esc(q.btn || '확인 중…')}</button>`
    : '<button type="button" class="nb-btn sm dark" data-gr-req>최신 자료 확인</button>';
  const hint = '';
  return `<div class="gr-req">${btn}`
    + `<small>${meta != null ? esc(meta) : `마지막 집계 ${esc(grWhen(d.builtAt) || '—')}${fd ? ` · 국민연금 파일 ${esc(fd)}` : ''} · 다음 공개 ${esc(d.nextUpdate || '미정')}`}</small>`
    + (q.msg ? `<p class="gr-reqmsg${q.err ? ' err' : ''}" role="status">${esc(q.msg)}${q.link ? ` <a href="${esc(q.link)}" target="_blank" rel="noopener">GitHub 화면 ↗</a>` : ''}</p>` : '')
    + hint + '</div>';
}

const grPer = (id) => GR.PERIODS.find((p) => p.id === id) || GR.PERIODS[0];
// 기본 조건: 식약처 화장품 제조업 허가 업체만(사업자번호 앞 6자리·상호 일치). 국민연금 업종 코드만
// 「화장품 제조업」이고 허가가 확인되지 않는 사업장(집계 파일의 약 4분의 1)은 보이지 않는다.
const grLicensed = (d) => (d && d.rows ? d.rows.filter((r) => r.mfds) : []);
// 업종 전체 추이도 허가 업체만으로 — 13개월이 모두 잡힌 사업장의 합
function grIndustry(d) {
  const rows = grLicensed(d).filter((r) => r.s.every((v) => v != null));
  if (!rows.length) return null;
  return { firms: rows.length, total: d.months.map((_, k) => rows.reduce((t, r) => t + r.s[k], 0)) };
}
function grRows(st, per = grPer(st.period)) {
  const d = st.data; if (!d) return [];
  const L = d.months.length - 1, B = L - per.back;
  return grLicensed(d)
    .filter((r) => !(st.hideTemp && r.temp))
    .filter((r) => !st.onlyCos || r.cos)
    .map((r) => {
      const cur = r.s[L], base = B >= 0 ? r.s[B] : null;
      const net = cur != null && base != null ? cur - base : null;
      const amtB = B >= 0 ? r.a[B] : null;
      return { ...r, cur, base, net, rate: base > 0 && net != null ? net / base : null,
        payRate: amtB > 0 && r.a[L] != null ? r.a[L] / amtB - 1 : null };
    })
    .filter((r) => r.net != null && r.net >= GR.MIN_NET && ((r.rate != null && r.rate >= per.rate) || r.net >= GR.BIG_NET))
    // 증가율 순으로 볼 때 비교 시점 인원이 몇 명 안 되는 곳(1→4명 +300%)이 맨 위를 차지하지 않게 소규모는 뒤로
    .sort((a, c) => (st.sort === 'rate' ? ((a.base < GR.SMALL_BASE) - (c.base < GR.SMALL_BASE)) || (c.rate ?? 0) - (a.rate ?? 0) : 0) || c.net - a.net || (c.rate ?? 0) - (a.rate ?? 0));
}
// 지난달 집계(한 달 앞선 기준월)에서도 급증 기준을 넘었는지 — 13개월 안에서 비교할 수 있는 기간만
function grFresh(st, per) {
  const d = st.data, L = d.months.length - 1, B = L - per.back - 1;
  if (B < 0) return null;
  return (r) => {
    const cur = r.s[L - 1], base = r.s[B];
    if (cur == null || base == null) return true;
    const net = cur - base;
    return !(net >= GR.MIN_NET && ((base > 0 && net / base >= per.rate) || net >= GR.BIG_NET));
  };
}
const grPct = (x) => (x == null ? '—' : `${x >= 0 ? '+' : ''}${x >= 10 ? '999↑' : Math.round(x * 100)}%`);
const grWon = (n) => (n >= 1e8 ? `${(n / 1e8).toFixed(1)}억` : `${Math.round(n / 1e4).toLocaleString()}만`);
const GR_SIDO = { 충청북도: '충북', 충청남도: '충남', 전라북도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남', 경기도: '경기', 강원도: '강원', 제주도: '제주' };
const grRegion = (a) => String(a || '').replace(/특별자치시|특별자치도|광역시|특별시/g, '').split(/\s+/).filter(Boolean).slice(0, 2)
  .map((t, i) => (i === 0 ? (GR_SIDO[t] || t) : t)).join(' ');
const grYm = (ym) => (ym ? ym.replace(/^(\d{4})-(\d{2})$/, '$1년 $2월') : '');
const grYmS = (ym) => (ym ? ym.replace(/^\d{2}(\d{2})-(\d{2})$/, '$1.$2') : '');

// ── 선 그래프 (한 계열 · 한 축) ──
// 비교 시점(cmp)과 기준월을 점으로 짚고 둘 사이를 옅게 칠한다. 빈 달은 선을 끊는다.
// 마우스를 올리면 그 달 값과 전달 대비 증감을 보여 준다(data-gr-chart 위에서 grBindHover).
function grLine(vals, months, { w = growthState.cw || 640, h = 180, cmp = null, unit = '명', title = '' } = {}) {
  // 실제 칸 너비로 그린다 — 늘려 맞추면 좁은 화면에서 글자가 찌그러진다
  if (w < 520) h = 150;
  const P = { l: 44, r: 14, t: 16, b: 26 };
  const xs = (i) => P.l + (i * (w - P.l - P.r)) / Math.max(1, vals.length - 1);
  const have = vals.filter((v) => v != null);
  if (!have.length) return '<div class="gr-nochart">시계열이 없습니다</div>';
  let lo = Math.min(...have), hi = Math.max(...have);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12; lo = Math.max(0, lo - pad); hi += pad;
  const ys = (v) => P.t + (h - P.t - P.b) * (1 - (v - lo) / (hi - lo));
  const L = vals.length - 1;
  let path = '', pen = false;
  vals.forEach((v, i) => { if (v == null) { pen = false; return; } path += `${pen ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`; pen = true; });
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v));
  const grid = ticks.map((t) => `<line class="gr-grid" x1="${P.l}" x2="${w - P.r}" y1="${ys(t).toFixed(1)}" y2="${ys(t).toFixed(1)}"/>`
    + `<text class="gr-ax" x="${P.l - 6}" y="${(ys(t) + 4).toFixed(1)}" text-anchor="end">${t.toLocaleString()}</text>`).join('');
  const step = w < 520 ? 6 : 3;
  const xl = months.map((m, i) => ((i % step === 0 || i === L) ? `<text class="gr-ax" x="${xs(i).toFixed(1)}" y="${h - 6}" text-anchor="middle">${grYmS(m)}</text>` : '')).join('');
  const band = cmp != null && cmp >= 0 ? `<rect class="gr-band" x="${xs(cmp).toFixed(1)}" y="${P.t}" width="${(xs(L) - xs(cmp)).toFixed(1)}" height="${h - P.t - P.b}"/>` : '';
  const dot = (i, cls) => (vals[i] == null ? '' : `<circle class="${cls}" cx="${xs(i).toFixed(1)}" cy="${ys(vals[i]).toFixed(1)}" r="4.5"/>`);
  const lbl = (i, anchor, below) => (vals[i] == null ? '' : `<text class="gr-pl" x="${xs(i).toFixed(1)}" y="${(ys(vals[i]) + (below ? 17 : -9)).toFixed(1)}" text-anchor="${anchor}">${vals[i].toLocaleString()}${unit}</text>`);
  // 비교 시점이 기준월 바로 옆이면(1·2개월) 두 이름표가 겹친다 — 비교 시점 값은 점 아래·왼쪽으로
  const near = cmp != null && L - cmp <= 2;
  return `<svg class="gr-svg" viewBox="0 0 ${w} ${h}" style="height:${h}px" role="img" aria-label="${esc(title)}" data-gr-chart='${esc(JSON.stringify({ v: vals, m: months, l: P.l, r: P.r, w, unit }))}'>`
    + grid + band + `<path class="gr-line" d="${path}"/>` + xl
    + (cmp != null && cmp >= 0 ? dot(cmp, 'gr-dot cmp') + (near && w < 900 ? '' : lbl(cmp, near ? 'end' : (cmp < 2 ? 'start' : 'middle'), near && vals[cmp] <= vals[L])) : '')
    + dot(L, 'gr-dot') + lbl(L, 'end')
    + `<line class="gr-cross" x1="0" x2="0" y1="${P.t}" y2="${h - P.b}" visibility="hidden"/></svg>`;
}
// 표 안의 작은 추이(13개월) — 축 없이 모양만. 비교 시점과 기준월만 점으로.
function grSpark(vals, cmp) {
  const w = 96, h = 26, have = vals.filter((v) => v != null);
  if (have.length < 2) return '';
  let lo = Math.min(...have), hi = Math.max(...have); if (lo === hi) { lo -= 1; hi += 1; }
  const xs = (i) => 3 + (i * (w - 6)) / (vals.length - 1), ys = (v) => 3 + (h - 6) * (1 - (v - lo) / (hi - lo));
  let d = '', pen = false;
  vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`; pen = true; });
  const L = vals.length - 1;
  return `<svg class="gr-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/>`
    + (vals[cmp] != null ? `<circle class="cmp" cx="${xs(cmp).toFixed(1)}" cy="${ys(vals[cmp]).toFixed(1)}" r="2.6"/>` : '')
    + (vals[L] != null ? `<circle cx="${xs(L).toFixed(1)}" cy="${ys(vals[L]).toFixed(1)}" r="2.6"/>` : '') + '</svg>';
}

// ── 급성장 신호 표의 「저장」 ── 줄마다 저장에 쓸 값을 등록해 두고 버튼은 번호만 들고 있는다
const grSv = new Map();
function grSaveBtn(r) {
  const id = `g${grSv.size}`;
  grSv.set(id, r);
  const on = svKeys.has(svKey(r.n));
  return `<button type="button" class="nb-btn sm mk-sv${on ? ' on' : ''}" data-gr-save="${id}" title="${on ? '저장 해제' : '저장 — 상단 「저장업체」에서 나중에 조회'}">${ic('star')}${on ? '저장됨' : '저장'}</button>`;
}

function grHtml(st) {
  grSv.clear();
  const d = st.data;
  if (st.err) return `<div class="gr-head"><h2>급성장 신호</h2></div><div class="gr-empty">급성장 집계를 불러오지 못했습니다 — ${esc(st.err)}</div>`;
  if (!d) return '<div class="gr-head"><h2>급성장 신호</h2></div><div class="gr-empty">불러오는 중…</div>';
  if (!Array.isArray(d.months)) return '<div class="gr-head"><h2>급성장 신호</h2></div><div class="gr-empty">집계 형식이 바뀌어 다시 만드는 중입니다. 잠시 뒤 새로고침해 주세요.</div>';
  const per = grPer(st.period);
  const L = d.months.length - 1, B = L - per.back;
  const cmpYm = d.months[B];
  let h = `<div class="gr-head"><div><h2>급성장 신호 <small>화장품 제조업 · 국민연금 가입자 기준</small></h2>`
    + `<p class="gr-sub">기준월 <b>${esc(grYm(d.ym))}</b> (국민연금 최신 공개분) · 대상 식약처 화장품 제조업 허가 업체 ${grLicensed(d).length.toLocaleString()}개 사업장</p></div>${grReqHtml(st)}</div>`;
  // 기간 고르기 = 기간별 급증 사업장 수 타일
  h += '<div class="gr-tiles" role="tablist" aria-label="비교 기간">' + scTile(st) + GR.PERIODS.map((p) => {
    const n = grRows(st, p).length;
    const cy = d.months[L - p.back];
    return `<button type="button" role="tab" class="gr-tile" data-gr-period="${p.id}" aria-selected="${st.period === p.id}">`
      + `<span>${esc(p.label)}</span><b>${n.toLocaleString()}곳</b><small>${esc(grYmS(cy))} → ${esc(grYmS(d.ym))} · +${Math.round(p.rate * 100)}%↑</small></button>`;
  }).join('') + grJobsTile(st) + nhTile(st) + '</div>';
  if (st.period === 'score') return h + scHtml(st);
  if (st.period === 'jobs' && grJobsTile(st)) return h + grJobsHtml(st);
  if (st.period === 'newhire') return h + nhHtml(st);
  // 업종 전체 추이 — 13개월이 모두 잡힌 사업장만 합한 가입자수
  const IND = grIndustry(d);
  if (IND) {
    const T = IND.total, net = T[L] - T[B];
    h += `<div class="gr-ind"><div class="gr-ind-h"><b>제조업 허가 업체 전체 가입자 추이</b> <small>13개월이 모두 잡힌 ${IND.firms.toLocaleString()}개 사업장 합계 · `
      + `${esc(grYm(cmpYm))} 대비 ${net >= 0 ? '+' : ''}${net.toLocaleString()}명 (${grPct(T[B] ? net / T[B] : null)})</small></div>`
      + grLine(T, d.months, { cmp: B, title: '제조업 허가 업체 전체 가입자 추이' }) + '</div>';
  }
  const rows = grRows(st);
  const fresh = grFresh(st, per);
  h += `<div class="gr-tools"><span class="gr-crit">급증 기준(${esc(per.label)}): ${esc(grYm(cmpYm))}보다 ${GR.MIN_NET}명 이상 늘고 증가율 ${Math.round(per.rate * 100)}% 이상 — 또는 ${GR.BIG_NET}명 이상 증가</span>`
    + `<label class="gr-chip"><input type="checkbox" data-gr-opt="onlyCos"${st.onlyCos ? ' checked' : ''}> 국민연금 업종 「화장품 제조업」만</label>`
    + `<label class="gr-chip"><input type="checkbox" data-gr-opt="hideTemp"${st.hideTemp ? ' checked' : ''}> 비정규·일용 사업장 빼기</label>`
    + `<span class="gr-sort">정렬 <button type="button" data-gr-sort="net" aria-pressed="${st.sort === 'net'}">증가 인원</button>`
    + `<button type="button" data-gr-sort="rate" aria-pressed="${st.sort === 'rate'}">증가율</button></span></div>`;
  if (!rows.length) return `${h}<div class="gr-empty">${esc(grYm(cmpYm))} 대비 급증 기준을 넘은 사업장이 없습니다${(d.have || []).includes(cmpYm) ? '' : ` — ${esc(grYm(cmpYm))} 자료가 아직 없습니다`}.</div>`;
  h += `<p class="gr-count"><b>${rows.length}곳</b>이 ${esc(grYm(cmpYm))} → ${esc(grYm(d.ym))} 사이 급증 기준을 넘었습니다${rows.length > GR.SHOW ? ` — 상위 ${GR.SHOW}곳` : ''}${fresh ? ` · 지난달 집계에는 없던 곳 <b>${rows.filter((r) => fresh(r)).length}곳</b>` : ''}. 줄을 누르면 13개월 추이가 열립니다.</p>`;
  h += `<div class="gr-tw"><table class="gr-tbl${st.anim ? ' anim' : ''}"><thead><tr><th>#</th><th>사업장</th><th>지역</th><th>13개월 추이</th>`
    + `<th class="n">인원 (${esc(grYmS(cmpYm))} → ${esc(grYmS(d.ym))})</th><th class="n">증감</th><th class="n">월 인건비(추정)</th><th></th></tr></thead><tbody>`;
  rows.slice(0, GR.SHOW).forEach((r, i) => {
    const key = `${r.bz6}|${r.nm}`;
    const badges = [
      fresh && fresh(r) ? '<span class="gr-b sc" title="지난달 집계에서는 급증 기준을 넘지 않았던 곳">새로 오름</span>' : '',
      !r.cos ? `<span class="gr-b" title="국민연금에 등록된 업종">${esc(r.codeNm || '기타 업종')}</span>` : '',
      r.base < GR.SMALL_BASE ? '<span class="gr-b warn" title="비교 시점 인원이 적어 한두 명으로 비율이 크게 움직입니다">소규모</span>' : '',
      r.temp ? '<span class="gr-b warn">비정규·일용</span>' : '',
      scBadge(r),
    ].join('');
    const pay = `${grWon(r.a[L] / 0.09)}${r.payRate != null ? `<small>${grPct(r.payRate)}</small>` : ''}`;
    const open = st.open === key;
    h += `<tr class="gr-row${open ? ' open' : ''}" data-gr-row="${esc(key)}" data-flip="${esc(key)}" tabindex="0" aria-expanded="${open}" style="--i:${Math.min(i, 12)}"><td class="n">${i + 1}</td><td><b>${esc(r.nm)}</b>${badges ? `<div class="gr-bs">${badges}</div>` : ''}</td>`
      + `<td>${esc(grRegion(r.addr))}</td><td>${grSpark(r.s, B)}</td><td class="n">${r.base.toLocaleString()} → <b>${r.cur.toLocaleString()}</b></td>`
      + `<td class="n up">+${r.net.toLocaleString()}<small>${grPct(r.rate)}</small></td><td class="n">${pay}</td>`
      + `<td class="mk-acts"><button type="button" class="nb-btn sm" data-gr-go="${esc(r.mfdsName || r.nm)}">사전검증</button>`
      + `${grSaveBtn({ n: r.mfdsName || r.nm, a: r.addr, nps: r.cur, note: `국민연금 ${r.base}→${r.cur}명(+${r.net}) · ${per.label}`, from: '급성장 신호 · 국민연금' })}</td></tr>`;
    if (open) {
      const mons = r.s.map((v, k) => (v == null ? null : { m: d.months[k], v }));
      const firstHalf = mons.filter(Boolean);
      h += `<tr class="gr-detail"><td colspan="8"><div class="gr-dbox"><div class="gr-ind-h"><b>${esc(r.nm)}</b> <small>국민연금 가입자수 13개월 · 기준월 입사 ${r.nw}명 / 퇴사 ${r.ls}명`
        + `${firstHalf.length < d.months.length ? ` · 빈 달 ${d.months.length - firstHalf.length}개(그 달 파일에 이 사업장이 없거나 이름·주소가 바뀜)` : ''}</small></div>`
        + grLine(r.s, d.months, { cmp: B, title: `${r.nm} 가입자 추이` })
        + '<div class="gr-vals">' + GR.PERIODS.map((p) => {
          const b = r.s[L - p.back];
          return `<span>${esc(p.label)} <b>${b == null ? '—' : `${r.s[L] - b >= 0 ? '+' : ''}${(r.s[L] - b).toLocaleString()}명 (${grPct(b > 0 ? (r.s[L] - b) / b : null)})`}</b></span>`;
        }).join('') + '</div></div></td></tr>';
    }
  });
  h += '</tbody></table></div>';
  h += `<p class="gr-foot">출처: ${esc(d.source)}. 범위: 국민연금 가입자 3인 이상 법인 사업장 중 <b>식약처 화장품 제조업 허가 업체</b>(사업자번호 앞 6자리·상호 일치)만. `
    + '국민연금 자료는 다음 달 하순에 공개돼 기준월이 조회 시점보다 1~2개월 늦습니다. '
    + '사업장 단위라 같은 회사의 공장·본사가 따로 잡히고, 상호·주소가 바뀐 달은 이어지지 않을 수 있습니다. 월 입퇴사에는 계약직·단기 인력이 섞입니다. '
    + '월 인건비는 국민연금 고지금액 ÷ 9%로 낸 하한 추정치이고, 괄호 안은 같은 비교 시점 대비 변화입니다. '
    + '급증은 거래 판단의 근거가 아니라 <b>먼저 살펴볼 후보</b>를 고르는 신호입니다.</p>';
  return h;
}

// ── 급성장 복합 점수 — data/growth/signals.json(scripts/build-signals.mjs, 매일 일부씩 갱신) ──
// 선행 50(건축 허가·착공·사용승인 25 · 같은 사업자 새 제조소 15 · CGMP 신규 10 · 대기배출 신규·변경 10)
// + 동행 50(국민연금 인원 15 · 임금 총액 15 · 고용·산재 상시근로자 10 · 확장 기사 10)
const SC = { SHOW: 60, MINS: [0, 20, 30, 50],
  NAME: { bld: '건축', site: '새 제조소', gmp: 'CGMP 신규', air: '대기배출', nps: '국민연금 인원', pay: '임금 총액', ins: '고용·산재', news: '기사' } };
const scKey = (bz, n) => `${String(bz || '').slice(0, 6)}|${String(n || '').replace(/\(주\)|㈜|주식회사|유한회사|\(유\)|농업회사법인|\s/g, '').toLowerCase()}`;
let _scIdx = null, _scFor = null;
function scIndex() {
  const d = growthState.sig;
  if (_scFor !== d) { _scFor = d; _scIdx = new Map(((d && d.rows) || []).map((r) => [scKey(r.bz, r.n), r])); }
  return _scIdx;
}
function scBadge(r) {
  const x = scIndex().get(scKey(r.bz6, r.mfdsName || r.nm)) || scIndex().get(scKey(r.bz6, r.nm));
  return x && x.score >= 20 ? `<span class="gr-b sc" title="급성장 복합 점수(선행 ${x.lead} + 동행 ${x.co})">복합 ${x.score}점</span>` : '';
}
function scTile(st) {
  const d = st.sig;
  return `<button type="button" role="tab" class="gr-tile sc-tile" data-gr-period="score" aria-selected="${st.period === 'score'}">`
    + `<span>복합 점수 30점↑</span><b>${d ? `${d.counts.s30.toLocaleString()}곳` : '—'}</b>`
    + `<small>${d ? `선행 + 동행 지표 · 신호 있는 곳 ${d.counts.any.toLocaleString()}` : st.sigErr ? '집계 준비 중' : '불러오는 중'}</small></button>`;
}
function scBar(r) {
  return `<div class="sc-bar" role="img" aria-label="선행 ${r.lead}점 · 동행 ${r.co}점"><i class="l" style="width:${r.lead}%"></i><i class="c" style="width:${r.co}%"></i></div>`;
}
// 지난달 자료 때보다 오르내린 점수
function scDiff(r, d) {
  if (!d.base || r.prev == null || r.prev === r.score) return '';
  const n = Math.round((r.score - r.prev) * 10) / 10;
  return `<small class="sc-diff${n > 0 ? ' up' : ''}">${r.prev === 0 ? '새로 오름' : n > 0 ? `+${n}` : n}</small>`;
}
function scSigs(r, g) {
  const list = r.sig.filter((s) => s.g === g);
  if (!list.length) return '<span class="sc-none">—</span>';
  return list.map((s) => {
    const link = s.links && s.links[0] ? ` <a href="${esc(s.links[0].l)}" target="_blank" rel="noopener" title="${esc(s.links.map((x) => `${x.d} ${x.t}`).join('\n'))}">기사↗</a>` : '';
    return `<div class="sc-sig"><span class="sc-k ${g}">${esc(SC.NAME[s.k] || s.k)} +${s.p}</span><span class="sc-t">${esc(s.t)}</span>${link}</div>`;
  }).join('');
}
function scHtml(st) {
  const d = st.sig;
  if (!d) return `<div class="gr-empty">${st.sigErr ? `복합 점수를 아직 집계하지 않았습니다 — 매일 아침 자동으로 일부씩 확인합니다(${esc(st.sigErr)}).` : '복합 점수를 불러오는 중…'}</div>`;
  const C = d.coverage || {};
  const all = d.rows.filter((r) => r.score >= st.scMin && (!st.scLead || r.lead > 0));
  let h = '<div class="gr-tools"><span class="gr-seg" role="group" aria-label="최소 점수">'
    + SC.MINS.map((m) => `<button type="button" data-sc-min="${m}" aria-selected="${st.scMin === m}">${m ? `${m}점↑` : '전체'} <small>${d.rows.filter((r) => r.score >= m && (!st.scLead || r.lead > 0)).length}</small></button>`).join('')
    + `</span><label class="gr-chip"><input type="checkbox" data-sc-lead${st.scLead ? ' checked' : ''}> 선행 신호 있는 곳만</label>`
    + '<span class="sc-legend"><i class="l"></i>선행(최대 50) <i class="c"></i>동행(최대 50)</span>'
    + '<button type="button" class="nb-btn sm dark sc-print" data-sc-print>브리핑 인쇄 / PDF</button></div>';
  h += `<p class="gr-sub sc-cov">확인 범위 — 제조업 명단 ${d.total.toLocaleString()}곳 중 건축 ${C.bld.toLocaleString()}곳(대장 조회 ${C.bldOk.toLocaleString()}) · 고용·산재 ${C.ins.toLocaleString()}개 사업자 · 기사 ${C.news.toLocaleString()}곳`
    + ` · 매일 ${C.batch}곳씩 갱신 · 국민연금 ${esc(grYm(C.npsYm) || '—')} · CGMP 기준일 ${esc(C.gmpBase || '—')}`
    + `${C.arch && C.arch !== 'on' ? ` · <span class="sc-warn">건축인허가(공사 중) ${esc(C.arch)}</span>` : ''}</p>`;
  if (d.base) {
    const up = all.filter((r) => r.score > (r.prev || 0)).length;
    h += `<p class="gr-sub sc-cov">국민연금 ${esc(grYm(d.base.ym))} 자료 때와 비교 — 점수가 오른 곳 <b>${up.toLocaleString()}곳</b> · 표의 +숫자가 오른 점수입니다</p>`;
  }
  if (!all.length) return h + '<div class="gr-empty">조건에 맞는 업체가 없습니다.</div>';
  h += `<div class="gr-tw"><table class="gr-tbl sc-tbl${st.anim ? ' anim' : ''}"><thead><tr><th>#</th><th>업체</th><th class="n">점수</th><th>선행 신호 <small>커질 준비</small></th><th>동행 신호 <small>지금 커지는 중</small></th><th></th></tr></thead><tbody>`;
  all.slice(0, SC.SHOW).forEach((r, i) => {
    h += `<tr data-flip="${esc(r.id || r.n)}" style="--i:${Math.min(i, 12)}"><td class="n">${i + 1}</td><td><b>${esc(r.n)}</b><small class="sc-sub">${esc(grRegion(r.a))}${r.p ? ` · 허가 ${esc(r.p.slice(0, 7))}` : ''}</small></td>`
      + `<td class="n sc-score"><b>${r.score}</b>${scBar(r)}<small>${r.lead} + ${r.co}</small>${scDiff(r, d)}</td>`
      + `<td class="sc-sigs">${scSigs(r, 'lead')}</td><td class="sc-sigs">${scSigs(r, 'co')}</td>`
      + `<td class="mk-acts"><button type="button" class="nb-btn sm" data-gr-go="${esc(r.n)}">사전검증</button>`
      + `${grSaveBtn({ n: r.n, a: r.a, note: `복합 점수 ${r.score}점 · ${r.sig.map((s) => SC.NAME[s.k]).join('·')}`, from: '급성장 신호 · 복합 점수' })}</td></tr>`;
  });
  h += '</tbody></table></div>' + (all.length > SC.SHOW ? `<p class="gr-foot">상위 ${SC.SHOW}곳만 표시 — 전체 ${all.length}곳</p>` : '');
  h += '<p class="gr-foot"><b>점수 기준</b> — 선행: 건축 착공·허가(공사 중) 25 · 사용승인 20(1년 안, 2년 안이면 절반, 지식산업센터·500㎡ 미만 건물은 절반, 100㎡ 미만은 제외, 업체 허가 뒤의 일만) · '
    + '같은 사업자의 새 제조소 허가 15 · CGMP 신규 적합 10 · 대기배출시설 신규 설치 10 / 신고 내용 변경 5. '
    + '동행: 국민연금 3개월 인원 증가 최대 15(+3명 이상, 증가율 40%면 만점 · 20명 이상 만점) · 임금 총액(고지금액) 3개월 증가율 최대 15 · '
    + '고용·산재 상시근로자 증가 최대 10(4주~4개월 전 기록 대비) · 상호와 증설·투자·수주·착공·준공 등이 함께 나온 최근 90일 기사 4~10. '
    + '<b>한계</b> — 건축은 제조소 번지의 건축물대장(사용승인된 건물)만 보며, 공사 중인 건물은 건축인허가 API 승인 뒤부터 잡힙니다. '
    + 'CGMP 목록에 날짜가 없어 기준일 이후 새로 오른 곳만 신규로 봅니다. 대기배출 「변경」은 최종 수정일 기준이라 행정 정정이 섞일 수 있습니다. '
    + '고용·산재는 현재 인원만 주어 조회를 쌓은 뒤부터 비교됩니다. 점수는 먼저 살펴볼 후보를 고르는 신호이며 거래 판단의 근거가 아닙니다.</p>';
  return h;
}

// ── 급성장 브리핑 인쇄(B안 · 경제지 데이터 브리핑) ──
// 복합 점수 상위 10곳을 A4 한 장으로: 결론 제목 · 공장 연면적×인원 증가율 산점도 · 점수 구성 · 공장 규모 표.
// 화면에는 보이지 않는 #sc-print를 만들고, 인쇄하는 동안만 나머지를 숨긴다.
function scBriefHtml(d) {
  const nm = (s) => String(s || '').replace(/주식회사|\(주\)|㈜|유한회사/g, '').trim();
  const R = d.rows.slice(0, 10);
  const day = d.at.replace(/-/g, '.');
  const noBld = R.filter((r) => !r.lead && r.sig.some((x) => x.k === 'nps' || x.k === 'pay'));
  const built = R.filter((r) => r.sig.some((x) => x.k === 'bld'));
  const head = noBld.length >= 5 ? `상위 10곳 중 ${noBld.length}곳은 공장은 그대로, 사람만 늘었다`
    : built.length >= 3 ? `상위 10곳 중 ${built.length}곳에서 공장 건물이 새로 올라갔다` : `급성장 후보 상위 10곳 — 선행 ${R.filter((r) => r.lead).length}곳 · 동행 ${R.filter((r) => r.co).length}곳`;
  const fast = R.filter((r) => r.nps && r.nps.rate >= 0.4);
  const small = fast.filter((r) => r.site && r.site.tot && r.site.tot <= 10000 && !r.site.kic);
  const deck = [fast.length ? `인원이 3개월 새 40% 이상 늘어난 ${fast.length}곳 가운데 ${small.length}곳이 연면적 1만㎡ 이하 공장이다.` : '',
    built.length ? `최근 공장 건물이 사용승인된 곳은 ${built.map((r) => { const m = (r.sig.find((x) => x.k === 'bld').t.match(/([\d,]+)㎡/) || [])[1]; return `${esc(nm(r.n))}${m ? `(${m}㎡)` : ''}`; }).join('·')}이다.` : '공장 건축 신호가 잡힌 곳은 없었다.'].join(' ');
  // 산점도 — 가로 연면적(로그) · 세로 3개월 인원 증가율 · 원 크기 점수
  const pts = R.filter((r) => r.nps && r.nps.rate != null && r.site && r.site.tot);
  const W = 680, H = 250, M = { l: 46, r: 16, t: 14, b: 28 };
  const x0 = 2.5, x1 = 5.2, X = (v) => M.l + ((Math.log10(Math.max(320, v)) - x0) / (x1 - x0)) * (W - M.l - M.r);
  const ymax = Math.max(0.6, Math.ceil(Math.max(0, ...pts.map((r) => r.nps.rate)) * 10) / 10 + 0.2);
  const Y = (v) => M.t + (1 - Math.max(-0.2, v) / ymax) * (H - M.t - M.b);
  let g = '';
  [0, 0.5, 1, 1.5, 2, 2.5, 3].filter((v) => v <= ymax).forEach((v) => { g += `<line x1="${M.l}" x2="${W - M.r}" y1="${Y(v)}" y2="${Y(v)}" class="bp-grid"/><text x="${M.l - 6}" y="${Y(v) + 4}" text-anchor="end" class="bp-ax">${Math.round(v * 100)}%</text>`; });
  [1000, 10000, 100000].forEach((v) => { g += `<text x="${X(v)}" y="${H - 8}" text-anchor="middle" class="bp-ax">${v >= 10000 ? `${v / 10000}만` : `${v / 1000}천`}㎡</text>`; });
  const placed = [];
  pts.sort((a, b) => b.score - a.score).forEach((r) => {
    const cx = X(r.site.tot), cy = Y(r.nps.rate), rad = 4 + r.score / 4;
    g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" class="${r.lead ? 'bp-dot lead' : 'bp-dot'}"/>`;
    let ty = cy - rad - 5; while (placed.some((p) => Math.abs(p[0] - cx) < 74 && Math.abs(p[1] - ty) < 13)) ty -= 13;
    placed.push([cx, ty]);
    g += `<text x="${Math.min(W - M.r - 34, Math.max(M.l + 34, cx)).toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" class="bp-lb">${esc(nm(r.n))}</text>`;
  });
  const kw = {}; R.forEach((r) => r.sig.forEach((x) => { const k = SC.NAME[x.k] || x.k; kw[k] = (kw[k] || 0) + 1; }));
  const N = (v) => (v ? Math.round(v).toLocaleString() : '—');
  return `<div class="bp-kick">화장품 제조업 · 급성장 신호 ${day}</div><h1 class="bp-h">${esc(head)}</h1><p class="bp-deck">${deck}</p>`
    + `<svg class="bp-fig" viewBox="0 0 ${W} ${H}">${g}</svg>`
    + '<p class="bp-cap">가로: 제조소 연면적(로그 눈금) · 세로: 국민연금 가입자 3개월 증가율 · 원 크기: 복합 점수 · <b class="bp-red">●</b> 건축 등 선행 신호 있음</p>'
    + '<div class="bp-cols"><div><h2>점수 구성 <small>선행(적색)·동행(회색)</small></h2><div class="bp-hb">'
    + R.map((r) => `<span>${esc(nm(r.n))}</span><span class="t"><i class="l" style="width:${r.lead * 2}%"></i><i class="c" style="width:${r.co * 2}%"></i></span><b>${r.score}</b>`).join('')
    + `</div></div><div><h2>자주 잡힌 신호</h2><div class="bp-kw">${Object.entries(kw).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span>${esc(k)} <b>${v}</b></span>`).join('')}</div>`
    + '<p class="bp-note">임금 총액 증가율이 인원 증가율보다 크면 숙련 인력·잔업이 함께 늘었을 수 있습니다. 집합건물(지식산업센터) 입주사는 건물 전체 면적이라 실제보다 오른쪽에 찍힙니다.</p></div></div>'
    + '<table class="bp-tbl"><thead><tr><th>#</th><th>업체</th><th>지역</th><th class="r">점수</th><th class="r">연면적㎡</th><th class="r">대지㎡</th><th class="r">층·동</th><th class="r">인원 3개월</th><th>신호</th></tr></thead><tbody>'
    + R.map((r, i) => { const S = r.site || {}; return `<tr><td>${i + 1}</td><td><b>${esc(nm(r.n))}</b></td><td>${esc(grRegion(r.a))}</td><td class="r"><b>${r.score}</b></td>`
      + `<td class="r">${N(S.tot)}${S.kic ? '*' : ''}</td><td class="r">${N(S.plat)}</td><td class="r">${S.flr ? `${S.flr}층·${S.n}동` : '—'}</td>`
      + `<td class="r">${r.nps && r.nps.base != null ? `${r.nps.base}→${r.nps.cur}` : '—'}</td><td>${r.sig.map((x) => esc(SC.NAME[x.k] || x.k)).join(' · ')}</td></tr>`; }).join('')
    + '</tbody></table>'
    + `<p class="bp-foot">* 집합건물 전체 면적. 자료: 식약처 화장품 제조업 명단 · 국토교통부 건축물대장(제조소 번지) · 국민연금 가입 사업장(${esc(grYm(d.coverage.npsYm) || '')}) · 고용·산재보험 · 네이버 뉴스, Vendor Scout 집계(${day}). `
    + '점수는 방문 전 먼저 살펴볼 후보를 고르는 신호이며 거래 판단의 근거가 아닙니다.</p>';
}
function scPrint() {
  const d = growthState.sig; if (!d) return;
  let box = document.getElementById('sc-print');
  if (!box) { box = document.createElement('section'); box.id = 'sc-print'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box); }
  box.innerHTML = scBriefHtml(d);
  document.body.classList.add('print-brief');
  const done = () => { document.body.classList.remove('print-brief'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 1500); }, 50);
}

// ── 채용공고 급증(최근 30일) — data/growth/jobs.json(사람인·고용24 공식 API, 조회 요청 때 집계) ──
const GRJ = { MIN: 3, RATIO: 2, SHOW: 30 };
const grJobRows = (j) => ((j && j.rows) || []).filter((r) => r.cur >= GRJ.MIN && r.cur >= GRJ.RATIO * (r.prev || 0))
  .sort((a, b) => (b.cur - b.prev) - (a.cur - a.prev) || b.cur - a.cur);
function grJobsTile(st) {
  const j = st.jobs;
  const ready = j && j.rows && Object.values(j.sources || {}).some((x) => x && x.ok);
  // 집계원(사람인·고용24)이 아직 연결되지 않았으면 칸을 아예 숨긴다 — '— / API 키 등록 필요'는 사용자에게 의미가 없다
  if (!ready) return '';
  return `<button type="button" role="tab" class="gr-tile jobs" data-gr-period="jobs" aria-selected="${st.period === 'jobs'}">`
    + `<span>채용공고 급증 (최근 30일)</span><b>${ready ? `${grJobRows(j).length.toLocaleString()}곳` : '—'}</b>`
    + `<small>${ready ? `${esc(j.window.from.slice(5))} ~ ${esc(j.window.to.slice(5))} · 직전 30일의 ${GRJ.RATIO}배↑` : '사람인·고용24 API 키 등록 필요'}</small></button>`;
}
function grJobsHtml(st) {
  const j = st.jobs;
  const srcTxt = (k, nm) => { const x = j && j.sources && j.sources[k]; return x ? `${nm} ${x.ok ? `✓ ${x.cur ?? 0}건` : `✗ ${x.err}`}` : `${nm} —`; };
  if (!j || !Object.values(j.sources || {}).some((x) => x && x.ok)) {
    return '<div class="gr-empty"><b>채용공고 급증은 공식 API 키가 있어야 집계됩니다.</b><br>'
      + '구인 사이트 중 공식 API로 받을 수 있는 곳은 <b>사람인</b>(oapi.saramin.co.kr)과 <b>고용24</b>(work24.go.kr 오픈API)입니다. '
      + '두 곳 모두 무료로 신청할 수 있고, 받은 키를 GitHub 저장소 Settings → Secrets에 <code>SARAMIN_KEY</code> · <code>WORK24_KEY</code>로 넣은 뒤 '
      + '위 「최신 자료 확인」을 누르면 새 파일 여부를 바로 확인합니다.<br>'
      + '잡코리아는 공개 API가 없고, 인크루트·링크드인은 사이트가 자동 수집을 막고 있어(robots.txt Disallow: /) 넣지 않았습니다.'
      + (j ? `<br><small>현재 상태: ${esc(srcTxt('saramin', '사람인'))} · ${esc(srcTxt('work24', '고용24'))}</small>` : '') + '</div>';
  }
  const rows = grJobRows(j);
  let h = `<div class="gr-tools"><span class="gr-crit">급증 기준: 최근 30일(${esc(j.window.from)}~${esc(j.window.to)}) 공고 ${GRJ.MIN}건 이상이면서 직전 30일의 ${GRJ.RATIO}배 이상 · `
    + `식약처 화장품 제조업 허가 업체만 · 출처 ${esc(srcTxt('saramin', '사람인'))} · ${esc(srcTxt('work24', '고용24'))}</span></div>`;
  if (!rows.length) return `${h}<div class="gr-empty">최근 30일 동안 기준을 넘은 화장품 제조업체가 없습니다.</div>`;
  h += `<p class="gr-count"><b>${rows.length}곳</b>의 채용공고가 최근 30일 동안 급증했습니다${rows.length > GRJ.SHOW ? ` — 상위 ${GRJ.SHOW}곳` : ''}.</p>`;
  h += '<div class="gr-tw"><table class="gr-tbl"><thead><tr><th>#</th><th>업체</th><th class="n">최근 30일</th><th class="n">직전 30일</th><th class="n">생산·품질 직무</th><th>최근 공고</th><th></th></tr></thead><tbody>';
  rows.slice(0, GRJ.SHOW).forEach((r, i) => {
    const posts = (r.posts || []).slice(0, 3).map((p) => `<a href="${esc(p.u || '#')}" target="_blank" rel="noopener">${esc(p.t)}</a><small>${esc([p.d, p.s].filter(Boolean).join(' · '))}</small>`).join('');
    h += `<tr><td class="n">${i + 1}</td><td><b>${esc(r.nm)}</b><div class="gr-bs">${Object.entries(r.src || {}).map(([k, v]) => `<span class="gr-b">${esc(k)} ${v}</span>`).join('')}</div></td>`
      + `<td class="n up">${r.cur}건<small>+${r.cur - (r.prev || 0)}</small></td><td class="n">${r.prev || 0}건</td><td class="n">${r.prod}건</td>`
      + `<td class="gr-posts">${posts}</td><td class="mk-acts"><button type="button" class="nb-btn sm" data-gr-go="${esc(r.nm)}">사전검증</button>`
      + `${grSaveBtn({ n: r.nm, note: `채용공고 최근 30일 ${r.cur}건(직전 ${r.prev || 0}건)`, from: '급성장 신호 · 채용공고' })}</td></tr>`;
  });
  h += '</tbody></table></div>';
  h += `<p class="gr-foot">공고 수는 같은 공고를 한 번만 셉니다(검색어가 달라 겹친 것 제외). 직전 30일은 사람인 게시일 범위로 세고, 고용24는 최근 1개월만 주므로 지난 집계 때 값과 비교합니다. ${esc(j.note || '')} 공고 급증은 증원·신규 라인·이직 증가 어느 쪽일 수도 있어 방문 때 확인할 질문거리입니다.</p>`;
  return h;
}

// ── 신규 허가 업체 채용 — 최근 1·2·3개월 안에 화장품 제조업 허가를 받은 업체(makers.json)의 채용공고 ──
// 사전검증 리포트의 채용공고 추적(hiringTrace)과 같은 방식으로 네이버 웹문서에서 채용 사이트
// (사람인·잡코리아·인크루트·고용24·잡플래닛 등) 결과만 추린다. 업체마다 페이지까지 여는 리포트와 달리
// 검색 결과만 보는 가벼운 판이라 수십 곳을 한 번에 돌릴 수 있다. 결과는 이 브라우저에 7일 보관.
const NH = { MONTHS: [1, 2, 3], TTL: 7 * 864e5, KEY: 'vs_nh|' };
const nhState = { months: 1, onlyHit: false, res: {}, busy: false, done: 0, total: 0, err: null, tried: new Set() };
const NH_SITE = [[/saramin/i, '사람인'], [/jobkorea/i, '잡코리아'], [/incruit/i, '인크루트'], [/work24|worknet/i, '고용24'], [/jobplanet/i, '잡플래닛'],
  [/wanted/i, '원티드'], [/catch\.co/i, '캐치'], [/albamon|alba\.co/i, '알바몬·천국'], [/jobaba/i, '잡아바'], [/rocketpunch/i, '로켓펀치']];
const nhSite = (u) => { for (const [re, nm] of NH_SITE) if (re.test(u)) return nm; return '기타'; };
const nhName = (n) => stripCorp(n).replace(/\([^)]*\)/g, '').trim();
function nhCached(nm) {
  if (nhState.res[nm]) return nhState.res[nm];
  try { const o = JSON.parse(localStorage.getItem(NH.KEY + nm) || 'null'); if (o && Date.now() - o.at < NH.TTL) { nhState.res[nm] = o; return o; } } catch { /* 없음 */ }
  return null;
}
async function nhLookup(nm) {
  const q = nhName(nm);
  const qs = [`${q} 채용`, `${q} 채용공고`, `${q} 사람인`, `${q} 잡코리아`, `${q} 인크루트`];
  const got = await mapLimit(qs, 3, async (x) => { try { return await proxyOnlyGet('naverWeb', { query: x, display: '30' }); } catch { return null; } });
  if (got.every((g) => !g)) throw new Error('네이버 웹문서 검색 실패');
  const strip = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/gi, ' ').trim();
  const seen = new Set(), posts = [];
  got.forEach((d) => ((d && d.items) || []).forEach((it) => {
    const link = String(it.link || ''), title = strip(it.title), desc = strip(it.description), blob = `${title} ${desc}`;
    if (!HIRE_HOSTS.test(link) || !HIRE_WORDS.test(blob)) return;
    // 상호가 '그 회사 이름'으로 나온 결과만 — 코미스킨 공고가 미스킨 공고로 잡히지 않게
    if (!nameHits(blob, q).exact) return;
    const id = link.replace(/[?#].*$/, ''); if (seen.has(id)) return; seen.add(id);
    const ds = hireDates(blob).filter((x) => x.length === 7).sort();
    posts.push({ t: title.slice(0, 80), u: link, s: nhSite(link), r: hireRole(blob), d: ds[ds.length - 1] || null });
  }));
  posts.sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
  const o = { at: Date.now(), posts: posts.slice(0, 12), n: posts.length };
  nhState.res[nm] = o;
  try { localStorage.setItem(NH.KEY + nm, JSON.stringify(o)); } catch { /* 저장 못 해도 화면엔 보인다 */ }
  return o;
}
const nhRows = (months) => {
  const d = mkState.data; if (!d) return [];
  const lim = new Date(Date.now() - months * 30 * 864e5).toISOString().slice(0, 10);
  return (d.recent || []).filter((r) => r.p && r.p >= lim);
};
async function nhRun(force) {
  if (nhState.busy || !getProxy()) return;
  // 자동 조회는 이번 접속에서 한 번 시도한 업체를 다시 부르지 않는다(실패가 무한 재시도로 번지지 않게)
  const rows = nhRows(nhState.months).filter((r) => force || (!nhCached(r.n) && !nhState.tried.has(r.n)));
  rows.forEach((r) => nhState.tried.add(r.n));
  if (!rows.length) return;
  nhState.busy = true; nhState.done = 0; nhState.total = rows.length; nhState.err = null;
  let last = 0;
  const tick = () => { if (Date.now() - last > 600) { last = Date.now(); if (growthState.repaint) growthState.repaint(); } };
  await mapLimit(rows, 2, async (r) => {
    try { await nhLookup(r.n); } catch (e) { nhState.err = e.message; }
    nhState.done++; tick();
  });
  nhState.busy = false;
  if (growthState.repaint) growthState.repaint();
}
function nhTile(st) {
  const d = mkState.data;
  const n = d ? nhRows(nhState.months).length : null;
  return `<button type="button" role="tab" class="gr-tile jobs" data-gr-period="newhire" aria-selected="${st.period === 'newhire'}">`
    + `<span>신규 허가 업체 채용</span><b>${n == null ? '—' : `${n}곳`}</b><small>최근 ${nhState.months}개월 제조업 허가 · 채용공고</small></button>`;
}
function nhHtml(st) {
  const d = mkState.data;
  if (!d) return `<div class="gr-empty">${esc(mkState.err || '제조업 명단을 불러오는 중…')}</div>`;
  const all = nhRows(nhState.months);
  const proxy = !!getProxy();
  if (proxy && !nhState.busy && all.some((r) => !nhCached(r.n) && !nhState.tried.has(r.n))) setTimeout(() => nhRun(false), 0);   // 화면을 열면 바로 조회
  const withRes = all.map((r) => ({ r, h: nhCached(r.n) }));
  const hit = withRes.filter((x) => x.h && x.h.n);
  const rows = nhState.onlyHit ? hit : withRes;
  let h = '<div class="gr-tools"><span class="gr-seg" role="group" aria-label="허가 기간">'
    + NH.MONTHS.map((m) => `<button type="button" data-nh-months="${m}" aria-selected="${nhState.months === m}">최근 ${m}개월 <small>${nhRows(m).length}</small></button>`).join('')
    + '</span>'
    + `<label><input type="checkbox" data-nh-only${nhState.onlyHit ? ' checked' : ''}> 채용공고 확인된 업체만</label>`
    + (proxy ? `<button type="button" class="nb-btn sm" data-nh-refresh${nhState.busy ? ' disabled' : ''}>${nhState.busy ? `조회 중 ${nhState.done}/${nhState.total}` : '채용공고 다시 조회'}</button>` : '')
    + '</div>';
  if (!proxy) h += '<div class="gr-empty">채용공고 조회는 사전검증 리포트와 같은 네이버 검색을 씁니다 — 우측 상단 「실데이터 연결」을 하면 바로 조회됩니다. 아래 목록은 허가 정보만 보입니다.</div>';
  const roles = {}; hit.forEach((x) => x.h.posts.forEach((p) => { roles[p.r] = (roles[p.r] || 0) + 1; }));
  const roleTxt = Object.entries(roles).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(' · ');
  h += `<p class="gr-count">최근 ${nhState.months}개월 화장품 제조업 허가 <b>${all.length}곳</b>`
    + (proxy ? ` 중 채용공고 확인 <b>${hit.length}곳</b>${roleTxt ? ` <small class="nh-roles">공고 직무: ${esc(roleTxt)}</small>` : ''}${nhState.busy ? ' — 조회 중…' : ''}` : '')
    + (nhState.err ? ` <small class="nh-err">일부 조회 실패: ${esc(nhState.err)}</small>` : '') + '</p>';
  if (!rows.length) return h + `<div class="gr-empty">${nhState.onlyHit ? '채용공고가 확인된 업체가 없습니다.' : '기간 안에 허가받은 업체가 없습니다.'}</div>`;
  h += '<table class="mk-tbl nh-tbl"><thead><tr><th>허가일</th><th>업체</th><th>확인된 정보</th><th>채용공고 <small>사람인·잡코리아·인크루트 등</small></th><th></th></tr></thead><tbody>';
  rows.forEach(({ r, h: res }) => {
    let jobs;
    if (!res) jobs = `<span class="nh-wait">${proxy ? (nhState.busy ? '조회 중…' : '대기') : '—'}</span>`;
    else if (!res.n) jobs = '<span class="nh-none">채용 사이트 공고 없음</span>';
    else {
      const sites = {}; res.posts.forEach((p) => { sites[p.s] = (sites[p.s] || 0) + 1; });
      jobs = `<div class="nh-sum"><b>${res.n}건</b>${Object.entries(sites).map(([k, v]) => `<span class="mk-b dim">${esc(k)} ${v}</span>`).join('')}</div>`
        + res.posts.slice(0, 3).map((p) => `<a class="nh-post" href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.t)}</a>`
          + `<small class="nh-meta">${esc([p.r, p.d, p.s].filter(Boolean).join(' · '))}</small>`).join('')
        + (res.posts.length > 3 ? `<small class="nh-meta">외 ${res.n - 3}건</small>` : '');
    }
    h += `<tr><td class="mk-d">${esc(mkDay(r.p))}</td><td><b class="mk-nm">${esc(r.n)}</b><small>${esc(grRegion(r.a) || '')}</small></td>`
      + `<td class="mk-bs">${mkBadges({ ...r, add: false, job: undefined })}</td><td class="nh-jobs">${jobs}</td>`
      + `<td class="mk-acts"><button type="button" class="nb-btn sm" data-gr-go="${esc(r.n)}">사전검증</button>`
      + `${grSaveBtn({ ...r, note: res && res.n ? `채용공고 ${res.n}건` : null, from: '급성장 신호 · 신규 허가 업체' })}</td></tr>`;
  });
  h += '</tbody></table>';
  h += '<p class="gr-foot">대상: 식약처 화장품 제조업 허가일이 최근 1·2·3개월(30일 단위) 안인 업체(매주 갱신되는 제조업 명단 기준). '
    + '채용공고는 네이버 웹문서 검색에서 채용 사이트 결과 중 상호가 정확히 들어간 것만 셉니다 — 마감된 공고가 섞이고, 사이트가 검색에 노출하지 않은 공고는 빠집니다. '
    + '날짜는 공고에 등록·마감일이 적혀 있을 때만 표시합니다. 「책임판매업 기존 보유」 업체는 제조 허가 전부터 내던 공고일 수 있습니다. '
    + '결과는 이 브라우저에 7일간 보관되고, 「채용공고 다시 조회」로 새로 받을 수 있습니다.</p>';
  return h;
}

// 선 그래프 위 마우스 — 가장 가까운 달의 값과 전달 대비 증감
function grBindHover(box) {
  let tip = box.querySelector('.gr-tip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'gr-tip'; tip.hidden = true; box.appendChild(tip); }
  box.addEventListener('pointermove', (e) => {
    const svg = e.target.closest && e.target.closest('svg[data-gr-chart]');
    box.querySelectorAll('.gr-cross').forEach((c) => { if (!svg || !svg.contains(c)) c.setAttribute('visibility', 'hidden'); });
    if (!svg) { tip.hidden = true; return; }
    const cfg = JSON.parse(svg.dataset.grChart);
    const rc = svg.getBoundingClientRect();
    const x = ((e.clientX - rc.left) / rc.width) * cfg.w;
    const n = cfg.v.length - 1;
    const i = Math.max(0, Math.min(n, Math.round(((x - cfg.l) / (cfg.w - cfg.l - cfg.r)) * n)));
    const v = cfg.v[i], pv = i > 0 ? cfg.v[i - 1] : null;
    const cx = cfg.l + (i * (cfg.w - cfg.l - cfg.r)) / n;
    const cross = svg.querySelector('.gr-cross');
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${esc(grYm(cfg.m[i]))}</b><br>${v == null ? '자료 없음' : `${v.toLocaleString()}${cfg.unit}`}`
      + (v != null && pv != null ? `<br><small>전달 대비 ${v - pv >= 0 ? '+' : ''}${(v - pv).toLocaleString()}${cfg.unit}</small>` : '');
    tip.hidden = false;
    const br = box.getBoundingClientRect();
    tip.style.left = `${Math.min(br.width - 150, Math.max(0, rc.left - br.left + (cx / cfg.w) * rc.width + 12))}px`;
    tip.style.top = `${rc.top - br.top + 8}px`;
  });
  box.addEventListener('pointerleave', () => { tip.hidden = true; box.querySelectorAll('.gr-cross').forEach((c) => c.setAttribute('visibility', 'hidden')); });
}

// 10 정렬 이동 — 다시 그리기 전후 각 줄([data-flip])의 위치를 재서, 원래 자리에서 새 자리로 미끄러지게 한다(FLIP).
// 새로 나타난 줄은 살짝 떠오르고, 순위가 오른 줄은 잠깐 표시한다. 움직임 줄이기면 그냥 다시 그린다.
function moFlip(box, render) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const before = new Map();
  if (!reduce) box.querySelectorAll('[data-flip]').forEach((x, i) => { before.set(x.dataset.flip, { top: x.getBoundingClientRect().top, i }); });
  render();
  if (reduce || !before.size) return;
  let n = 0;
  box.querySelectorAll('[data-flip]').forEach((x, i) => {
    if (n > 80) return;
    const b = before.get(x.dataset.flip);
    if (!b) { x.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 120, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }); n++; return; }
    const dy = b.top - x.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return;
    x.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: Math.min(560, 320 + Math.abs(dy) * 0.15), easing: 'cubic-bezier(.3,.7,.2,1)' });
    if (i < b.i) { x.classList.add('mo-up'); setTimeout(() => x.classList.remove('mo-up'), 1200); }
    n++;
  });
}

function mountGrowth() {
  const box = document.getElementById('growth');
  if (!box) return;
  const paint = () => {
    // 그래프 칸 너비 = 패널 안쪽 너비 − 그래프 상자 여백
    growthState.cw = dashCw(box, Math.max(280, Math.round(box.clientWidth - 64)));
    const tip = box.querySelector('.gr-tip'); box.innerHTML = grHtml(growthState); dashSheet(box, 'growth'); if (tip) box.appendChild(tip);
    growthState.anim = false;
  };
  growthState.repaint = () => { if (growthState.data) paint(); };
  let lastW = 0, rt = null;
  if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(box.clientWidth - lastW) < 24) return; lastW = box.clientWidth; clearTimeout(rt); rt = setTimeout(() => { if (growthState.data) paint(); }, 150); }).observe(box);
  box.addEventListener('click', (e) => {
    const p = e.target.closest('[data-gr-period]'); if (p) { growthState.period = p.dataset.grPeriod; growthState.open = null; growthState.anim = true; paint(); return; }
    const s = e.target.closest('[data-gr-sort]'); if (s) { growthState.sort = s.dataset.grSort; growthState.open = null; moFlip(box, paint); return; }
    const sv = e.target.closest('[data-gr-save]');
    if (sv) { const r = grSv.get(sv.dataset.grSave); if (r) svToggleFirm(r, r.from).catch((er) => svToast(`저장하지 못했습니다 — ${er.message}`)); return; }
    const sm = e.target.closest('[data-sc-min]'); if (sm) { growthState.scMin = Number(sm.dataset.scMin); moFlip(box, paint); return; }
    if (e.target.closest('[data-sc-print]')) { scPrint(); return; }
    if (e.target.closest('[data-sc-lead]')) { growthState.scLead = !growthState.scLead; moFlip(box, paint); return; }
    const nm = e.target.closest('[data-nh-months]'); if (nm) { nhState.months = Number(nm.dataset.nhMonths); paint(); return; }
    if (e.target.closest('[data-nh-refresh]')) { nhRun(true); paint(); return; }
    const g = e.target.closest('[data-gr-go]');
    if (g) { const q = $('#q'); if (q) q.value = g.dataset.grGo; const bno = $('#bno'); if (bno) bno.value = ''; lookup(g.dataset.grGo, ''); return; }
    if (e.target.closest('[data-gr-req]')) { grRequest(paint); return; }
    if (e.target.closest('[data-gr-gh]')) { grWatchGh(); return; }
    const row = e.target.closest('[data-gr-row]');
    if (row) { growthState.open = growthState.open === row.dataset.grRow ? null : row.dataset.grRow; paint(); }
  });
  box.addEventListener('keydown', (e) => {
    const row = e.target.closest && e.target.closest('[data-gr-row]');
    if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); row.click(); }
  });
  box.addEventListener('change', (e) => {
    const o = e.target.closest('[data-gr-opt]'); if (o) { growthState[o.dataset.grOpt] = o.checked; growthState.anim = true; paint(); }
    if (e.target.closest('[data-nh-only]')) { nhState.onlyHit = e.target.checked; paint(); }
  });
  grBindHover(box);
  paint();
  grProbe();
  grLoad().then(() => { growthState.anim = true; paint(); }).catch((e) => { growthState.err = /Failed to fetch|NetworkError|CORS/i.test(e.message) ? '이 화면(파일로 연 경우)에서는 읽을 수 없습니다' : e.message; paint(); });
}
const grLoad = (bust) => {
  const v = `${BUILD}-${bust || new Date().toISOString().slice(0, 10)}`;
  // 채용공고 집계는 없어도 된다(키 미등록 등) — 실패해도 국민연금 쪽은 그대로 그린다
  fetch(`data/growth/signals.json?v=${v}`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { growthState.sig = j; growthState.sigErr = j ? null : '아직 집계 전'; if (growthState.repaint) growthState.repaint(); }).catch((e) => { growthState.sigErr = e.message; if (growthState.repaint) growthState.repaint(); });
  fetch(`data/growth/jobs.json?v=${v}`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { growthState.jobs = j; if (growthState.repaint) growthState.repaint(); }).catch(() => {});
  return fetch(`data/growth/latest.json?v=${v}`, { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((d) => { growthState.data = d; if (typeof SH !== 'undefined' && SH) sheetSync(SH.R, ['top']); return d; });   // 리포트가 먼저 그려졌으면 인원 규모 막대를 채운다
};

// 「최신 자료 확인」 — 프록시가 GitHub Actions 집계를 돌리고, 끝나면 새 집계를 다시 읽는다.
// 집계 작업은 포털의 최신 파일이 지난번과 같으면 내려받기·대조 없이 바로 끝난다.
// 공공데이터포털의 국민연금 파일 화면에서 최신 파일 날짜와 다음 공개 예정일을 읽는다(키 불필요)
async function grPortalCheck() {
  const r = await proxyOnlyGet('fetchPage', { url: 'https://www.data.go.kr/data/15083277/fileData.do' });
  const h = String((r && r.text) || '');
  const file = (h.match(/<title>[^<]*_(\d{8})/) || h.match(/_(20\d{6})\b/) || [])[1] || null;
  const next = (h.replace(/<[^>]+>/g, ' ').match(/차기\s*등록\s*예정일\s*(\d{4}-\d{2}-\d{2})/) || [])[1] || null;
  if (!file) throw new Error('포털 파일 날짜를 읽지 못했습니다');
  return { file, next };
}
const grFd = (v) => String(v || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
async function grRequest(paint) {
  // 두 패널(급성장 신호·명단 변동)이 같은 요청 버튼을 쓴다 — 상태가 바뀌면 둘 다 다시 그린다
  const set = (o) => { growthState.req = { ...(growthState.req || {}), ...o }; paint(); if (typeof mkState !== 'undefined' && mkState.repaint) mkState.repaint(); };
  if (!getProxy()) { set({ msg: '실데이터 연결(프록시)이 있어야 확인할 수 있습니다 — 우측 상단 「실데이터 연결」을 먼저 해 주세요.', err: true, link: null }); return; }
  // ① 저장소의 집계를 다시 읽고(매일 아침 자동 집계가 그 사이 돌았을 수 있다) ② 포털의 최신 파일과 대조한다
  set({ busy: true, btn: '확인 중…', msg: '공공데이터포털에서 국민연금 최신 파일을 확인하고 있습니다…', err: false, link: null });
  const before = growthState.data && growthState.data.builtAt;
  try { const d = await grLoad(Date.now()); if (d.builtAt !== before) paint(); } catch { /* 지난 집계 유지 */ }
  const have = growthState.data && growthState.data.fileDate;
  let P = null;
  try { P = await grPortalCheck(); } catch { /* 포털 확인 실패 — 예전처럼 집계 요청으로 */ }
  const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  if (P && have && P.file <= have) {
    set({ busy: false, msg: `이미 최신입니다 — 국민연금 ${grFd(have)} 파일로 집계돼 있습니다${P.next ? ` · 다음 공개 예정 ${P.next}` : ''} (${now} 포털 확인).`, err: false, link: null });
    return;
  }
  // 새 파일이 있다 — 실행 권한이 없으면 아침 자동 집계를 안내하고, GitHub에서 바로 돌릴 수 있게 연결한다
  if (P && growthState.canRun === false) {
    set({ busy: false, msg: `새 국민연금 파일(${grFd(P.file)})이 공개됐습니다. 매일 아침 7시 자동 집계에서 반영됩니다 — 지금 바로 반영하려면 GitHub 화면에서 「Run workflow」를 눌러 주세요. 이 화면을 열어 두면 끝난 뒤 자동으로 바뀝니다.`, err: false, link: GR_ACTIONS });
    grWatch(set, Date.now());
    return;
  }
  set({ busy: true, btn: '집계 중…', msg: P ? `새 국민연금 파일(${grFd(P.file)})을 집계합니다…` : '집계 요청 중…', err: false, link: null });
  let r;
  try { r = await proxyOnlyGet('growthRefresh', {}); } catch (e) {
    // 실행 토큰이 없는 배포 — 오류가 아니라 GitHub 화면에서 돌리는 방식으로 바꿔 보여 준다
    if (/GH_DISPATCH_TOKEN/.test(e.message || '')) { growthState.canRun = false; set({ busy: false, msg: '지금 바로 집계할 권한이 없어 매일 아침 7시 자동 집계에서 반영됩니다. 바로 반영하려면 GitHub 화면에서 「Run workflow」를 눌러 주세요.', err: false, link: GR_ACTIONS }); return; }
    set({ busy: false, msg: e.message || '요청 실패', err: true, link: GR_ACTIONS }); return;
  }
  if (!r.started) { set({ msg: `${r.reason || '지금은 새로 돌리지 않았습니다'} — 끝나면 자동으로 새 자료를 불러옵니다.`, link: r.actionsUrl }); }
  else set({ msg: '집계를 시작했습니다. 새 달 자료가 있으면 내려받아 대조합니다(몇 분 + 사이트 반영 1~2분). 이 화면을 열어 두면 자동으로 바뀝니다.' });
  await grWatch(set, r.started ? Date.now() : (Date.parse(r.last && r.last.createdAt) || Date.now()));
}
// 집계 작업이 끝나길 기다렸다가 새 집계 파일을 다시 읽는다. since: 이 시각 뒤에 시작된 작업만 기다린다
// (GitHub 화면에서 직접 돌린 경우 — 사용자가 Run workflow를 누를 때까지 기다린다)
async function grWatch(set, since) {
  const before = growthState.data && growthState.data.builtAt;
  const t0 = Date.now();
  // 작업이 끝날 때까지 20초마다 확인(최대 25분) → 끝나면 사이트 반영을 기다리며 새 집계 파일을 다시 읽는다
  while (Date.now() - t0 < 25 * 60 * 1000) {
    await new Promise((res) => setTimeout(res, 20000));
    let st = null;
    try { st = await proxyOnlyGet('growthStatus', {}); } catch { continue; }
    const last = st && st.last;
    if (!last || !last.createdAt || Date.parse(last.createdAt) < since - 60000) continue;    // 아직 새 작업이 없다
    if (!growthState.req || !growthState.req.busy) set({ busy: true, btn: '집계 중…', msg: '집계 중입니다 — 끝나면 자동으로 새 자료로 바뀝니다.', err: false, link: last.url });
    if (last.status !== 'completed') continue;
    if (last.conclusion !== 'success') { set({ busy: false, msg: `집계 작업이 실패했습니다(${last.conclusion}).`, err: true, link: last.url }); return; }
    for (let k = 0; k < 9; k++) {
      mkLoad(Date.now()).then(() => mkState.repaint && mkState.repaint()).catch(() => {});
      if (typeof dmSync === 'function') dmSync(Date.now());
      try { const d = await grLoad(Date.now()); if (d.builtAt !== before) { set({ busy: false, msg: `새 자료로 바꿨습니다 — 기준월 ${grYm(d.ym)}.`, err: false, link: null }); return; } } catch { /* 반영 대기 */ }
      await new Promise((res) => setTimeout(res, 20000));
    }
    set({ busy: false, msg: '새로 공개된 국민연금 자료가 없어 지난 집계를 그대로 씁니다(포털 최신 파일이 지난번과 같음).', err: false, link: null });
    return;
  }
  set({ busy: false, msg: '아직 끝나지 않았습니다 — 잠시 뒤 새로고침해 주세요.', link: GR_ACTIONS });
}
// 처음 열 때 한 번: 버튼으로 바로 돌릴 수 있는지, 지금 집계가 돌고 있는지 본다
let _grProbed = false;
async function grProbe() {
  if (_grProbed || !getProxy()) return; _grProbed = true;
  const set = (o) => { growthState.req = { ...(growthState.req || {}), ...o }; if (growthState.repaint) growthState.repaint(); if (typeof mkState !== 'undefined' && mkState.repaint) mkState.repaint(); };
  let st = null;
  try { st = await proxyOnlyGet('growthStatus', {}); } catch { return; }
  if (st && typeof st.canRun === 'boolean') growthState.canRun = st.canRun;
  const last = st && st.last;
  if (last && (last.status === 'queued' || last.status === 'in_progress')) {
    set({ busy: true, msg: '집계 중입니다 — 끝나면 자동으로 새 자료로 바뀝니다.', err: false, link: last.url });
    grWatch(set, Date.parse(last.createdAt) || Date.now());
  } else set({});
}
// GitHub 화면으로 보낸 뒤에는 거기서 시작된 작업을 지켜본다
function grWatchGh() {
  if (growthState.req && growthState.req.busy) return;
  const set = (o) => { growthState.req = { ...(growthState.req || {}), ...o }; if (growthState.repaint) growthState.repaint(); if (typeof mkState !== 'undefined' && mkState.repaint) mkState.repaint(); };
  set({ busy: false, msg: 'GitHub 화면에서 「Run workflow」를 눌러 주세요. 시작되면 이 화면이 알아서 따라갑니다.', err: false, link: null });
  grWatch(set, Date.now());
}

// ═══ 화장품 제조업 명단 변동 — data/growth/makers.json(scripts/build-makers.mjs, 매주 + 조회 요청 때) ═══
// 식약처 제조업 명단을 누적 관리해, 지난 조회 이후 새로 들어온 업체와 빠진 업체를 보여 준다.
const mkState = { data: null, err: null, view: null, sido: null, npsOnly: false };
const MK_VIEWS = [{ id: 'add', label: '이번 조회 추가' }, { id: 'd30', label: '최근 30일 허가', days: 30 }, { id: 'd90', label: '최근 90일', days: 90 }];
const mkSido = (a) => grRegion(a).split(' ')[0] || '기타';
const mkDay = (iso) => (iso ? iso.slice(5) : '—');
// 「최신 자료 조회」 — 주간 집계를 기다리지 않고 식약처 명단 전체(공개 API ≈ 3.3만 건, 500건씩)를 지금 받아
// 누적 명단(makers-ledger.json)에 없는 제조업체를 찾는다. GitHub 실행 권한(토큰) 없이 화면에서 바로 돈다.
async function mkLiveScan(repaint) {
  if (mkState.live && mkState.live.busy) return;
  if (!getProxy()) { mkState.live = { err: '실데이터 연결(프록시)이 있어야 합니다' }; repaint(); return; }
  const L = mkState.live = { busy: true, done: 0, pages: 0 };
  repaint();
  try {
    const ledP = fetch(`data/growth/makers-ledger.json?v=${BUILD}-${Date.now()}`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null));
    const take = (d) => listOf(d, ['body.items', 'response.body.items.item', 'items']).map((r) => (r && r.item && typeof r.item === 'object' ? r.item : r));
    const first = await proxyOnlyGet('maker', { numOfRows: '500', pageNo: '1' });
    const total = nbTotalCount(first) || 0;
    L.pages = Math.max(1, Math.ceil(total / 500)); L.done = 1; repaint();
    const all = take(first);
    const rest = []; for (let p = 2; p <= L.pages; p++) rest.push(p);
    let failed = 0;
    const got = await mapLimit(rest, 4, async (p) => {
      for (let k = 0; k < 2; k++) {
        try { const g = take(await proxyOnlyGet('maker', { numOfRows: '500', pageNo: String(p) })); L.done++; if (L.done % 4 === 0) repaint(); return g; } catch { /* 한 번 더 */ }
      }
      failed++; L.done++; return [];
    });
    got.forEach((g) => all.push(...g));
    const led = await ledP;
    const firms = (led && led.firms) || {};
    mkState.ledger = firms;
    const known = new Set(Object.keys(firms));
    const nk = (v) => String(v || '').replace(/\(주\)|㈜|주식회사|\s/g, '');
    const d8 = (v) => String(v || '').replace(/\D/g, '').slice(0, 8);
    const iso = (v) => (v.length === 8 ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6)}` : null);
    const makers = all.filter((x) => x && /제조/.test(String(x.INDUTY || '')) && !/판매/.test(String(x.INDUTY || '')));
    const idOf = (x) => String(x.ENTP_SEQ || '') || `${String(x.BIZRNO || '').replace(/\D/g, '')}|${nk(x.ENTP_NAME)}`;
    const cur = new Set(makers.map(idOf));
    // 의약품안전나라에서 내려간 업체(gw:'ned')는 공개 API에 남아 있어도 다시 들어온 것으로 치지 않는다
    const added = makers.filter((x) => !known.has(idOf(x)) || (firms[idOf(x)] && firms[idOf(x)].g && firms[idOf(x)].gw !== 'ned'))
      .map((x) => ({ id: idOf(x), n: String(x.ENTP_NAME || '').trim(), a: String(x.FACTORY_ADDR || '').trim(), p: iso(d8(x.ENTP_PERMIT_DATE)), bz: String(x.BIZRNO || '').replace(/\D/g, '') || null, add: true, live: true }))
      .sort((a, b) => String(b.p || '').localeCompare(String(a.p || '')));
    // 빠짐은 명단을 거의 다 받았을 때만 센다 — 한 쪽이라도 못 받으면 그 쪽 업체가 전부 빠진 것처럼 보인다
    const complete = !failed && all.length >= total * 0.98;
    const removed = complete ? Object.entries(firms).filter(([id, r]) => !r.g && !cur.has(id)).length : null;
    mkState.live = { at: new Date().toISOString(), added, removed, total, makers: makers.length, failed, ledgerAt: led && led.at };
    mkLiveKeep(mkState.live);
    if (added.length) mkState.view = 'add';
  } catch (e) {
    mkState.live = { err: e && e.message ? e.message : String(e) };
  }
  repaint();
  if (typeof dmSync === 'function') dmSync();   // 새로 찾은 업체를 업체 지도에도
}
// 현시점 대조는 명단 전체를 받느라 20~40초 걸린다. 결과를 그날 하루 이 브라우저에 보관해,
// 대시보드를 다시 열어도 바로 보이고 다음 날이나 「다시 대조」를 누를 때만 새로 받는다.
const MK_LIVE_KEY = 'vs_mk_live';
const mkDayOf = (iso) => new Date(iso).toLocaleDateString('sv-SE');
function mkLiveKeep(v) { try { localStorage.setItem(MK_LIVE_KEY, JSON.stringify(v)); } catch { /* 보관 못 해도 화면은 그대로 */ } }
function mkLiveRestore() {
  try {
    const v = JSON.parse(localStorage.getItem(MK_LIVE_KEY) || 'null');
    if (v && v.at && Array.isArray(v.added) && mkDayOf(v.at) === mkDayOf(Date.now())) return { ...v, kept: true };
    localStorage.removeItem(MK_LIVE_KEY);
  } catch { /* 읽기 막힘 — 보관분 없이 시작 */ }
  return null;
}
// 보관한 대조 뒤에 주간 집계가 새로 돌았으면 그 결과가 이미 들어 있으니 버린다(신규가 두 번 세어진다)
function mkLiveStale() {
  const L = mkState.live, b = mkState.data && Date.parse(mkState.data.builtAt);
  if (L && L.kept && b && b > Date.parse(L.at)) { mkState.live = null; try { localStorage.removeItem(MK_LIVE_KEY); } catch { /* 무시 */ } }
}
const mkHm = (iso) => { const d = new Date(iso); return `${mkDayOf(iso) === mkDayOf(Date.now()) ? '오늘' : `${d.getMonth() + 1}/${d.getDate()}`} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// 사전검증으로 넘길 사업자번호 — 현시점 신규는 API가 준 값, 주간 집계분은 누적 명단(ENTP_SEQ → bz)에서.
// 이름만 넘기면 주간 명단에 아직 없는 신규 업체는 비슷한 이름 후보만 뜨고 정작 그 업체는 안 나왔다(제이티코스).
const mkBzOf = (r) => r.bz || (mkState.ledger && mkState.ledger[r.id] && mkState.ledger[r.id].bz) || '';
function mkRows(st) {
  const d = st.data; if (!d) return [];
  const v = MK_VIEWS.find((x) => x.id === st.view) || MK_VIEWS[1];
  let rows = d.recent || [];
  // 화면에서 방금 찾은 신규(아직 주간 집계 전)를 앞에 붙인다
  const liveAdd = (st.live && st.live.added) || [];
  if (liveAdd.length) { const ids = new Set(liveAdd.map((r) => r.id)); rows = [...liveAdd, ...rows.filter((r) => !ids.has(r.id))]; }
  if (v.id === 'add') rows = rows.filter((r) => r.add);
  else { const lim = new Date(Date.now() - v.days * 864e5).toISOString().slice(0, 10); rows = rows.filter((r) => r.p && r.p >= lim); }
  return rows;
}
function mkBars(monthly, w) {
  const H = 150, pad = 22, n = monthly.length, bw = (w - 8) / n;
  const max = Math.max(5, ...monthly.map((m) => m.n)) * 1.1;
  let s = `<svg class="mk-bars" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" role="img" aria-label="월별 신규 허가 막대 그래프">`;
  monthly.forEach((m, i) => {
    const h = Math.max(1, (H - pad - 16) * m.n / max), bwi = Math.min(36, bw * 0.64), x = 4 + i * bw + (bw - bwi) / 2, y = H - pad - h;
    const lbl = i === 0 || m.ym.endsWith('-01') ? `${m.ym.slice(2, 4)}.${m.ym.slice(5)}` : m.ym.slice(5);
    s += `<rect class="${i === n - 1 ? 'cur' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bwi.toFixed(1)}" height="${h.toFixed(1)}" rx="3"><title>${esc(grYm(m.ym))}: ${m.n}곳</title></rect>`
      + `<text x="${(x + bwi / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" class="v">${m.n}</text>`
      + `<text x="${(x + bwi / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="m">${esc(lbl)}</text>`;
  });
  return s + '</svg>';
}
function mkBadges(r) {
  return [
    r.live ? '<span class="mk-b new" title="방금 식약처 명단 전체를 받아 누적 명단과 대조해 찾은 업체 — 번지 주소·국민연금은 다음 주간 집계 때 채워집니다">현시점 신규</span>'
      : r.add ? '<span class="mk-b new">이번 조회 추가</span>' : '',
    r.gmp === true ? '<span class="mk-b ok" title="식약처 CGMP(우수화장품 제조 및 품질관리기준) 적합업소 목록에 상호가 있음">CGMP 적합</span>'
      : r.gmp === false ? '<span class="mk-b dim" title="식약처 CGMP 적합업소 목록에 상호가 없음(신청 전·심사 중이거나 미신청)">CGMP 미등재</span>' : '',
    r.st ? `<span class="mk-b warn" title="의약품안전나라 화장품제조업 목록에 표시된 영업 상태">${esc(r.st)}</span>` : '',
    r.on ? `<span class="mk-b warn" title="지난 조회 때 상호">상호 변경 · 이전 ${esc(r.on)}</span>` : '',
    r.live ? '' : r.nps != null ? `<span class="mk-b ok" title="국민연금 월간 파일(사업자번호 앞 6자리·상호 일치)">국민연금 ${r.nps.toLocaleString()}명</span>` : '<span class="mk-b dim" title="국민연금 월간 파일에 아직 없음(직원 3인 미만이거나 반영 전)">국민연금 미가입</span>',
    r.job ? `<span class="mk-b warn">채용공고 ${r.job}건</span>` : '',
    r.sale ? '<span class="mk-b dim" title="같은 사업자번호로 먼저 받은 책임판매업 허가가 있음">책임판매업 기존 보유</span>' : '',
    r.more ? '<span class="mk-b warn" title="같은 사업자번호로 먼저 받은 제조업 허가(다른 제조소)가 있음">기존 제조사 제조소 추가</span>' : '',
  ].join('');
}
function mkHtml(st) {
  const d = st.data;
  const Lv = st.live || {};
  const liveBtn = `<div class="gr-req"><button type="button" class="nb-btn sm${Lv.busy ? '' : ' dark'}" data-mk-live${Lv.busy ? ' disabled' : ''}>${Lv.busy ? `명단 받는 중 ${Lv.done || 0}/${Lv.pages || '…'}쪽` : Lv.at ? '다시 대조' : '최신 자료 조회 (현시점)'}</button>`
    + `<small>주간 집계 ${(st.data && grWhen(st.data.builtAt)) || '—'}${Lv.at ? ` · 현시점 대조 ${mkHm(Lv.at)}` : ''}</small>`
    + (Lv.err ? `<p class="gr-reqmsg err" role="status">${esc(Lv.err)}</p>`
      : Lv.at ? `<p class="gr-reqmsg" role="status"><span class="fresh-dot" aria-hidden="true"></span><b>${mkHm(Lv.at)}</b> 대조 결과 · 식약처 명단 ${Lv.total.toLocaleString()}건(제조 ${Lv.makers.toLocaleString()}곳) — 주간 집계 이후 <b>새 제조업체 ${Lv.added.length}곳</b>${Lv.removed != null ? ` · 빠진 업체 ${Lv.removed}곳` : ''}${Lv.failed ? ` · 못 받은 쪽 ${Lv.failed}개(빠짐은 세지 않음)` : ''}`
        + ` <span class="mk-kept">(이 브라우저에 오늘 하루 보관${Lv.kept ? ' 중' : ''})</span></p>` : '')
    + '</div>';
  const head = (sub) => `<div class="gr-head"><div><h2>제조업 등록 현황 <small>식약처 화장품 제조업 허가 명단 누적 관리</small></h2>${sub || ''}</div>${liveBtn}</div>`;
  if (st.err) return head() + `<div class="gr-empty">명단 변동 자료를 불러오지 못했습니다 — ${esc(st.err)}</div>`;
  if (!d) return head() + '<div class="gr-empty">불러오는 중…</div>';
  if (!st.view) st.view = d.base || !d.counts.added ? 'd30' : 'add';
  const c = d.counts;
  let h = head(`<p class="gr-sub">${d.prevAt ? `지난 조회 <b>${esc(d.prevAt)}</b> → 이번 조회 <b>${esc(d.at)}</b>` : `첫 조회 <b>${esc(d.at)}</b> — 기준 명단을 저장했습니다`} · 매주 월요일 아침 자동 갱신</p>`);
  h += '<div class="gr-tiles mk-tiles">'
    + `<div class="gr-tile mk-t"><span>누적 관리 업체</span><b>${d.total.toLocaleString()}</b><small>현재 명단 기준</small></div>`
    + `<button type="button" class="gr-tile mk-t new" data-mk-view="add" aria-selected="${st.view === 'add'}"><span>${Lv.at ? '현시점 기준 추가' : '이번 조회에 추가'}</span><b>${d.base && !Lv.at ? '—' : `+${c.added + ((Lv.added || []).length)}`}</b>`
    + `<small>${Lv.at ? `주간 집계 ${c.added} + 방금 대조 ${Lv.added.length}` : d.base ? '다음 조회부터 집계' : '지난 조회 이후 명단에 새로 생김'}</small></button>`
    + `<button type="button" class="gr-tile mk-t" data-mk-view="d30" aria-selected="${st.view === 'd30'}"><span>최근 30일 신규 허가</span><b>${c.d30}</b><small>90일 ${c.d90} · 1년 ${c.d365}</small></button>`
    + `<div class="gr-tile mk-t gone"><span>명단에서 빠짐 <i>누적</i></span><b>${d.base ? '—' : `−${(c.removedAll ?? c.removed) || 0}`}</b><small>이번 조회 ${c.removed ? `−${c.removed}` : '0'}${c.renamed ? ` · 상호 변경 ${c.renamed}곳 별도` : ''} · 폐업·취소 추정</small></div></div>`;
  const N = d.ned || {};
  if (N.total) {
    const diff = d.total - N.total;
    h += `<p class="gr-sub mk-ned">의약품안전나라 화장품제조업 <b>${N.total.toLocaleString()}곳</b>과 대조 — ${diff === 0 ? '<b>일치</b>' : `차이 ${diff > 0 ? '+' : ''}${diff}곳`}`
      + `${N.apiOnly ? ` · 공개 API엔 남았지만 사이트에서 내려간 ${N.apiOnly}곳은 「빠짐」에 포함` : ''}${N.nedOnly ? ` · 사이트에 먼저 올라온 ${N.nedOnly}곳 반영` : ''}</p>`;
  } else if (N.err) h += `<p class="gr-sub mk-ned">의약품안전나라 대조 못 함 — ${esc(N.err)} (공개 API 명단 기준)</p>`;
  h += `<div class="mk-sec">월별 신규 허가 <i>허가일 기준 · 최근 13개월 · 이번 달은 ${esc(d.at.slice(8))}일까지</i></div>`
    + `<div class="mk-chart">${mkBars(d.monthly || [], mkState.cw || 640)}</div>`;
  // ── 새로 들어온 업체 ──
  const base = mkRows(st);
  const sidoN = {}; base.forEach((r) => { const k = mkSido(r.a); sidoN[k] = (sidoN[k] || 0) + 1; });
  const sidos = Object.entries(sidoN).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (st.sido && !sidoN[st.sido]) st.sido = null;
  let rows = base.filter((r) => (!st.sido || mkSido(r.a) === st.sido) && (!st.npsOnly || r.nps != null));
  // 새 소식은 팝업 대신 목록 위 배너로 — 닫으면 오늘 하루 다시 띄우지 않는다
  if (Lv.at && (Lv.added || []).length && !mkState.banOff) {
    h += `<div class="mk-ban" role="status"><span><span class="fresh-dot" aria-hidden="true"></span>${esc(mkHm(Lv.at))} 대조 · <b>현시점 신규 ${Lv.added.length}곳</b>이 목록에 더해졌습니다</span><button type="button" data-mk-ban aria-label="배너 닫기">${ic('x')}</button></div>`;
  }
  h += '<div class="mk-sec">새로 들어온 업체</div><div class="mk-chips">'
    + MK_VIEWS.filter((v) => !(d.base && v.id === 'add' && !Lv.at)).map((v) => {
      const n = v.id === 'add' ? c.added + (Lv.added || []).length : v.id === 'd30' ? c.d30 : c.d90;
      return `<button type="button" class="mk-chip${st.view === v.id ? ' on' : ''}" data-mk-view="${v.id}">${esc(v.label)} ${n}</button>`;
    }).join('')
    + '<span class="mk-sep"></span>'
    + sidos.map(([k, n]) => `<button type="button" class="mk-chip${st.sido === k ? ' on' : ''}" data-mk-sido="${esc(k)}">${esc(k)} ${n}</button>`).join('')
    + `<button type="button" class="mk-chip${st.npsOnly ? ' on' : ''}" data-mk-nps="1">국민연금 가입만</button></div>`;
  if (!rows.length) {
    h += `<div class="gr-empty">${st.view === 'add' ? '지난 조회 이후 명단에 새로 들어온 업체가 없습니다.' : '조건에 맞는 업체가 없습니다.'}</div>`;
  } else {
    h += `<table class="mk-tbl${st.anim ? ' anim' : ''}"><thead><tr><th>허가일</th><th>업체</th><th class="mk-addr">소재지</th><th>확인된 정보</th><th></th></tr></thead><tbody>`
      + rows.slice(0, 80).map((r, i) => `<tr class="mk-r" data-flip="${esc(r.id || r.n)}" style="--i:${Math.min(i, 12)}"><td class="mk-d">${esc(mkDay(r.p))}</td>`
        + `<td><b class="mk-nm">${esc(r.n)}</b><small>${esc(grRegion(r.a) || r.a || '')}</small></td>`
        + `<td class="mk-addr">${esc(r.ad || r.a || '')}</td><td class="mk-bs">${mkBadges(r)}</td>`
        + `<td class="mk-acts"><button type="button" class="nb-btn sm" data-gr-go="${esc(r.n)}" data-gr-bz="${esc(mkBzOf(r))}">사전검증</button>`
        + `<button type="button" class="nb-btn sm mk-sv${svKeys.has(svKey(r.n)) ? ' on' : ''}" data-mk-save="${esc(r.id)}" title="${svKeys.has(svKey(r.n)) ? '저장 해제' : '저장 — 상단 「저장업체」에서 나중에 조회'}">${ic('star')}${svKeys.has(svKey(r.n)) ? '저장됨' : '저장'}</button></td></tr>`).join('')
      + '</tbody></table>' + (rows.length > 80 ? `<p class="gr-foot">상위 80곳만 표시 — 전체 ${rows.length}곳</p>` : '');
  }
  // ── 명단에서 빠진 업체 · 상호 변경 ──
  const gone = d.removed || [], ren = d.renames || [];
  if (gone.length || ren.length) {
    // 빠진 업체 가운데 거래 중(저장)인 곳이 있으면 놓치면 안 된다 — 한 번에 대조
    if (gone.length) {
      const hit = st.lossHit;
      h += `<div class="mk-loss"><span><b>빠진 업체 누적 ${gone.length}곳</b> 가운데 저장업체가 있는지 확인하세요 <small>폐업·허가 취소 추정</small></span>`
        + (hit == null ? '<button type="button" class="nb-btn sm" data-mk-loss>저장업체와 대조</button>'
          : `<span class="mk-loss-r${hit.length ? ' bad' : ''}">${hit.length ? `저장업체 ${hit.length}곳 해당 — ${hit.map(esc).join(', ')}` : '저장업체 해당 없음'}</span>`) + '</div>';
    }
    const nowN = gone.filter((r) => r.now).length;
    h += `<details class="mk-gone"><summary>명단에서 빠진 업체 누적 ${gone.length}곳${nowN ? ` (이번 조회 ${nowN}곳)` : ''}${ren.length ? ` · 상호 변경 ${ren.length}곳` : ''}</summary>`
      + '<table class="mk-tbl"><thead><tr><th>빠진 날</th><th>업체</th><th>근거</th><th></th></tr></thead><tbody>'
      + gone.map((r) => `<tr><td class="mk-d">${esc(r.g ? mkDay(r.g) : '—')}<small>허가 ${esc(String(r.p || '').slice(0, 7).replace('-', '.') || '—')}</small></td><td><b class="mk-nm">${esc(r.n)}</b><small>${esc(grRegion(r.a))}</small></td>`
        + `<td class="mk-bs">${r.now ? '<span class="mk-b new">이번 조회</span>' : ''}<span class="mk-b gone">${r.gw === 'ned' ? '의약품안전나라 미등재' : '식약처 명단 제외'}</span>${r.nps != null ? `<span class="mk-b dim">국민연금 ${r.nps}명(${esc(grYmS(d.npsYm))})</span>` : ''}</td>`
        + `<td><button type="button" class="nb-btn sm" data-gr-go="${esc(r.n)}">사전검증</button></td></tr>`).join('')
      + ren.map((r) => `<tr><td class="mk-d">—</td><td><b class="mk-nm">${esc(r.from)} → ${esc(r.to)}</b><small>${esc(grRegion(r.a))}</small></td>`
        + `<td class="mk-bs"><span class="mk-b warn">상호 변경</span><span class="mk-b dim">사업자번호 동일</span></td>`
        + `<td><button type="button" class="nb-btn sm" data-gr-go="${esc(r.to)}">사전검증</button></td></tr>`).join('')
      + '</tbody></table></details>';
  }
  h += `<p class="gr-foot">출처: ${esc(d.source)}. 「이번 조회 추가」는 직전 조회의 누적 명단에 없던 업체입니다(식약처 업체 일련번호 기준). `
    + '사업자번호가 같은 채 상호만 바뀐 업체는 신규·빠짐으로 세지 않고 「상호 변경」으로 따로 봅니다. 명단에 폐업 표시가 없어 「빠짐」은 폐업·허가 취소를 추정한 것이며, 한 번 빠진 업체는 누적으로 계속 보여 줍니다. 공개 API는 폐업 업체를 한동안 남겨 두므로 매 조회 때 의약품안전나라 목록과 대조해 사이트에서 내려간 곳도 「빠짐」으로 셉니다. '
    + `소재지는 공개 API가 시·군까지만 주어, 신규 업체는 의약품안전나라 목록의 번지 주소로 보강합니다. 국민연금 인원은 ${esc(grYm(d.npsYm) || '최근')} 월간 파일 기준이며, 허가 직후 업체는 대부분 미가입(직원 3인 미만 또는 반영 전)입니다.</p>`;
  return h;
}
function mountMakers() {
  const box = document.getElementById('makers');
  if (!box) return;
  // 목록 등장 애니메이션은 보기·조건을 바꿨을 때만 — 진행 상황 갱신마다 다시 움직이면 산만하다
  const paint = () => { if (box.clientWidth) mkState.cw = dashCw(box, Math.max(280, Math.round(box.clientWidth - 40))); box.innerHTML = mkHtml(mkState); dashSheet(box, 'makers'); mkState.anim = false; };
  mkState.repaint = paint;
  if (!mkState.live) { mkState.live = mkLiveRestore(); if (mkState.live && mkState.live.added.length) mkState.view = 'add'; }
  let lastW = 0, rt = null;
  if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(box.clientWidth - lastW) < 24) return; lastW = box.clientWidth; clearTimeout(rt); rt = setTimeout(() => { if (mkState.data) paint(); }, 150); }).observe(box);
  box.addEventListener('click', (e) => {
    const v = e.target.closest('[data-mk-view]'); if (v) { mkState.view = v.dataset.mkView; mkState.anim = true; paint(); return; }
    if (e.target.closest('[data-mk-live]')) { mkLiveScan(paint); return; }
    if (e.target.closest('[data-mk-ban]')) { mkState.banOff = true; paint(); return; }
    if (e.target.closest('[data-mk-loss]')) { mkState.lossHit = (mkState.data.removed || []).filter((r) => svKeys.has(svKey(r.n))).map((r) => r.n); paint(); return; }
    const s = e.target.closest('[data-mk-sido]'); if (s) { mkState.sido = mkState.sido === s.dataset.mkSido ? null : s.dataset.mkSido; moFlip(box, paint); return; }
    if (e.target.closest('[data-mk-nps]')) { mkState.npsOnly = !mkState.npsOnly; moFlip(box, paint); return; }
    const sv = e.target.closest('[data-mk-save]');
    if (sv) { const r = [...((mkState.live && mkState.live.added) || []), ...(mkState.data.recent || [])].find((x) => x.id === sv.dataset.mkSave); if (r) svToggleFirm(r).catch((er) => svToast(`저장하지 못했습니다 — ${er.message}`)); return; }
    const g = e.target.closest('[data-gr-go]');
    if (g) { const bz = g.dataset.grBz || ''; const q = $('#q'); if (q) q.value = g.dataset.grGo; const bno = $('#bno'); if (bno) bno.value = bz; lookup(g.dataset.grGo, bz); return; }
    if (e.target.closest('[data-gr-req]')) { grRequest(() => { if (growthState.repaint) growthState.repaint(); }); }
    if (e.target.closest('[data-gr-gh]')) grWatchGh();
  });
  paint();
  mkLoad().then(() => { mkLiveStale(); mkState.anim = true; paint(); dashTabsPaint(); if (growthState.repaint) growthState.repaint(); }).catch((e) => { mkState.err = /Failed to fetch|NetworkError|CORS/i.test(e.message) ? '이 화면(파일로 연 경우)에서는 읽을 수 없습니다' : e.message; paint(); });
}
const mkLoad = (bust) => fetch(`data/growth/makers.json?v=${BUILD}-${bust || new Date().toISOString().slice(0, 10)}`, { cache: 'no-cache' })
  .then((r) => { if (r.status === 404) throw new Error('아직 첫 집계 전입니다 — 매일 아침 자동 확인 또는 「최신 자료 확인」 때 만들어집니다'); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
  .then((d) => { mkState.data = d; mkState.err = null; return d; });

// ── 대시보드 탭 ── 급성장 신호 / 제조업 명단 변동. 리포트가 열리면 탭과 두 패널 모두 숨긴다.
const DASH_TABS = [{ id: 'makers', label: '제조업 등록 현황' }, { id: 'dmap', label: '업체 지도' }, { id: 'growth', label: '급성장 신호' }];
let dashTab = (() => { try { return localStorage.getItem('vs_dash_tab') || 'makers'; } catch { return 'makers'; } })();
if (!DASH_TABS.some((t) => t.id === dashTab)) dashTab = 'makers';
function dashTabsPaint() {
  const nav = document.getElementById('dashTabs'); if (!nav) return;
  const sub = {};          // 탭에는 이름만(숫자 없이)
  nav.innerHTML = DASH_TABS.map((t) => `<button type="button" role="tab" class="rtab" data-dash-tab="${t.id}" aria-selected="${dashTab === t.id}" aria-controls="${t.id}">`
    + `${esc(t.label)}${sub[t.id] ? `<span class="rtab-sub">${esc(sub[t.id])}</span>` : ''}</button>`).join('');
}
function dashSync() {
  const rep = document.getElementById('report');
  const open = !!(rep && !rep.classList.contains('hidden'));
  const nav = document.getElementById('dashTabs'); if (nav) nav.hidden = open;
  const lead = document.getElementById('heroLead'); if (lead) lead.hidden = open;   // 리포트를 보는 중에는 소개 문구를 접는다
  DASH_TABS.forEach((t) => { const el = document.getElementById(t.id); if (el) el.hidden = open || dashTab !== t.id; });
}
function mountDash() {
  mountGrowth(); mountMakers(); dmMount();
  if (dashTab === 'dmap') dmShow();
  const nav = document.getElementById('dashTabs');
  if (nav) {
    dashTabsPaint();
    nav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dash-tab]'); if (!b || b.dataset.dashTab === dashTab) return;
      dashTab = b.dataset.dashTab; try { localStorage.setItem('vs_dash_tab', dashTab); } catch { /* 저장 못 해도 동작 */ }
      dashTabsPaint(); dashSync();
      const el = document.getElementById(dashTab);
      if (el) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
      if (dashTab === 'growth' && growthState.repaint) growthState.repaint();
      if (dashTab === 'makers' && mkState.repaint) mkState.repaint();
      if (dashTab === 'dmap') dmShow();
    });
  }
  const rep = document.getElementById('report');
  if (rep) new MutationObserver(dashSync).observe(rep, { attributes: true, attributeFilter: ['class'] });
  dashSync();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountDash); else mountDash();
