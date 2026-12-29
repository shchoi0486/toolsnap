/* 툴스냅 라이브 검증 v2 (클린 URL · 정적 HTML · 도구 11종 · 네이버 검색량 제거 · Web Analytics)
   사용: BASE_URL=https://toolsnap.seriescalc.com node scripts/verify.mjs
*/
import { chromium } from '/workspace/.tools/pw/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const BASE = (process.env.BASE_URL || 'https://toolsnap.seriescalc.com').replace(/\/$/, '');
const SHOTS = process.env.SHOTS_DIR || '/workspace/work/toolsnap/shots';
const TEST_IMG = '/workspace/work/toolsnap/scripts/test-image.png';
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; failures.push({ name, detail }); console.log('  ✗ ' + name + (detail ? ' — ' + detail : '')); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

const TOOLS = ['margin', 'settlement', 'vat', 'forbidden', 'roas', 'charcount', 'utm', 'hashtag', 'resize', 'serp', 'cardnews'];
const OLD_TOOLS = ['keywords-live', 'keyword-mix', 'title-check', 'reverse-price', 'discount', 'word-freq', 'ad-roi', 'text-counter', 'settlement-calc', 'tax-calc', 'serp-preview', 'image-resize', 'cardnews-maker', 'forbidden-check'];

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const errors = { console: [], pageerror: [], http: [] };

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'ko-KR', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
const page = await ctx.newPage();
page.setDefaultTimeout(15000);
page.on('console', (m) => { if (m.type() === 'error') errors.console.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.pageerror.push(e.message.slice(0, 300)));
page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon.ico')) errors.http.push(r.status() + ' ' + r.url()); });

const text = async (sel) => norm(await page.locator(sel).first().innerText());
const val = async (sel) => page.locator(sel).first().inputValue();
const req = ctx.request;

/* =========================================================
   1. 제거 확인 — 네이버 검색광고 API·기존 도구 404
   ========================================================= */
console.log('\n[1. 네이버 검색광고 API·제거 도구 404]');
for (const path of ['/api/naver-rank?q=' + encodeURIComponent('캠핑의자'), '/api/naver-status', '/api/trends', '/api/autocomplete?q=캠핑의자']) {
  const r = await req.get(BASE + path, { maxRedirects: 0 });
  check('404 ' + path.slice(0, 60), r.status() === 404, 'status=' + r.status() + ' ct=' + r.headers()['content-type']);
}
for (const id of ['keywords-live', 'reverse-price', 'discount', 'word-freq', 'ad-roi', 'title-check', 'keyword-mix']) {
  const r = await req.get(`${BASE}/tool/${id}`, { maxRedirects: 0 });
  check('제거 도구 404 /tool/' + id, r.status() === 404, 'status=' + r.status());
}

/* =========================================================
   2. 정적 HTML 응답 헤더·직접 접속 200 (리다이렉트 없이)
   ========================================================= */
console.log('\n[2. 클린 URL 직접 접속 200 · 고유 메타 · 정적 본문]');
const canonicalOf = async (path) => {
  const r = await req.get(BASE + path, { maxRedirects: 0 });
  const html = await r.text();
  return { status: r.status(), html };
};
const titles = new Set(), descs = new Set();
for (const id of TOOLS) {
  const path = `/tool/${id}`;
  const { status, html } = await canonicalOf(path);
  check(`${path} HTTP 200 (리다이렉트 없음)`, status === 200, 'status=' + status);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || '';
  check(`${id} 고유 <title>`, title.includes('툴스냅') && title.length > 8, title);
  check(`${id} 고유 <meta description>`, desc.length > 40, desc.slice(0, 50));
  check(`${id} canonical = ${path}`, canonical === BASE + path, canonical);
  check(`${id} 정적 HTML에 안내 4종(JS 전)`, /<h2>언제 쓰나요<\/h2>/.test(html) && /<h2>입력 예시<\/h2>/.test(html) && /<h2>결과 읽는 법<\/h2>/.test(html) && /<h2>자주 묻는 질문<\/h2>/.test(html));
  check(`${id} 정적 HTML에 FAQ 3개`, (html.match(/<details class="faq-item">/g) || []).length === 3, String((html.match(/class="faq-item"/g) || []).length));
  check(`${id} FAQPage JSON-LD`, html.includes('"FAQPage"'));
  check(`${id} Web Analytics beacon`, html.includes('static.cloudflareinsights.com/beacon.min.js') && html.includes('43b4bdfc42df495d9c698a49ebcf4971'));
  titles.add(title); descs.add(desc);
}
check('11개 도구 title 모두 고유', titles.size === TOOLS.length, titles.size + '');
check('11개 도구 description 모두 고유', descs.size === TOOLS.length, descs.size + '');
const toolsPage = await canonicalOf('/tools');
check('/tools HTTP 200', toolsPage.status === 200);
check('/tools 11개 도구 포함', TOOLS.every((id) => toolsPage.html.includes(`href="/tool/${id}"`)));

/* =========================================================
   3. 홈 — 첫 문장 · 검색 입력창 하나 · 핵심 3개 크게 · 전체 도구 · 패밀리 맨 아래 · 광고/제휴 없음
   ========================================================= */
console.log('\n[3. 홈 화면]');
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await sleep(300);
check('첫 문장 = "스마트스토어·쿠팡 셀러가 매일 쓰는 계산·점검 도구"', (await text('.hero-sub')) === '스마트스토어·쿠팡 셀러가 매일 쓰는 계산·점검 도구', await text('.hero-sub'));
check('히어로 3모드 탭 없음', (await page.locator('.mode-tabs, .mode-tab').count()) === 0);
check('히어로 검색 입력창 1개', (await page.locator('.hero-card input').count()) === 1);
check('검색 입력창 id=heroInput', (await page.locator('#heroInput').count()) === 1);
check('핵심 도구 3개 큰 카드', (await page.locator('.core-card').count()) === 3, String(await page.locator('.core-card').count()));
const coreIds = await page.locator('.core-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-core')));
check('큰 카드 = margin·settlement·forbidden', coreIds.join(',') === 'margin,settlement,forbidden', coreIds.join(','));
check('"전체 도구" 섹션에 11개', (await page.locator('#allTools .tool-row').count()) === 11, String(await page.locator('#allTools .tool-row').count()));
check('"전체 도구" 그룹 = 핵심 6 + 기타 5', (await text('#allTools')).includes('핵심 도구 6') && (await text('#allTools')).includes('기타 5'));
const order = await page.evaluate(() => {
  const sec = (id) => document.getElementById(id);
  const a = sec('coreTools'), b = sec('allTools'), f = sec('familySection');
  return a && b && f ? (a.compareDocumentPosition(b) & 4 ? 'ab' : '') + (b.compareDocumentPosition(f) & 4 ? 'bf' : '') : '';
});
check('패밀리 앱 소개가 전체 도구 아래(맨 아래)로 이동', order === 'abbf', order);
check('패밀리 앱 4개', (await page.locator('#familySection .spot-row').count()) === 4);
check('히어로·홈 상단에 패밀리 없음', (await page.locator('#heroCard .spot-row, #coreTools .spot-row').count()) === 0);
const homeBody = await page.locator('body').innerText();
check('홈에 "월간 검색량·경쟁정도" 문구 없음', !/월간\s*검색량|경쟁정도|검색광고|실시간 키워드|급상승/.test(homeBody));
check('홈에 스폰서·제휴·광고 문의 없음', !/스폰서|제휴\s*문의|배너\s*문의|광고\s*문의/.test(homeBody));
check('홈에 18종 문구 없음', !homeBody.includes('18종'));
const footTxt = await text('.site-footer');
check('푸터에 시리즈스냅(SeriesSnap)·이메일만', /시리즈스냅\(SeriesSnap\)/.test(footTxt) && footTxt.includes('seriessnap.co@gmail.com') && !/010-|사업자|주소|전화/.test(footTxt), footTxt);
check('beacon 스크립트 존재(홈)', (await page.locator('script[src*="static.cloudflareinsights.com/beacon.min.js"]').count()) >= 1 && (await page.locator('script[data-cf-beacon*="43b4bdfc42df495d9c698a49ebcf4971"]').count()) === 1, String(await page.locator('script[src*="cloudflareinsights"]').count()));
check('beacon 실행됨(performance)', await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('static.cloudflareinsights.com/beacon.min.js'))));

