/* 툴스냅 Pages Functions 공용 유틸 — JSON 응답, 엣지/메모리 캐시, XML/RSS 파서 */

export const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

export function nowIso() {
  return new Date().toISOString();
}

export function json(data, init = {}) {
  const headers = new Headers(init.headers || {});
  if (!headers.has('content-type')) headers.set('content-type', 'application/json; charset=utf-8');
  if (!headers.has('cache-control')) headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify(data), { status: init.status || 200, headers });
}

/** 오류를 삼키지 않고 JSON 오류 응답으로 */
export function fail(status, error, extra) {
  return json(Object.assign({ ok: false, error }, extra || {}), { status });
}

/** 타임아웃 있는 fetch */
export async function fetchWithTimeout(url, opts = {}, ms = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, Object.assign({ redirect: 'follow' }, opts, { signal: ctrl.signal }));
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- 캐시: 같은 isolate 메모리 + Cloudflare Cache API ---------- */
const memCache = new Map(); // key -> { at, ttl, data }

export async function cachedJson(keyUrl, ttlSeconds, loader) {
  const now = Date.now();
  const mem = memCache.get(keyUrl);
  if (mem && now - mem.at < mem.ttl * 1000) {
    return { data: mem.data, cached: true, layer: 'memory' };
  }

  let edge = null;
  try {
    if (typeof caches !== 'undefined' && caches.default) edge = caches.default;
  } catch (e) {
    edge = null;
  }
  const key = new Request(keyUrl, { method: 'GET' });
  if (edge) {
    try {
      const hit = await edge.match(key);
      if (hit) {
        const data = await hit.json();
        memCache.set(keyUrl, { at: now, ttl: ttlSeconds, data });
        return { data, cached: true, layer: 'edge' };
      }
    } catch (e) {
      /* 캐시 조회 실패는 무시하고 원본 조회 */
    }
  }

  const data = await loader();
  memCache.set(keyUrl, { at: now, ttl: ttlSeconds, data });
  if (memCache.size > 300) {
    const firstKey = memCache.keys().next().value;
    memCache.delete(firstKey);
  }
  if (edge) {
    try {
      const put = new Response(JSON.stringify(data), {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'public, max-age=' + ttlSeconds + ', s-maxage=' + ttlSeconds
        }
      });
      await edge.put(key, put);
    } catch (e) {
      /* 캐시 저장 실패는 무시 */
    }
  }
  return { data, cached: false, layer: 'origin' };
}

/* ---------- XML / RSS 파서 ---------- */
export function decodeXml(s) {
  return String(s == null ? '' : s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, function (_, h) {
      try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return ''; }
    })
    .replace(/&#(\d+);/g, function (_, d) {
      try { return String.fromCodePoint(parseInt(d, 10)); } catch (e) { return ''; }
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

/** RSS/XML 블록에서 태그 텍스트 뽑기 (CDATA·엔티티 해제, 중첩 태그 제거) */
export function xmlPick(block, tag) {
  const t = String(tag).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + t + '>');
  const m = String(block || '').match(re);
  return m ? decodeXml(m[1]).replace(/<[^>]+>/g, '').trim() : '';
}

export function parseRssItems(xml) {
  const items = [];
  const re = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(String(xml || ''))) !== null) items.push(m[1]);
  return items;
}

export function stripTags(s) {
  return decodeXml(String(s || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

export function hasKorean(text, minCount = 2) {
  const m = String(text || '').match(/[가-힣]/g);
  return !!m && m.length >= minCount;
}
