# 툴스냅 (ToolSnap) — 스마트스토어·쿠팡 셀러가 매일 쓰는 계산·점검 도구

셀러가 매일 쓰는 계산·점검 도구 **11종**(핵심 6 + 기타 5)을 한 곳에 모은 무료 실무 도구 사이트입니다.
**클린 URL + 정적 HTML** 구조라 페이지마다 JS 실행 전에 고유 `<title>`·`<meta description>`·`<link canonical>`·도구 안내(언제 쓰는지·입력 예시·결과 읽는 법·FAQ 3개)가 바로 들어 있습니다. 계산·분석·이미지 변환은 **브라우저 안에서만** 처리됩니다(서버 업로드 없음). Cloudflare Pages Direct Upload로 배포하며 서버비는 0원입니다.

- 라이브: https://toolsnap.seriescalc.com/
- 저장소: https://github.com/shchoi0486/toolsnap
- 배포: Cloudflare Pages 프로젝트 `toolsnap` (Direct Upload) + 커스텀 도메인 `toolsnap.seriescalc.com`
- 운영: 시리즈스냅 (SeriesSnap) · seriessnap.co@gmail.com

## 주소 (클린 URL, 해시 라우팅 없음)

- `/` 도구홈 — 첫 문장 `스마트스토어·쿠팡 셀러가 매일 쓰는 계산·점검 도구`, 도구 검색 입력창 1개, 핵심 도구 3개 큰 카드, `전체 도구`(핵심 6 + 기타 5), 맨 아래 시리즈스냅 앱 소개
- `/tools` 전체 도구 목록
- `/tool/margin` · `/tool/settlement` · `/tool/vat` · `/tool/forbidden` · `/tool/roas` · `/tool/charcount` (핵심 6)
- `/tool/utm` · `/tool/hashtag` · `/tool/resize` · `/tool/serp` · `/tool/cardnews` (기타 5)
- `/sitemap.xml` 위 13개 클린 URL 목록

## 도구 11종

| 구분 | URL | 이름 | 내용 |
| --- | --- | --- | --- |
| 핵심 | `/tool/margin` | 마진·수수료 계산기 | 탭 3개: **마진·수수료** / **판매가 역산** / **할인율** (기존 판매가 역산·할인율 통합) |
| 핵심 | `/tool/settlement` | 정산일 계산기 | 스마트스토어(일반·빠른정산)·쿠팡 주정산/월정산·G마켓·옥션·11번가·오늘의집, 주말·공휴일 반영 입금 예정일 + 예상 수수료·정산액 |
| 핵심 | `/tool/vat` | 부가세·종합소득세 계산기 | 탭 2개: **부가세 계산**(공급가액↔합계, 간이과세) / **부가세·종합소득세**(8단계 누진, 지방소득세, 실효세율) |
| 핵심 | `/tool/forbidden` | 상품명 금칙어 점검 | 탭 2개: **금지어·과장 점검** / **단어 빈도 분석**(기존 단어 빈도 통합) |
| 핵심 | `/tool/roas` | 광고비 ROAS 계산기 | 일 예산·CPC·전환율·객단가·주문당 마진 → 1/7/30일 ROAS·손익분기 전환율·허용 CPC |
| 핵심 | `/tool/charcount` | 글자수 계산기 | 공백 포함·제외 글자수, 바이트, 문장·단락, 읽기 시간, 단어 밀도 TOP 10 |
| 기타 | `/tool/utm` | UTM 캠페인 링크 생성기 | GA4 캠페인 추적 링크 생성·복사 |
| 기타 | `/tool/hashtag` | 해시태그 정리기 | # 일괄 부착·중복 제거, 인스타 30개 경고 |
| 기타 | `/tool/resize` | 이미지 리사이즈 | 브라우저 Canvas로 리사이즈·WebP/JPG 변환 |
| 기타 | `/tool/serp` | SERP 미리보기 | 네이버·구글 PC·모바일 제목·설명 잘림 확인 |
| 기타 | `/tool/cardnews` | 카드뉴스 4:5 생성기 | 1080×1350 PNG 카드뉴스 |

제거한 것: 네이버 검색광고 월간 검색량·경쟁정도 조회(`/api/naver-rank`, `/api/naver-status`, `keywords-live` 도구, 히어로 `키워드 조회` 모드, Pages 시크릿 `NAVER_AD_*`), `/api/trends`, `/api/autocomplete`, Pages Functions 전체, 해시 라우팅(`#/tool/...`), 스폰서·제휴 문의, 글자수·제목길이·키워드 조합·단독 판매가 역산·단독 할인·단독 단어 빈도 도구.

