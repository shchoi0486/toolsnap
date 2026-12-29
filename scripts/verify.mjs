/* 툴스냅 라이브 전수 검증 (Playwright)
   사용: BASE_URL=https://toolsnap.seriescalc.com node scripts/verify.mjs
*/
import { chromium } from '/workspace/.tools/pw/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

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

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const errors = { console: [], pageerror: [], http: [] };

const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  locale: 'ko-KR',
  acceptDownloads: true,
  permissions: ['clipboard-read', 'clipboard-write']
});
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
const page = await ctx.newPage();
page.setDefaultTimeout(15000);
page.on('console', (m) => { if (m.type() === 'error') errors.console.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.pageerror.push(e.message.slice(0, 300)));
page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon.ico')) errors.http.push(r.status() + ' ' + r.url()); });

async function go(hash) {
  await page.goto(BASE + '/' + (hash || ''), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#app > section.hero-card, #app > header.page-head, #app > nav.crumbs, #app > div.notfound', { timeout: 15000 });
  await sleep(120);
}
async function text(sel) { return norm(await page.locator(sel).first().innerText()); }
async function val(sel) { return page.locator(sel).first().inputValue(); }
async function clipboard() { try { return await page.evaluate(() => navigator.clipboard.readText()); } catch (e) { return ''; } }
async function checkCopy(sel, expectSubstr, name) {
  await page.click(sel);
  await sleep(220);
  const clip = await clipboard();
  const toast = await page.locator('#toast').innerText().catch(() => '');
  check(name || '복사 동작', clip.includes(expectSubstr) || norm(toast).length > 0, `clip=${clip.slice(0, 80)} toast=${toast}`);
}

/* =========================================================
   A. 홈 (모듈형 카드 UI)
   ========================================================= */
console.log('\n[홈 · 데스크톱]');
await go('');
await sleep(400);
check('홈 h1 = 툴스냅', (await text('h1')) === '툴스냅', await text('h1'));
check('상단 가로 메뉴 없음(헤더 4탭만)', (await page.locator('.main-nav, .mobile-nav').count()) === 0 && (await page.locator('#topTabs a').count()) === 4 && await page.locator('#topTabs').isVisible());
const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
check('바탕색 라이트 쿨그레이 #F3F5F8', bodyBg === 'rgb(243, 245, 248)', bodyBg);
check('바로가기 8개(4×2)', (await page.locator('.shortcuts .shortcut').count()) === 8);
check('업무별 도구 리스트 5개', (await page.locator('#homeToolList .tool-row').count()) === 5);
check('빠른 계산기 독립 카드', await page.locator('#quickCalc').isVisible());
check('시리즈스냅 스포트라이트 패밀리 4개', (await page.locator('#familySpotlight .spot-row').count()) === 4);
check('추천 동선 3줄', (await page.locator('#familySpotlight .flow-row').count()) === 3);
const footTxt = norm(await page.locator('.site-footer').innerText());
check('푸터에 시리즈스냅(SeriesSnap)·이메일만', /시리즈스냅\(SeriesSnap\)/.test(footTxt) && footTxt.includes('seriessnap.co@gmail.com') && !/010-|사업자|주소|전화/.test(footTxt), footTxt);
check('홈에 스폰서·패밀리 카드 구형 클래스 없음', (await page.locator('.sponsor-card, .family-grid, .tool-card').count()) === 0);

// 업무별 도구 탭 필터 + 검색
const homeRows = () => page.locator('#homeToolList .tool-row').count();
await page.click('#homeCatTabs .cat-tab[data-cat="seller"]');
check('홈 탭: 셀러 5개', (await homeRows()) === 5, String(await homeRows()));
await page.click('#homeCatTabs .cat-tab[data-cat="blog"]');
check('홈 탭: 블로그 5개', (await homeRows()) === 5, String(await homeRows()));
await page.click('#homeCatTabs .cat-tab[data-cat="ads"]');
check('홈 탭: 광고 3개', (await homeRows()) === 3, String(await homeRows()));
await page.click('#homeCatTabs .cat-tab[data-cat="util"]');
check('홈 탭: 유틸 1개', (await homeRows()) === 1, String(await homeRows()));
await page.click('#homeCatTabs .cat-tab[data-cat="all"]');
check('홈 탭: 전체 5개(미리보기)', (await homeRows()) === 5, String(await homeRows()));
await page.fill('#exploreSearch', '부가세');
await sleep(120);
check('업무별 도구 검색 "부가세"', (await homeRows()) >= 1 && (await page.locator('#homeToolList .tool-row').first().getAttribute('data-tool-row')) === 'vat', String(await homeRows()));
await page.fill('#exploreSearch', '');
await page.dispatchEvent('#exploreSearch', 'input');
await sleep(80);
check('검색어 비우면 전체 5개 복귀', (await homeRows()) === 5, String(await homeRows()));
await page.fill('#exploreSearch', 'zzzz없음');
await sleep(120);
check('검색 결과 없음 안내', await page.locator('#exploreEmpty').isVisible());
await page.fill('#exploreSearch', '');
await page.dispatchEvent('#exploreSearch', 'input');

// 빠른 계산기 (마진 / 광고비 ROAS)
check('빠른 계산기 기본 마진 8,763원 · 35.1%', (await text('#qc-margin-profit')) === '8,763원' && (await text('#qc-margin-rate')) === '35.1%' && (await text('#qc-margin-fee')) === '1,237원', `${await text('#qc-margin-profit')} / ${await text('#qc-margin-rate')} / ${await text('#qc-margin-fee')}`);
await page.fill('#qc-price', '30000');
await sleep(100);
check('빠른 계산기 판매가 30,000 반영(13,516원)', (await text('#qc-margin-profit')) === '13,516원' && (await text('#qc-margin-fee')) === '1,484원', `${await text('#qc-margin-profit')} / ${await text('#qc-margin-fee')}`);
await page.click('#qcMode [data-qc="roas"]');
await sleep(100);
check('빠른 계산기 ROAS 7일 140건 · 3.33%', (await text('#qc-roas-conv')) === '140건' && (await text('#qc-roas-cvr')) === '3.33%' && norm(await text('#qc-roas-note')).includes('2,100,000원'), `${await text('#qc-roas-conv')} / ${await text('#qc-roas-cvr')} / ${await text('#qc-roas-note')}`);
await page.fill('#qc-budget', '600000');
await sleep(100);
check('빠른 계산기 예산 60만 → 7일 280건·4,200,000원', (await text('#qc-roas-conv')) === '280건' && norm(await text('#qc-roas-note')).includes('4,200,000원'), await text('#qc-roas-conv'));
await page.click('#qcMode [data-qc="margin"]');

// 히어로: 도구 찾기
await page.fill('#heroInput', '마진');
await sleep(150);
const findItems = await page.locator('#heroResults .qr-item').count();
check('히어로 도구 찾기 "마진" 결과', findItems >= 1 && (await page.locator('#heroResults .qr-item a').first().getAttribute('href')) === '#/tool/margin', `items=${findItems}`);
await page.press('#heroInput', 'Enter');
await page.waitForSelector('#mg-price');
check('히어로 Enter → 마진 도구 이동', (await text('h1')).includes('오픈마켓 마진'), await text('h1'));

// 히어로: 빠른 키워드 조합
await go('');
await page.click('.mode-tab[data-mode="keyword"]');
await page.fill('#heroInput', '강남, 역삼 / 피부과 / 추천, 예약');
await page.click('#heroRun');
await sleep(150);
const kwTags = await page.locator('#heroResults .qr-tag').count();
const kwHead = norm(await page.locator('#heroResults .qr-head').innerText());
check('히어로 빠른 키워드 조합 6개', kwTags === 6 && kwHead.includes('6개'), `tags=${kwTags} head=${kwHead}`);
check('키워드 조합 결과 내용', norm(await page.locator('#heroResults').innerText()).includes('강남 피부과 추천'), '');
await page.click('#heroResults [data-act="edit-kw"]');
await page.waitForSelector('#kw-a');
check('키워드 조합기로 시드 전달', (await val('#kw-a')) === '강남, 역삼' && (await val('#kw-c')) === '추천, 예약', `${await val('#kw-a')} | ${await val('#kw-c')}`);
check('시드 반영 조합 6개', norm(await text('#kw-count')).includes('6개'), await text('#kw-count'));

// 히어로: 빠른 마진 계산
await go('');
await page.click('.mode-tab[data-mode="margin"]');
await page.fill('#heroInput', '판매가 25000 원가 12000 배송비 3000');
await page.click('#heroRun');
await sleep(150);
const qm = norm(await page.locator('#heroResults').innerText());
check('히어로 빠른 마진 계산(순이익 8,763원·35.1%)', qm.includes('8,763원') && qm.includes('35.1%'), qm.slice(0, 200));
await page.click('#heroResults [data-act="open-mg"]');
await page.waitForSelector('#mg-price');
await sleep(150);
check('마진 계산기로 시드 전달', (await val('#mg-price')) === '25000' && (await val('#mg-ship')) === '3000' && (await text('#mg-profit')) === '8,763원', `${await val('#mg-price')}/${await text('#mg-profit')}`);

/* =========================================================
   B. 공통: 테마/검색 모달/카테고리·계산기·패밀리 탭
   ========================================================= */
console.log('\n[공통 UI]');
await go('');
await page.click('#themeToggle');
check('다크 모드 토글', (await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'dark');
await page.click('#themeToggle');
check('라이트 모드 복귀', (await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'light');

await page.click('#openSearch');
await sleep(120);
check('빠른 검색 모달 열림', await page.locator('#searchModal').isVisible());
await page.fill('#searchModalInput', '글자');
await sleep(120);
check('모달 검색 결과', (await page.locator('#searchModalResults .qr-item').count()) >= 1 && (await page.locator('#searchModalResults .qr-item a').first().getAttribute('href')) === '#/tool/text-counter');
await page.press('#searchModalInput', 'Enter');
await page.waitForSelector('#tc-text');
await sleep(120);
check('모달 Enter → 도구 이동·모달 닫힘', (await page.locator('#searchModal').isHidden()) && (await text('h1')).includes('글자수'), await text('h1'));

await go('#/tools');
check('전체 도구 페이지 리스트 12개', (await page.locator('#toolsPageGrid .tool-row').count()) === 12 && (await text('h1')) === '전체 도구');
check('전체 도구 페이지 카테고리 아이콘 탭 5개', (await page.locator('#toolsCatTabs .cat-tab').count()) === 5);
await page.fill('#toolsSearch', 'utm');
await sleep(120);
check('전체 도구 검색 "utm"', (await page.locator('#toolsPageGrid .tool-row').count()) === 1 && (await page.locator('#toolsPageGrid .tool-row').first().getAttribute('data-tool-row')) === 'utm');
await page.click('a.cat-tab[href="#/tools/seller"]');
await page.waitForSelector('h1:has-text("스마트스토어·쿠팡")');
await sleep(150);
check('셀러 카테고리 페이지 5개', (await page.locator('#toolsPageGrid .tool-row').count()) === 5 && (await text('h1')) === '스마트스토어·쿠팡', await text('h1'));

await go('#/calc');
check('계산기 탭 페이지', (await text('h1')) === '계산기' && (await page.locator('#quickCalc').isVisible()) && (await page.locator('#moreCalcs .tool-row').count()) === 3);
await go('#/family');
check('패밀리 탭 페이지', (await text('h1')) === '시리즈스냅 패밀리' && (await page.locator('.family-row').count()) === 4 && (await page.locator('#flowCard .flow-row').count()) === 3);
check('패밀리 문의 메일 링크', (await page.locator('.contact-card a[href^="mailto:seriessnap.co@gmail.com"]').count()) >= 1);
await go('#/tool/does-not-exist');
check('없는 도구 → 안내 화면', norm(await page.locator('#app').innerText()).includes('찾을 수 없어요'));

/* =========================================================
   C. 12종 도구 전수 테스트
   ========================================================= */
console.log('\n[1] 마진·수수료 계산기');
await go('#/tool/margin');
check('기본 순이익 8,263원 / 마진율 33.1%', (await text('#mg-profit')) === '8,263원' && (await text('#mg-margin')) === '33.1%', `${await text('#mg-profit')} / ${await text('#mg-margin')}`);
check('기본 수수료 1,237원 / 정산 23,763원', (await text('#mg-fees')) === '1,237원' && (await text('#mg-settle')) === '23,763원', `${await text('#mg-fees')} / ${await text('#mg-settle')}`);
check('기본 부가세 1,182원 / 손익분기 ROAS 302.5%', (await text('#mg-vat')) === '1,182원' && (await text('#mg-beroas')) === '302.5%', `${await text('#mg-vat')} / ${await text('#mg-beroas')}`);
await page.selectOption('#mg-preset', 'coupang');
await sleep(100);
check('쿠팡 프리셋 적용(수수료 11.88% → 2,970원)', (await text('#mg-fees')) === '2,970원' && norm(await text('#mg-preset-note')).includes('쿠팡'), await text('#mg-fees'));
await page.fill('#mg-price', '30000');
await sleep(100);
check('판매가 30,000원 변경 → 순이익 10,936원', (await text('#mg-profit')) === '10,936원', await text('#mg-profit'));
await page.selectOption('#mg-tax', 'simple');
await sleep(100);
check('간이과세 전환 → 업종 선택 노출·부가세 450원', (await page.locator('#mg-va-wrap').isVisible()) && (await text('#mg-vat')) === '450원', await text('#mg-vat'));
await page.fill('#mg-fee1', '5');
await sleep(100);
check('수수료 직접 수정 → 프리셋 custom', (await val('#mg-preset')) === 'custom', await val('#mg-preset'));
await checkCopy('#mg-copy', '순이익', '마진 결과 복사');
await page.click('#mg-reset');
await sleep(100);
check('마진 초기화', (await text('#mg-profit')) === '8,263원' && (await val('#mg-preset')) === 'smart_young', await text('#mg-profit'));

console.log('\n[2] 광고비·ROAS·손익분기점 계산기');
await go('#/tool/ad-roi');
check('기본 ROAS 300.0%', (await text('#ad-roas')) === '300.0%', await text('#ad-roas'));
check('기본 적자 구간 판정', (await text('#ad-badge')) === '적자 구간', await text('#ad-badge'));
check('손익분기 전환율 3.33% · ROAS 333% · 허용 CPC 450원', (await text('#ad-becvr')) === '3.33%' && (await text('#ad-beroas')) === '333%' && (await text('#ad-allowcpc')) === '450원', `${await text('#ad-becvr')} / ${await text('#ad-beroas')} / ${await text('#ad-allowcpc')}`);
const adTbl = norm(await page.locator('#ad-table').innerText());
check('기간표 1일/7일/30일 매출·클릭', adTbl.includes('300,000원') && adTbl.includes('2,100,000원') && adTbl.includes('9,000,000원') && adTbl.includes('200회') && adTbl.includes('1,400회') && adTbl.includes('6,000회'), adTbl.slice(0, 200));
await page.fill('#ad-cvr', '5');
await sleep(100);
check('전환율 5% → 흑자 구간·ROAS 500.0%', (await text('#ad-badge')) === '흑자 구간' && (await text('#ad-roas')) === '500.0%', `${await text('#ad-badge')} ${await text('#ad-roas')}`);
check('전환율 5% → 1일 이익 50,000원', norm(await page.locator('#ad-table').innerText()).includes('50,000원'), '');
await page.fill('#ad-budget', '200000');
await sleep(100);
check('예산 20만원 → 1일 클릭 400회', norm(await page.locator('#ad-table').innerText()).includes('400회'), '');
await checkCopy('#ad-copy', 'ROAS', 'ROAS 결과 복사');
await page.click('#ad-reset');
await sleep(100);
check('ROAS 초기화', (await val('#ad-cvr')) === '3', await val('#ad-cvr'));

console.log('\n[3] 키워드 조합기');
await go('#/tool/keyword-mix');
check('기본 조합 18개', norm(await text('#kw-count')).includes('18개') && (await page.locator('#kw-list li').count()) === 18, await text('#kw-count'));
check('기본 첫 조합 = 강남 피부과', norm(await page.locator('#kw-list li').first().innerText()).includes('강남 피부과'), await page.locator('#kw-list li').first().innerText());
await page.uncheck('#kw-space');
await sleep(80);
check('공백 제외 옵션 → 강남피부과', norm(await page.locator('#kw-list li').first().innerText()).includes('강남피부과'), await page.locator('#kw-list li').first().innerText());
await page.check('#kw-space');
await page.uncheck('#kw-core');
await sleep(80);
check('핵심 조합 제외 → 12개', norm(await text('#kw-count')).includes('12개'), await text('#kw-count'));
await page.check('#kw-core');
await page.fill('#kw-a', '부산');
await sleep(80);
check('그룹 A 변경 → 6개', norm(await text('#kw-count')).includes('6개'), await text('#kw-count'));
await checkCopy('#kw-copy', '부산', '키워드 전체 복사');
const [dlCsv] = await Promise.all([page.waitForEvent('download'), page.click('#kw-csv')]);
const csvPath = await dlCsv.path();
const csvText = fs.readFileSync(csvPath, 'utf8');
check('CSV 다운로드(파일명·헤더·6행)', /toolsnap-keywords-\d+\.csv/.test(dlCsv.suggestedFilename()) && csvText.includes('키워드,그룹A,그룹B,그룹C') && csvText.trim().split(/\r?\n/).length === 7, `${dlCsv.suggestedFilename()} lines=${csvText.trim().split(/\r?\n/).length}`);
await page.click('#kw-reset');
await sleep(80);
check('키워드 초기화(빈 상태)', norm(await text('#kw-badge')) === '그룹을 입력하세요', await text('#kw-badge'));
await page.click('#kw-example');
await sleep(80);
check('예시 버튼 → 18개', norm(await text('#kw-count')).includes('18개'), await text('#kw-count'));

console.log('\n[4] 블로그 글자수·키워드 밀도 분석기');
await go('#/tool/text-counter');
await page.fill('#tc-text', '안녕 세상! 좋은 하루.');
await sleep(100);
check('글자수 공백 포함 13 / 제외 10', (await text('#tc-all')) === '13자' && (await text('#tc-nospace')) === '10자', `${await text('#tc-all')} / ${await text('#tc-nospace')}`);
check('UTF-8 바이트 29B', (await text('#tc-bytes')) === '29B', await text('#tc-bytes'));
check('문장 2 · 단락 1', (await text('#tc-sent')) === '2문장' && (await text('#tc-para')) === '1단락', `${await text('#tc-sent')} / ${await text('#tc-para')}`);
const dens = norm(await page.locator('#tc-density').innerText());
check('단어 밀도 TOP(안녕 25.0%)', dens.includes('안녕') && dens.includes('25.0%'), dens.slice(0, 120));
await page.click('#tc-example');
await sleep(100);
check('예시 글 분석(글자수 > 100)', parseInt((await text('#tc-all')).replace(/[^0-9]/g, ''), 10) > 100, await text('#tc-all'));
await checkCopy('#tc-copy', '공백 포함', '글자수 결과 복사');
await page.click('#tc-clear');
await sleep(80);
check('비우기 → 0자 대기', (await text('#tc-all')) === '0자' && (await text('#tc-badge')) === '글을 입력하세요', await text('#tc-badge'));

console.log('\n[5] 상품명·제목 길이 & 중복·금칙어 점검기');
await go('#/tool/title-check');
const thChecks = norm(await page.locator('#th-checks').innerText());
check('과장 표현(최고·100%·보장) 검출', thChecks.includes('최고') && thChecks.includes('100%') && thChecks.includes('보장') && (await text('#th-badge')).includes('개선 필요'), await text('#th-badge'));
check('특수문자 ! 검출', thChecks.includes('! ×2'), thChecks);
check('길이 게이지 33자 표시', (await text('#th-naver-count')) === '33자', await text('#th-naver-count'));
await page.click('#th-apply');
await sleep(100);
check('정리 제안 적용 → 특수문자 제거', (await val('#th-title')) === '강남 피부과 최고의 레이저 시술 100% 만족 보장 추천', await val('#th-title'));
await page.fill('#th-title', '무선 청소기 가성비 추천');
await sleep(100);
check('정상 제목 → 통과', (await text('#th-badge')) === '통과 ✓', await text('#th-badge'));
await page.fill('#th-title', '무선 청소기 무선 청소기 추천');
await sleep(100);
check('중복 단어 검출', norm(await page.locator('#th-checks').innerText()).includes('무선 ×2'), norm(await page.locator('#th-checks').innerText()).slice(0, 200));
const longTitle = '가'.repeat(60);
await page.fill('#th-title', longTitle);
await sleep(100);
check('60자 제목 → 네이버 게이지 warn', (await page.locator('#th-gauge-naver').getAttribute('class')).includes('warn') && (await text('#th-badge')).includes('주의'));
await page.fill('#th-title', '가'.repeat(110));
await sleep(100);
check('110자 제목 → 최대 초과', (await text('#th-badge')).includes('개선 필요') && (await page.locator('#th-gauge-naver').getAttribute('class')).includes('bad'));
await checkCopy('#th-copy', '상품명 진단', '진단 결과 복사');
await page.click('#th-example');
await sleep(80);

console.log('\n[6] 판매가 역산기');
await go('#/tool/reverse-price');
check('목표 마진 30% → 권장 판매가 23,830원', (await text('#rp-price')) === '23,830원', await text('#rp-price'));
check('예상 순이익 7,151원 · 마진 30.0% · 수수료 1,179원', (await text('#rp-out-profit')) === '7,151원' && (await text('#rp-out-margin')) === '30.0%' && (await text('#rp-out-fee')) === '1,179원', `${await text('#rp-out-profit')} / ${await text('#rp-out-margin')} / ${await text('#rp-out-fee')}`);
await page.click('#rp-mode .seg-btn[data-mode="profit"]');
await page.fill('#rp-profit', '5000');
await sleep(100);
check('목표 순이익 5,000원 → 판매가 21,570원', (await text('#rp-price')) === '21,570원' && (await text('#rp-out-profit')) === '5,003원', `${await text('#rp-price')} / ${await text('#rp-out-profit')}`);
await page.click('#rp-mode .seg-btn[data-mode="margin"]');
await page.fill('#rp-margin', '99');
await sleep(100);
check('불가능한 목표 마진 99% → 오류 안내', (await page.locator('#rp-error').isVisible()) && (await text('#rp-price')) === '계산 불가', await text('#rp-price'));
await page.click('#rp-reset');
await sleep(100);
check('역산기 초기화', (await text('#rp-price')) === '23,830원', await text('#rp-price'));
await checkCopy('#rp-copy', '권장 판매가', '역산 결과 복사');

console.log('\n[7] 할인율·쿠폰·최종가 계산기');
await go('#/tool/discount');
check('기본 최종가 24,368원 · 총 할인율 18.8%', (await text('#dc-final')) === '24,368원' && (await text('#dc-rate')) === '18.8%', `${await text('#dc-final')} / ${await text('#dc-rate')}`);
check('기본 총 할인액 5,632원', (await text('#dc-total')) === '5,632원', await text('#dc-total'));
await page.selectOption('#dc-1-unit', 'won');
await page.fill('#dc-1-val', '5000');
await sleep(100);
check('즉시할인 5,000원(원 단위) → 최종가 22,563원', (await text('#dc-final')) === '22,563원', await text('#dc-final'));
await page.fill('#dc-price', '50000');
await sleep(100);
check('정가 50,000원 변경 반영', (await text('#dc-k0')) === '50,000원', await text('#dc-k0'));
await checkCopy('#dc-copy', '할인', '할인 결과 복사');
await page.click('#dc-reset');
await sleep(80);
check('할인 계산기 초기화', (await text('#dc-final')) === '24,368원', await text('#dc-final'));

console.log('\n[8] UTM 캠페인 링크 생성기');
await go('#/tool/utm');
const utmOut1 = norm(await text('#utm-out'));
check('기본 UTM 링크 생성', utmOut1 === 'https://smartstore.naver.com/mystore?utm_source=instagram&utm_medium=social&utm_campaign=2026_winter_sale', utmOut1);
await page.fill('#utm-term', '마진계산기');
await page.fill('#utm-content', 'banner_a');
await sleep(100);
check('term·content 추가', norm(await text('#utm-out')).includes('utm_term=') && norm(await text('#utm-out')).includes('utm_content=banner_a'), await text('#utm-out'));
await page.fill('#utm-source', '');
await sleep(100);
check('source 비우면 경고', (await page.locator('#utm-warn').isVisible()) && (await text('#utm-badge')).includes('누락'), await text('#utm-badge'));
await page.fill('#utm-url', 'http://[bad');
await sleep(100);
check('잘못된 URL → 오류', (await text('#utm-badge')) === 'URL 오류', await text('#utm-badge'));
await page.click('#utm-reset');
await sleep(100);
await checkCopy('#utm-copy', 'utm_source=instagram', 'UTM 링크 복사');
check('UTM 초기화', norm(await text('#utm-out')).includes('utm_campaign=2026_winter_sale') && !norm(await text('#utm-out')).includes('utm_term'), await text('#utm-out'));

console.log('\n[9] 검색결과(SERP) 미리보기');
await go('#/tool/serp-preview');
check('4개 플랫폼 미리보기 카드', (await page.locator('#pp-grid .serp-card').count()) === 4);
const serpBadge = await text('#pp-badge');
check('긴 제목은 일부 플랫폼에서 잘림 표시', serpBadge.includes('잘림'), serpBadge);
check('잘린 제목에 말줄임표 표시', norm(await page.locator('#pp-grid').innerText()).includes('…'));
await page.fill('#pp-title', '툴스냅');
await page.fill('#pp-desc', '짧은 설명');
await page.fill('#pp-site', '툴스냅');
await page.fill('#pp-url', 'https://toolsnap.seriescalc.com');
await sleep(120);
check('짧은 문구 → 4개 플랫폼 모두 적정', (await text('#pp-badge')) === '4개 플랫폼 모두 적정', await text('#pp-badge'));
const ppText = norm(await page.locator('#pp-grid').innerText());
check('사이트명·URL 반영', ppText.includes('툴스냅') && ppText.includes('toolsnap.seriescalc.com'), ppText.slice(0, 120));

console.log('\n[10] 부가세(VAT) 계산기');
await go('#/tool/vat');
check('공급가액 1,000,000 → 부가세 100,000·합계 1,100,000', (await text('#vat-s2')) === '100,000원' && (await text('#vat-s3')) === '1,100,000원', `${await text('#vat-s2')} / ${await text('#vat-s3')}`);
await page.click('#vat-dir .seg-btn[data-dir="total"]');
await page.fill('#vat-amount', '1100000');
await sleep(100);
check('합계 1,100,000 역산 → 공급가액 1,000,000', (await text('#vat-s1')) === '1,000,000원' && (await text('#vat-s2')) === '100,000원', `${await text('#vat-s1')} / ${await text('#vat-s2')}`);
await page.click('#vat-tax .seg-btn[data-tax="simple"]');
await page.fill('#vat-amount', '1000000');
await sleep(100);
check('간이과세 15% → 예상 납부세액 15,000원', (await text('#vat-big')) === '15,000원' && norm(await page.locator('#vat-badge').innerText()).includes('간이과세'), `${await text('#vat-big')} / ${await text('#vat-badge')}`);
await page.selectOption('#vat-va', '40');
await sleep(100);
check('부가가치율 40% → 40,000원', (await text('#vat-big')) === '40,000원', await text('#vat-big'));
await checkCopy('#vat-copy', '부가세', '부가세 결과 복사');
await page.click('#vat-reset');
await sleep(100);
check('부가세 초기화', (await text('#vat-s3')) === '1,100,000원' && norm(await text('#vat-badge')).includes('일반과세'), await text('#vat-badge'));

console.log('\n[11] 해시태그·줄바꿈 정리기');
await go('#/tool/hashtag');
check('기본 정리 → 4개 태그(중복 제거)', norm(await text('#ht-badge')) === '4개 태그' && (await page.locator('#ht-tags .chip').count()) === 4, await text('#ht-badge'));
const htInline = norm(await text('#ht-inline'));
check('기본 출력: #강남피부과 #레이저 #피부관리 #예약추천', htInline === '#강남피부과 #레이저 #피부관리 #예약추천', htInline);
await page.selectOption('#ht-space', 'underscore');
await sleep(100);
check('밑줄 옵션 → #강남_피부과', norm(await text('#ht-inline')).startsWith('#강남_피부과'), await text('#ht-inline'));
await page.uncheck('#ht-dedupe');
await sleep(100);
check('중복 제거 해제 → 5개', (await page.locator('#ht-tags .chip').count()) === 5, String(await page.locator('#ht-tags .chip').count()));
await page.check('#ht-dedupe');
const many = Array.from({ length: 32 }, (_, i) => '태그' + (i + 1)).join(', ');
await page.fill('#ht-text', many);
await sleep(100);
check('32개 → 인스타 30개 초과 경고', (await page.locator('#ht-warn').isVisible()) && (await text('#ht-badge')).includes('초과'), await text('#ht-badge'));
await page.fill('#ht-text', '강남 피부과, 레이저, #피부관리, 예약 추천');
await page.selectOption('#ht-space', 'none');
await sleep(100);
await checkCopy('#ht-copy-inline', '#강남피부과', '해시태그 공백 구분 복사');
await checkCopy('#ht-copy-lines', '#강남피부과', '해시태그 줄바꿈 복사');

console.log('\n[12] 이미지 리사이즈 & WebP/JPG 경량화');
await go('#/tool/image-resize');
check('초기 상태: 다운로드 비활성', await page.locator('#ir-download').isDisabled());
await page.setInputFiles('#ir-file', TEST_IMG);
await page.waitForSelector('#ir-badge:has-text("변환 완료")', { timeout: 10000 });
check('원본 로드 640×360', (await text('#ir-orig-dim')) === '640 × 360 px', await text('#ir-orig-dim'));
check('원본 비율 WebP 변환 640×360', (await text('#ir-badge')) === '변환 완료 · 640×360' && (await text('#ir-out-dim')) === '640 × 360 px', `${await text('#ir-badge')} / ${await text('#ir-out-dim')}`);
const outMeta1 = await text('#ir-out-meta');
check('원본 메타 정보(용량·형식)', /WEBP|JPG/.test(outMeta1) && /KB|B/.test(outMeta1), outMeta1);
await page.selectOption('#ir-ratio', '1');
await sleep(300);
check('1:1 크롭 → 640×640', (await text('#ir-out-dim')) === '640 × 640 px', await text('#ir-out-dim'));
await page.selectOption('#ir-format', 'image/jpeg');
await sleep(300);
check('JPG 형식 전환', (await text('#ir-out-meta')).startsWith('JPG'), await text('#ir-out-meta'));
await page.fill('#ir-width', '400');
await sleep(300);
check('가로폭 400 → 400×400', (await text('#ir-out-dim')) === '400 × 400 px', await text('#ir-out-dim'));
const sizeBefore = await text('#ir-out-meta');
await page.evaluate(() => { const r = document.getElementById('ir-quality'); r.value = '30'; r.dispatchEvent(new Event('input', { bubbles: true })); });
await sleep(300);
const sizeAfter = await text('#ir-out-meta');
check('품질 30% → 용량 감소', sizeAfter !== sizeBefore && (await text('#ir-quality-val')) === '30%', `${sizeBefore} → ${sizeAfter}`);
const [dlImg] = await Promise.all([page.waitForEvent('download'), page.click('#ir-download')]);
const imgPath = await dlImg.path();
check('이미지 다운로드(파일명·크기)', /test-image_400x400\.jpg$/.test(dlImg.suggestedFilename()) && fs.statSync(imgPath).size > 1000, `${dlImg.suggestedFilename()} ${fs.statSync(imgPath).size}B`);
await page.click('#ir-reset');
await sleep(150);
check('이미지 도구 초기화', (await text('#ir-badge')) === '이미지 대기' && (await page.locator('#ir-download').isDisabled()));

/* =========================================================
   D. 스크린샷 & 모바일 검증
   ========================================================= */
console.log('\n[스크린샷 · 모바일]');
fs.mkdirSync(SHOTS, { recursive: true });
await go('');
await sleep(500);
await page.screenshot({ path: path.join(SHOTS, '01-home-desktop.png'), fullPage: true });
await go('#/tool/margin');
await sleep(300);
await page.screenshot({ path: path.join(SHOTS, '03-margin-tool.png'), fullPage: true });

const mctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR',
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
});
const mpage = await mctx.newPage();
mpage.setDefaultTimeout(15000);
mpage.on('console', (m) => { if (m.type() === 'error') errors.console.push('mobile: ' + m.text().slice(0, 300)); });
mpage.on('pageerror', (e) => errors.pageerror.push('mobile: ' + e.message.slice(0, 300)));
mpage.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon.ico')) errors.http.push('mobile ' + r.status() + ' ' + r.url()); });
await mpage.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
await mpage.waitForSelector('#homeToolList .tool-row');
await sleep(500);
const mOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('모바일(390) 홈 가로 넘침 없음', mOverflow <= 1, `overflow=${mOverflow}px`);
check('모바일 하단 4탭 바 노출', (await mpage.locator('.bottom-nav').isVisible()) && (await mpage.locator('.bottom-nav a').count()) === 4);
check('모바일 상단 가로 메뉴 숨김', !(await mpage.locator('.top-tabs').isVisible()) && (await mpage.locator('.main-nav, .mobile-nav').count()) === 0);
check('모바일 바로가기 8개(4×2)', (await mpage.locator('.shortcuts .shortcut').count()) === 8);
const navBox = await mpage.locator('.bottom-nav').boundingBox();
check('모바일 하단 바 화면 하단 고정', !!navBox && Math.abs((navBox.y + navBox.height) - 844) <= 2, JSON.stringify(navBox));
const scTops = await mpage.evaluate(() => { const els = [...document.querySelectorAll('.shortcuts .shortcut')]; return [Math.round(els[0].getBoundingClientRect().top), Math.round(els[4].getBoundingClientRect().top)]; });
check('바로가기 4열×2행 배치', scTops[1] > scTops[0] + 40, JSON.stringify(scTops));
await mpage.screenshot({ path: path.join(SHOTS, 'm01-home-top.png') });

// 모바일 빠른 계산기
await mpage.evaluate(() => { const el = document.getElementById('quickCalc'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64); });
await sleep(300);
await mpage.fill('#qc-price', '39800');
await mpage.fill('#qc-cost', '18000');
await sleep(150);
const mProfit = await mpage.locator('#qc-margin-profit').innerText();
check('모바일 빠른 계산기 마진 동작(16,831원·42.3%)', mProfit === '16,831원' && (await mpage.locator('#qc-margin-rate').innerText()) === '42.3%', `${mProfit} / ${await mpage.locator('#qc-margin-rate').innerText()}`);
await mpage.screenshot({ path: path.join(SHOTS, 'm02-home-calc.png') });

// 모바일 업무별 도구 카드
await mpage.evaluate(() => { const el = document.getElementById('toolExplore'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64); });
await sleep(300);
await mpage.click('#homeCatTabs .cat-tab[data-cat="blog"]');
await sleep(150);
check('모바일 업무별 도구 탭 → 블로그 5개', (await mpage.locator('#homeToolList .tool-row').count()) === 5);
await mpage.screenshot({ path: path.join(SHOTS, 'm03-home-explore.png') });
await mpage.click('#homeCatTabs .cat-tab[data-cat="all"]');

// 모바일 스포트라이트
await mpage.evaluate(() => { const el = document.getElementById('familySpotlight'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64); });
await sleep(300);
await mpage.screenshot({ path: path.join(SHOTS, 'm04-home-family.png') });
await mpage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(300);
await mpage.screenshot({ path: path.join(SHOTS, 'm05-home-bottom.png') });
const mOverflow0 = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('모바일 홈 끝까지 가로 넘침 없음', mOverflow0 <= 1, `overflow=${mOverflow0}px`);
const footerVisible = await mpage.evaluate(() => { const f = document.querySelector('.site-footer'); const r = f.getBoundingClientRect(); const n = document.querySelector('.bottom-nav').getBoundingClientRect(); return r.bottom <= n.top + 2 || window.scrollY + window.innerHeight >= document.body.scrollHeight - 2; });
check('모바일 푸터가 하단 바에 가리지 않음', footerVisible);
const netGap = await mpage.evaluate(() => { const f = document.querySelector('.footer-line').getBoundingClientRect(); const n = document.querySelector('.bottom-nav').getBoundingClientRect(); return Math.round(n.top - f.bottom); });
check('푸터 글자가 하단 바 위에 노출', netGap >= 0, `gap=${netGap}`);

// 모바일 하단 탭 이동
await mpage.evaluate(() => window.scrollTo(0, 0));
await mpage.click('.bottom-nav a[data-tab="calc"]');
await mpage.waitForSelector('#quickCalc');
await sleep(200);
check('하단 탭 → 계산기', (await mpage.locator('h1').first().innerText()) === '계산기' && await mpage.locator('.bottom-nav a[data-tab="calc"]').evaluate((el) => el.classList.contains('is-active')));
await mpage.click('#qcMode [data-qc="roas"]');
await sleep(120);
check('계산기 탭 ROAS 전환 동작', (await mpage.locator('#qc-roas-conv').innerText()) === '140건');
const mOvCalc = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('모바일 계산기 탭 가로 넘침 없음', mOvCalc <= 1, `overflow=${mOvCalc}px`);
await mpage.screenshot({ path: path.join(SHOTS, 'm06-calc-tab.png') });

await mpage.click('.bottom-nav a[data-tab="tools"]');
await mpage.waitForSelector('#toolsPageGrid .tool-row');
await sleep(200);
check('하단 탭 → 카테고리 12개', (await mpage.locator('#toolsPageGrid .tool-row').count()) === 12 && (await mpage.locator('h1').first().innerText()) === '전체 도구');
await mpage.screenshot({ path: path.join(SHOTS, 'm07-tools-tab.png') });
await mpage.click('a.cat-tab[data-cat="seller"]');
await mpage.waitForSelector('h1:has-text("스마트스토어·쿠팡")');
await sleep(200);
check('모바일 카테고리 → 셀러 5개', (await mpage.locator('#toolsPageGrid .tool-row').count()) === 5);

await mpage.click('.bottom-nav a[data-tab="family"]');
await mpage.waitForSelector('.family-row');
await sleep(200);
check('하단 탭 → 패밀리 4개', (await mpage.locator('.family-row').count()) === 4 && (await mpage.locator('h1').first().innerText()) === '시리즈스냅 패밀리');
await mpage.screenshot({ path: path.join(SHOTS, 'm08-family-tab.png') });
await mpage.click('.bottom-nav a[data-tab="home"]');
await mpage.waitForSelector('#quickCalc');
await sleep(150);
check('하단 탭 → 도구홈', (await mpage.locator('h1').first().innerText()) === '툴스냅');

// 모바일 도구 페이지 + 실제 계산 동작
await mpage.goto(BASE + '/#/tool/margin', { waitUntil: 'domcontentloaded' });
await mpage.waitForSelector('#mg-price');
await sleep(300);
const mOverflow2 = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('모바일 마진 도구 가로 넘침 없음', mOverflow2 <= 1, `overflow=${mOverflow2}px`);
check('모바일 마진 결과 표시', (await mpage.locator('#mg-profit').innerText()) === '8,263원', await mpage.locator('#mg-profit').innerText());
await mpage.fill('#mg-price', '30000');
await sleep(150);
check('모바일 마진 계산 동작(판매가 30,000 → 13,016원)', (await mpage.locator('#mg-profit').innerText()) === '13,016원', await mpage.locator('#mg-profit').innerText());
const mStacked = await mpage.evaluate(() => {
  const inP = document.querySelector('.tool-layout > .panel').getBoundingClientRect();
  const outP = document.querySelector('.tool-layout > .result-panel').getBoundingClientRect();
  return outP.top >= inP.bottom - 1;
});
check('모바일 도구 레이아웃 1열 스택', mStacked);
await mpage.screenshot({ path: path.join(SHOTS, 'm09-tool-margin.png') });
const mOverlap = await mpage.evaluate(() => { const btn = document.querySelector('.result-panel'); const r = btn.getBoundingClientRect(); return r.width > 0; });
check('모바일 결과 패널 렌더', mOverlap);
await mpage.goto(BASE + '/#/tool/image-resize', { waitUntil: 'domcontentloaded' });
await mpage.waitForSelector('#ir-file');
await mpage.setInputFiles('#ir-file', TEST_IMG);
await mpage.waitForSelector('#ir-badge:has-text("변환 완료")', { timeout: 10000 });
check('모바일 이미지 도구 동작', (await mpage.locator('#ir-badge').innerText()).includes('변환 완료'));
const mOverflow3 = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('모바일 이미지 도구 가로 넘침 없음', mOverflow3 <= 1, `overflow=${mOverflow3}px`);

/* =========================================================
   E. 결과
   ========================================================= */
console.log('\n[콘솔·네트워크]');
check('콘솔 에러 0', errors.console.length === 0, errors.console.join(' | ').slice(0, 500));
check('페이지 에러 0', errors.pageerror.length === 0, errors.pageerror.join(' | ').slice(0, 400));
check('HTTP 4xx/5xx 없음', errors.http.length === 0, errors.http.join(' | ').slice(0, 400));

await browser.close();
console.log(`\n===== ${pass}/${pass + fail} 통과, 실패 ${fail} =====`);
if (fail) { console.log('실패 목록:'); failures.forEach((f) => console.log(' - ' + f.name + ' :: ' + f.detail)); }
const out = { base: BASE, at: new Date().toISOString(), pass, fail, failures, errors };
fs.writeFileSync('/workspace/work/toolsnap/scripts/verify-result.json', JSON.stringify(out, null, 2));
process.exit(fail ? 1 : 0);
