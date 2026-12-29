/* /api/autocomplete?q=키워드 — 네이버 + 구글 실시간 검색 자동완성(연관검색어·롱테일 키워드)
   가짜 검색량 없음. 두 엔진의 실제 자동완성 응답만 합쳐서 중복 제거 후 반환 */
import { UA, json, fail, nowIso, fetchWithTimeout, cachedJson } from '../_lib/util.js';

const TTL_SECONDS = 300; // 5분
const MAX_ITEMS = 30;

function clean(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

async function fetchNaver(q) {
  const url = 'https://ac.search.naver.com/nx/ac?q=' + encodeURIComponent(q) +
    '&con=1&frm=nv&ans=2&r_format=json&r_enc=UTF-8&r_unicode=0&t_koreng=1&run=2&rev=4&q_enc=UTF-8&st=100';
  const res = await fetchWithTimeout(url, {
    headers: {
      'user-agent': UA,
      referer: 'https://search.naver.com/',
      accept: 'application/json, text/plain, */*',
      'accept-language': 'ko-KR,ko;q=0.9'
    }
  }, 7000);
  if (!res.ok) throw new Error('naver HTTP ' + res.status);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error('naver 응답 파싱 실패'); }
  const rows = (data && data.items && data.items[0]) || [];
  const list = [];
  rows.forEach(function (row) {
    const v = Array.isArray(row) ? row[0] : row;
    const k = clean(v);
    if (k) list.push(k);
  });
  return list;
}

async function fetchGoogle(q) {
  const url = 'https://suggestqueries.google.com/complete/search?client=chrome&hl=ko&gl=kr&q=' + encodeURIComponent(q);
  const res = await fetchWithTimeout(url, {
    headers: { 'user-agent': UA, accept: 'application/json, text/javascript, */*', 'accept-language': 'ko-KR,ko;q=0.9' }
  }, 7000);
  if (!res.ok) throw new Error('google HTTP ' + res.status);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error('google 응답 파싱 실패'); }
  const rows = Array.isArray(data) && Array.isArray(data[1]) ? data[1] : [];
  return rows.map(clean).filter(Boolean);
}

async function loadAutocomplete(q, engine) {
  const tasks = [];
  if (engine !== 'google') {
    tasks.push(fetchNaver(q).then(function (list) { return { engine: 'naver', ok: true, list }; })
      .catch(function (e) { return { engine: 'naver', ok: false, list: [], error: e.message || String(e) }; }));
  }
  if (engine !== 'naver') {
    tasks.push(fetchGoogle(q).then(function (list) { return { engine: 'google', ok: true, list }; })
      .catch(function (e) { return { engine: 'google', ok: false, list: [], error: e.message || String(e) }; }));
  }
  const results = await Promise.all(tasks);
  if (!results.some(function (r) { return r.ok; })) {
    throw new Error('자동완성 소스를 불러오지 못했습니다 (' + results.map(function (r) { return r.engine + ': ' + r.error; }).join('; ') + ')');
  }

  const map = new Map(); // lowerKey -> item
  const order = [];
  results.forEach(function (r) {
    r.list.forEach(function (kw) {
      const key = kw.toLowerCase();
      let it = map.get(key);
      if (!it) {
        it = { keyword: kw, engines: [] };
        map.set(key, it);
        order.push(key);
      }
      if (it.engines.indexOf(r.engine) === -1) it.engines.push(r.engine);
    });
  });

  // 두 엔진 모두에서 나온 키워드를 앞쪽에, 그다음 엔진별 원래 순서 유지
  const all = order.map(function (k) { return map.get(k); });
  const both = all.filter(function (it) { return it.engines.length > 1; });
  const single = all.filter(function (it) { return it.engines.length === 1; });
  const merged = both.concat(single).slice(0, MAX_ITEMS).map(function (it) {
    return { keyword: it.keyword, engines: it.engines, sources: it.engines.slice() };
  });

  const engines = {};
  results.forEach(function (r) {
    engines[r.engine] = { ok: r.ok, count: r.ok ? r.list.length : 0, error: r.ok ? null : r.error };
  });

  return {
    ok: true,
    q,
    engine,
    fetchedAt: nowIso(),
    total: merged.length,
    counts: {
      naver: results.some(function (r) { return r.engine === 'naver' && r.ok; }) ? engines.naver.count : 0,
      google: results.some(function (r) { return r.engine === 'google' && r.ok; }) ? engines.google.count : 0,
      both: both.length
    },
    engines,
    items: merged,
    keywords: merged.map(function (it) { return it.keyword; })
  };
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const q = clean(url.searchParams.get('q') || '').slice(0, 60);
  const engineParam = (url.searchParams.get('engine') || 'all').toLowerCase();
  const engine = ['all', 'naver', 'google'].indexOf(engineParam) !== -1 ? engineParam : 'all';

  if (!q) {
    return fail(400, 'q 파라미터(검색어)가 필요합니다.', { example: '/api/autocomplete?q=캠핑의자' });
  }

  try {
    const cacheKey = 'https://toolsnap.seriescalc.com/__edge-cache/autocomplete?q=' + encodeURIComponent(q) + '&engine=' + engine;
    const result = await cachedJson(cacheKey, TTL_SECONDS, function () { return loadAutocomplete(q, engine); });
    const data = Object.assign({}, result.data, { cached: !!result.cached });
    return json(data, {
      headers: { 'cache-control': 'public, max-age=60, s-maxage=' + TTL_SECONDS + ', stale-while-revalidate=300' }
    });
  } catch (e) {
    return fail(502, '자동완성 소스를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', { detail: e && e.message ? e.message : String(e) });
  }
}
