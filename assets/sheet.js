// ═══ 보고서 배치(3안) ═══
// 왼쪽 「구분」 · 오른쪽 「확인 결과」 표로 리포트와 공장 면적 탭을 배치한다. 값을 새로 만들지 않고 report에 있는 것만 옮겨 적는다.
// 파랑은 구분과 제목, 노랑은 필수·특이사항에만 쓴다. 설명 문장은 숨겨 두고 탭 줄의 「설명 보기」로 켠다.
// 문제가 있으면 주소 뒤에 ?layout=old 를 붙여 예전 배치로 바로 돌아간다(다시 새 배치로는 ?layout=new). 되돌리는 법은 ROLLBACK.md.
const SH_KEY = 'vs_layout', SH_NOTE_KEY = 'vs_notes';
const sheetOn = (() => {
  let v = null;
  try {
    const q = new URLSearchParams(location.search).get('layout');
    if (q === 'old' || q === 'new') localStorage.setItem(SH_KEY, q);
    v = q || localStorage.getItem(SH_KEY);
  } catch { /* 저장소가 막혀도 새 배치로 */ }
  const on = v !== 'old';
  return () => on;
})();
if (sheetOn()) document.body.classList.add('sh-on');
try { if (localStorage.getItem(SH_NOTE_KEY) === '1') document.body.classList.add('sh-notes'); } catch { /* 숨긴 채로 */ }

// ── 작은 조각 ──
const shN = (x) => Number(x).toLocaleString('ko-KR');
const shMu = (s) => `<span class="sh-mu">${s}</span>`;
const shTag = (s) => ` <span class="sh-mu">(${esc(s)})</span>`;
const shSt = (t, c = '') => `<span class="sh-st ${c}">${esc(t)}</span>`;
const shNt = (s) => (s ? `<span class="sh-nt"> ${esc(String(s).replace(/\s+/g, ' ').trim())}</span>` : '');
const shNtp = (s) => (s ? `<p class="sh-nt">${esc(String(s).replace(/\s+/g, ' ').trim())}</p>` : '');
const shH3 = (t, s) => `<h3>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</h3>`;
const shBox = (...x) => (x.some(Boolean) ? `<div>${x.join('')}</div>` : '');
const shG2 = (a, b, c = '') => (a && b ? `<div class="sh-g2 ${c}"><div>${a}</div><div>${b}</div></div>` : a || b ? `<div>${a || b}</div>` : '');
const shText = (h) => String(h || '').replace(/<span class="sh-nt">[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, 'x').trim();
// 글자 폭 어림(px) — 줄바꿈 없이 들어갈 칸 수를 정한다. 한글 14 · 숫자·영문 8
const shW = (t) => [...String(t)].reduce((a, c) => a + (/[ㄱ-힣一-龥]/.test(c) ? 14 : c === ' ' ? 4 : 8), 0);
// 항목-값: {k 이름, v 값(HTML), n 설명, hl 노란 음영}. 짧은 값부터 놓고, 긴 값은 두 칸·한 줄 전체를 쓴다
function shKv(rows, one) {
  const L = rows.filter((r) => r && r.v != null && r.v !== '').map((r) => { const w = shW(shText(r.v)); return { ...r, sp: one ? 3 : w <= 226 ? 1 : w <= 570 ? 2 : 3 }; });
  if (!L.length) return '';
  L.sort((a, b) => (a.sp > 1) - (b.sp > 1));
  return `<dl class="sh-kv${one ? ' k1' : ''}">${L.map((r) => `<div class="${r.sp > 1 ? `s${r.sp}` : ''}${r.hl ? ' sh-hl' : ''}"><dt>${esc(r.k)}</dt><dd>${r.v}${shNt(r.n)}</dd></div>`).join('')}</dl>`;
}
// 표: cols = [이름, 정렬('n' 숫자 | 'w' 줄바꿈 허용 | '')], rows = [[칸…]] 또는 {c, r}. 좁은 화면에서는 한 줄씩 쌓는다(num이면 표 그대로)
function shTb(cols, rows, cls = 'stk') {
  if (!rows.length) return '';
  const C = cols.map((c) => (Array.isArray(c) ? [c[0], c[1] || ''] : [c, '']));
  return `<div class="sh-tw"><table class="sh-tb ${cls}"><thead><tr>${C.map((c) => `<th class="${c[1]}">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>`
    + rows.map((r) => `<tr class="${r.c || ''}"${r.a ? ` ${r.a}` : ''}>${(r.r || r).map((x, i) => `<td class="${C[i][1]}" data-l="${esc(C[i][0])}">${x == null ? '' : x}</td>`).join('')}</tr>`).join('') + '</tbody></table></div>';
}
const shPts = (a) => { const L = a.filter(Boolean); return L.length ? `<ul class="sh-pt">${L.map((x) => `<li><b>${esc(x[0])}</b><span>${x[1]}${shNt(x[2])}</span></li>`).join('')}</ul>` : ''; };
const shAddr = (a) => String(a || '').replace(/\s+/g, ' ').replace(/\s*\([^)]*\)\s*$/, '')
  .replace(/^(세종)특별자치시/, '$1').replace(/^(서울)특별시/, '$1').replace(/^(부산|대구|인천|광주|대전|울산)광역시/, '$1')
  .replace(/^(경기|강원|전북|제주)(특별자치)?도/, '$1').replace(/^충청남도/, '충남').replace(/^충청북도/, '충북').replace(/^전라남도/, '전남').replace(/^전라북도/, '전북').replace(/^경상남도/, '경남').replace(/^경상북도/, '경북').trim();
const shRoad = (a) => { const m = String(a || '').match(/([가-힣A-Za-z0-9·]+(?:로|길))\s*(\d+(?:-\d+)?)(?!\d)/); return m ? `${m[1]}${m[2]}` : String(a || '').replace(/\([^)]*\)/g, '').replace(/\s/g, ''); };
const shPy = (m2) => (m2 ? `${Math.round(m2 / 3.305785).toLocaleString()}평` : '');
const shM2 = (m2) => (m2 ? `${Math.round(m2).toLocaleString()}㎡` : '');
const shEok = (v) => (v == null ? '' : Math.abs(v) >= 10000 ? `${v < 0 ? '-' : ''}${Math.floor(Math.abs(v) / 10000)}조${Math.round(Math.abs(v) % 10000) ? ` ${shN(Math.round(Math.abs(v) % 10000))}억` : ''}` : `${shN(v)}억`);
const shHost = (u) => { try { return new URL(u).hostname.replace(/^(www|m)\./, ''); } catch { return ''; } };
const shPlain = (s) => { const t = document.createElement('textarea'); t.innerHTML = String(s || '').replace(/<\/?b>/g, ''); return t.value.replace(/\s+/g, ' ').trim(); };

// 추이선 — v 값(없으면 null) · x 이름 · o.ext(i) 공시가 아닌 점은 점선·빈 점
function shLine(v, x, o) {
  const m = window.innerWidth < 641, W = o.w ? (m ? 330 : o.w) : m ? 168 : 300, H = o.h || 116, t = 24, b = 20;
  const ok = v.filter((a) => a != null);
  if (!ok.length) return '';
  const mn = Math.min(...ok), mx = Math.max(...ok), r = mx - mn || 1, f = o.f || shN;
  const X = (i) => (v.length > 1 ? 18 + (i * (W - 36)) / (v.length - 1) : W / 2), Y = (a) => t + (1 - (a - mn) / r) * (H - t - b - 12);
  let seg = '', prev = -1;
  const ext = o.ext || (() => false);
  v.forEach((a, i) => { if (a == null) return; if (prev >= 0) seg += `<path d="M${X(prev).toFixed(1)} ${Y(v[prev]).toFixed(1)}L${X(i).toFixed(1)} ${Y(a).toFixed(1)}" fill="none" stroke="${o.c}" stroke-width="2"${ext(i) || ext(prev) ? ' stroke-dasharray="3 3"' : ''}/>`; prev = i; });
  const thin = m && v.length > 7;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.l || '')} ${esc(v.map((a, i) => `${x[i]} ${a == null ? '없음' : f(a)}`).join(', '))}">${seg}`
    + v.map((a, i) => (a == null ? '' : `<circle cx="${X(i).toFixed(1)}" cy="${Y(a).toFixed(1)}" r="3" fill="${ext(i) ? 'var(--panel)' : o.c}" stroke="${o.c}" stroke-width="1.5"/>${thin && (v.length - 1 - i) % 2 ? '' : `<text x="${X(i).toFixed(1)}" y="${(Y(a) - 8).toFixed(1)}" text-anchor="middle" font-size="12" fill="${o.c}">${esc(f(a))}</text>`}`)).join('')
    + x.map((a, i) => (thin && (v.length - 1 - i) % 2 ? '' : `<text x="${X(i).toFixed(1)}" y="${H - 3}" text-anchor="middle" font-size="12" fill="var(--muted)">${esc(a)}</text>`)).join('') + '</svg>';
}

// ── 문장 줄이기 ── 확인사항·교차 대조의 긴 문장을 한 줄로. 원문은 「설명 보기」와 말풍선에 그대로 남긴다
function shFact(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  // 주소를 '/'로 늘어놓은 대조 — 어떤 주소들이 다른지만 남긴다
  const parts = t.split(' / ');
  if (parts.length >= 2) {
    const labs = parts.map((p) => (p.match(/^(.{2,14}?)\s+(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충|전|경|제주)/) || [])[1]).filter(Boolean);
    if (labs.length >= 2) return `${labs.map((l) => l.replace(/\([^)]*\)/g, '').trim()).join(', ')}의 주소가 서로 다름`;
  }
  // 좌표 거리 대조
  if (/기준 좌표 거리/.test(t)) {
    const far = [...t.matchAll(/([가-힣()·\s]+?)\s([\d.,]+k?m)\(([^)]*)\)/g)].map((m) => [m[1].replace(/^[\s·—]+/, '').replace(/\([^)]*\)/g, '').replace(/^.*거리\s*—?\s*/, '').trim(), m[2], m[3]]);
    const bad = far.filter((x) => !/일치|같은/.test(x[2]));
    if (far.length) return bad.length ? bad.map((x) => `${x[0]} ${x[1]}`).join(', ') + ' 떨어짐' : '본점·공장등록·지도 위치가 같은 곳';
  }
  let s = t.split(/ — | – /)[0].replace(/\s*\(약 [^)]*\)/g, '').replace(/(을|를)? ?(직접 )?확인하세요\.?$/, ' 확인').trim();
  if (s.length < 6) s = t;
  return s;
}
const shWhy = (w) => String(w || '').split(/ · | — |\. /)[0].replace(/^교차검증$/, '주소 정합성').slice(0, 22);
// 방문 확인 목록의 한 줄 — app.js renderVisitChecklist가 부른다
function sheetCheckText(it) {
  if (it.mine) return { t: it.text, s: it.why || '직접 추가', full: '' };
  const t = shFact(it.text);
  const why = /^교차검증 · /.test(it.why || '') ? it.why.replace('교차검증 · ', '') : shWhy(it.why);
  return { t, s: `${it.src === '웹기반' ? '웹' : it.src === '기준정보' ? '공식' : '기타'}${why ? ` · ${why}` : ''}`, full: t === it.text ? '' : it.text };
}

// ── 리포트 한 벌의 상태 ──
let SH = null;
const _shUi = new Map();   // 업체별 펼침·거르기 상태(늦게 온 자료로 다시 그려도 유지)
const shUiOf = (vid) => { if (!_shUi.has(vid)) _shUi.set(vid, { more: {}, cat: {}, open: {} }); return _shUi.get(vid); };
const shMore = (id, arr, k, fn, lab) => {
  const o = SH.ui.more[id];
  if (!arr.length) return '';
  return (o || k ? fn(o ? arr : arr.slice(0, k)) : '') + (arr.length > k ? `<button type="button" class="sh-mr" data-sh-more="${esc(id)}" aria-expanded="${!!o}">${o ? '접기' : esc(lab || `나머지 ${arr.length - k}건 보기`)}</button>` : '');
};

// 근거표처럼 필요할 때만 보는 칸 — 제목 줄을 누르면 열리고 닫힌다(기본 닫힘)
const shFold = (id, t, sub, fn) => { const o = !!SH.ui.more[id]; return `<div class="sh-fold"><button type="button" data-sh-more="${esc(id)}" aria-expanded="${o}">${esc(t)}<small>${esc(sub || '')}</small></button>${o ? fn() : ''}</div>`; };

// ── 항목 이름·값 다듬기 ──
const SH_LAB = { '제조업 등록': '제조업 등록', '사업자등록 진위확인': '진위확인', '행정처분 (식약처)': '행정처분', '법원 회생·파산 공고': '회생·파산', '설립일 / 등록일': '설립일', 사업자등록번호: '사업자번호',
  법인등록번호: '법인번호', 본점주소: '본점', '사업장 주소 (연금기준)': '연금 사업장', '실제 공장 소재지 (선정)': '방문 기준 공장', '기능성 보고품목 수': '기능성 보고', '취급 기능성 종류': '기능성 종류', '대기 배출시설 신고': '배출시설',
  '자체 제조 근거': '자체 제조', '보고품목 상 반복 브랜드': '납품 추정 브랜드', '신고 제형 분포': '제형', 'CGMP 적합업소': 'CGMP', '공장 연락처': '공장 전화', '책임판매업 등록': '책임판매업' };
