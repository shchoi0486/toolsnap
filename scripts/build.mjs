/* 툴스냅 정적 HTML 빌더
   - 클린 URL: /, /tools, /tool/{id}  → 각각 index.html / tools/index.html / tool/{id}/index.html
   - 각 페이지에 고유 <title>, <meta description>, <link canonical>, 도구 안내(언제 쓰는지·입력 예시·결과 읽는 법·FAQ 3개), JSON-LD를 JS 실행 전에 직접 넣습니다.
   - Cloudflare Web Analytics beacon을 모든 페이지에 심습니다.
   사용: node scripts/build.mjs
*/
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import content from './content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://toolsnap.seriescalc.com';
const VER = '20261230b';
const BEACON_TOKEN = '43b4bdfc42df495d9c698a49ebcf4971';

/* 도구 메타데이터는 assets/data.js 한 곳에서 읽습니다. */
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/data.js'), 'utf8'), sandbox);
const TS = sandbox.window.TS;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escAttr = esc;
const escJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

const LOGO_SVG = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#2563EB"/><path d="M8.5 9h15v4.2h-5.2V24h-4.6V13.2H8.5z" fill="#fff"/><circle cx="24" cy="8" r="2.6" fill="#BFDBFE"/></svg>';
const LOGO_SVG_SM = LOGO_SVG.replace('width="30" height="30"', 'width="24" height="24"');

function shell({ title, desc, canonical, ogTitle, bodyAttrs, jsonld, main }) {
  const fullTitle = title === 'home' ? content.HOME.title : title;
  const fullDesc = desc;
  return `<!DOCTYPE html>
<html lang="ko" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${escAttr(fullDesc)}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#F3F5F8">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${escAttr(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="툴스냅 ToolSnap">
<meta property="og:locale" content="ko_KR">
<meta property="og:url" content="${escAttr(canonical)}">
<meta property="og:title" content="${escAttr(ogTitle || fullTitle)}">
<meta property="og:description" content="${escAttr(fullDesc)}">
<meta property="og:image" content="${SITE}/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escAttr(ogTitle || fullTitle)}">
<meta name="twitter:description" content="${escAttr(fullDesc)}">
<meta name="twitter:image" content="${SITE}/assets/og.jpg">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/styles.css?v=${VER}">
<script type="application/ld+json">
${escJson(jsonld)}
</script>
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${BEACON_TOKEN}"}'></script>
</head>
<body${bodyAttrs || ''}>
<a class="skip-link" href="#main">본문으로 바로가기</a>

<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="/" aria-label="툴스냅 홈">
      <span class="brand-mark" aria-hidden="true">${LOGO_SVG}</span>
      <span class="brand-text"><strong>툴스냅</strong></span>
    </a>
    <nav class="header-links" aria-label="주요 메뉴">
      <a class="header-link" href="/tools">전체 도구</a>
    </nav>
    <div class="header-actions">
      <button type="button" class="search-trigger" id="openSearch" aria-label="도구 검색 (단축키 /)">
        <span class="search-trigger-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg></span>
        <span class="search-trigger-label">도구 검색</span>
        <kbd>/</kbd>
      </button>
      <button type="button" class="icon-btn" id="themeToggle" aria-label="다크 모드로 전환" aria-pressed="false">
        <svg class="ic-sun" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        <svg class="ic-moon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
      </button>
    </div>
  </div>
</header>

<main id="main" tabindex="-1">
  <div id="app" class="container app-root">
${main}
  </div>
</main>

<footer class="site-footer">
  <div class="container footer-inner">
    <a class="brand brand-sm" href="/" aria-label="툴스냅 홈">
      <span class="brand-mark" aria-hidden="true">${LOGO_SVG_SM}</span>
      <span class="brand-text"><strong>툴스냅</strong></span>
    </a>
    <p class="footer-line">© 2026 시리즈스냅(SeriesSnap) · <a href="mailto:seriessnap.co@gmail.com">seriessnap.co@gmail.com</a></p>
  </div>
</footer>

<div class="modal" id="searchModal" hidden role="dialog" aria-modal="true" aria-label="도구 빠른 검색">
  <div class="modal-backdrop" data-close="1"></div>
  <div class="modal-panel" role="document">
    <div class="modal-search">
      <span aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg></span>
      <input type="search" id="searchModalInput" placeholder="도구 이름이나 하고 싶은 일 (예: 마진, 정산일, 금칙어)" autocomplete="off" spellcheck="false" aria-label="도구 검색어">
      <button type="button" class="kbd-btn" id="searchModalClose" aria-label="검색 닫기">Esc</button>
    </div>
    <div class="modal-results" id="searchModalResults" role="listbox" aria-label="검색 결과"></div>
  </div>
</div>

<div id="toast" class="toast" role="status" aria-live="polite"></div>

<script src="/assets/data.js?v=${VER}"></script>
<script src="/assets/tools.js?v=${VER}"></script>
<script src="/assets/tools-live.js?v=${VER}"></script>
<script src="/assets/tools-maker.js?v=${VER}"></script>
<script src="/assets/app.js?v=${VER}"></script>
</body>
</html>
`;
}

