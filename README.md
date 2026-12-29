# 툴스냅 (ToolSnap) — 셀러·블로거·마케터 무료 실무 도구 포털

셀러·블로거·마케터가 매일 쓰는 계산기·분석기·이미지 도구를 한 곳에 모은 **무료 실무 도구 18종** 웹사이트입니다.
정적 자산은 Cloudflare Pages Direct Upload, 실시간 데이터(급상승·자동완성·네이버 API 프록시)는 **Cloudflare Pages Functions**(무료 티어)로 동작하며 서버비는 0원입니다.
계산·분석·이미지 변환은 **브라우저 안에서만** 처리됩니다(서버 업로드 없음).

- 라이브: https://toolsnap.seriescalc.com/
- 저장소: https://github.com/shchoi0486/toolsnap
- 배포: Cloudflare Pages 프로젝트 `toolsnap` (Direct Upload) + 커스텀 도메인 `toolsnap.seriescalc.com`
- 운영: 시리즈스냅 (SeriesSnap) · seriessnap.co@gmail.com

## 디자인

- 캔버스 `#F3F5F8`(라이트 쿨그레이) + 순백 모듈형 카드(`border-radius: 22px`, 보더 없이 은은한 그림자) + 로열 블루 `#2563EB`, 라이트/다크 토글(기본 라이트)
- 상단 가로 메뉴 바 제거: 헤더는 브랜드 + 데스크톱 4탭(`도구홈 · 카테고리 · 계산기 · 패밀리`) + 검색/테마 아이콘만. 모바일은 화면 하단 고정 4탭 바
- 홈은 1카드 1역할 스크롤: ① 히어로 검색(3모드 탭 `도구 찾기 · 마진 빠른 계산 · 키워드 조회` + 4×2 바로가기 8개) → ② 빠른 계산기(마진/광고비 ROAS 세그먼트) → ③ 업무별 도구(검색 + 카테고리 아이콘 탭 + 번호 리스트 5개) → ④ 시리즈스냅 스포트라이트(패밀리 앱 4개 + 추천 동선 4줄)
- `키워드 조회` 모드는 `/api/autocomplete`의 실제 네이버·구글 실시간 자동완성을 바로 보여 줍니다
- 푸터는 `© 2026 시리즈스냅(SeriesSnap) · seriessnap.co@gmail.com`만 표기(실명·주소·전화·사업자번호 없음)
- Pretendard 가변 폰트(jsDelivr CDN), 자체 SVG 심볼(파란 라운드 사각형 + T + 스냅 점)과 자체 SVG 아이콘 세트
- 모바일(390px)~데스크톱(1080px 컨테이너) 반응형. 도구 화면은 입력 패널·결과 패널 모두 같은 흰 카드 스타일

## 구조

```
index.html              앱 셸 (헤더·푸터·하단 4탭·검색 모달·#app)
assets/styles.css       전체 스타일 (라이트/다크 CSS 변수, 1024/860/680/380 브레이크포인트)
assets/data.js          도구 18종 메타데이터·카테고리 아이콘·탭·픽토그램 SVG·패밀리 링크·추천 동선
assets/tools.js         기존 12종 도구 렌더/계산 로직 (브라우저 로컬 처리)
assets/tools-live.js    신규 3종: 실시간 키워드 · 상품명 금지어 · 단어 빈도
assets/tools-maker.js   신규 3종: 정산일 계산 · 카드뉴스 4:5 · 부가세·종합소득세
assets/app.js           라우터(#/), 홈(히어로·빠른 계산기·업무별 도구·스포트라이트), 카테고리/계산기/패밀리/도구 화면, 검색 모달, 테마
assets/og.jpg           1200×630 공유 카드
favicon.svg             브랜드 파비콘
sitemap.xml / robots.txt
_headers                보안(CSP 등)·캐시 헤더
_routes.json            Pages Functions 라우팅 범위(/api/*만 Functions로, 정적 페이지는 Functions 호출 없이 서빙)
functions/_lib/util.js  공용 유틸 (JSON 응답, 엣지/메모리 캐시, RSS/XML 파서)
functions/api/trends.js          GET /api/trends — 구글 트렌드 KR 일별 급상승 + 구글 뉴스 KR 헤드라인 (20~30건)
functions/api/autocomplete.js    GET /api/autocomplete?q= — 네이버 + 구글 실시간 자동완성 연관검색어
functions/api/naver-status.js    GET /api/naver-status — 네이버 API 키 연동 여부(값은 노출하지 않음)
functions/api/naver-rank.js      GET /api/naver-rank?q= — 네이버 검색광고 keywordstool 월간 검색량 (키 있을 때만)
scripts/verify.mjs      Playwright 라이브 전수 검증 스크립트
scripts/test-image.png  이미지 리사이즈 테스트용 640×360 PNG
shots/                  검증 스크린샷 (데스크톱 + m01~m15 모바일)
```