// 검색 동작
await page.fill('#heroInput', '정산');
await sleep(150);
check('홈 검색 "정산" → 결과 표시', (await page.locator('#heroResults .qr-item').count()) >= 1, String(await page.locator('#heroResults .qr-item').count()));
check('검색 결과 링크 = 클린 URL /tool/settlement', (await page.locator('#heroResults .qr-item a').first().getAttribute('href')) === '/tool/settlement');
await page.press('#heroInput', 'Enter');
await page.waitForURL('**/tool/settlement', { timeout: 10000 });
check('검색 Enter → /tool/settlement 이동', page.url() === BASE + '/tool/settlement', page.url());
await page.goBack({ waitUntil: 'networkidle' });

/* =========================================================
   4. 도구 11종 실제 동작
   ========================================================= */
console.log('\n[4. 도구 11종 동작]');

// margin (+ 판매가 역산 · 할인율 통합 탭)
await page.goto(BASE + '/tool/margin', { waitUntil: 'networkidle' });
await sleep(200);
check('margin: 제목', (await page.title()).startsWith('마진·수수료 계산기'));
check('margin: 안내 4블록', (await page.locator('#guide h2').allInnerTexts()).join(',') === '언제 쓰나요,입력 예시,결과 읽는 법,자주 묻는 질문');
check('margin: FAQ 3개', (await page.locator('#guide .faq-item').count()) === 3);
check('margin: 통합 탭 3개', (await page.locator('.tool-tab').allInnerTexts()).join(',') === '마진·수수료,판매가 역산,할인율', (await page.locator('.tool-tab').allInnerTexts()).join(','));
check('margin: 기본 순이익 계산', (await text('#mg-profit')) === '8,263원', await text('#mg-profit'));
await page.fill('#mg-price', '30000'); await page.fill('#mg-cost', '10000'); await sleep(100);
check('margin: 판매가 30000·원가 10000 → 순이익 재계산', (await text('#mg-profit')) !== '8,263원' && (await text('#mg-profit')).includes('원'), await text('#mg-profit'));
await page.click('.tool-tab[data-ui-tab="reverse-price"]'); await sleep(80);
check('margin: 판매가 역산 탭 동작', (await text('#rp-price')) === '23,830원', await text('#rp-price'));
await page.click('.tool-tab[data-ui-tab="discount"]'); await sleep(80);
check('margin: 할인율 탭 동작', (await text('#dc-final')) === '24,368원', await text('#dc-final'));
await page.fill('#dc-price', '50000'); await sleep(80);
check('margin: 할인율 입력 변경 반영', (await text('#dc-final')) !== '24,368원', await text('#dc-final'));

