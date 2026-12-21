// api/page.js — 웹 페이지 원문 받기 · Node.js 서버 함수 (proxy.js의 fetchPage 예비 길)
//
// 왜 따로 두나: 2026-12-21 진단에서 Edge 런타임의 fetch가 kolmar.co.kr·saramin.co.kr 등 여러 사이트에
// 즉시 'internal error'로 끊겼다(naver.com·example.com은 정상). DART 때와 같은 증상이라 같은 방법을 쓴다 —
// proxy.js가 먼저 Edge에서 받아 보고, 실패하면 이 함수로 넘긴다. 응답 모양은 fetchPage와 같다.
const send = (res, code, obj) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(obj));
};
const PRIVATE = (h) => /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|::1$)/i.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);

export default async function handler(req, res) {
  const u = new URL(req.url, 'http://x');
  const target = u.searchParams.get('url') || '';
  if (!/^https?:\/\//i.test(target)) return send(res, 400, { error: 'url 파라미터(http/https) 필요' });
  let host = '';
  try { host = new URL(target).hostname; } catch { return send(res, 400, { error: '잘못된 url' }); }
  if (PRIVATE(host)) return send(res, 400, { error: '내부 호스트 접근 불가' });
  let up;
  try {
    up = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(40000), headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.6' } });
  } catch (e) {
    return send(res, 502, { error: '페이지 호출 실패', detail: String(e && e.message || e), cause: String((e && e.cause && (e.cause.code || e.cause.message)) || ''), via: 'node' });
  }
  // 600KB까지만 조각으로 읽는다 — 끝에서 끊겨도 받은 만큼은 쓴다
  const parts = []; let n = 0, readErr = '';
  try {
    for await (const ch of up.body || []) { parts.push(ch); n += ch.byteLength; if (n > 600000) break; }
  } catch (e) { readErr = String(e && e.message || e); }
  const buf = Buffer.concat(parts.map((p) => Buffer.from(p)));
  let cs = ((up.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1] || '';
  if (!cs) cs = (buf.subarray(0, 4000).toString('latin1').match(/charset=["']?([\w-]+)/i) || [])[1] || '';
  cs = /euc-?kr|ks_c_5601|cp949|ms949/i.test(cs) ? 'euc-kr' : 'utf-8';
  let text = '';
  try { text = new TextDecoder(cs, { fatal: false }).decode(buf); } catch { text = buf.toString('utf8'); }
  text = text.slice(0, 400000);
  if (u.searchParams.get('dbg')) return send(res, 200, { status: up.status, url: up.url, bytes: buf.byteLength, readErr, cs, ct: up.headers.get('content-type'), len: text.length, head: text.slice(0, 300), via: 'node' });
  return send(res, 200, { status: up.status, url: up.url, text });
}

// 사람인 기업정보처럼 20초를 넘기는 페이지가 있어 함수 실행 한도를 늘린다
export const config = { maxDuration: 60 };
