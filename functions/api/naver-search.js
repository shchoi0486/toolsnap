/* /api/naver-search?q=키워드 — 네이버 오픈 API(쇼핑·블로그 검색) 프록시
   NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 시크릿이 있을 때만 활성화.
   키가 없으면 가짜 순위·수치를 지어내지 않고 configured:false 로 정직하게 응답 */
import { UA, json, fail, nowIso, fetchWithTimeout, stripTags } from '../_lib/util.js';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const q = String(url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!q) return fail(400, 'q 파라미터(검색어)가 필요합니다.', { example: '/api/naver-search?q=캠핑의자' });

  const env = context.env || {};
  const id = env.NAVER_CLIENT_ID && String(env.NAVER_CLIENT_ID).trim();
  const secret = env.NAVER_CLIENT_SECRET && String(env.NAVER_CLIENT_SECRET).trim();
  if (!id || !secret) {
    return json({
      ok: false,
      configured: false,
      q,
      error: 'NAVER_OPENAPI_KEY_MISSING',
      notice: '네이버 오픈 API 키(Cloudflare Pages 시크릿 NAVER_CLIENT_ID·NAVER_CLIENT_SECRET)를 등록하면 쇼핑·블로그 순위가 자동으로 활성화됩니다.'
    });
  }

  const headers = {
    'X-Naver-Client-Id': id,
    'X-Naver-Client-Secret': secret,
    'user-agent': UA
  };
  const enc = encodeURIComponent(q);
  const shopUrl = 'https://openapi.naver.com/v1/search/shop.json?query=' + enc + '&display=10&start=1&sort=sim';
  const blogUrl = 'https://openapi.naver.com/v1/search/blog.json?query=' + enc + '&display=10&start=1&sort=sim';

  async function call(u) {
    const res = await fetchWithTimeout(u, { headers }, 9000);
    const text = await res.text();
    if (!res.ok) {
      const err = new Error('HTTP ' + res.status);
      err.status = res.status;
      err.body = text.slice(0, 300);
      throw err;
    }
    return JSON.parse(text);
  }

  const [shopRes, blogRes] = await Promise.allSettled([call(shopUrl), call(blogUrl)]);
  const engines = {};
  const out = { ok: true, configured: true, q, fetchedAt: nowIso(), shopping: [], blog: [], totals: {} };

  if (shopRes.status === 'fulfilled') {
    const d = shopRes.value || {};
    out.totals.shop = typeof d.total === 'number' ? d.total : null;
    out.shopping = (d.items || []).map(function (it, i) {
      const price = Number(it.lprice);
      return {
        rank: i + 1,
        title: stripTags(it.title),
        link: it.link || '',
        image: it.image || '',
        price: isFinite(price) && price > 0 ? price : null,
        mall: it.mallName || '',
        brand: it.brand || it.maker || '',
        category: [it.category1, it.category2, it.category3, it.category4].filter(Boolean).join(' > ')
      };
    });
    engines.shop = { ok: true };
  } else {
    engines.shop = { ok: false, status: shopRes.reason && shopRes.reason.status, error: shopRes.reason && shopRes.reason.message };
  }

  if (blogRes.status === 'fulfilled') {
    const d = blogRes.value || {};
    out.totals.blog = typeof d.total === 'number' ? d.total : null;
    out.blog = (d.items || []).map(function (it, i) {
      return {
        rank: i + 1,
        title: stripTags(it.title),
        link: it.link || '',
        blogger: it.bloggername || '',
        date: it.postdate || '',
        desc: stripTags(it.description)
      };
    });
    engines.blog = { ok: true };
  } else {
    engines.blog = { ok: false, status: blogRes.reason && blogRes.reason.status, error: blogRes.reason && blogRes.reason.message };
  }

  if (!engines.shop.ok && !engines.blog.ok) {
    out.ok = false;
    out.error = 'NAVER_OPENAPI_UPSTREAM_ERROR';
    out.engines = engines;
    out.notice = '네이버 오픈 API 호출에 실패했습니다. 키 권한·호출 한도·검색 API 등록 여부를 확인해 주세요.';
    return json(out);
  }

  out.engines = engines;
  return json(out, { headers: { 'cache-control': 'public, max-age=300, s-maxage=3600' } });
}