/* ---------- 공용 조각 ---------- */
function toolRow(t, i, rich) {
  return `<li><a class="tool-row" href="/tool/${t.id}"><span class="row-num">${i + 1}</span><span class="row-main"><span class="row-name">${esc(t.name)}</span>${rich ? `<span class="row-sub">${esc(t.desc)}</span>` : ''}</span>${TS.icon('chevronRight', 'row-chev')}</a></li>`;
}
function toolRowsHTML(list) { return list.map((t, i) => toolRow(t, i, true)).join('\n'); }

function familySection() {
  return `<section class="card spotlight family-bottom" id="familySection" aria-labelledby="familyTitle">
  <div class="spot-head">
    <span class="spot-kicker">SERIESSNAP</span>
    <h2 id="familyTitle">시리즈스냅이 만든 실무 앱</h2>
    <p>툴스냅과 함께 쓰면 좋은 시리즈스냅 서비스예요.</p>
  </div>
  <div class="spot-cols single">
    <div class="spot-list">
${TS.FAMILY.map((f) => `      <a class="spot-row" href="${escAttr(f.url)}" target="_blank" rel="noopener noreferrer"><span class="tile ${f.color}">${TS.icon(f.icon)}</span><span class="spot-main"><strong>${esc(f.name)}</strong><small>${esc(f.short)}</small></span>${TS.icon('external', 'spot-ext')}</a>`).join('\n')}
    </div>
  </div>
</section>`;
}