const shGap = (f) => f.data_gap || f.value == null || f.value === '';
function shField(f) {
  const k = SH_LAB[f.key] || String(f.key).replace(/\s*\([^)]*\)$/, '');
  const n = [f.source, f.note].filter(Boolean).join('. ');
  if (shGap(f)) { const wait = /^불러오는 중/.test(String(f.note || '')); return { k, v: shMu(wait ? '불러오는 중' : '자료 없음'), n, gap: true }; }
  let v = String(f.value).replace(/\s+/g, ' ').trim(), h = null;
  if (f.key === '사업자등록번호') v = v.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3');
  if (f.key === '법인등록번호') v = v.replace(/^(\d{6})(\d{7})$/, '$1-$2');
  if (f.key === '제조업 등록') { const m = v.match(/업허가\s*(\S+?)\)/), d = (v.match(/\d{4}-\d{2}-\d{2}/) || [])[0]; if (m) v = `제${m[1]}호${d ? `, ${d}` : ''}`; }
  if (f.key === '사업자등록 진위확인') v = v.replace(/\s*\(.*\)$/, '');
  if (/주소|소재지/.test(f.key)) v = shAddr(f.key === '실제 공장 소재지 (선정)' ? addrFull(SH && SH.R, v) : v);
  if (f.key === '대기 배출시설 신고') v = v.replace(/ · /g, ', ').replace('일×', '일 ');
  if (f.key === '자체 제조 근거' && / — /.test(v)) { const [a, b] = v.split(' — '); h = `${/확인/.test(a) ? shSt('확인') : /위주/.test(a) ? shSt(a, 'wv') : esc(a)} ${shMu(esc(b.replace(/ · /g, ', ')))}`; }
  if (f.key === '기능성 보고품목 수') { const r = (String(f.note || '').match(/최근 5년 (\d+)건/) || [])[1]; h = `<b>${esc(v)}품목</b>${r ? ` ${shMu(`5년 ${r}품목`)}` : ''}`; }
  if (f.key === 'CGMP 적합업소') h = `${shSt('적합')} ${shMu(esc(v.replace(/^적합(업소)?\s*·?\s*/, '').replace(/^\((.*?)\)/, '$1').replace(/ · /g, ', ')))}`;
  const g = isWebSource(f) ? '웹' : f.grade === 'C' ? '추정' : f.grade === 'B' && /공장 연락처|연금기준/.test(f.key) ? '간접' : f.grade === 'D' ? '미확인' : '';
  return { k, v: (h || esc(v)) + (g ? shTag(g) : ''), n, len: v };
}

// ═══ 줄 만들기 ═══ 각 함수는 {s: 구분 아래 한마디, h: 확인 결과}를 준다. 보일 것이 없으면 null
const shCk = (R) => { const vid = (R.meta || {}).vendor_id || null, on = getCheckedSet(vid); const all = R.meta && R.meta.live ? [...buildVisitChecklist(R), ...getCustomChecks(vid).map((c) => ({ ...c, uid: c.id, mine: true }))] : []; return { all, left: all.filter((i) => i.pri === 'high' && !on.has(checkKeyOf(i))) }; };
const shWarns = (R) => ((R.cross_diag || {}).items || []).filter((x) => x.status === 'warn');