// settlement
await page.goto(BASE + '/tool/settlement', { waitUntil: 'networkidle' });
check('settlement: 정산 예정일 계산', /년 \d+월 \d+일/.test(await text('#sc-big-date')), await text('#sc-big-date'));
await page.selectOption('#sc-channel', 'coupang_week'); await sleep(100);
check('settlement: 쿠팡 주정산 분할 2건', (await page.locator('.sc-split').count()) === 2, String(await page.locator('.sc-split').count()));

// vat (+ 종합소득세 통합 탭)
await page.goto(BASE + '/tool/vat', { waitUntil: 'networkidle' });
check('vat: 부가세 계산', (await text('#vat-big')).includes('원'), await text('#vat-big'));
check('vat: 통합 탭 2개', (await page.locator('.tool-tab').allInnerTexts()).join(',') === '부가세 계산,부가세·종합소득세');
await page.click('.tool-tab[data-ui-tab="tax-calc"]'); await sleep(100);
check('vat: 부가세·종합소득세 탭 계산', (await text('#tx-total')).includes('원'), await text('#tx-total'));

// forbidden (+ 단어 빈도 통합 탭)
await page.goto(BASE + '/tool/forbidden', { waitUntil: 'networkidle' });
check('forbidden: 금지어 진단', /발견|통과|개선|주의/.test(await text('#fc-badge')), await text('#fc-badge'));
check('forbidden: 통합 탭 2개', (await page.locator('.tool-tab').allInnerTexts()).join(',') === '금지어·과장 점검,단어 빈도 분석');
await page.click('.tool-tab[data-ui-tab="word-freq"]'); await sleep(120);
check('forbidden: 단어 빈도 탭 결과', (await page.locator('#wf-top .density-row').count()) > 0, String(await page.locator('#wf-top .density-row').count()));