## 구조

```
index.html              홈 (빌드 산출물)
tools.html              /tools 전체 도구 (빌드 산출물)
tool/{id}.html          /tool/{id} 도구 페이지 11개 (빌드 산출물)
404.html                없는 경로 404 (Pages SPA 폴백 방지)
sitemap.xml             클린 URL 13개 (빌드 산출물)
assets/data.js          도구 11종 메타데이터·아이콘·패밀리 앱
assets/tools.js         도구 UI/계산 로직 (마진·역산·할인·ROAS·글자수·UTM·SERP·VAT·해시태그·이미지)
assets/tools-live.js    상품명 금지어 점검 · 단어 빈도
assets/tools-maker.js   정산일 · 카드뉴스 · 부가세·종합소득세
assets/app.js           공용 도우미 · 테마 · 도구 검색(홈·모달) · 도구 UI 마운트
assets/styles.css       전체 스타일 (라이트/다크, 1024/860/680/380 브레이크포인트)
scripts/content.mjs     페이지별 안내 본문 (언제 쓰는지·입력 예시·결과 읽는 법·FAQ 3개)
scripts/build.mjs       정적 HTML·sitemap 생성기 (node scripts/build.mjs)
scripts/verify.mjs      Playwright 라이브 검증
scripts/test-image.png  이미지 리사이즈 검증용 640×360 PNG
_headers                보안(CSP 등)·캐시 헤더
shots/                  검증 스크린샷 (v2-home-mobile.png · v2-tool-margin-mobile.png 등)
```

## 페이지별 방문 수 (Cloudflare Web Analytics)

- Cloudflare Web Analytics 무료 사이트 생성: host `toolsnap.seriescalc.com`
  - site_tag: `36434f3f58b14cc4a232565c1cb3aa71`
  - site_token (beacon `data-cf-beacon.token`): `43b4bdfc42df495d9c698a49ebcf4971`
- 모든 정적 HTML에 `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"43b4bdfc42df495d9c698a49ebcf4971"}'></script>` 포함.
- CSP: `script-src 'self' https://static.cloudflareinsights.com`, `connect-src 'self' https://cloudflareinsights.com https://static.cloudflareinsights.com`.
- 확인 경로: Cloudflare 대시보드 → **Analytics & Logs → Web Analytics → toolsnap.seriescalc.com** → 경로(Path)별 페이지뷰. API로는 GraphQL `rumPageloadEventsAdaptiveGroups` (siteTag `36434f3f58b14cc4a232565c1cb3aa71`, 차원 `requestPath`).

## 빌드·배포

```bash
cd work/toolsnap
export PATH=/workspace/.tools/node22/node-v22.20.0-linux-x64/bin:$PATH
node scripts/build.mjs                 # index.html · tools.html · tool/*.html · 404.html · sitemap.xml 생성
set -a; . ../secrets/cloudflare.env; set +a
../wr-tmp/node_modules/.bin/wrangler pages deploy . --project-name toolsnap --branch main --commit-dirty=true
# seriescalc.com zone 캐시 퍼지
```

- `functions/`는 없습니다(정적 사이트). 알 수 없는 `/api/*`·없는 도구 경로는 `404.html`로 HTTP 404를 돌려줍니다.
- 정적 파일은 `/tool/{id}.html`로 생성해 `/tool/{id}` 요청이 리다이렉트 없이 200으로 바로 서빙됩니다.

## 검증

```bash
export PATH=/workspace/.tools/node22/node-v22.20.0-linux-x64/bin:$PATH
export LD_LIBRARY_PATH=/workspace/work/playwright-libs/usr/lib/x86_64-linux-gnu:/workspace/work/playwright-libs/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
BASE_URL=https://toolsnap.seriescalc.com node scripts/verify.mjs
```

- `/api/naver-rank?q=캠핑의자`·`/api/naver-status`·제거 도구 404
- 11개 도구 클린 URL 직접 200(리다이렉트 없음), 고유 title·description·canonical, 정적 본문 4종·FAQ 3개·FAQPage JSON-LD·beacon 포함
- 홈 첫 문장·검색창 1개·큰 카드 3개·전체 도구 11개·패밀리 맨 아래·광고/제휴 없음
- 도구 11종 실제 계산/변환 동작, sitemap 13개 URL 200, CSP, 모바일(390×844) 스크린샷 `shots/v2-home-mobile.png`·`shots/v2-tool-margin-mobile.png`, 콘솔·pageerror·의도 외 HTTP 에러 0