const SH_ROWS = {
  top(R, C) {
    const M = R.meta || {}, V = C.verdict, Q = qualityGrade(R), g = Q.grade, { ups } = verdictReason(R), ck = shCk(R), warns = shWarns(R).map((x) => x.label.replace(/ 정합성$/, ''));
    const say = M.live ? conclusionOf(g, ups, ck.left) : (V.label || '');
    const second = g === 'C' || g === 'D' ? esc(Q.why) : warns.length ? `${esc(warns.join(', '))} 자료가 서로 달라 <mark>현장 확인이 필요합니다</mark>` : finRiskTag(R) ? `재무: <mark>${esc(finRiskTag(R))}</mark>` : esc(Q.why || '');
    const H = (R.finance_history || []).filter((x) => x.revenue != null), off = H.filter((x) => (x.srcOf ? x.srcOf.revenue !== 'ext' : x.src !== 'ext')).pop(), last = H[H.length - 1];
    const rows = C.oks.map((x) => ({ k: x.replace(/ (확인|정상)$/, ''), v: shSt(/정상/.test(x) ? '정상' : '확인') }));
    C.chips.forEach(([k, val, tone, sub]) => {
      const s = String(sub || '').replace(/[▾▴]/g, '').replace('→', ' → ').trim();
      if (k === '매출' && H.length) {
        if (off) rows.push({ k: '매출', v: `<b>${esc(shEok(off.revenue))}</b> ${shMu(`${off.year} 공시`)}`, hl: off.revenue <= 0 });
        if (last && last !== off) rows.push({ k: `${last.year} 매출`, v: esc(shEok(last.revenue)) + shTag('외부 표기'), n: `${last.host || '외부 사이트'} 표기로 공시가 아닙니다` });
        return;
      }
      if (k === '설립') { const F = foundedOf(R); if (F) { rows.push({ k: '설립', v: `<b>${F.y}</b>${F.home && F.off ? ` ${shMu(`지금 법인 ${esc(F.off.slice(0, 4))}`)}` : F.est ? ` ${shMu(`${esc(F.est)} 기준`)}` : ''}`, n: F.home ? `홈페이지 연혁 기준: ${F.ev}` : F.est ? `법인 등기 설립일이 공개 자료에 없어 ${F.est}일(${F.d}) 기준` : '금융위 등기 기준, 지금 법인의 설립일' }); return; } }
      const hl = tone === 'bad' || tone === 'warn';
      const v = tone === 'ok' || tone === 'good' ? shSt(val) : tone === 'na' ? shMu(esc(val)) : k === '제조업 등록' || k === '사업자 상태' || k === '회수·판매중지' || k === '공장등록' ? shSt(val, 'wv') : `<b>${esc(val)}</b>`;
      rows.push({ k: k === '재직자수' ? (/국민연금|참고/.test(s) ? '재직 인원' : '제조 인원') : k, v: v + (s ? ` ${shMu(esc(s))}` : ''), hl });
    });
    const L = M.lookup || {}, D = R._diff, P = [];
    if (D && (D.rows.length || D.added.length || D.gone.length)) {
      const when = new Date(D.prevAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
      P.push([`지난 조회(${when}) 대비`, esc([D.added.length ? `새 리스크 ${D.added.length}건: ${D.added.join(', ')}` : '', D.gone.length ? `사라진 리스크: ${D.gone.join(', ')}` : '', ...D.rows.slice(0, 4).map((r) => `${r.key} ${r.before} → ${r.after}`)].filter(Boolean).join('. '))]);
    }
    if (off && last && last !== off && last.revenue < off.revenue * 0.8) P.push(['매출 표시', `${last.year}년 값은 외부 표기라 실적 감소로 보지 않습니다`, `공시 ${off.year}년 ${shEok(off.revenue)}, 외부 표기 ${last.year}년 ${shEok(last.revenue)}`]);
    const licOk = /^등록/.test(String(C.val('제조업 등록') || ''));
    if (M.live && !licOk) P.push(['제조업 허가', '화장품 제조업 허가 명단에 없습니다', L.basis]);
    const basis = L.prevBz ? `허가 명단의 번호(${L.prevBz.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3')})는 지금 ${L.prevNm || '다른 법인'} 번호` : L.why && L.why !== '입력한 이름과 같음' ? L.why : '';
    if (basis || (L.alts && L.alts.length)) P.push(['조회 기준', `${esc(basis || L.basis || '금융위 법인 기준')}${L.alts && L.alts.length ? `. 비슷한 이름 ${L.alts.map((a) => `<button type="button" class="vd-alt sh-lk" data-alt="${esc(a)}">${esc(a)}</button>`).join(', ')}` : ''}`, L.basis]);
    return { s: '공식 자료 기준 판정', h: `<div class="sh-gd g-${esc(g)}"><button type="button" class="sh-gA" data-sh-act="why" aria-haspopup="dialog" title="판단 기준 보기"><strong>${g === 'D' ? '보류' : esc(g)}</strong><b>${esc(V.label)}</b></button><div class="sh-say"><b>${esc(say)}</b><span>${second}</span></div></div>`
      + shKv(rows) + shScale(R) + shPts(P) + (typeof bfOneLine === 'function' && M.live ? shNtp(bfOneLine(R, Q)) : '') };
  },

  check(R, C) {
    if (!C.live.check) return null;
    const n = shCk(R).left.length;
    return { s: n ? shSt(`필수 ${n}건`, 'wv') : shSt('필수 완료'), h: '<div data-sh-live="check"></div>' };
  },

  lic(R, C) {
    const M = R.meta || {}, sites = shSites(R), skip = new Set(sites.length ? ['공장/제조소 소재지'] : []);
    const rows = [...C.basic.filter((f) => !skip.has(f.key)), ...C.capacity.filter((f) => f.key === '사업장 주소 (연금기준)' || (f.key === '실제 공장 소재지 (선정)' && !shGap(f)))].map(shField);
    // 설립 — 홈페이지 연혁이 등기보다 이르면 최초 설립과 지금 법인을 나눠 적는다
    { const F = foundedOf(R), i = rows.findIndex((r) => r.k === '설립일');
      if (F && F.home) { const top = { k: '최초 설립', v: `<b>${esc(F.d)}</b> ${F.page ? `<a href="${esc(F.page)}" target="_blank" rel="noopener">홈페이지 연혁</a>` : shMu('홈페이지')}`, n: F.ev };
        if (i >= 0) rows.splice(i, 1, top, ...(F.off ? [{ ...rows[i], k: '지금 법인 설립', v: `${rows[i].v}${F.why ? ` ${shMu(esc(F.why))}` : ''}` }] : [])); else rows.push(top); }
      else if (F && F.est && i >= 0) rows[i] = { ...rows[i], v: `<b>${esc(F.d)}</b> ${shMu(`${esc(F.est)} 기준`)}`, n: `법인 등기 설립일은 공개 자료에 없습니다. 확인된 기록: ${F.recs.map((x) => `${x.w} ${x.d}`).join(', ')}` };
      else if (F && F.early && i >= 0) rows[i] = { ...rows[i], v: `${rows[i].v} ${shMu(`공장 시설 기록은 ${F.early}년부터`)}` }; }
    { const F = foundedOf(R), i = rows.findIndex((r) => r.k === '설립일'); if (F && F.hint && i >= 0) rows[i] = { ...rows[i], v: `${rows[i].v} ${shMu(`홈페이지 문구 「${esc(F.hint.ev)}」는 이 법인의 설립인지 확인 필요`)}` }; }
    const rec = Array.isArray(R.recalls) ? R.recalls : [];
    if (M.live) rows.splice(Math.min(5, rows.length), 0, { k: '회수·판매중지', v: rec.length ? shSt(`${rec.length}건`, 'wv') : '없음', hl: !!rec.length });
    const cross = ((R.cross_diag || {}).items || []).filter((x) => x.status !== 'na');
    const flags = (R.risk_flags || []).filter((f) => !cross.some((x) => x.detail === f.detail));
    const T = [...cross.map((x) => ({ c: x.status === 'match' ? '' : 'sh-hl', r: [esc(x.label.replace(/ 정합성$/, '')), x.status === 'match' ? shSt('일치') : '확인 필요', esc(shFact(x.detail).replace(/ · /g, ', ')) + shNt(x.detail)] })),
      ...flags.map((f) => ({ c: 'sh-hl', r: [esc(String(f.type || '').replace(/^웹 위험 신호 · /, '웹 위험, ')), '확인 필요', `${f.link ? `<a href="${esc(f.link)}" target="_blank" rel="noopener">` : ''}${esc(shFact(String(f.detail || '').replace(/ 근거: https?:\/\/\S+/, '')))}${f.link ? '</a>' : ''}${shNt(f.detail)}`] }))];
    const air = ((M.air || {}).rows || []).filter((x) => x.atSite), wf = ((M.workforce || {}).sites || []);
    const at = (a, L) => L.filter((x) => shRoad(x.addr) === shRoad(a));
    const ST = sites.map((x, i) => { const A = at(x.addr, air).find((a) => !a.isClosed) || at(x.addr, air)[0], W = at(x.addr, wf)[0]; return [`${i + 1}`, `${esc(shAddr(addrFull(R, x.addr)))}${M.site && shRoad(M.site.addr) === shRoad(x.addr) ? ` ${shMu('방문 기준')}` : ''}`, A ? esc(A.isClosed ? '폐업' : A.kind || '신고') : '', W && W.cnt != null ? `${shN(W.cnt)}명` : '', ((s) => (s ? `${s.d} ${shMu(s.w)}` : shMu('기록 없음')))(siteStart(R, x.addr))]; });
    const ev = bizEvents(R), Y = {};
    ev.slice().sort((a, b) => a.d.localeCompare(b.d)).forEach((e) => { (Y[e.d.slice(0, 4)] || (Y[e.d.slice(0, 4)] = [])).push(e); });
    const hist = ev.length ? shH3('연혁', `${ev.length}건`) + `<ol class="sh-pg">${Object.keys(Y).map((y) => `<li><b>${y}</b>${Y[y].map((e) => `<div class="${/risk|recall|warn/.test(e.kind) ? 'wv' : e.kind === 'good' || e.kind === 'news' ? 'good' : ''}"${e.why ? ` title="${esc(e.why)}"` : ''}>${esc(e.label)}</div>`).join('')}</li>`).join('')}</ol>` + ev.filter((e) => e.why).map((e) => shNtp(`${e.d} ${e.label}: ${e.why}`)).join('') : '';
    const RC = rec.length ? `<div id="vcRecall2">${shH3('회수·판매중지', `${rec.length}건`)}${shTb([['일자'], ['제품', 'w'], ['사유', 'w']], rec.slice(0, 8).map((x) => ({ c: 'sh-hl', r: [esc(x.date || ''), esc(x.product || ''), esc(x.reason || '')] })))}</div>` : '';
    const bad = T.some((t) => t.c) || rec.length || (M.live && !/^등록/.test(String(C.val('제조업 등록') || '')));
    if (!rows.length && !T.length) return null;
    return { s: bad ? shSt('확인 필요', 'wv') : shSt('이상 없음'), h: shKv(rows) + RC + (T.length ? shFold('why', '판정 근거', ((n) => `${T.length}개 항목${n ? `, 확인 필요 ${n}건` : ', 모두 일치'}`)(T.filter((t) => t.c).length), () => shTb([['항목'], ['결과'], ['내용', 'w']], T)) : '') + shBox(ST.length ? shH3('제조소', `${ST.length}곳`) + shTb([['번호'], ['주소', 'w'], ['배출시설'], ['보험 인원', 'n'], ['가장 이른 시설 기록']], ST) + shNtp('배출시설 허가와 건물 사용승인 가운데 이른 날이며, 둘 다 없으면 보험 성립일입니다. 앞서 있던 업체의 기록일 수 있습니다.') : '') + shBox(hist) };
  },

  prod(R, C) {
    const skip = /^(제조소 추정 근무 인원|재직자수|공장 건축면적|사업장 주소|실제 공장 소재지|방문 이동거리|보고품목 연도별 추이)/;
    const F = C.capacity.filter((f) => !skip.test(f.key) || (/^공장 건축면적/.test(f.key) && !(R.meta || {}).live) || (/^재직자수/.test(f.key) && !(R.meta || {}).live));
    const deep = (R._siteDeep && R._siteDeep.data) || {}, rows = F.map(shField);
    const fax = (String((F.find((f) => f.key === '공장 연락처') || {}).note || '').match(/팩스\s*([\d-]+)/) || [])[1];
    if (fax) rows.push({ k: '공장 팩스', v: esc(fax) });
    const air = (((R.meta || {}).air || {}).rows || []).filter((x) => x.atSite && !x.isClosed && x.product).map((x) => x.product);
    if (air.length) rows.push({ k: '신고 생산품', v: esc(air.slice(0, 2).join(', ')), n: '대기 배출시설 인허가에 적은 주생산품' });
    const caps = [...((deep.tabs && Array.isArray(deep.tabs.capa) ? deep.tabs.capa : [])), ...((deep.equipment_inferred && deep.equipment_inferred.capacities) || [])].map((x) => (typeof x === 'string' ? x : x.label || x.text || x.value || '')).filter(Boolean);
    if (caps.length) rows.push({ k: '생산능력', v: esc([...new Set(caps)].slice(0, 3).join(', ')) + shTag('홈페이지') });
    // 폐수처리 시설이 확인되면 제조 가능 예상으로 — 등재·건축물대장이 근거일 때만 확정 표시를 준다
    { const w = wwEvidence(R); if (w) { const i = rows.findIndex((r) => r.k === '자체 제조'); rows.splice(i < 0 ? 0 : i + 1, 0, { k: '폐수처리 시설', v: `${shSt(w.sure ? '제조 가능 예상' : '현장 확인', w.sure ? '' : 'wv')} ${shMu(`근거: ${esc(w.tx)}`)}`, n: '제품과 설비를 씻는 물이 나오는 공정이 있다는 근거' }); } }
    // 제품군 — 보고·신고로 확인된 것만 표로. 홈페이지 표기뿐인 것은 확인된 것이 하나도 없을 때만 한 줄로 적는다
    const PL = productLines(R), list = PL ? PL.list : [], sure = list.filter((x) => x.tier !== 'guess'), gs = list.filter((x) => x.tier === 'guess');
    const evTx = (x) => Object.entries(x.ev).filter(([, e]) => e.tier !== 'guess'), ex = (x) => { const E = evTx(x); return [...new Set(E.filter(([k]) => k !== '기능성 종류').flatMap(([, e]) => e.ex))].slice(0, 2).map((t) => t.slice(0, 22)).join(', ') || E.map(([k]) => k).join(', '); };
    let pl = '';
    if (sure.length) pl = shH3('제품군', `${sure.length}개`) + shTb([['제품군'], ['보고품목', 'n'], ['대표 품목', 'w']], sure.map((x) => { const r = x.ev['기능성 보고품목']; return [`${esc(x.name.replace(/\(.*\)/, ''))}${x.tier === 'made' ? ` ${shMu('생산 확인')}` : ''}`, r ? `${shN(r.n)}건` : '', esc(ex(x))]; })) + (gs.length ? shNtp(`홈페이지에만 표기된 제품군(추정): ${gs.map((x) => x.name).join(', ')}`) : '');
    else if (gs.length) pl = shH3('제품군', '홈페이지 표기') + `<p>${esc(gs.map((x) => x.name).join(', '))}</p>`;
    if (PL && PL.fct) pl += shNtp(`공장등록 생산품 원문: ${PL.fct}`);
    // 인증 — 공식 명단이나 '보유' 표기가 있는 것만. 이름만 나온 것은 설명에 모은다
    const cg = C.capacity.find((f) => f.key === 'CGMP 적합업소' && !shGap(f)), CT = (deep.tabs && Array.isArray(deep.tabs.cert) ? deep.tabs.cert : []).filter((x) => !(cg && /^CGMP/i.test(x.label)));
    const own = CT.filter((x) => x.level && x.level !== 'mention'), men = CT.filter((x) => !x.level || x.level === 'mention');
    let ct = '';
    if (cg || own.length) ct = shH3('인증') + shTb([['인증'], ['확인 수준'], ['근거', 'w']], [...(cg ? [['CGMP', shSt('적합'), '식약처 적합업소 명단']] : []), ...own.map((x) => ({ c: 'sh-hl', r: [esc(x.label.replace(/\s*\(.*\)/, '')), '홈페이지에 보유 표기', `${x.page ? `<a href="${esc(x.page)}" target="_blank" rel="noopener">원본 확인 필요</a>` : '원본 확인 필요'}${shNt(x.evidence)}`] }))]);
    if (men.length) ct += shNtp(`홈페이지에 이름만 언급된 ${men.length}종은 표에서 뺐습니다: ${men.map((x) => x.label.replace(/\s*\(.*\)/, '')).join(', ')}`);
    const eq = [...new Set([...(deep.tabs && Array.isArray(deep.tabs.equip) ? deep.tabs.equip : []), ...((deep.equipment_inferred && deep.equipment_inferred.items) || [])].map((x) => x.label).filter(Boolean))];
    if (eq.length) ct += `<div class="sh-gap"></div>${shH3('설비 단서', '홈페이지 본문')}<p>${esc(eq.join(', '))}</p>`;
    // 보고품목 — 연도별과 이름 전체
    const yf = C.capacity.find((f) => f.key === '보고품목 연도별 추이'), pairs = yf && yf.value ? [...String(yf.value).matchAll(/(20\d{2}|\d{2})\s*년?\s*[:：]?\s*(\d+)\s*(?:건|품목)?/g)].map((m) => [m[1].slice(-2), Number(m[2])]) : [];
    const names = ((((R.meta || {}).prod_src || {}).rpt) || []).map((x) => x.n);
    const yr = pairs.length > 1 ? shH3('기능성 보고품목', '연도별 품목 수') + shLine(pairs.map((p) => p[1]), pairs.map((p) => `20${p[0]}`), { h: 112, w: 1000, c: 'var(--sh-brd)', l: '기능성 보고품목' }) : yf && yf.value ? shH3('기능성 보고품목', '연도별') + `<p>${esc(yf.value)}</p>` : '';
    const nm = names.length ? shMore('prods', names, 0, (a) => (a.length ? `<p class="sh-mu">${esc(a.join(', '))}</p>` : ''), `품목명 ${names.length}개 보기`) : '';
    if (!rows.length && !pl && !ct) return null;
    const gap = rows.filter((r) => r.gap).length;
    // 제조 여부 근거 — 자격과 가동 흔적을 나눠 한 표로
    const ME = typeof mfgEvidence === 'function' ? mfgEvidence(R) : null, LB = { run: ['가동 흔적', ''], sup: ['뒷받침', ''], lic: ['자격', ''], no: ['확인 필요', 'wv'] };
    if (ME) { const r = rows.find((x) => x.k === '자체 제조'); if (r) { r.v = `${shSt(ME.label, ME.cls)} ${[['run', '가동 흔적', ME.run], ['sup', '뒷받침', ME.sup]].map(([k, t, n]) => (n ? `<button type="button" class="sh-lk" data-sh-see="me|${k}">${t} ${n}건</button>` : shMu(`${t} 0건`))).join(', ')}`; r.hl = !!ME.cls; r.gap = false; } }
    const mk = ['run', 'no', 'sup', 'lic'].filter((k) => ME && ME.list.some((x) => x.st === k)), mc = mk.includes(SH.ui.cat.me) ? SH.ui.cat.me : null;
    const me = ME ? shFold('me', '제조 여부 근거', `${ME.label}, 근거 ${ME.list.filter((x) => mk.includes(x.st)).length}건`, () => (mk.length > 1 ? `<div class="sh-fl"><button type="button" data-sh-cat="me|" aria-pressed="${!mc}">전체 ${ME.list.filter((x) => mk.includes(x.st)).length}</button>${mk.map((k) => `<button type="button" data-sh-cat="me|${k}" aria-pressed="${mc === k}">${LB[k][0]} ${ME.list.filter((x) => x.st === k).length}</button>`).join('')}</div>` : '')
      + shTb([['근거'], ['구분'], ['확인한 내용', 'w'], ['읽는 법', 'w']], (mc ? [mc] : mk).flatMap((k) => ME.list.filter((x) => x.st === k)).map((x) => ({ c: x.st === 'no' ? 'sh-hl' : '', r: [esc(x.k), x.st === 'run' ? shSt(LB.run[0]) : x.st === 'no' ? shSt(LB.no[0], 'wv') : shMu(LB[x.st][0]), esc(x.v), shMu(esc(x.why))] })))
      + (ME.na.length && !mc ? `<p class="sh-mu">자료가 없어 판단에서 뺀 것: ${esc(ME.na.map((x) => `${x.k}(${x.v})`).join(', '))}</p>` + ME.na.map((x) => shNtp(`${x.k}: ${x.why}`)).join('') : '')) : '';
    return { s: gap ? shMu(`빈칸 ${gap}개`) : shSt('확인'), h: shKv(rows) + me + shG2(pl, ct) + shBox(yr, nm) };
  },

  fin(R, C) {
    if (C.excl.has('finance')) return null;
    const F = C.finance, H = (R.finance_history || []).slice().sort((a, b) => a.year - b.year), fh = R.finance_health || {};
    const isX = (r, k) => (r.srcOf ? r.srcOf[k] === 'ext' : r.src === 'ext'), P = [];
    const ext = F.filter((f) => /년 외부사이트자료$/.test(f.key)).map((f) => ({ k: f.key.split(' — ')[0], y: 2000 + Number((f.key.match(/(\d{2})년 외부/) || [])[1]), v: Number(String(f.value || '').replace(/[^\d.-]/g, '')), n: f.note, f }));
    const cmp = ext.filter((x) => x.k === '매출액').map((x) => { const o = H.find((r) => r.year === x.y && r.revenue != null && !isX(r, 'revenue')); return o && o.revenue ? x.v / o.revenue : null; }).filter((v) => v != null && Math.abs(v - 1) > 0.1);
    if (cmp.length) { const a = Math.round(Math.min(...cmp) * 100), b = Math.round(Math.max(...cmp) * 100); P.push(['외부 표기와 공시가 다름', `외부 사이트 매출이 공시의 ${a === b ? a : `${a}~${b}`}%. 최근 결산서로 대조 필요`]); }
    if (fh.equity != null && fh.equity <= 0) P.push(['자본잠식', `${fh.year || ''}년 자본총계 ${shEok(fh.equity)}`]);
    else if (fh.debtRatio != null && fh.debtRatio >= 200) P.push(['부채비율 높음', `${fh.debtRatio}% (${fh.year || ''}년)`]);
    const jo = (a) => (Math.abs(a) >= 10000 ? `${(a / 10000).toFixed(1)}조` : shN(Math.round(a * 10) / 10));
    const eqOf = (r) => (r.assets != null && r.debt != null ? r.assets - r.debt : null);
    const G = [['매출액', '억', (r) => r.revenue, 'revenue', 'var(--sh-c1)', jo], ['영업이익', '억', (r) => r.operatingProfit, 'operatingProfit', 'var(--sh-c2)', jo], ['총자산', '억', (r) => r.assets, 'assets', 'var(--sh-c3)', jo], ['총부채', '억', (r) => r.debt, 'debt', 'var(--sh-c4)', jo],
      ['영업이익률', '%', (r) => (r.revenue && r.operatingProfit != null ? Math.round((r.operatingProfit / r.revenue) * 1000) / 10 : null), 'operatingProfit', 'var(--sh-c5)', (a) => a.toFixed(1)], ['부채비율', '%', (r) => (eqOf(r) > 0 ? Math.round((r.debt / eqOf(r)) * 100) : null), 'debt', 'var(--sh-c6)', shN]];
    const figs = G.map(([t, u, get, key, c, f]) => {
      const pts = H.map((r) => ({ y: r.year, v: get(r), x: isX(r, key) })), a = pts.findIndex((p) => p.v != null), b = pts.length - 1 - [...pts].reverse().findIndex((p) => p.v != null);
      if (a < 0) return '';
      const S = pts.slice(a, b + 1), of = S.filter((p) => p.v != null && !p.x), use = of.length ? of : S.filter((p) => p.v != null), L = use[use.length - 1], O = use[0], n = L.y - O.y;
      const d = !n ? '' : u === '%' ? `${L.v - O.v >= 0 ? '+' : ''}${Math.round((L.v - O.v) * 10) / 10}%p` : O.v > 0 ? `${L.v >= O.v ? '+' : ''}${Math.round((L.v / O.v - 1) * 100)}%` : '';
      return `<figure style="--k:${c}"><figcaption>${t} (${u})${t === '부채비율' ? ', 200%부터 주의' : ''}</figcaption><strong>${f(L.v)}${u === '%' ? '%' : Math.abs(L.v) >= 10000 ? '' : '억'}</strong>${shMu(`${L.y}${L.x ? ' 외부' : ''}${d ? `, ${n}년간 ${d}` : ''}`)}${S.length > 1 ? shLine(S.map((p) => p.v), S.map((p) => String(p.y).slice(2)), { c, f, l: t, ext: (i) => S[i].x }) : ''}</figure>`;
    }).filter(Boolean);
    const offY = H.filter((r) => r.src !== 'ext'), cell = (r, k) => (r[k] == null ? '' : shN(r[k]) + (isX(r, k) ? shTag('외부') : ''));
    const TR = [['매출액', (r) => cell(r, 'revenue')], ['영업이익', (r) => cell(r, 'operatingProfit')], ['당기순이익', (r) => cell(r, 'netIncome')], ['자본총계', (r) => (eqOf(r) == null ? '' : shN(eqOf(r)))], ['총자산', (r) => cell(r, 'assets')], ['총부채', (r) => cell(r, 'debt')], ['자본금', (r) => cell(r, 'capital')]].map(([k, g]) => [k, ...offY.map(g)]).filter((r) => r.slice(1).some(Boolean));
    const ys = [...new Set(ext.map((x) => x.y))].sort(), ks = [...new Set(ext.map((x) => x.k))];
    const EX = ks.map((k) => [esc(k), ...ys.map((y) => { const x = ext.find((e) => e.k === k && e.y === y); return x ? shN(x.v) : ''; })]);
    const known = /^(매출액|영업이익|당기순이익|총자산|총부채|자본금)$/, rest = F.filter((f) => !/년 외부사이트자료$/.test(f.key) && !(known.test(f.key) && H.length)).map(shField);
    if (!figs.length && !rest.length && !EX.length) return null;
    const lv = fh.level || '', ok = /양호|안정|우수/.test(lv);
    return { s: lv ? `${shSt(lv, ok ? '' : 'wv')}${fh.reasons && fh.reasons.length ? `<br>${shMu(esc(String(fh.reasons[0]).split(' · ').pop().slice(0, 12)))}` : ''}` : shMu('공시 없음'), h: shPts(P)
      + (figs.length ? `<div class="sh-fc">${figs.join('')}</div>` : '') + (H.some((r) => r.src === 'ext' || Object.values(r.srcOf || {}).includes('ext')) ? shNtp('점선과 빈 점은 채용 사이트에 적힌 값으로 공시가 아닙니다.') : '')
      + shKv(rest) + shG2(TR.length && offY.length ? shH3('공시', '억 원, 금융위') + shTb([['항목'], ...offY.map((r) => [String(r.year), 'n'])], TR, 'num') : '', EX.length ? shH3('외부 표기', '억 원, 공시 아님') + shTb([['항목'], ...ys.map((y) => [String(y), 'n'])], EX, 'num') + ext.filter((x) => /불일치|차이/.test(x.n || '')).slice(0, 6).map((x) => shNtp(`${x.y} ${x.k}: ${String(x.n).replace(/공시자료가 아니라[\s\S]*/, '')}`)).join('') : '')
      + (fh.reasons || []).map(shNtp).join('') };
  },

  hr(R, C) {
    const M = R.meta || {}, W = M.workforce, MP = M.manpower || {}, h = C.excl.has('hiring') ? null : R.hiring, P = [], K = [], S = [];
    const key = stripCorp(M.vendor_name || '').replace(/\s/g, ''), nm = (s) => stripCorp(String(s || '').replace(/[（）]/g, (c) => (c === '（' ? '(' : ')'))).replace(/\s/g, '').replace(key, '') || '본점';
    ((h && h.signals) || []).forEach((s) => P.push([s.title.replace(/ — .*$/, '').replace(/ · /g, ', '), esc(String(s.detail || '').split(/ — |\. |(?<=\)) · /)[0].replace(/^채용사이트 \d+곳 표기$/, '') || String(s.detail || '').replace(/^채용사이트 \d+곳 표기 — /, '').split(' · 차이')[0].replace(/ ↔ /g, ', ').replace(/ \/ /g, ', ')), `${s.detail} ${s.ask}`]));
    let box = '';
    if (W && W.sites && W.sites.length) {
      const c = (v) => (v == null ? '' : shN(v)), rg = (r) => (!r ? '' : r.one || r.lo === r.hi ? shN(r.lo) : `${shN(r.lo)}~${shN(r.hi)}`);
      box = shH3('사업장', `보험 사업장 ${W.sites.length}곳${[...new Set(W.sites.map((x) => x.est).filter(Boolean))].length === 1 ? `, 성립일 ${W.sites[0].est}` : ''}`)
        + shTb([['사업장'], ['주소'], ['업종'], ['고용', 'n'], ['산재', 'n'], ['연금', 'n'], ['추정 근무', 'n']], [...W.sites.map((x) => { const ind = [...new Set([x.gy && x.gy.ind, x.sj && x.sj.ind].filter(Boolean))]; return [`${esc(nm(x.name))}${x.atSite ? '' : ` ${shMu(esc((WF_ROLE[x.role] || ['', ''])[1]))}`}`, esc(shAddr(x.addr)), `<span title="${esc(ind.join(' / '))}">${esc((ind[0] || '').slice(0, 14))}</span>`, x.gy ? c(x.gy.cnt) : '', x.sj ? c(x.sj.cnt) : '', c(x.npsCnt), `<b>${x.npsCnt == null || x.npsUnsplit || x.npsCnt === x.cnt ? c(x.cnt) : `${c(Math.min(x.cnt, x.npsCnt))}~${c(Math.max(x.cnt, x.npsCnt))}`}</b>`]; }),
          { c: 'sum', r: ['합계', W.mfgSiteN ? `제조 <mark>${rg(W.mfgR)}명</mark>${W.total ? ` (${Math.round((W.mfg / W.total) * 100)}%)` : ''}` : '<mark>제조 사업장 미확인</mark>', '', c(W.gyTotal), c(W.sjTotal), c(MP.nps), rg(W.allR)] }])
        + shNtp(`추정 근무는 산재보험 상시근로자 기준입니다.${MP.nps != null && !W.npsSplit ? ' 국민연금은 본점 일괄 신고라 사업장별로 나눌 수 없습니다.' : ''}`);
      if (!W.mfgSiteN) P.push(['제조 사업장 미확인', '보험 업종에 화장품 제조 사업장이 없습니다. 위탁·소분만 하는지 확인 필요']);
    } else { const f = C.capacity.find((x) => /^(제조소 추정 근무 인원|재직자수)/.test(x.key)); if (f) K.push(shField(f)); }
    const tr = (MP.trend || []).filter((x) => x.cnt != null);
    if (tr.length > 1) { const a = tr[0], b = tr[tr.length - 1], d = b.cnt - a.cnt, ym = (s) => `${String(s).slice(0, 4)}.${String(s).slice(4, 6)}`; S.push(shH3('국민연금 가입자', `${ym(a.ym)}~${ym(b.ym)}, ${d ? `${shN(Math.abs(d))}명 ${d > 0 ? '증가' : '감소'}` : '변화 없음'}`) + shLine(tr.map((x) => x.cnt), tr.map((x) => `${Number(String(x.ym).slice(4, 6))}월`), { h: 124, w: 1000, c: 'var(--sh-brd)', l: '국민연금 가입자' })); }
    const lb = typeof bfLabor === 'function' ? bfLabor(R) : null;
    if (lb) K.push({ k: '인건비', v: `연 ${esc(shEok(Math.round(lb.year / 1e8)))} 이상${shTag('추정')}`, n: `국민연금 고지액(${lb.ym}, ${lb.n}명) ÷ 9% × 12로 낸 하한` });
    if (MP.fctEmpl != null) K.push({ k: '공장등록 인원', v: `${shN(MP.fctEmpl)}명 ${shMu(esc(MP.fctRegDe || ''))}` });
    let dept = '', posts = '';
    if (h) {
      (h.extProfile || []).forEach((x) => { const by = new Map(); (x.sources || []).forEach((s) => { const v = String(s.value).trim(); by.set(v, [...(by.get(v) || []), srcName(`https://${s.host}/`)]); }); K.push({ k: x.key, v: by.size > 1 ? [...by].map(([v, H]) => `${esc(v)} ${shMu(esc([...new Set(H)].join(', ')))}`).join(', ') : esc(x.value), n: (x.sources || []).map((s) => s.host).join(', ') }); });
      const T = h.terms, I = h.intensity, D = h.depts, ent = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a} ${b}`).join(', ');
      if (I) K.push({ k: '채용 강도', v: `연 ${I.perYear}건${I.ratio != null ? `, 재직자의 ${I.ratio}%` : ''}` });
      if (T) { if (ent(T.type)) K.push({ k: '근무형태', v: esc(ent(T.type)) }); if (ent(T.career)) K.push({ k: '경력 요구', v: esc(ent(T.career)) }); const pay = [...(T.pay || []).slice(0, 2).map((p) => `${p.unit} ${shN(p.v)}${p.unit === '시급' ? '원' : '만 원'}`), T.payTalk ? `내규 ${T.payTalk}건` : ''].filter(Boolean).join(', '); if (pay) K.push({ k: '급여 제시', v: esc(pay) }); }
      if (h.byYear && Object.keys(h.byYear).length) K.push({ k: '연도별 공고', v: Object.keys(h.byYear).sort().map((y) => `${y}년 ${h.byYear[y]}건`).join(', ') });
      if (D) {
        (D.repeats || []).slice(0, 3).forEach((r) => K.push({ k: '반복 채용', v: `${esc(r.dept)} ${esc(r.lvl)}, ${r.times}회, ${r.avgGap}개월 간격`, hl: r.avgGap <= 6, n: r.yms.join(' → ') }));
        if (D.sites && ent(D.sites)) K.push({ k: '수집 사이트', v: esc(ent(D.sites)), n: (h.affil || []).length ? `이름이 비슷한 ${h.affil.join(', ')} 공고는 제외` : '' });
        const miss = typeof HIRE_CORE !== 'undefined' && D.ownOpenings >= 4 ? HIRE_CORE.filter((x) => !(D.dept || []).some((d) => d.dept === x && d.own)) : [];
        if (miss.length) K.push({ k: '공고 없는 부서', v: esc(miss.join(', ')), n: '3년간 공고가 없습니다. 인원이 안정적이거나 겸직·외부 위탁일 수 있습니다' });
        if ((D.dept || []).length) dept = shH3('부서별 채용', '최근 3년') + shTb([['부서'], ['자사', 'n'], ['협력사', 'n'], ['최근'], ['간격'], ['고용형태'], ['상태']], [...D.dept].sort((a, b) => b.openNow - a.openNow || b.own - a.own).map((d) => ({ c: d.status.some(([s]) => s === 'now' || s === 'repeat') ? 'sh-hl' : '', r: [`<span title="${esc((d.sample || []).join(' / '))}">${esc(d.dept)}</span>`, d.own || '', d.ext || '', esc(d.lastYm || ''), d.med != null ? `${d.med}개월` : '', esc(ent(d.emp)), esc(d.status.filter(([s]) => s !== 'ext' || !d.own).map(([, t]) => t.replace(/^외부 인력 공고 \d+$/, '협력사만')).join(', '))] })));
      }
      if (h.byRole && ent(h.byRole)) K.push({ k: '모집 직종', v: esc(ent(h.byRole).replace('기타·불명', '기타')) });
      const L = (h.posts || []).map((p) => { const B = p.board || {}, d = (p.dates && p.dates[0]) || ''; return { d, c: (p.role || '').replace('기타·불명', '기타'), own: B.belong === 'partner' ? stripCorp(B.company || '협력사') : stripCorp(M.vendor_name || ''), t: String(p.title || '').replace(/^\[[^\]]*\]\s*/, '') || p.title, b: p.desc, u: p.link, h: B.site || srcName(p.link || '') }; }).sort((a, b) => String(b.d).localeCompare(String(a.d)));
      const pn = (h.posts || []).filter((p) => p.board && p.board.belong === 'partner').length;
      if (L.length) posts = shH3('채용공고', `${L.length}건${pn ? `, 협력사 공고 ${pn}건 포함` : ''}`) + shList('posts', L, 6, true);
      else if (h.reason) posts = `<p class="sh-mu">${esc(h.reason)}</p>`;
    }
    const kv = shKv(K);
    if (!P.length && !box && !kv && !S.length && !posts) return null;
    return { s: P.length ? shSt('확인 필요', 'wv') : shSt('이상 없음'), h: shPts(P) + shBox(box) + shBox(...S) + kv + shBox(dept) + shBox(posts) };
  },

  act(R, C) {
    if (C.excl.has('news')) return null;
    const ins = R.insights || {}, seen = new Set(), day = (s) => { if (!s) return ''; if (/^\d{4}-\d{2}/.test(s)) return String(s).slice(0, 10); const d = new Date(s); return isNaN(d) ? '' : new Date(d.getTime() + 9 * 36e5).toISOString().slice(0, 10); };
    const hire = new Set(((R.hiring || {}).posts || []).map((p) => p.link));
    const A = [...(ins.timeline || []).map((t) => ({ d: day(t.date), c: t.tag, t: t.title, b: t.desc, u: t.link, bad: t.tone === 'down' })),
      ...(R.news || []).map((x) => ({ d: day(x.pubDate || x.date), c: '보도', t: x.title, b: x.description || x.desc, u: x.originallink || x.link })),
      ...((R.meta || {}).cgmp_news || []).map((x) => ({ d: day(x.date), c: 'CGMP', t: x.title, b: x.site ? `대상: ${x.site}` : '', u: x.link })),
      ...(R.oem_trace || []).filter((x) => !hire.has(x.link)).map((x) => ({ d: day(x.date), c: x.tag === '언급' ? '웹문서' : x.tag, t: x.title, b: x.desc, u: x.link }))]
      .map((x) => ({ ...x, t: shPlain(x.t), b: shPlain(x.b), h: srcName(x.u || '') })).filter((x) => { const k = x.u && x.u !== '#' ? x.u : x.t; if (seen.has(k) || seen.has(x.t)) return false; seen.add(k); seen.add(x.t); return true; })
      .sort((a, b) => String(b.d || '0').localeCompare(String(a.d || '0')));
    const ex = ((R.rel_check || {}).excluded) || [];
    if (!A.length && !ex.length) return null;
    return { s: `${A.length}건`, h: (A.length ? shDigest(R, A) : '') + (A.length ? shBox(shH3('기사·자료 목록'), shChips('act', A), shList('act', A, 5)) : '<p class="sh-mu">이 업체 자료로 확인된 기사·웹문서가 없습니다.</p>')
      + shMore('exc', ex, 0, (a) => (a.length ? `<ul class="sh-mu sh-ul">${a.map((x) => `<li>${esc(x.date || '')} <a href="${esc(x.link || '#')}" target="_blank" rel="noopener" title="${esc(x.why || '')}">${esc(shPlain(x.title))}</a></li>`).join('')}</ul>` : ''), `관련 없어 제외한 자료 ${ex.length}건 보기`) };
  },

  // 홈페이지 — 위에는 어느 주소를 읽었는지, 아래에는 읽은 내용을 분류별로. 주소가 모호하면 후보를 고르거나 직접 넣는다
  hp(R, C) {
    if (!C.live.hp) return null;
    const hp = R._homepage, p = hp && hp.proposed, S = R._siteDeep, d = (S && S.data) || null, T = (d && d.tabs) || {}, ui = SH.ui, K = [];
    const arr = (a) => (Array.isArray(a) ? a : a ? [a] : []).map((x) => (typeof x === 'string' ? x : (x && (x.label || x.name)) || '')).filter(Boolean);
    const say = (t) => shPlain(t).replace(/^[\s·•*※✓▶■\-–]+/, ''), uq = (a) => [...new Set(a)], src = (u) => (/^https?:/.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">열기</a>` : '');
    const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;

    // ① 주소
    const cand = ((hp && hp.candidates) || []).filter((c) => c && c.url && hpMaybe(c, (R.meta || {}).vendor_name) && !(p && shHost(c.url) === shHost(p.url)));
    const firm = p && (p.bodyHits || []).some((k) => k !== '상호');
    const amb = p && !p.user && !firm && cand.some((c) => (c.bodyHits || []).length && c.score >= p.score - 1);
    const wait = hp === undefined, busy = S && S.loading;
    if (p) K.push({ k: '주소', v: `<b>${link(p.url, shHost(p.url) || p.host)}</b>`, n: p.user ? '직접 정한 주소입니다. 다음 조회에도 이 주소를 씁니다' : `${(p.matches || []).join(', ')} 일치, 신뢰점수 ${p.score}` });
    else if (!wait) K.push({ k: '주소', v: `<b>없음</b> ${shMu(cand.length ? '상호가 비슷한 곳만 있고 대표자, 주소, 사업자번호가 맞는 곳은 없습니다' : '이 업체의 것으로 확인되는 홈페이지를 찾지 못했습니다')}` });
    const ct = (p && p.contact) || {};
    if (ct.tel) K.push({ k: '대표전화', v: `<a href="tel:${esc(ct.tel.replace(/\D/g, ''))}">${esc(ct.tel)}</a>` });
    if (ct.email) K.push({ k: '대표메일', v: `<a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a>` });
    const hv = (S && S.harvest) || {};
    const scope = busy ? `${esc(shHost((p && p.url) || S.base || '') || '홈페이지')}를 읽는 중입니다` : S && S.ocrBusy ? `그림 속 글자를 읽는 중입니다. <span data-hp-ocr>${esc(S.ocrBusy)}</span>`
      : d ? [`${(S.pages || []).length}쪽`, (hv.pdfs || []).length ? `소개서 PDF ${hv.pdfs.length}건` : '', S.ocr ? `그림 ${S.ocr.tried}장` : ''].filter(Boolean).join(', ') + '을 읽었습니다' : S && S.err ? esc(S.err) : wait ? '홈페이지를 찾는 중입니다' : '';
    if (scope) K.push({ k: '확인 범위', v: shMu(scope) });
    if ((hv.pdfs || []).length) K.push({ k: '회사소개서', v: hv.pdfs.map((x) => link(x.u, String(x.name || 'PDF').slice(0, 30))).join(', ') });
    if ((hv.pdfMiss || []).length) K.push({ k: '못 읽은 PDF', v: hv.pdfMiss.map((x) => link(x.href, 'PDF 열기')).join(', ') + ` ${shMu('용량이 커서 내용은 읽지 못했습니다')}` });

    // ② 주소 고르기 — 확정하지 못했거나 비슷한 곳이 또 있으면 펼쳐 둔다
    const need = (!p && !wait && cand.length > 0) || amb, open = ui.more.hppick != null ? ui.more.hppick : need;
    let pick = '';
    if (open) {
      const L = p ? cand : cand.slice().sort((a, b) => (shHost(b.url) === shHost(S && S.base)) - (shHost(a.url) === shHost(S && S.base)));
      const why = amb ? '상호가 비슷한 곳이 또 있습니다. 위 주소가 아니면 골라 주세요' : p || wait ? '' : L.length ? '이 업체 것이라고 확정할 근거가 부족해 쓰지 않았습니다. 맞는 곳이 있으면 골라 주세요' : '주소를 알면 넣어 주세요';
      pick = `<div class="sh-hpp">${shH3('홈페이지 주소 고르기')}${why ? `<p class="sh-hl">${why}</p>` : ''}`
        + shMore('hpcand', L, 5, (a) => shTb(['후보 주소', ['맞은 근거', 'w'], ['', 'act']], a.map((c) => [link(c.url, shHost(c.url)), esc((c.matches || []).join(', ')), `<button type="button" class="nb-btn sm" data-sh-act="hppick" data-u="${esc(c.url)}">${!p && d && shHost(c.url) === shHost(S.base) ? '이 업체가 맞습니다' : '이 주소로 분석'}</button>`])), `다른 후보 ${L.length - 5}곳 더 보기`)
        + `<form class="sh-hpf" data-sh-hpf><label for="shHpUrl">주소 직접 입력</label><input id="shHpUrl" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="example.co.kr" value="${esc(ui.hpUrl || '')}"><button type="submit" class="nb-btn sm dark">이 주소로 분석</button></form></div>`;
    }
    const btn = [!need ? `<button type="button" class="sh-mr" data-sh-more="hppick" data-sh-flip="${open ? 0 : 1}" aria-expanded="${open}">${open ? '주소 고르기 닫기' : p ? '홈페이지 주소 바꾸기' : '홈페이지 주소 넣기'}</button>` : '',
      p && p.user ? '<button type="button" class="sh-mr" data-sh-act="hpauto">자동으로 찾은 결과로 되돌리기</button>' : '',
      S && !busy && !S.ocr && !S.ocrBusy && (S.ocrCands || []).length ? `<button type="button" class="sh-mr" data-sh-act="hpocr">그림 속 글자도 읽기(${Math.min(16, S.ocrCands.length)}장, 30초~1분)</button>` : ''].join('');

    // ③ 내용 — 분류마다 [이름, 건수, 표]. 근거 문구와 원문 쪽을 같은 줄에 둔다
    const G = [], none = [];
    const add = (k, n, h) => { if (n) G.push({ k, n, h }); else none.push(k); };
    if (d) {
      const LV = { own: '보유 표기', mention: '이름만 언급', weak: '근거 약함', conflict: '공식자료와 다름' }, ord = ['own', 'conflict', 'weak', 'mention'], lv = (c) => (LV[c.level] ? c.level : 'own');
      const TS = d.termSrc || {}, SN = { html: '본문', pdf: 'PDF', img: '그림' }, img = /\s*\(이미지\)$/;
      const from = (t) => TS[String(t).replace(img, '').toLowerCase().replace(/\s/g, '')] || [];
      const terms = (g) => (g.terms || []).map((t) => { const a = from(t), n = esc(String(t).replace(img, '')); return a[0] && /^https?:/.test(a[0].u) ? link(a[0].u, String(t).replace(img, '')) : n; }).join(', ');
      const where = (g) => uq((g.terms || []).flatMap((t) => (from(t).length ? from(t).map((x) => SN[x.kind] || x.kind) : [img.test(t) ? '그림' : '본문']))).join(', ');
      const isPat = (t) => /특허|상표|디자인등록|실용신안/.test(t), cert = (T.cert || []).slice().sort((a, b) => ord.indexOf(lv(a)) - ord.indexOf(lv(b))), docs = d.certDocs || [];
      const cRow = (c) => ({ c: lv(c) === 'conflict' ? 'sh-hl' : '', r: [esc(c.label), lv(c) === 'own' ? shSt(LV.own) : shMu(LV[lv(c)]), (c.evidence && !c.label.includes(say(c.evidence)) ? esc(say(c.evidence)) : '') + shNt(c.why), src(c.page)] });
      const dRow = (o) => [esc(o.n), shSt('인증서 그림'), [o.no ? `제${esc(o.no)}호` : '', certUntil(o)].filter(Boolean).join(', '), src(o.u)];
      const CC = ['인증', '표기', ['근거', 'w'], '원문'], ce = cert.filter((c) => !isPat(c.label)), dc = docs.filter((o) => !isPat(o.n)), ct2 = T.certTerms || [];
      const cr = [...dc.map(dRow), ...ce.map(cRow)];
      add('인증·규제', cr.length + ct2.length, ((R._siteDeep.conflicts || []).map((c) => `<p class="sh-hl">${esc(c.label)}: ${esc(c.detail)}</p>`).join('')) + shMore('hpcert', cr, 6, (a) => shTb(CC, a), `인증 ${cr.length - 6}건 더 보기`) + shKv(ct2.map((g) => ({ k: g.grp, v: terms(g) })), 1));

      const CF = { high: '본문과 그림', mid: '본문', low: '그림 이름' }, eg = {};
      (T.equip || []).forEach((e) => { (eg[e.grp] = eg[e.grp] || []).push(e); });
      const er = [...(T.equipTerms || []).map((g) => [esc(g.grp), terms(g), shMu(where(g)), '']),
        ...Object.values(eg).flat().map((e) => [esc(e.grp), `${esc(e.label)} ${shMu('(추정)')}`, shMu(CF[e.confidence] || ''), (e.evidence || []).map((x) => esc(say(String(x).replace(/^본문:\s*/, '').replace(/^이미지:/, '그림:')))).join('<br>')])];
      const ev = ((d.equipment_inferred || {}).vendors || []).map((v) => v.name);
      add('생산설비', er.length + (d.equipment || []).length, shMore('hpeq', er, 6, (a) => shTb(['구분', ['설비', 'w'], '확인한 곳', ['근거', 'w']], a), `설비 ${er.length - 6}건 더 보기`) + shKv([{ k: '설비 제조사', v: esc(ev.join(', ')) }, { k: '설비 문구', v: arr(d.equipment).map((x) => esc(say(x))).join('<br>') }], 1));

      const cp = T.capa || [], area = arr(d.notable).filter((x) => /대지면적.*연면적/.test(x)), nt = (x) => esc(say(x).replace(/m\s?2/g, '㎡').replace(/\s*:\s*/g, ' ').replace(/ ㎡/g, '㎡'));
      const site = uq(arr(d.production_sites).map(say).filter((x) => !/\d{4}-\d{2}-\d{2}|표창|수상|선정/.test(x))).filter((x, i, a) => !a.some((y, j) => j !== i && y.includes(x)));
      add('생산능력·사업장', cp.length + area.length + site.length, shMore('hpcapa', cp, 6, (a) => shTb(['구분', '수치', ['근거', 'w'], '원문'], a.map((c) => [esc(c.kind), `<b>${esc(String(c.value).replace(/\s+/g, ' '))}</b>`, esc(say(c.context)), src(c.page)])), `수치 ${cp.length - 6}건 더 보기`)
        + shKv([{ k: '부지·연면적', v: area.map(nt).join('<br>') }, { k: '생산 사업장', v: site.map(esc).join('<br>') }, { k: '적힌 주소', v: site.length || area.length ? esc(d.hq_address || '') : '' }], 1));

      const pi = arr(d.production_items), pc = arr(d.product_categories), bt = uq([...arr(d.business_type), ...((p && p.extract && p.extract.oemOdm) || [])]);
      add('제품·사업 형태', pc.length + bt.length + pi.length, shKv([{ k: '제품군', v: esc(pc.join(', ')) }, { k: '사업 형태', v: esc(bt.join(', ')) }, { k: '대표 제품 문구', v: pi.map((x) => esc(say(x))).join('<br>') }], 1));

      const pr = [...docs.filter((o) => isPat(o.n)).map(dRow), ...cert.filter((c) => isPat(c.label)).map(cRow)], rd = arr(d.rnd_centers);
      add('연구·특허', pr.length + rd.length, shMore('hppat', pr, 5, (a) => shTb(['항목', '표기', ['근거', 'w'], '원문'], a), `${pr.length - 5}건 더 보기`) + shKv([{ k: '연구소', v: rd.length ? esc(rd.map((x) => (/언급/.test(x) ? '기업부설연구소 또는 R&D 조직을 적어 두었습니다' : x)).join(', ')) : '' }], 1));

      const cv = cp.map((c) => String(c.value).replace(/\s/g, '')), ex = arr(d.export_markets), et = uq(arr(d.notable).map(say)).filter((x) => !/대지면적|연면적|건축면적/.test(x) && !cv.some((v) => v && x.replace(/\s/g, '').includes(v)));
      add('수출·거래', ex.length + et.length, shKv([{ k: '수출국', v: esc(ex.join(', ')) }, { k: '거래·실적 문구', v: et.map(esc).join('<br>') }], 1));
    }
    const on = G.some((g) => g.k === ui.cat.hp) ? ui.cat.hp : null, tab = (k, t, b) => `<button type="button" data-sh-cat="hp|${esc(k)}" aria-pressed="${b}">${esc(t)}</button>`;
    const body = d ? `<div class="sh-hpc">${G.length > 1 ? `<div class="sh-fl">${tab('', '전체', !on)}${G.map((g) => tab(g.k, `${g.k} ${g.n}`, on === g.k)).join('')}</div>` : ''}`
      + G.filter((g) => !on || g.k === on).map((g) => `<section>${shH3(g.k, `${g.n}건`)}${g.h}</section>`).join('')
      + (none.length && !on && !S.ocrBusy ? `<p class="sh-mu">홈페이지에서 찾지 못한 분류: ${none.join(', ')}. 방문 때 물어볼 항목입니다.</p>` : '')
      + (!on && arr((d.keywords || []).map((k) => k.word || k)).length ? shKv([{ k: '자주 나온 낱말', v: shMu(esc((d.keywords || []).map((k) => k.word || k).slice(0, 15).join(', '))) }], 1) : '')
      + (S.ocr && (S.ocr.imgs || []).some((x) => x.text) && !on ? shMore('hpraw', S.ocr.imgs.filter((x) => x.text), 0, (a) => (a.length ? shTb(['그림', ['읽은 글자', 'w']], a.map((x) => [link(x.url, String(x.file || '그림').slice(0, 28)), esc(shPlain(x.text).slice(0, 400))])) : ''), `그림에서 읽은 글자 ${S.ocr.read}장 보기`) : '')
      + shNtp('홈페이지에 적힌 내용이라 인증서 원본, 유효기간, 적용 범위는 방문 때 확인하세요. 그림에서 읽은 글자와 번호는 틀릴 수 있습니다.') + '</div>' : '';
    const st = p && p.user ? '직접 정한 주소' : amb ? shSt('비슷한 곳 있음', 'wv') : p ? `근거 ${(p.matches || []).length}종 일치` : wait ? '찾는 중' : cand.length ? shSt('주소 선택 필요', 'wv') : shSt('확인된 곳 없음', 'wv');
    return { s: st, h: shKv(K) + pick + btn + body + '<div data-sh-live="hp" hidden></div>' };
  },

  xc(R) {
    // 재무는 현장에서 말로 대조할 값이 아니다 — 재무 칸에서만 본다
    const fin = new Set((R.finance || []).map((f) => f.key)), X = (R.crosscheck || []).filter((x) => x && x.expected != null && x.expected !== '' && !fin.has(x.key) && !/매출|자본|자산|부채|영업이익|순이익|외부사이트자료/.test(x.key));
    if (!X.length) return null;
    const G = new Map(), vid = (R.meta || {}).vendor_id || null, mm = getMemos(vid);
    X.forEach((x) => { const m = String(x.key).match(/^(.*?) — (\d{2})년 외부사이트자료$/), k = m ? m[1] : x.key; if (!G.has(`${k}|${!!m}`)) G.set(`${k}|${!!m}`, { k, L: [] }); G.get(`${k}|${!!m}`).L.push({ y: m ? 2000 + Number(m[2]) : null, v: String(x.expected), s: x.src_type || '' }); });
    const rows = [...G].map(([id, g]) => { const L = g.L.slice().sort((a, b) => (a.y || 0) - (b.y || 0)), y = L[0].y; const k = `${SH_LAB[g.k] || g.k}${y ? ` ${y}${L.length > 1 ? `~${L[L.length - 1].y}` : ''}` : ''}`; const v = y ? `${L.map((x) => { const a = x.v.replace(/억 원$/, ''); return /^-?\d{4,}(\.\d+)?$/.test(a) ? shN(a) : a; }).join(' / ')}억` : L[0].v.replace(/^(\d{5,})억/, (m, a) => `${shN(a)}억`); const key = `xc:${id}`;
      return [esc(k), esc(v), esc(y ? '외부 사이트' : L[0].s.replace(/\s*\([^)]*\)/g, '').slice(0, 18)), `<input type="text" data-sh-memo="${esc(key)}" value="${esc(mm[key] || '')}" aria-label="${esc(k)} 현장에서 들은 값" maxlength="300">`]; });
    return { s: `${X.length}개 값`, h: shTb([['항목'], ['확보한 값', 'w'], ['출처'], ['현장에서 들은 값']], rows) + (X.some((x) => x.key === '보고품목 상 반복 브랜드') ? '<p class="sh-mu sh-scn">납품 추정 브랜드는 식약처에 보고한 기능성 제품 이름 앞머리에 같은 표기가 2건 이상 나온 것입니다. 실제 거래처인지 방문 때 물어보세요.</p>' : '') };
  },

  src(R, C) {
    const M = R.meta || {}, S = M.src_status || [], bad = S.filter((x) => !x.ok), f = [...C.basic, ...C.capacity, ...C.finance], g = (k) => f.filter((x) => !shGap(x) && x.grade === k).length, gap = f.filter(shGap).length;
    const at = M.query_at ? new Date(M.query_at) : null, L = M.live ? evidenceLinks(R) : [];
    return { s: S.length ? `${S.length}종${bad.length ? ` 중 ${bad.length}종 실패` : ' 확보'}` : '', h: shPts(bad.map((x) => [x.name, esc(String(x.detail || '조회 실패').split(' · 실시간')[0].slice(0, 80)), x.detail]))
      + `<p>수집 항목 ${f.length}개: 공식 ${g('A')}, 간접 ${g('B')}, 추정 ${g('C')}${g('D') ? `, 미확인 ${g('D')}` : ''}, 빈칸 ${gap} ${shMu(`${at && !isNaN(at) ? `조회 ${at.toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}${M.version ? `, 스냅샷 v${M.version}` : ''}`)}</p>`
      + `<div class="sh-fx">${S.length ? `<button type="button" class="sh-mr" data-sh-more="src" aria-expanded="${!!SH.ui.more.src}">${SH.ui.more.src ? '자료 목록 접기' : `조회한 자료 ${S.length}종 보기 · 제외하기`}</button>` : ''}${L.length ? `<button type="button" class="sh-mr" data-sh-more="lnk" aria-expanded="${!!SH.ui.more.lnk}">${SH.ui.more.lnk ? '근거 링크 접기' : `근거 링크 ${L.length}건 보기`}</button>` : ''}<button type="button" class="sh-mr" data-sh-act="csv">엑셀로 받기</button></div>`
      + `<div data-sh-live="src"${SH.ui.more.src ? '' : ' hidden'}></div>`
      + (SH.ui.more.lnk ? `<ul class="sh-ul">${L.map((l) => `<li>${shMu(esc(l.kind))} <a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(shPlain(l.title || l.url))}</a> ${shMu(esc(shHost(l.url)))}</li>`).join('')}</ul>` : '')
      + shNtp('출처: 공공데이터포털(data.go.kr) 식약처·금융위·국민연금·국세청·산업단지공단 API, 의약품안전나라, 국토부 건축물대장, 네이버·카카오 검색. 괄호의 「추정」은 계산하거나 어림한 값, 「웹」·「외부」는 공식 자료가 아닌 사이트 값입니다.') };
  },
};
const SH_ORDER = [['top', '종합'], ['check', '방문 확인'], ['lic', '등록·인허가'], ['prod', '생산·품질'], ['fin', '재무'], ['hr', '인력·채용'], ['act', '활동·기사'], ['hp', '홈페이지'], ['xc', '현장 대조'], ['src', '자료 출처']];

function shSites(R) {
  const M = R.meta || {};
  if ((M.mfds_sites || []).length) return M.mfds_sites.filter((x) => x && x.addr);
  const f = (R.basic || []).find((x) => x.key === '공장/제조소 소재지' && x.value);
  return f && typeof siteLines === 'function' ? siteLines(f.value).filter(Boolean).map((addr) => ({ addr })) : [];
}
// 기사·공고 목록 — 제목을 누르면 요약이 열리고 닫힌다. 요약을 누르면 원문으로 간다
function shItem(id, x, co) {
  const k = `${id}|${x.u || x.t}`, o = SH.ui.open[k], ok = x.u && /^https?:/.test(x.u);
  return `<li class="${o ? 'o' : ''}${x.bad ? ' sh-hl' : ''}"><span>${esc(x.d || '')}</span><span>${esc(x.c || '')}</span>${co ? `<span title="${esc(x.own)}">${esc(x.own)}</span>` : ''}<div><button type="button" data-sh-open="${esc(k)}" aria-expanded="${!!o}">${esc(shPlain(x.t))}</button></div><span>${esc(x.h || '')}</span>`
    + (o ? (ok ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.b || x.t)} <b>원문 열기</b></a>` : `<p>${esc(x.b || x.t)}</p>`) : '') + '</li>';
}
const shList = (id, A, k, co) => { const c = SH.ui.cat[id], R = c && A.some((x) => x.c === c) ? A.filter((x) => x.c === c) : A; return shMore(id, R, k, (a) => `<ul class="sh-nw${co ? ' co' : ''}">${a.map((x) => shItem(id, x, co)).join('')}</ul>`); };
const shChips = (id, A) => { const n = {}; A.forEach((x) => { n[x.c] = (n[x.c] || 0) + 1; }); const on = SH.ui.cat[id]; return Object.keys(n).length < 2 ? '' : `<div class="sh-fl"><button type="button" data-sh-cat="${id}|" aria-pressed="${!n[on]}">전체 ${A.length}</button>${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<button type="button" data-sh-cat="${esc(`${id}|${k}`)}" aria-pressed="${on === k}">${esc(k)} ${v}</button>`).join('')}</div>`; };

// ── 기사로 본 사업 방향·업적 ──
// 제목과 요약문에서 이 업체 이름이 들어 있는 문장만 읽는다. 다른 회사 기사에 이름만 스친 것과 주가 기사는 빼고, 같은 내용의 기사는 하나로 묶는다.
const DG_WARN = ['주의할 소식', /리콜|판매\s*중지|영업\s*정지|행정\s*처분|과징금|제재|적발|소송|피소|고발|영업\s*손실|적자|자본\s*잠식|부도|회생\s*절차|파산|구조조정|제품\s*회수|회수\s*(조치|명령|대상)/];
const DG_WIN = [['신용등급', /신용\s*등급|신용도|등급\s*전망/], ['실적', /최대\s*실적|호실적|실적\s*(개선|호조|성장)|(매출|영업이익|이익|순이익)[^.]{0,24}(증가|성장|늘|돌파|넘어|경신|최대|개선)|흑자\s*전환|성장세/],
  ['수상·평가', /수상|혁신상|금상|은상|우수상|대상을|어워드|상을 받|우수\s*기업|선정(?!\S*기준)|최고\s*등급|플래티넘|골드\s*메달/], ['인증·특허', /(CGMP|ISO\s?\d+|할랄|비건|GMP|FDA|OTC)[^.]{0,20}(획득|취득|인증|승인|적합|통과)|인증[을를]?\s*(획득|취득)|재인증|특허[^.]{0,10}(등록|출원|취득)/i], ['최초 기록', /(업계|국내|세계|ODM)\s*최초/]];
const DG_WAY = [['인수·투자', /인수(?!위)|합병|투자\s*(유치|계획|한다|했|를)|지분\s*(인수|취득)|유상증자|합작/], ['친환경·ESG', /ESG|지속\s*가능|온실가스|태양광|탄소|재생\s*펄프|친환경/],
  ['생산 확대', /증설|신공장|제\s?\d\s?공장|준공|착공|생산\s*(능력|라인|기지|시설)[^.]{0,12}(확대|확충|신설|증대|구축|늘)|공장\s*(신설|확장|이전|완공)/], ['제휴·공급', /업무\s*협약|MOU|협력\s*(체결|관계|강화|키로)|제휴|수주|공급\s*계약|납품/i],
  ['해외·수출', /수출|해외|글로벌\s*(진출|시장|확대|물량|공략|사업|확장)|현지\s*법인|미국|북미|중국|일본|유럽|동남아|중동/], ['신제품·연구개발', /공동\s*개발|개발|신제품|출시|연구|임상|신기술/]];
const DG_SKIP = /주가|종목|애프터마켓|순매[도수]|장\s*마감|거래일|[\d,]+원으로|강세|약세|급등|급락|목표가|시가총액|증권(?!신고)|증시|투자\s*(매력|의견|심리)|수혜주|공식몰|쇼핑몰|스마트스토어|쿠팡|최저가|무료배송/;
// 업종 이름 속 낱말(제조업자개발생산, 글로벌 ODM 기업)은 소식이 아니다 — 견주기 전에 지운다
const dgCore = (t) => t.replace(/(제조업?자?|생산자)\s*개발\s*생산|연구\s*[·,]?\s*개발\s*생산/g, '').replace(/글로벌\s*(\d위\s*)?(화장품\s*)?(ODM|OEM|기업|제조)/g, '');
function newsDigest(R, A) {
  const nm = stripCorp((R.meta || {}).vendor_name || '').replace(/\s/g, ''); if (nm.length < 2) return null;
  // 이름만 늘어놓은 문장(연재 목차, '한국콜마·에코프로…'처럼 이름 뒤가 잘린 문장)은 이 업체 이야기가 아니다
  const has = (t) => { const c = t.replace(/\s/g, ''), i = c.lastIndexOf(nm); return i >= 0 && !/[①-⑳]/.test(c) && !/^그결과/.test(c) && !(/…$/.test(c) && c.length - i - nm.length < 9); };
  const clean = (t) => String(t || '').replace(/^[\s/·|…\-]+/, '').replace(/^(사진(은|\s*제공\s*=?)\s*[^.]*?[.]?\s{1,})+/, '').replace(/\s*\.{2,}\s*$/, '…').replace(/\s+/g, ' ').trim();
  const E = [], n = { stock: 0, page: 0, by: 0 };
  A.forEach((x) => {
    if (/^(채용|기업보고서|웹문서)$/.test(x.c) && !x.d && !/인수|수상|증설|수출|인증|개발|투자/.test(x.t)) { n.page++; return; }
    // 날짜 없는 웹문서는 판매글·백과가 많아 제목만 본다
    const S = [x.t, ...String((x.d && x.b) || '').split(/(?<=[다요음임]\.)\s+|(?<=[!?])\s+|\s\/\s/)].map(clean).filter((t) => t.length > 9 && has(t));
    if (!S.length) { n.by++; return; }
    const L = S.filter((t) => !DG_SKIP.test(t)); if (!L.length) { n.stock++; return; }
    const hit = (g, T) => { for (const [k, re] of T) { const t = L.slice().reverse().find((v) => re.test(dgCore(v))); if (t) { E.push({ g, k, t, x }); return true; } } return false; };
    if (hit('주의', [DG_WARN])) return;
    const a = hit('업적', DG_WIN), b = hit('방향', DG_WAY); if (!a && !b) n.by++;
  });
  // 같은 내용 묶기 — 두 글자 조각이 절반쯤 겹치면 같은 소식으로 본다
  const bg = (t) => { const c = t.replace(/[^가-힣A-Za-z0-9]/g, '').replace(nm, ''), o = new Set(); for (let i = 0; i < c.length - 1; i++) o.add(c.slice(i, i + 2)); return o; };
  const near = (a, b) => { let c = 0; a.forEach((v) => { if (b.has(v)) c++; }); return c / Math.max(1, Math.min(a.size, b.size)); };
  const G = [];
  E.forEach((e) => { const s = bg(e.t), f = G.find((q) => q.g === e.g && q.k === e.k && near(q.s, s) >= 0.5); if (f) { f.L.push(e.x); if (e.t.length > f.t.length && !/…$/.test(e.t)) { f.t = e.t; f.x = e.x; } } else G.push({ ...e, s, L: [e.x] }); });
  const last = (q) => q.L.map((x) => x.d || '').sort().pop() || '';
  const pick = (g) => { const c = {}; return G.filter((q) => q.g === g).sort((a, b) => last(b).localeCompare(last(a))).filter((q) => (c[q.k] = (c[q.k] || 0) + 1) <= 2).slice(0, 6); };
  const out = { way: pick('방향'), win: pick('업적'), bad: pick('주의'), n };
  out.used = new Set([...out.way, ...out.win, ...out.bad].flatMap((q) => q.L)).size;
  return out;
}
function shDigest(R, A) {
  const D = newsDigest(R, A); if (!D) return '';
  const ks = (L) => [...new Set(L.map((q) => q.k))], all = [...D.way.filter((q) => !D.win.some((w) => w.t === q.t)).map((q) => ['사업 방향', q]), ...D.win.map((q) => ['업적', { ...q, k: [q.k, ...D.way.filter((w) => w.t === q.t).map((w) => w.k)].join(', ') }]), ...D.bad.map((q) => ['주의', q])];
  const rest = [D.n.stock ? `주가·판매 글 ${D.n.stock}건` : '', D.n.page ? `기업정보·채용 문서 ${D.n.page}건` : '', D.n.by ? `이름만 언급된 자료 ${D.n.by}건` : ''].filter(Boolean).join(', ');
  if (!all.length) return `<div>${shH3('기사 요약')}<p>사업 방향이나 업적을 알 수 있는 기사가 없습니다.${rest ? ` ${shMu(`확인된 자료는 ${rest}입니다.`)}` : ''}</p></div>`;
  const say = [D.way.length ? `사업 방향은 ${ks(D.way).slice(0, 3).join(', ')} 소식이 확인됩니다.` : '', D.win.length ? `업적으로는 ${ks(D.win).slice(0, 3).join(', ')} 소식이 있습니다.` : '', D.bad.length ? `주의할 소식이 ${D.bad.length}건 있습니다.` : ''].filter(Boolean).join(' ');
  return `<div>${shH3('기사 요약', `${A.length}건 중 ${D.used}건에서 확인`)}<p><b>${esc(say)}</b></p>`
    + shTb([['구분'], ['주제'], ['기사에서 확인한 내용', 'w'], ['최근 날짜'], ['기사', 'n']], all.map(([g, q]) => ({ c: g === '주의' ? 'sh-hl' : '', r: [g, `<b>${esc(q.k)}</b>`, /^https?:/.test(q.x.u || '') ? `<a href="${esc(q.x.u)}" target="_blank" rel="noopener">${esc(q.t)}</a>` : esc(q.t), esc(q.L.map((x) => x.d || '').sort().pop() || '날짜 없음'), `${q.L.length}건`] })))
    + `<p class="sh-mu sh-scn">기사 제목과 요약문에서 이 업체를 직접 말한 문장을 뽑아 묶었습니다. 기사 본문은 원문에서 확인하세요.${rest ? ` 요약에서 뺀 것: ${rest}.` : ''}</p></div>`;
}

// 규모 비교 — 이 업체와 업계 중앙값을 막대 하나에 겹쳐 색으로 가른다. 시·도 안 순위는 범례 옆에 적는다.
// 국민연금 집계에 이 업체가 없으면 제조 인원으로 견준다. 늦은 자료로 줄을 다시 그려도 움직임은 이어진다(지난 시간만큼 당겨 시작)
function shScale(R) {
  const I = industryRef(R); if (!I) return '';
  const f = (R.capacity || []).find((x) => x.key === '제조소 추정 근무 인원'), m = String((f && f.value) || '').match(/^\s*([\d,]+)(?:\s*~\s*([\d,]+))?/);
  const W = (R.meta || {}).workforce || {}, own = I.mine || (W.npsBasis === 'confirmed' ? W.nps : 0), nps = own > 0, me = nps ? own : m ? Number((m[2] || m[1]).replace(/,/g, '')) : null, max = Math.max(me || 0, I.med);
  if (!SH.barT) SH.barT = Date.now();
  const gone = Math.min(5000, Date.now() - SH.barT), pc = (v) => `${((v / max) * 100).toFixed(1)}%`;
  const x = me ? me / I.med : 0, say = !me ? '' : x >= 1.95 ? `중앙값의 ${x >= 10 ? shN(Math.round(x)) : Math.round(x * 10) / 10}배` : x > 1.05 ? `중앙값보다 ${Math.round((x - 1) * 100)}% 많음` : x < 0.95 ? `중앙값보다 ${Math.round((1 - x) * 100)}% 적음` : '중앙값과 비슷함';
  // 막대 하나에 두 값을 겹친다 — 큰 값을 뒤에, 작은 값을 앞에 놓고 색으로만 가른다
  const B = [...(me ? [['me', me]] : []), ['md', I.med]].sort((a, b) => b[1] - a[1]);
  return `<div>${shH3('인원 규모', say)}<div class="sh-sc" role="img" aria-label="${me ? `이 업체 ${shN(me)}명, ` : ''}업계 중앙값 ${shN(I.med)}명">${B.map(([c, v], n) => `<s class="${c}" style="width:${pc(v)};--d:${n * 140 - gone}ms"></s>`).join('')}</div>`
    + `<p class="sh-lg">${me ? `<span class="me">이 업체 <b>${shN(me)}명</b></span>` : ''}<span class="md">업계 중앙값 <b>${shN(I.med)}명</b></span>${I.rank ? `<span>${esc(I.rank.sido)} ${shN(I.rank.n)}곳 중 <b>상위 ${I.rank.top}%</b></span>` : ''}</p>`
    + `<p class="sh-mu sh-scn">중앙값은 평균이 아니라, 화장품 제조업 허가 업체 가운데 국민연금 인원이 공개된 ${shN(I.n)}곳을 인원순으로 세웠을 때 한가운데 업체의 인원입니다(${esc(String(I.ym || '').replace('-', '.'))}).${nps || !me ? '' : ' 이 업체는 제조 인원으로 견줬습니다.'}${nps && m && me > Number((m[2] || m[1]).replace(/,/g, '')) * 1.1 ? ' 이 업체 인원에는 본사 등 제조 외 인원이 들어 있습니다.' : ''}</p></div>`;
}

// ── 그리기 ──
function shPaintRow(id) {
  const sec = SH.root.querySelector(`[data-sh-row="${id}"]`); if (!sec) return;
  let o = null;
  try { o = SH_ROWS[id](SH.R, SH.C); } catch (e) { console.error('[배치]', id, e); o = { s: '', h: '<p class="sh-mu">이 칸을 그리지 못했습니다. 주소 뒤에 ?layout=old 를 붙이면 예전 화면으로 볼 수 있습니다.</p>' }; }
  sec.hidden = !o;
  if (!o) return;
  sec.querySelector('.sh-s').innerHTML = o.s || '';
  const c2 = sec.querySelector('.sh-c2');
  // 확인 목록은 입력 중일 수 있어 그대로 두고 옆 칸만 고친다
  if (id === 'check' && c2.querySelector('#visitChecklist')) return;
  const was = document.activeElement, typing = was && was.id === 'shHpUrl' && c2.contains(was) ? [was.selectionStart, was.selectionEnd] : null;   // 주소를 적는 중에 다시 그려도 이어서 적게
  c2.innerHTML = o.h;
  if (typing) { const n = c2.querySelector('#shHpUrl'); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(...typing); } }
  c2.querySelectorAll('[data-sh-live]').forEach((slot) => { const n = SH.C.live[slot.dataset.shLive]; (Array.isArray(n) ? n : [n]).filter(Boolean).forEach((x) => slot.appendChild(x)); });
}
let _shRaf = 0;
// 늦게 온 자료(홈페이지·심층분석·확인 체크)로 값이 바뀐 줄만 다시 그린다
function sheetSync(report, ids) {
  if (!SH || SH.R !== report || !SH.root.isConnected) return;
  SH.want = new Set([...(SH.want || []), ...(ids || ['top', 'check', 'lic', 'prod', 'hp', 'src'])]);
  if (_shRaf) return;
  _shRaf = requestAnimationFrame(() => { _shRaf = 0; const w = SH.want; SH.want = null; if (SH.root.isConnected) w.forEach(shPaintRow); });
}

function sheetLayout(root, report, actions) {
  if (!sheetOn()) return;
  const M = report.meta || {}, q = (s) => root.querySelector(`:scope > ${s}`), vd = q('.verdict');
  if (!vd || !vd._chips) return;
  const excl = getExcluded(), inc = (f) => { const k = srcKeyOf(f.source); return !k || !excl.has(k); };
  const more = q('details.rsec[data-fold="more"]'), all = [...(report.basic || []), ...(report.capacity || []), ...(report.finance || [])];
  const C = { excl, basic: (report.basic || []).filter(inc), capacity: (report.capacity || []).filter(inc), finance: (report.finance || []).filter(inc), verdict: VERDICT[qualityGrade(report).grade] || VERDICT.D, chips: vd._chips, oks: vd._oks || [],
    val: (k) => { const x = all.find((f) => f.key === k); return x && x.value; },
    live: { check: root.querySelector('#visitChecklist'), hp: more && more.querySelector('.hpbox') ? [more.querySelector('.hpbox'), more.querySelector('.sdbox')] : null, src: q('.srcstat') } };
  if (C.live.src) C.live.src.open = true;
  const box = el('div', 'sh');
  box.innerHTML = SH_ORDER.map(([id, t]) => `<section class="sh-row" data-sh-row="${id}" hidden><div class="sh-c1"><div><h2>${t}</h2><p class="sh-s"></p></div></div><div class="sh-c2"></div></section>`).join('');
  SH = { R: report, C, root: box, ui: shUiOf(M.vendor_id || M.vendor_name || 'x') };
  // 머리 — 업체명 · 업종·지역·연락처 · 저장
  const band = el('header', 'sh-top'), sub = vd.querySelector('.vd-sub'), ct = vd.querySelector('.vd-contact');
  band.innerHTML = `<div class="sh-ttl"><h1>${esc(M.vendor_name || '')}</h1><p><span>${esc(sub ? sub.textContent.replace(/ · /g, ', ') : '')}</span></p></div><div class="sh-act"></div>`;
  if (ct) band.querySelector('p').appendChild(ct);
  vd.querySelectorAll('.sv-btn, .sv-more').forEach((b) => band.querySelector('.sh-act').appendChild(b));
  // 예전 배치 조각은 걷고, 살아 있는 칸(확인 목록·홈페이지·자료 상태)은 새 줄로 옮긴다
  SH_ORDER.forEach(([id]) => shPaintRow(id));
  ['.verdict', '.pdiff', '.evc', '.metaline', '.rfold-bar', '.srcstat', '.srcfoot'].forEach((s) => { const x = q(s); if (x) x.remove(); });
  root.querySelectorAll(':scope > details.rsec').forEach((x) => x.remove());
  root.insertBefore(band, actions);
  root.appendChild(box);
  box.addEventListener('click', shClick);
  box.addEventListener('input', (e) => { if (e.target.id === 'shHpUrl') { SH.ui.hpUrl = e.target.value; e.target.setCustomValidity(''); } });
  box.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-sh-hpf]')) return;
    e.preventDefault(); const n = e.target.querySelector('input'), u = hpUrlOf(n.value);
    if (u) shHpSet(u); else { n.setCustomValidity('주소 형식을 확인하세요. 예: example.co.kr'); n.reportValidity(); }
  });
  box.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.shMemo; if (k) setMemo(M.vendor_id || null, k, e.target.value); });
  return band;
}
// 탭을 붙인 뒤 — 단추를 머리로 올리고 「설명 보기」를 탭 줄에 둔다
function sheetAfterTabs(root, band, actions) {
  if (!band) return;
  actions.classList.remove('in-tabs');
  band.querySelector('.sh-act').appendChild(actions);
  const bar = root.querySelector('.rtabs'); if (!bar) return;
  const b = el('button', 'sh-note', '설명 보기'); b.type = 'button';
  const set = (on) => { document.body.classList.toggle('sh-notes', on); b.setAttribute('aria-pressed', String(on)); };
  set(document.body.classList.contains('sh-notes'));
  b.addEventListener('click', () => { const on = !document.body.classList.contains('sh-notes'); set(on); try { localStorage.setItem(SH_NOTE_KEY, on ? '1' : '0'); } catch { /* 이번만 */ } });
  bar.appendChild(b);
}
function shHpSet(u) { delete SH.ui.more.hppick; SH.ui.hpUrl = ''; SH.ui.cat.hp = null; setHomepage(SH.R, u); shPaintRow('hp'); }
function shClick(e) {
  const b = e.target.closest('button'); if (!b || !SH) return;
  const d = b.dataset, row = b.closest('[data-sh-row]'), id = row && row.dataset.shRow;
  if (d.shMore) { SH.ui.more[d.shMore] = d.shFlip != null ? d.shFlip === '1' : !SH.ui.more[d.shMore]; shPaintRow(id); const n = row.querySelector(`[data-sh-more="${d.shMore}"]`); if (n) n.focus({ preventScroll: true }); }
  else if (d.shOpen) { SH.ui.open[d.shOpen] = !SH.ui.open[d.shOpen]; shPaintRow(id); const n = [...row.querySelectorAll('[data-sh-open]')].find((x) => x.dataset.shOpen === d.shOpen); if (n) n.focus({ preventScroll: true }); }
  else if (d.shCat != null) { const i = d.shCat.indexOf('|'); SH.ui.cat[d.shCat.slice(0, i)] = d.shCat.slice(i + 1) || null; shPaintRow(id); const n = [...row.querySelectorAll('[data-sh-cat]')].find((x) => x.dataset.shCat === d.shCat); if (n) n.focus({ preventScroll: true }); }
  else if (d.shSee) { const [k, c] = d.shSee.split('|'); SH.ui.more[k] = true; SH.ui.cat[k] = c; shPaintRow(id); const n = row.querySelector(`.sh-fold [data-sh-more="${k}"]`); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }
  else if (d.shAct === 'why') openVerdictWhy(SH.R);
  else if (d.shAct === 'csv') downloadCSV(SH.R);
  else if (d.shAct === 'hppick') shHpSet(d.u);
  else if (d.shAct === 'hpauto') shHpSet(null);
  else if (d.shAct === 'hpocr') { const n = SH.root.querySelector('.sdbox .sd-ocr-run'); if (n) { n.click(); shPaintRow('hp'); } }
}
// 휴대폰 폭을 넘나들면 그래프 글자 크기를 다시 맞춘다
{ let w = window.innerWidth; window.addEventListener('resize', () => { const n = window.innerWidth; if ((n < 641) !== (w < 641) && SH && SH.root.isConnected) ['prod', 'fin', 'hr'].forEach(shPaintRow); w = n; }); }

// ═══ 공장 면적 탭 ═══ app.js renderAreaTab의 조각(o)을 받아 줄로 놓는다. 단추의 data-act와 자리(data-slot)는 그대로라 동작은 같다
function sheetArea(o) {
  const row = (t, s, h) => (h ? `<section class="sh-row"><div class="sh-c1"><div><h2>${t}</h2><p class="sh-s">${s || ''}</p></div></div><div class="sh-c2">${h}</div></section>` : '');
  const full = (t, s, h, c = '') => `<section class="sh-full ${c}"><h2>${t}${s ? `<small>${s}</small>` : ''}</h2><div>${h}</div></section>`;
  const notes = (a) => (a || []).filter(Boolean).map((x) => `<p class="sh-nt">${x}</p>`).join('');
  const { B, sites, ui, curAddr, siteKey } = o;
  let st = '';
  if (sites.length > 1) {
    const sum = (k) => sites.reduce((t, x) => t + ((ui.siteArea[x.addr] && ui.siteArea[x.addr][k]) || 0), 0), done = sites.every((x) => ui.siteArea[x.addr]), rv = ui.rvSite || curAddr;
    st = `<div id="atSites">${shTb([['번호'], ['주소'], ['건축면적', 'n'], ['연면적', 'n'], ['동수', 'n'], ['', 'act']], [...sites.map((x, i) => {
      const a = ui.siteArea[x.addr], base = siteKey(x.addr) === siteKey(curAddr);
      return { c: base ? 'sel' : '', r: [`${i + 1}`, `<span title="${esc(x.detail || '')}">${esc(shAddr(addrFull(SH && SH.R, x.addr)))}</span>`, !a ? shMu('확인 중') : a.err ? `<span class="sh-mu" title="${esc(a.err)}">조회 안 됨</span>` : `<b>${shPy(a.arch)}</b> ${shMu(shM2(a.arch))}`, a && !a.err ? shPy(a.tot) : '', a && !a.err ? `${a.bldgCount || 0}동` : '',
        `<button type="button" class="nb-btn sm" data-act="at-rv" data-addr="${esc(x.addr)}"${siteKey(x.addr) === siteKey(rv) ? ' disabled' : ''}>로드뷰</button>${base ? '<b class="sh-base">면적 기준</b>' : `<button type="button" class="nb-btn sm" data-act="at-use" data-addr="${esc(x.addr)}"${ui.busy ? ' disabled' : ''}>이 면적으로</button>`}`] };
    }), ...(done && sum('arch') ? [{ c: 'sum', r: ['합계', '', `<mark>${shPy(sum('arch'))}</mark> ${shMu(shM2(sum('arch')))}`, shPy(sum('tot')), `${sites.reduce((t, x) => t + ((ui.siteArea[x.addr] || {}).bldgCount || 0), 0)}동`, ''] }] : [])])}</div>`;
  }
  let ar = '', as = '';
  if (B) {
    const sc = typeof sgScaleStats === 'function' ? sgScaleStats(B) : [], old = sc.find((x) => x[0] === '시설 연식');
    const K = [['건축면적', shPy(B.arch), shM2(B.arch)], ['연면적', shPy(B.tot), shM2(B.tot)], ['대지면적', shPy(B.plat), shM2(B.plat)], ['공장 용도', shPy(B.factoryArch), `공장 ${B.factoryCount || 0}동 / 전체 ${B.bldgCount || 0}동`, B.factoryCount || B.unit ? '' : 'sh-hl'],
      ...sc.map(([l, v, s]) => [l === '층 구성' ? '층수' : l === '규모 구간' ? '규모' : l, v, String(s).replace(/구조$/, '').replace(/ · /g, ', '), l === '시설 연식' && old && parseInt(old[1], 10) >= 20 ? 'sh-hl' : ''])];
    ar = `${o.unitHtml}${B.unit ? shH3('건물 전체', '여러 회사가 함께 쓰는 건물') : ''}<dl class="sh-kf">${K.map(([a, b, c, h]) => `<div class="${h || ''}"><dt>${esc(a)}</dt><dd>${esc(b || '없음')}<small>${esc(c || '')}</small></dd></div>`).join('')}</dl>${o.warnHtml}${o.bldgHtml}`
      + `<details class="at-more"${ui.more ? ' open' : ''}><summary>필지 ${o.parts.length}개, 필지 추가해 합산</summary>${o.lotsHtml}</details>${o.asks}`;
    as = esc([sites.length > 1 && sites.findIndex((x) => siteKey(x.addr) === siteKey(curAddr)) >= 0 ? `제조소 ${sites.findIndex((x) => siteKey(x.addr) === siteKey(curAddr)) + 1}` : '', shAddr(curAddr).split(' ').slice(0, 2).join(' ')].filter(Boolean).join(', '));
  } else ar = o.missHtml;
  const pl = o.place;
  return `<div class="sh sh-area">${row('조회 주소', o.edited ? '수정한 주소' : '', `<div class="at-head">${o.headHtml}</div>`)}${row('제조소', `${sites.length}곳`, st)}${row('면적·시설', as, ar + notes(o.areaSrc))}`
    + row('입지', pl ? pl.badge : '', pl ? pl.html + notes(pl.src) : '')
    + full('로드뷰', esc(shAddr(ui.rvSite || curAddr)), '<div data-slot="rv"></div>', 'sh-rv')
    + full('3D 규모 비교', o.cmp.badge || '', o.cmp.html + notes(o.cmp.src), 'at-cat sh-3d')
    + (o.truck ? row('물류', o.truck.badge, (o.truck.rows ? `${o.truck.rows}<details class="at-more"${ui.truck ? ' open' : ''} data-ui-truck><summary>마당 넓이, 접한 도로, 회차 근거 보기</summary>${o.truck.why}</details>` : o.truck.html) + notes(o.truck.src)) : '')
    + (o.air ? row(o.air.title, '', o.air.html + notes(o.air.src)) : '') + '</div>';
}