## 라우트 (해시 라우터)

- `#/` 도구홈 (히어로 3모드 검색 · 4×2 바로가기 8개 · 빠른 계산기 · 업무별 도구 · 시리즈스냅 스포트라이트)
- `#/tools` · `#/tools/seller` · `#/tools/blog` · `#/tools/ads` · `#/tools/util` 카테고리(전체 도구) 목록 — 검색 + 카테고리 아이콘 탭 + 번호 리스트
- `#/calc` 계산기 탭 — 빠른 계산기(마진/광고비 ROAS) + 다른 계산기 5종
- `#/family` 패밀리 탭 — 시리즈스냅 서비스 4개 + 추천 동선 + 스폰서·제휴 문의
- `#/tool/{id}` 도구 화면 — `margin`, `ad-roi`, `keyword-mix`, `text-counter`, `title-check`, `reverse-price`, `discount`, `utm`, `serp-preview`, `vat`, `hashtag`, `image-resize`, `keywords-live`, `forbidden-check`, `word-freq`, `settlement-calc`, `cardnews-maker`, `tax-calc`

## 18종 도구

1. **오픈마켓 마진·수수료 계산기** `#/tool/margin` — 스마트스토어(영세~일반 5등급)·쿠팡·11번가·자사몰 프리셋, 판매가·매입가·배송비·포장비·광고비·과세유형 → 순이익·마진율·수수료·정산 예정액·예상 부가세·손익분기 ROAS
2. **광고비·ROAS·손익분기점 계산기** `#/tool/ad-roi` — 일 예산·CPC·전환율·객단가·주문당 마진 → 1/7/30일 클릭·전환·매출·이익·ROAS
3. **키워드 조합기** `#/tool/keyword-mix` — 그룹 A×B / A×B×C 조합, 공백·중복·핵심조합 옵션, 복사, CSV
4. **블로그 글자수·키워드 밀도 분석기** `#/tool/text-counter` — 글자수·바이트·문장·단락·읽기 시간·TOP 10 단어 밀도
5. **상품명·제목 길이 & 중복·금칙어 점검기** `#/tool/title-check` — 길이 게이지, 중복 단어, 과장 표현, 특수문자, 정리 제안
6. **판매가 역산기** `#/tool/reverse-price` — 목표 마진율/목표 순이익 → 권장 판매가
7. **할인율·쿠폰·최종가 계산기** `#/tool/discount` — 정가 → 즉시할인 → 쿠폰 → 카드할인 순차 적용
8. **UTM 캠페인 링크 생성기** `#/tool/utm` — source·medium·campaign·term·content 추적 링크
9. **검색결과(SERP) 제목·설명 미리보기** `#/tool/serp-preview` — 네이버/구글 PC·모바일 잘림 미리보기
10. **부가세(VAT) 계산기** `#/tool/vat` — 일반과세 공급가액↔합계, 간이과세 공급대가 × 부가가치율 × 10%
11. **해시태그·줄바꿈 정리기** `#/tool/hashtag` — # 일괄 부착, 중복 제거, 인스타 30개 경고
12. **이미지 리사이즈 & WebP/JPG 경량화** `#/tool/image-resize` — 드래그·선택, 비율·가로폭, Canvas 변환·다운로드
13. **실시간 급상승·연관 키워드 찾기** `#/tool/keywords-live` — `/api/trends`(구글 트렌드 KR + 구글 뉴스 KR 20~30건) + `/api/autocomplete`(네이버·구글 실시간 자동완성 10~30개) + `/api/naver-rank`(네이버 검색광고 keywordstool: 월간 PC·모바일 검색수, 월간 총 검색수, 월평균 클릭수·CTR, 경쟁정도, 연관 키워드 표 — 정렬·복사·CSV) → 태그·전체 복사·CSV·키워드 조합기로 전송. 히어로 `키워드 조회` 모드에서도 월간 검색량 카드를 바로 표시. 네이버 쇼핑검색 API는 2026-07-31 종료되어 쇼핑 순위는 제공하지 않고, 블로그 순위는 보류
14. **상품명 금지어·과장광고 점검기** `#/tool/forbidden-check` — 일반 과장·절대표현 / 식품·건강기능식품 질병 예방·치료 / 화장품·의약품 오인 / 의료기기·전문가 추천 / 가격·실적 과장 + 금지 특수문자·중복 어절·붙여쓰기 반복을 하이라이트 진단하고 추천 대안이 담긴 수정안 제시
15. **상품명·리뷰 단어 빈도 분석기** `#/tool/word-freq` — 어절 토큰화(조사 제거)·불용어·제외어 필터 → 1어절 TOP 30, 2어절 조합 TOP 20, CSV·복사
16. **오픈마켓 정산일·입금 계산기** `#/tool/settlement-calc` — 스마트스토어(일반/빠른정산)·쿠팡(주정산 70/30·월정산)·G마켓·옥션·11번가·오늘의집. 구매확정일 또는 배송완료일(자동확정 +7/+8일) 기준, 주말·2025~2027 공휴일 반영 입금 예정일 + 예상 수수료·정산액
17. **블로그·SNS 카드뉴스 4:5 이미지 생성기** `#/tool/cardnews-maker` — 제목·부제·핵심 포인트 3~5줄 → 1080×1350 Canvas 즉시 렌더(프리셋 4종, 형광 마커, 숫자 자동 강조, 제목 3줄 자동 맞춤) + PNG 다운로드
18. **셀러 부가세·종합소득세 간편 계산기** `#/tool/tax-calc` — 일반/간이과세 부가세, 사업소득금액·과세표준·종합소득세(8단계 누진)·지방소득세·실효세율 추정, 신고 일정 안내

