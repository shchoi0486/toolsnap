/* /api/naver-rank?q=키워드 — 네이버 검색광고 API(keywordstool)로 월간 검색량·경쟁정도 조회
   NAVER_AD_API_KEY / NAVER_AD_SECRET_KEY / NAVER_AD_CUSTOMER_ID 시크릿이 있을 때만 활성화.
   키가 없으면 configured:false 로 응답하고 가짜 검색량은 절대 만들지 않음 */
import { UA, json, fail, nowIso, fetchWithTimeout } from '../_lib/util.js';

const AD_HOST = 'https://api.searchad.naver.com';
const HOURLY_LIMIT_NOTE = '검색광고 API 일일 호출 한도(기본 50,000회)를 초과하면 429가 돌아올 수 있습니다.';

function b64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

async function sign(secret, timestamp, method, uri) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(timestamp + '.' + method + '.' + uri));
  return b64(new Uint8Array(sig));
}

function qc(v) {
  if (typeof v === 'number' && isFinite(v)) {
    return { value: v, label: v.toLocaleString('ko-KR'), under10: false };
  }
  const s = String(v == null ? '' : v).trim();
  if (/^<\s*10$/.test(s)) return { value: null, label: '< 10', under10: true };
  const n = Number(s.replace(/,/g, ''));
  if (isFinite(n)) return { value: n, label: n.toLocaleString('ko-KR'), under10: false };
  return { value: null, label: s || '-', under10: false };
}

function qcTotal(pc, mobile) {
  if (pc.value != null && mobile.value != null) {
    const t = pc.value + mobile.value;
    return { value: t, label: t.toLocaleString('ko-KR'), partial: false };
  }
  const known = (pc.value != null ? pc.value : 0) + (mobile.value != null ? mobile.value : 0);
  if (known > 0) return { value: known, label: known.toLocaleString('ko-KR') + '+', partial: true };
  return { value: 0, label: '< 10', partial: true };
}

function numOrNull(v) {
  if (typeof v === 'number' && isFinite(v)) return v;
  const n = Number(String(v == null ? '' : v).replace(/,/g, ''));
  return isFinite(n) ? n : null;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const q = String(url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!q) return fail(400, 'q 파라미터(검색어)가 필요합니다.', { example: '/api/naver-rank?q=캠핑의자' });

  const env = context.env || {};
  const apiKey = env.NAVER_AD_API_KEY && String(env.NAVER_AD_API_KEY).trim();
  const secretKey = env.NAVER_AD_SECRET_KEY && String(env.NAVER_AD_SECRET_KEY).trim();
  const customerId = env.NAVER_AD_CUSTOMER_ID && String(env.NAVER_AD_CUSTOMER_ID).trim();
  if (!apiKey || !secretKey || !customerId) {
    return json({
      ok: false,
      configured: false,
      q,
      error: 'NAVER_AD_KEY_MISSING',
      notice: '네이버 검색광고 API 키(Cloudflare Pages 시크릿 NAVER_AD_API_KEY·NAVER_AD_SECRET_KEY·NAVER_AD_CUSTOMER_ID)를 등록하면 월간 검색량이 자동으로 활성화됩니다.'
    });
  }

  try {
    const timestamp = String(Date.now());
    const uri = '/keywordstool';
    const signature = await sign(secretKey, timestamp, 'GET', uri);
    const apiUrl = AD_HOST + uri + '?hintKeywords=' + encodeURIComponent(q) + '&showDetail=1';
    const res = await fetchWithTimeout(apiUrl, {
      headers: {
        'X-Timestamp': timestamp,
        'X-API-KEY': apiKey,
        'X-Customer': customerId,
        'X-Signature': signature,
        'user-agent': UA
      }
    }, 9000);
    const text = await res.text();
    let payload;
    try { payload = JSON.parse(text); } catch (e) { payload = null; }

    if (!res.ok || !payload) {
      const message = (payload && (payload.detail || payload.message || payload.title)) || ('HTTP ' + res.status);
      return json({
        ok: false,
        configured: true,
        q,
        error: 'NAVER_AD_UPSTREAM_ERROR',
        upstreamStatus: res.status,
        notice: res.status === 429 ? HOURLY_LIMIT_NOTE : ('네이버 검색광고 API 호출에 실패했습니다: ' + message),
        detail: String(message).slice(0, 200)
      });
    }

    const rawList = Array.isArray(payload.keywordList) ? payload.keywordList : [];
    const items = rawList.slice(0, 25).map(function (row) {
      const pc = qc(row.monthlyPcQcCnt);
      const mobile = qc(row.monthlyMobileQcCnt);
      return {
        keyword: row.relKeyword || '',
        pc,
        mobile,
        total: qcTotal(pc, mobile),
        competition: row.compIdx || '-',
        avgPcClicks: numOrNull(row.monthlyAvePcClkCnt),
        avgMobileClicks: numOrNull(row.monthlyAveMobileClkCnt),
        avgPcCtr: numOrNull(row.monthlyAvePcCtr),
        avgMobileCtr: numOrNull(row.monthlyAveMobileCtr),
        avgDepth: numOrNull(row.plAvgDepth),
        exact: String(row.relKeyword || '').replace(/\s+/g, '').toLowerCase() === q.replace(/\s+/g, '').toLowerCase()
      };
    });
    // 시드와 정확히 같은 키워드를 맨 앞으로
    items.sort(function (a, b) { return (b.exact ? 1 : 0) - (a.exact ? 1 : 0); });

    return json({
      ok: true,
      configured: true,
      q,
      fetchedAt: nowIso(),
      source: '네이버 검색광고 API keywordstool (월간 검색수 PC+모바일)',
      count: items.length,
      items
    }, { headers: { 'cache-control': 'public, max-age=600, s-maxage=3600' } });
  } catch (e) {
    return json({
      ok: false,
      configured: true,
      q,
      error: 'NAVER_AD_UPSTREAM_ERROR',
      notice: '네이버 검색광고 API 호출 중 오류가 발생했습니다: ' + (e && e.message ? e.message : String(e))
    });
  }
}
