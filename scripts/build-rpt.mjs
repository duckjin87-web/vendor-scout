// scripts/build-rpt.mjs — 기능성화장품 보고품목 색인(매주)
//
// 2026-12 「식품의약품안전처_기능성 화장품 보고품목정보」가 FtnltCosmRptPrdlstInfoService01로 바뀌면서
// 품목 조회(getRptPrdlstInq01)에서 업체명 필터가 없어졌다(요청 변수: item_seq · item_name · cosmetic_report_seq).
// 리포트가 업체별 보고품목을 바로 부를 수 없어, 전체(약 20만 건)를 매주 받아 사업자번호별로 묶어 둔다.
//   data/rpt/XX.json  — 사업자번호 앞 두 자리별 { 사업자번호: { n: 업체명, c: 전체 건수, i: [[품목명, 보고일, 기능성, 제조원]] } }
//   data/rpt/meta.json — 받은 날·건수
// 취하(CANCEL_APPROVAL_YN=Y)된 품목은 뺀다. 업체당 최근 2,000건까지만 둔다(건수 c는 전체).
import fs from 'node:fs';
import path from 'node:path';

const KEY = process.env.DATA_GO_KR_API_KEY;
const OUT = path.resolve('data/rpt');
const BASE = 'https://apis.data.go.kr/1471000/FtnltCosmRptPrdlstInfoService01/getRptPrdlstInq01';
const notice = (t) => console.log(`::notice::${String(t).replace(/%/g, '%25').replace(/\r?\n/g, ' ').slice(0, 3000)}`);
const log = (...a) => console.log('[rpt]', ...a);

async function page(p, rows) {
  // 20만 건을 받는 동안 한두 번 끊기는 일이 있다 — 넉넉히 다시 시도한다(최대 8번, 점점 길게)
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(`${BASE}?${new URLSearchParams({ serviceKey: KEY, type: 'json', pageNo: String(p), numOfRows: String(rows) })}`, { signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      const b = j.body || (j.response && j.response.body) || {};
      let it = b.items; if (it && it.item) it = it.item;
      return { total: Number(b.totalCount) || 0, items: Array.isArray(it) ? it : it ? [it] : [] };
    } catch (e) { if (i === 7) throw e; await new Promise((res) => setTimeout(res, 3000 * (i + 1))); }
  }
}

async function main() {
  if (!KEY) { notice('보고품목 색인: DATA_GO_KR_API_KEY가 없어 건너뜀'); return; }
  // 한 쪽 최대 건수가 서비스마다 다르다 — 큰 값이 거부되면(0건) 작은 값으로 다시
  let rows = 500, first = await page(1, rows);
  if (!first.total) { rows = 100; first = await page(1, rows); }
  if (!first.total) throw new Error('보고품목 0건 — 응답 확인 필요');
  if (first.items.length < Math.min(rows, first.total)) rows = first.items.length || 100;   // 한 쪽 최대가 1000보다 작으면 그 크기로
  const pages = Math.ceil(first.total / rows);
  const all = [...first.items];
  for (let p = 2; p <= pages; p += 3) {
    const got = await Promise.all([p, p + 1, p + 2].filter((x) => x <= pages).map((x) => page(x, rows)));
    got.forEach((g) => all.push(...g.items));
    if (p % 60 === 2) log(`${all.length}/${first.total}`);
  }
  if (all.length < first.total * 0.98) throw new Error(`보고품목을 다 받지 못함 (${all.length}/${first.total})`);
  const yn = (v) => String(v || '').toUpperCase() === 'Y';
  const by = new Map();
  let canceled = 0;
  all.forEach((x) => {
    if (yn(x.CANCEL_APPROVAL_YN)) { canceled++; return; }
    const bz = String(x.BIZRNO || '').replace(/\D/g, '');
    if (bz.length !== 10) return;
    // 기능성 — 보고서의 효능 표시 3칸(미백 · 주름개선 · 자외선차단 순)과 SPF·PA
    const fx = [yn(x.EFFECT_YN1) ? '미백' : '', yn(x.EFFECT_YN2) ? '주름개선' : '', yn(x.EFFECT_YN3) || x.SPF || x.PA ? '자외선차단' : ''].filter(Boolean).join(' ');
    const o = by.get(bz) || { n: String(x.ENTP_NAME || '').trim(), c: 0, i: [] };
    o.c++;
    o.i.push([String(x.ITEM_NAME || '').trim(), String(x.REPORT_DATE || '').replace(/\D/g, '').slice(0, 8), fx, x.MANUF_NAME ? String(x.MANUF_NAME).trim() : '']);
    by.set(bz, o);
  });
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const shards = new Map();
  by.forEach((o, bz) => {
    o.i.sort((a, b) => b[1].localeCompare(a[1]));
    o.i = o.i.slice(0, 2000).map((r) => (r[3] ? r : r.slice(0, 3)));
    const k = bz.slice(0, 2);
    if (!shards.has(k)) shards.set(k, {});
    shards.get(k)[bz] = o;
  });
  let bytes = 0;
  shards.forEach((obj, k) => { const s = JSON.stringify(obj); bytes += s.length; fs.writeFileSync(path.join(OUT, `${k}.json`), s); });
  const at = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({ at, total: first.total, kept: all.length - canceled, canceled, firms: by.size, shards: shards.size, source: 'FtnltCosmRptPrdlstInfoService01/getRptPrdlstInq01' }));
  notice(`보고품목 ${all.length}건(취하 ${canceled} 제외) · 업체 ${by.size}곳 · 파일 ${shards.size}개 ${(bytes / 1e6).toFixed(1)}MB`);
}
main().catch((e) => { console.error(e); notice(`보고품목 색인 실패: ${e.message}`); process.exit(1); });
