/* /api/trends — 구글 트렌드 KR 일별 급상승 + 구글 뉴스 KR 헤드라인 실시간 RSS 수집
   응답: { ok, date, generatedAt, cached, counts, items: [...] } (가짜 데이터 없음, 실시간 RSS만) */
import {
  UA, json, fail, nowIso, fetchWithTimeout, cachedJson,
  xmlPick, parseRssItems, stripTags, hasKorean
} from '../_lib/util.js';

const TREND_URL = 'https://trends.google.com/trending/rss?geo=KR';
const NEWS_MAIN = 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko';
const NEWS_FEEDS = [
  { category: '경제', path: 'BUSINESS' },
  { category: '연예', path: 'ENTERTAINMENT' },
  { category: '스포츠', path: 'SPORTS' },
  { category: 'IT·과학', path: 'TECHNOLOGY' },
  { category: 'IT·과학', path: 'SCIENCE' },
  { category: '사회', path: 'NATION' }
];
// 구글 뉴스 RSS가 엣지에서 429/503을 줄 때를 대비한 한국 언론사 공개 RSS 대체 소스
const ALT_FEEDS = [
  { name: '연합뉴스', category: null, url: 'https://www.yna.co.kr/rss/news.xml' },
  { name: '연합뉴스 스포츠', category: '스포츠', url: 'https://www.yna.co.kr/rss/sports.xml' },
  { name: 'SBS 뉴스', category: null, url: 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01' },
  { name: '한겨레', category: null, url: 'https://www.hani.co.kr/rss/' },
  { name: '매일경제', category: null, url: 'https://www.mk.co.kr/rss/30000001/' },
  { name: '전자신문', category: 'IT·과학', url: 'https://rss.etnews.com/Section901.xml' }
];
const MAX_ITEMS = 30;
const TTL_SECONDS = 600; // 10분

const CATEGORY_RULES = [
  [/주식|코스피|코스닥|환율|금리|부동산|경제|증시|비트코인|환급|연말정산|대출|은행|물가|카드|보험|세금|예금|적금|ETF|달러|유가|무역/, '경제'],
  [/연예|배우|가수|아이돌|영화|드라마|예능|결혼|이혼|스캔들|시상식|콘서트|앨범|방송|예고|걸그룹|보이그룹|컴백|OST|뮤지컬|방탄|블랙핑크|뉴진스/, '연예'],
  [/축구|야구|농구|배구|테니스|골프|K리그|올림픽|월드컵|선수|경기|우승|구단|프로|리그|맨시티|레알|토트넘|아스날|리버풀|PSG|라리가|EPL|MLB|NBA|손흥민|이정후|김하성|류현진|KBO|투수|타자|홈런/i, '스포츠'],
  [/AI|인공지능|아이폰|삼성|엔비디아|GPU|로봇|반도체|앱|업데이트|과학|우주|기술|GPT|챗GPT|노트북|갤럭시|테슬라|애플|구글|오픈AI|클라우드|해킹|보안/i, 'IT·과학'],
  [/대통령|국회|정부|장관|법원|판결|선거|경찰|사고|재난|기후|태풍|지진|화재|수사|정책|교육|학생|검찰|구속|영장|파업|집회|날씨|한파|폭설|미세먼지/, '사회']
];

function classify(title) {
  for (let i = 0; i < CATEGORY_RULES.length; i++) {
    if (CATEGORY_RULES[i][0].test(title)) return CATEGORY_RULES[i][1];
  }
  return '생활·정보';
}

function cleanNewsTitle(raw) {
  let t = String(raw || '').trim();
  // "… - 매일경제 - 매일경제" 같은 언론사 꼬리표 제거 (최대 2회)
  for (let i = 0; i < 2; i++) t = t.replace(/\s+-\s+[^-]{1,20}$/, '').trim();
  t = t.replace(/^[‘'“"]|[’'”"]$/g, '').trim();
  if (t.length > 46) {
    const cut = t.slice(0, 46);
    const sp = cut.lastIndexOf(' ');
    t = (sp > 16 ? cut.slice(0, sp) : cut).trim();
  }
  return t;
}

function toIso(pubDate) {
  if (!pubDate) return '';
  const d = new Date(pubDate);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}

async function fetchTrends() {
  const headers = { 'user-agent': UA, 'accept-language': 'ko-KR,ko;q=0.9', accept: 'application/rss+xml, application/xml, text/xml' };
  let res = await fetchWithTimeout(TREND_URL, { headers }, 9000);
  if (res.status === 429 || res.status >= 500) {
    await new Promise(function (r) { setTimeout(r, 600); });
    res = await fetchWithTimeout(TREND_URL, { headers }, 9000);
  }
  if (!res.ok) throw new Error('트렌드 요청 실패 (' + res.status + ')');
  const xml = await res.text();
  const out = [];
  parseRssItems(xml).forEach(function (block) {
    const title = xmlPick(block, 'title');
    if (!title || !hasKorean(title)) return;
    const newsTitle = xmlPick(block, 'ht:news_item_title');
    const newsUrl = xmlPick(block, 'ht:news_item_url');
    const newsSource = xmlPick(block, 'ht:news_item_source');
    out.push({
      title,
      topic: title,
      traffic: xmlPick(block, 'ht:approx_traffic') || '',
      source: '검색어',
      kind: '급상승 검색어',
      category: classify(title),
      pubDate: toIso(xmlPick(block, 'pubDate')),
      link: newsUrl || '',
      newsTitle: stripTags(newsTitle),
      newsSource
    });
  });
  return out.slice(0, 12);
}

async function fetchNewsFeed(feed) {
  const url = feed.path
    ? 'https://news.google.com/rss/headlines/section/topic/' + feed.path + '?hl=ko&gl=KR&ceid=KR:ko'
    : NEWS_MAIN;
  const headers = { 'user-agent': UA, 'accept-language': 'ko-KR,ko;q=0.9', accept: 'application/rss+xml, application/xml, text/xml' };
  let res = await fetchWithTimeout(url, { headers }, 9000);
  // 구글 뉴스가 동시 요청에 429를 주면 잠깐 쉬었다 한 번 더 시도
  if (res.status === 429 || res.status >= 500) {
    await new Promise(function (r) { setTimeout(r, 600); });
    res = await fetchWithTimeout(url, { headers }, 9000);
  }
  if (!res.ok) throw new Error((feed.path || 'MAIN') + ': ' + res.status);
  const xml = await res.text();
  const out = [];
  parseRssItems(xml).forEach(function (block) {
    const title = cleanNewsTitle(xmlPick(block, 'title'));
    if (!title || !hasKorean(title)) return;
    out.push({
      title,
      topic: title,
      traffic: '',
      source: '뉴스',
      kind: '뉴스 헤드라인',
      category: feed.category || classify(title),
      pubDate: toIso(xmlPick(block, 'pubDate')),
      link: xmlPick(block, 'link'),
      newsTitle: '',
      newsSource: xmlPick(block, 'source')
    });
  });
  return out.slice(0, 6);
}

function dedupeKey(title) {
  return String(title || '').toLowerCase().replace(/[\s"'“”‘’·,.!?~\-–—:;()\[\]]/g, '');
}

async function fetchAltFeed(feed) {
  const res = await fetchWithTimeout(feed.url, {
    headers: { 'user-agent': UA, 'accept-language': 'ko-KR,ko;q=0.9', accept: 'application/rss+xml, application/xml, text/xml, */*' }
  }, 9000);
  if (!res.ok) throw new Error(feed.name + ': ' + res.status);
  const xml = await res.text();
  const out = [];
  parseRssItems(xml).forEach(function (block) {
    const title = cleanNewsTitle(xmlPick(block, 'title'));
    if (!title || !hasKorean(title)) return;
    out.push({
      title,
      topic: title,
      traffic: '',
      source: '뉴스',
      kind: '뉴스 헤드라인',
      category: feed.category || classify(title),
      pubDate: toIso(xmlPick(block, 'pubDate')),
      link: xmlPick(block, 'link'),
      newsTitle: '',
      newsSource: feed.name
    });
  });
  return out.slice(0, 10);
}

async function loadTrends() {
  const feeds = [{ category: null, path: '' }].concat(NEWS_FEEDS);
  const [trendsRes, newsRes, altRes] = await Promise.all([
    fetchTrends().then(function (v) { return { ok: true, value: v }; }).catch(function (e) { return { ok: false, error: e.message || String(e) }; }),
    Promise.allSettled(feeds.map(function (f) { return fetchNewsFeed(f); })),
    Promise.allSettled(ALT_FEEDS.map(function (f) { return fetchAltFeed(f); }))
  ]);

  const errors = [];
  if (!trendsRes.ok) errors.push('trends: ' + trendsRes.error);
  const trendItems = trendsRes.ok ? trendsRes.value : [];
  const newsGroups = [];
  newsRes.forEach(function (r, idx) {
    if (r.status === 'fulfilled') { if (r.value.length) newsGroups.push(r.value); }
    else errors.push('gnews[' + idx + ']: ' + (r.reason && r.reason.message ? r.reason.message : String(r.reason)));
  });
  const altGroups = [];
  altRes.forEach(function (r, idx) {
    if (r.status === 'fulfilled') { if (r.value.length) altGroups.push(r.value); }
    else errors.push('alt[' + (ALT_FEEDS[idx] ? ALT_FEEDS[idx].name : idx) + ']: ' + (r.reason && r.reason.message ? r.reason.message : String(r.reason)));
  });

  const seen = new Set();
  const items = [];
  function push(it) {
    if (items.length >= MAX_ITEMS) return;
    const k = dedupeKey(it.title);
    if (!k || seen.has(k)) return;
    seen.add(k);
    items.push(it);
  }
  function roundRobin(groups, limit) {
    const maxLen = groups.reduce(function (m, g) { return Math.max(m, g.length); }, 0);
    for (let i = 0; i < maxLen && items.length < limit; i++) {
      for (let g = 0; g < groups.length && items.length < limit; g++) {
        if (groups[g][i]) push(groups[g][i]);
      }
    }
  }

  // 1) 급상승 검색어 먼저
  trendItems.forEach(push);

  // 2) 구글 뉴스 헤드라인 (성공한 피드만, 최대 20건까지)
  roundRobin(newsGroups, Math.min(MAX_ITEMS, trendItems.length + 20));

  // 3) 구글 뉴스가 비거나 부족하면 한국 언론사 공개 RSS로 30건까지 채움
  if (items.length < MAX_ITEMS) roundRobin(altGroups, MAX_ITEMS);

  if (!items.length) {
    throw new Error('급상승·뉴스 소스를 불러오지 못했습니다' + (errors.length ? ' (' + errors.join('; ') + ')' : ''));
  }

  // 어떤 소스가 실제로 쓰였는지 (원본 객체 기준으로 판별)
  const altSet = new Set();
  altGroups.forEach(function (g) { g.forEach(function (it) { altSet.add(it); }); });
  const gnewsSet = new Set();
  newsGroups.forEach(function (g) { g.forEach(function (it) { gnewsSet.add(it); }); });
  const usedGnews = items.some(function (it) { return gnewsSet.has(it); });
  const usedAlt = items.some(function (it) { return altSet.has(it); });
  const ranked = items.map(function (it, i) { return Object.assign({ rank: i + 1 }, it); });
  const now = new Date();
  const p = function (x) { return String(x).padStart(2, '0'); };
  const sources = ['Google Trends KR 일별 급상승'];
  if (usedGnews) sources.push('Google News KR 헤드라인');
  if (usedAlt) sources.push('국내 언론사 공개 RSS (연합뉴스·SBS·한겨레·매일경제·전자신문)');
  return {
    ok: true,
    geo: 'KR',
    date: now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()),
    generatedAt: nowIso(),
    sources,
    counts: {
      total: ranked.length,
      trends: ranked.filter(function (x) { return x.source === '검색어'; }).length,
      news: ranked.filter(function (x) { return x.source === '뉴스'; }).length
    },
    partial: !usedGnews,
    errors: errors.slice(0, 5),
    items: ranked
  };
}

export async function onRequestGet(context) {
  try {
    const result = await cachedJson('https://toolsnap.seriescalc.com/__edge-cache/trends?geo=KR&v=3', TTL_SECONDS, loadTrends);
    const data = Object.assign({}, result.data, { cached: !!result.cached });
    return json(data, {
      headers: { 'cache-control': 'public, max-age=120, s-maxage=' + TTL_SECONDS + ', stale-while-revalidate=300' }
    });
  } catch (e) {
    return fail(502, '급상승·뉴스 소스를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', { detail: e && e.message ? e.message : String(e) });
  }
}