## Pages Functions API

모두 실제 외부 소스/네이버 API만 사용합니다. 가짜 수치·더미 데이터 없음.

| 엔드포인트 | 설명 | 응답 |
| --- | --- | --- |
| `GET /api/trends` | 구글 트렌드 KR 일별 급상승 RSS + 구글 뉴스 KR 헤드라인 RSS(종합·경제·연예·스포츠·IT/과학·사회) 실시간 파싱, 10분 캐시 | `{ ok, date, generatedAt, cached, counts, items[20~30]: { rank, title, topic, traffic, source, kind, category, pubDate, link, newsSource } }` |
| `GET /api/autocomplete?q=키워드&engine=all\|naver\|google` | 네이버(`ac.search.naver.com/nx/ac`) + 구글(`suggestqueries.google.com/complete/search`) 자동완성, 중복 제거 후 최대 30개, 5분 캐시 | `{ ok, q, total, counts:{naver,google,both}, engines, items:[{keyword, engines}], keywords[] }` |
| `GET /api/naver-status` | 네이버 API 시크릿 존재 여부만 반환(값 미노출) | `{ ok, configured:{ad}, features:{monthlySearchVolume}, missing[], notice, notes, secrets, endpoints }` |
| `GET /api/naver-rank?q=키워드` | 네이버 검색광고 `keywordstool` (HMAC-SHA256 서명, hintKeywords 공백 제거, showDetail=1) 월간 PC/모바일 검색수·합계·월평균 클릭수/CTR·경쟁정도·연관 키워드 상위 50개. 키 없으면 `configured:false` | `{ ok, configured, q, query, count, totalCount, exact, items:[{keyword, pc, mobile, total, competition, compLevel, avgPcClicks, avgMobileClicks, avgClicks, avgPcCtr, avgMobileCtr, avgDepth, exact}] }` |