/* ---------- 홈 ---------- */
function buildHome() {
  const featured = TS.HOME_FEATURED.map((id) => TS.toolById(id)).filter(Boolean);
  const core = TS.coreTools();
  const etc = TS.etcTools();
  const bigCards = featured.map((t) => `    <a class="core-card" href="/tool/${t.id}" data-core="${t.id}">
      <span class="tile ${t.color}">${TS.icon(t.icon)}</span>
      <span class="core-body"><span class="core-name">${esc(t.name)}</span><span class="core-desc">${esc(t.desc)}</span></span>
      <span class="core-cta">열기${TS.icon('chevronRight')}</span>
    </a>`).join('\n');
  const main = `  <section class="hero-card" id="heroCard" aria-label="툴스냅 도구 검색">
    <div class="hero-brand"><span class="hero-logo"><svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#2563EB"/><path d="M8.5 9h15v4.2h-5.2V24h-4.6V13.2H8.5z" fill="#fff"/><circle cx="24" cy="8" r="2.6" fill="#BFDBFE"/></svg></span><h1>툴스냅</h1></div>
    <p class="hero-sub">${esc(content.HOME.sub)}</p>
    <div class="hero-search hero-search-single" id="heroSearchCard">
      <form class="search-row" id="heroForm" autocomplete="off" novalidate>
        <div class="search-input-wrap">${TS.icon('search', 'ic')}<input class="search-input" id="heroInput" type="search" placeholder="어떤 도구가 필요하세요? (예: 마진, 정산일, 금칙어)" aria-label="도구 검색어" spellcheck="false"></div>
        <button type="submit" class="search-run" aria-label="도구 찾기">${TS.icon('arrowRight')}</button>
      </form>
      <div class="hero-hint">도구 이름을 입력하면 바로 찾아 드려요. 계산·변환은 모두 브라우저에서만 처리합니다.</div>
      <div class="quick-results" id="heroResults" aria-live="polite"></div>
    </div>
  </section>

  <section class="core-tools" id="coreTools" aria-labelledby="coreTitle">
    <h2 class="section-title" id="coreTitle">매일 쓰는 도구</h2>
    <div class="core-grid">
${bigCards}
    </div>
  </section>

  <section class="card all-tools" id="allTools" aria-labelledby="allTitle">
    <div class="card-head"><h2 id="allTitle">전체 도구</h2><a class="more-link" href="/tools">전체 도구 페이지${TS.icon('chevronRight')}</a></div>
    <h3 class="tool-group-title">핵심 도구 <span>${core.length}</span></h3>
    <ol class="tool-rows rich">
${toolRowsHTML(core)}
    </ol>
    <h3 class="tool-group-title">기타 <span>${etc.length}</span></h3>
    <ol class="tool-rows rich">
${toolRowsHTML(etc)}
    </ol>
  </section>

${familySection()}`;
  return shell({
    title: 'home',
    desc: content.HOME.desc,
    canonical: SITE + '/',
    ogTitle: content.HOME.title,
    bodyAttrs: ' data-page="home"',
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: '툴스냅 (ToolSnap)',
      url: SITE + '/',
      description: content.HOME.desc,
      inLanguage: 'ko-KR',
      publisher: { '@type': 'Organization', name: '시리즈스냅 (SeriesSnap)', email: 'seriessnap.co@gmail.com' }
    },
    main
  });
}