// roas
await page.goto(BASE + '/tool/roas', { waitUntil: 'networkidle' });
check('roas: ROAS 계산', (await text('#ad-roas')) === '300.0%', await text('#ad-roas'));
await page.fill('#ad-margin', '20000'); await sleep(80);
check('roas: 마진 변경 시 재계산', (await text('#ad-becvr')).includes('%'), await text('#ad-becvr'));

// charcount
await page.goto(BASE + '/tool/charcount', { waitUntil: 'networkidle' });
check('charcount: 글자수 계산', /\d+자/.test(await text('#tc-all')), await text('#tc-all'));
await page.fill('#tc-text', '가나다라마 바사'); await sleep(80);
check('charcount: 입력 변경 반영(공백 포함 8자)', (await text('#tc-all')) === '8자', await text('#tc-all'));

// utm
await page.goto(BASE + '/tool/utm', { waitUntil: 'networkidle' });
check('utm: 추적 링크 생성', (await text('#utm-out')).includes('utm_source=instagram') && (await text('#utm-out')).includes('utm_campaign=2026_winter_sale'), (await text('#utm-out')).slice(0, 80));

// hashtag
await page.goto(BASE + '/tool/hashtag', { waitUntil: 'networkidle' });
check('hashtag: 해시태그 정리', (await text('#ht-inline')).includes('#강남피부과') && (await text('#ht-badge')).includes('4개'), await text('#ht-badge') + ' / ' + await text('#ht-inline'));

// resize
await page.goto(BASE + '/tool/resize', { waitUntil: 'networkidle' });
await page.setInputFiles('#ir-file', TEST_IMG); await sleep(700);
check('resize: 이미지 변환 완료', (await text('#ir-badge')).includes('변환 완료'), await text('#ir-badge'));
check('resize: 다운로드 버튼 활성', !(await page.locator('#ir-download').isDisabled()));

// serp
await page.goto(BASE + '/tool/serp', { waitUntil: 'networkidle' });
check('serp: 플랫폼별 카드 4개', (await page.locator('#pp-grid .serp-card').count()) === 4, String(await page.locator('#pp-grid .serp-card').count()));

// cardnews
await page.goto(BASE + '/tool/cardnews', { waitUntil: 'networkidle' });
await sleep(300);
check('cardnews: 1080×1350 캔버스', (await page.locator('#cn-canvas').getAttribute('width')) === '1080' && (await page.locator('#cn-canvas').getAttribute('height')) === '1350');
check('cardnews: 미리보기 배지', (await text('#cn-badge')).includes('1080×1350'), await text('#cn-badge'));

/* =========================================================
   5. sitemap.xml · robots · 보안/CSP 헤더
   ========================================================= */