- 네이버 쇼핑검색 API는 2026-07-31 종료되어 쇼핑 순위 조회(`/api/naver-search`)는 제거했습니다. 블로그 순위 조회는 네이버 개발자센터 검색 API 신규 발급 중단으로 보류 중입니다.

### 네이버 API 키 연동 (추후 시크릿 등록만 하면 자동 활성화)

```bash
cd work/toolsnap
set -a; . ../secrets/cloudflare.env; set +a
export PATH=/workspace/.tools/node-v22.14.0-linux-x64/bin:$PATH
WR=../wr-tmp/node_modules/.bin/wrangler
$WR pages secret put NAVER_AD_API_KEY --project-name toolsnap        # 검색광고 액세스 라이선스
$WR pages secret put NAVER_AD_SECRET_KEY --project-name toolsnap     # 검색광고 시크릿 키
$WR pages secret put NAVER_AD_CUSTOMER_ID --project-name toolsnap    # 검색광고 고객 ID
```

시크릿 등록 후 재배포하면 `/api/naver-status`의 `configured.ad`가 true로 바뀌고, 실시간 키워드 도구와 히어로 키워드 조회에 월간 검색량(PC·모바일)·경쟁정도·월평균 클릭수/CTR·연관 키워드 표가 자동으로 표시됩니다. 키가 없는 동안에는 위 실시간 자동완성 연관키워드·구글 트렌드만 보여 주고 "네이버 검색광고 API가 연동되면 월간 검색량이 표시됩니다" 안내만 표기합니다.

## 배포 방법

```bash
cd work/toolsnap
# 1) GitHub
git add -A && git commit -m "..." && git push origin main
# 2) Cloudflare Pages (Direct Upload — functions/ 포함, _routes.json으로 /api/*만 Functions 라우팅)
set -a; . ../secrets/cloudflare.env; set +a
export PATH=/workspace/.tools/node-v22.14.0-linux-x64/bin:$PATH
../wr-tmp/node_modules/.bin/wrangler pages deploy . --project-name=toolsnap --branch=main --commit-dirty=true
```

커스텀 도메인은 Cloudflare API로 Pages 프로젝트 `toolsnap`에 `toolsnap.seriescalc.com`을 추가하면 zone에 CNAME이 자동 생성됩니다.

## 검증

```bash
export PATH=/workspace/.tools/node-v22.14.0-linux-x64/bin:$PATH
export LD_LIBRARY_PATH=/workspace/.cache/chdeps/lib:$LD_LIBRARY_PATH
BASE_URL=https://toolsnap.seriescalc.com node scripts/verify.mjs
```

- 라이브 `https://toolsnap.seriescalc.com/`에서 Desktop(1440×1000)·Mobile(390×844)으로 홈·검색·미니계산기·탭·18종 도구 전부를 실제 입력/클릭/다운로드까지 검사하고, `/api/trends`·`/api/autocomplete`·`/api/naver-status`·`/api/naver-rank`를 실제 호출해 HTTP 200 JSON 응답과 실제 월간 검색량 표시를 확인합니다.
- 결과: `scripts/verify-result.json`, 스크린샷: `shots/` (데스크톱 `01`,`03`,`04`,`05` + 모바일 `m01`~`m16`)