/* ---------- 전체 도구 페이지 ---------- */
function buildTools() {
  const core = TS.coreTools();
  const etc = TS.etcTools();
  const main = `  <header class="page-head"><h1>전체 도구</h1><p>스마트스토어·쿠팡 셀러가 매일 쓰는 계산·점검 도구 ${TS.TOOLS.length}종 · 설치·로그인 없이 바로</p></header>
  <section class="card all-tools" id="toolsCard" aria-label="도구 목록">
    <h2 class="tool-group-title">핵심 도구 <span>${core.length}</span></h2>
    <ol class="tool-rows rich">
${toolRowsHTML(core)}
    </ol>
    <h2 class="tool-group-title">기타 <span>${etc.length}</span></h2>
    <ol class="tool-rows rich">
${toolRowsHTML(etc)}
    </ol>
  </section>`;
  return shell({
    title: '전체 도구 — 툴스냅 (ToolSnap)',
    desc: '툴스냅의 무료 실무 도구 11종 목록. 마진·수수료, 정산일, 부가세·종합소득세, 상품명 금칙어, 광고비 ROAS, 글자수와 UTM·해시태그·이미지 리사이즈·SERP 미리보기·카드뉴스.',
    canonical: SITE + '/tools',
    ogTitle: '전체 도구 — 툴스냅 (ToolSnap)',
    bodyAttrs: ' data-page="tools"',
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: '전체 도구 — 툴스냅',
      url: SITE + '/tools',
      inLanguage: 'ko-KR',
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: TS.TOOLS.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${SITE}/tool/${t.id}` }))
      }
    },
    main
  });
}

/* ---------- 도구 페이지 ---------- */
function buildTool(t) {
  const c = content.TOOLS[t.id];
  if (!c) throw new Error('missing content for ' + t.id);
  const others = TS.TOOLS.filter((x) => x.id !== t.id);
  const related = others.filter((x) => x.group === t.group).concat(others.filter((x) => x.group !== t.group)).slice(0, 4);
  const canonical = `${SITE}/tool/${t.id}`;
  const title = `${t.name} — 툴스냅 (ToolSnap)`;
  const main = `  <nav class="crumbs" aria-label="breadcrumb"><a href="/">도구홈</a><span class="sep">/</span><a href="/tools">전체 도구</a><span class="sep">/</span><span class="cur">${esc(t.short)}</span></nav>
  <header class="tool-head">
    <span class="tile ${t.color}">${TS.icon(t.icon)}</span>
    <div><h1>${esc(t.name)}</h1><p>${esc(t.desc)}</p></div>
  </header>
  <div id="toolMount" class="tool-mount"></div>
  <section class="card guide-card" id="guide" aria-label="도구 사용 안내">
    <div class="guide-block">
      <h2>언제 쓰나요</h2>
${c.when.map((p) => `      <p>${esc(p)}</p>`).join('\n')}
    </div>
    <div class="guide-block">
      <h2>입력 예시</h2>
      <ul class="example-list">
${c.example.map(([k, v]) => `        <li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('\n')}
      </ul>
    </div>
    <div class="guide-block">
      <h2>결과 읽는 법</h2>
      <ul class="reading-list">
${c.reading.map((p) => `        <li>${esc(p)}</li>`).join('\n')}
      </ul>
    </div>
    <div class="guide-block guide-faq">
      <h2>자주 묻는 질문</h2>
${c.faqs.map(([q, a]) => `      <details class="faq-item"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </div>
  </section>
  <section class="card related-card" aria-labelledby="relatedTitle">
    <div class="card-head"><h2 id="relatedTitle">다른 도구도 써 보세요</h2></div>
    <ol class="tool-rows rich">
${toolRowsHTML(related)}
    </ol>
  </section>`;
  return shell({
    title,
    desc: c.metaDesc,
    canonical,
    ogTitle: title,
    bodyAttrs: ` data-page="tool" data-tool="${t.id}"`,
    jsonld: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: t.name,
          url: canonical,
          description: c.metaDesc,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          inLanguage: 'ko-KR',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
          publisher: { '@type': 'Organization', name: '시리즈스냅 (SeriesSnap)', email: 'seriessnap.co@gmail.com' }
        },
        {
          '@type': 'FAQPage',
          mainEntity: c.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
        }
      ]
    },
    main
  });
}

/* ---------- 404 ---------- */
function build404() {
  const main = `  <div class="notfound"><span class="tile slate">${TS.icon('alert')}</span><h1>페이지를 찾을 수 없어요</h1><p>주소를 다시 확인하거나 도구홈에서 도구를 골라 주세요.</p><div class="action-row"><a class="btn btn-primary" href="/">도구홈으로</a><a class="btn btn-ghost" href="/tools">전체 도구 보기</a></div></div>`;
  return shell({
    title: '페이지를 찾을 수 없습니다 — 툴스냅 (ToolSnap)',
    desc: '요청하신 툴스냅 페이지를 찾을 수 없습니다. 도구홈에서 무료 실무 도구를 골라 보세요.',
    canonical: SITE + '/404',
    bodyAttrs: ' data-page="notfound"',
    jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: '404 — 툴스냅', url: SITE + '/404' },
    main
  }).replace('<meta name="robots" content="index, follow">', '<meta name="robots" content="noindex">');
}

/* ---------- sitemap ---------- */
function buildSitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: SITE + '/', pri: '1.0' },
    { loc: SITE + '/tools', pri: '0.8' },
    ...TS.TOOLS.map((t) => ({ loc: `${SITE}/tool/${t.id}`, pri: t.group === 'core' ? '0.9' : '0.6' }))
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${u.pri}</priority>
  </url>`).join('\n')}
</urlset>
`;
}

/* ---------- 쓰기 ---------- */
function write(rel, text) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
  console.log('wrote', rel, (text.length / 1024).toFixed(1) + 'KB');
}

write('index.html', buildHome());
write('tools.html', buildTools());
for (const t of TS.TOOLS) write(`tool/${t.id}.html`, buildTool(t));
write('404.html', build404());
write('sitemap.xml', buildSitemap());
console.log('done:', TS.TOOLS.length, 'tools');