console.log('\n[5. sitemap · CSP · 캐시]');
const sm = await req.get(BASE + '/sitemap.xml', { maxRedirects: 0 });
const smText = await sm.text();
check('sitemap.xml HTTP 200', sm.status() === 200, 'status=' + sm.status());
check('sitemap 클린 URL(13개)', smText.includes(`<loc>${BASE}/</loc>`) && smText.includes(`<loc>${BASE}/tools</loc>`) && TOOLS.every((id) => smText.includes(`<loc>${BASE}/tool/${id}</loc>`)));
check('sitemap에 해시(#/)·제거 도구 없음', !smText.includes('#/') && !smText.includes('keywords-live') && !smText.includes('reverse-price'));
for (const loc of [...smText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) {
  const r = await req.get(loc, { maxRedirects: 0 });
  check('sitemap URL 200 ' + loc.replace(BASE, ''), r.status() === 200, 'status=' + r.status());
}
const homeRes = await req.get(BASE + '/');
const csp = homeRes.headers()['content-security-policy'] || '';
check('CSP script-src에 Cloudflare Insights 허용', /script-src[^;]*static\.cloudflareinsights\.com/.test(csp), csp.slice(0, 120));
check('CSP connect-src에 cloudflareinsights 허용', /connect-src[^;]*cloudflareinsights\.com/.test(csp));
check('robots.txt sitemap 안내', (await (await req.get(BASE + '/robots.txt')).text()).includes('sitemap.xml'));

/* =========================================================
   6. 모바일(390×844) 스크린샷
   ========================================================= */
console.log('\n[6. 모바일 스크린샷]');
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', deviceScaleFactor: 1 });
const mp = await mctx.newPage();
mp.on('console', (m) => { if (m.type() === 'error') errors.console.push('[mobile] ' + m.text().slice(0, 300)); });
mp.on('pageerror', (e) => errors.pageerror.push('[mobile] ' + e.message.slice(0, 300)));
mp.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon.ico')) errors.http.push('[mobile] ' + r.status() + ' ' + r.url()); });
await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
await sleep(500);
await mp.screenshot({ path: SHOTS + '/v2-home-mobile.png', fullPage: true });
check('모바일 홈 스크린샷 저장', fs.existsSync(SHOTS + '/v2-home-mobile.png'));
const noHScroll = await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
check('모바일 홈 가로 넘침 없음', noHScroll);
await mp.goto(BASE + '/tool/margin', { waitUntil: 'networkidle' });
await sleep(500);
await mp.screenshot({ path: SHOTS + '/v2-tool-margin-mobile.png', fullPage: true });
check('모바일 마진 도구 스크린샷 저장', fs.existsSync(SHOTS + '/v2-tool-margin-mobile.png'));
check('모바일 마진 페이지 가로 넘침 없음', await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
check('모바일 마진 계산 동작', norm(await mp.locator('#mg-profit').innerText()) === '8,263원', await mp.locator('#mg-profit').innerText());
await mctx.close();

// 데스크톱 홈 스크린샷(참고)
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await sleep(400);
await page.screenshot({ path: SHOTS + '/v2-home-desktop.png', fullPage: true });

/* =========================================================
   7. 콘솔·HTTP 에러
   ========================================================= */
console.log('\n[7. 에러 점검]');
check('콘솔 에러 0', errors.console.length === 0, JSON.stringify(errors.console.slice(0, 5)));
check('pageerror 0', errors.pageerror.length === 0, JSON.stringify(errors.pageerror.slice(0, 5)));
check('의도 외 HTTP 4xx/5xx 0', errors.http.length === 0, JSON.stringify(errors.http.slice(0, 8)));

await browser.close();
const result = { time: new Date().toISOString(), base: BASE, pass, fail, failures, errors };
fs.writeFileSync('/workspace/work/toolsnap/scripts/verify-result.json', JSON.stringify(result, null, 2));
console.log(`\n결과: ${pass}/${pass + fail} 통과, 실패 ${fail}`);
if (fail) { console.log('실패 목록:', failures.map((f) => f.name + (f.detail ? ' — ' + f.detail : '')).join('\n')); process.exit(1); }
