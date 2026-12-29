# 툴스냅 (ToolSnap) — 셀러·블로거·마케터 무료 실무 도구 포털

셀러·블로거·마케터가 매일 쓰는 계산기와 변환기를 한 곳에 모은 **무료 실무 도구 12종** 정적 웹사이트입니다.
서버·DB·로그인이 없고 모든 계산·변환은 **브라우저 안에서만** 처리됩니다(서버비 0원).

- 라이브: https://toolsnap.seriescalc.com/
- 저장소: https://github.com/shchoi0486/toolsnap
- 배포: Cloudflare Pages 프로젝트 `toolsnap` (Direct Upload) + 커스텀 도메인 `toolsnap.seriescalc.com`
- 운영: 시리즈스냅 (SeriesSnap) · seriessnap.co@gmail.com

## 디자인

- 캔버스 `#F3F5F8`(라이트 쿨그레이) + 순백 모듈형 카드(`border-radius: 22px`, 보더 없이 은은한 그림자) + 로열 블루 `#2563EB`, 라이트/다크 토글(기본 라이트)
- 상단 가로 메뉴 바 제거: 헤더는 브랜드 + 데스크톱 4탭(`도구홈 · 카테고리 · 계산기 · 패밀리`) + 검색/테마 아이콘만. 모바일은 화면 하단 고정 4탭 바
- 홈은 1카드 1역할 스크롤: ① 히어로 검색(3모드 탭 + 4×2 바로가기 8개) → ② 빠른 계산기(마진/광고비 ROAS 세그먼트) → ③ 업무별 도구(검색 + 카테고리 아이콘 탭 + 번호 리스트 5개) → ④ 시리즈스냅 스포트라이트(패밀리 앱 4개 + 추천 동선 3줄)
- 푸터는 `© 2026 시리즈스냅(SeriesSnap) · seriessnap.co@gmail.com`만 표기(실명·주소·전화·사업자번호 없음)
- Pretendard 가변 폰트(jsDelivr CDN), 자체 SVG 심볼(파란 라운드 사각형 + T + 스냅 점)과 자체 SVG 아이콘 세트
- 모바일(390px)~데스크톱(1080px 컨테이너) 반응형. 도구 화면은 입력 패널·결과 패널 모두 같은 흰 카드 스타일
- 참고 서비스의 모바일 카드 UI 흐름(히어로 검색·바로가기 그리드·하단 4탭·번호 리스트)만 참고하고 슬라임 캐릭터·로고·환급 문구·커뮤니티 글은 쓰지 않았습니다.

## 구조

```
index.html              앱 셸 (헤더·푸터·하단 4탭·검색 모달·#app)
assets/styles.css       전체 스타일 (라이트/다크 CSS 변수, 1024/860/680/380 브레이크포인트)
assets/data.js          도구 12종 메타데이터·카테고리 아이콘·탭·픽토그램 SVG·패밀리 링크·추천 동선
assets/tools.js         12종 도구 렌더/계산 로직
assets/app.js           라우터(#/), 홈(히어로·빠른 계산기·업무별 도구·스포트라이트), 카테고리/계산기/패밀리/도구 화면, 검색 모달, 테마
assets/og.jpg           1200×630 공유 카드
favicon.svg             브랜드 파비콘
sitemap.xml / robots.txt
_headers                보안(CSP 등)·캐시 헤더
scripts/verify.mjs      Playwright 라이브 전수 검증 스크립트
scripts/test-image.png  이미지 리사이즈 테스트용 640×360 PNG
shots/                  검증 스크린샷 (01-home-desktop, 03-margin-tool, m01~m09 모바일)
```

## 라우트 (해시 라우터)

- `#/` 도구홈 (히어로 3모드 검색 · 4×2 바로가기 8개 · 빠른 계산기 · 업무별 도구 · 시리즈스냅 스포트라이트)
- `#/tools` · `#/tools/seller` · `#/tools/blog` · `#/tools/ads` · `#/tools/util` 카테고리(전체 도구) 목록 — 검색 + 카테고리 아이콘 탭 + 번호 리스트
- `#/calc` 계산기 탭 — 빠른 계산기(마진/광고비 ROAS) + 다른 계산기 3종
- `#/family` 패밀리 탭 — 시리즈스냅 서비스 4개 + 추천 동선 + 스폰서·제휴 문의
- `#/tool/{id}` 도구 화면 — `margin`, `ad-roi`, `keyword-mix`, `text-counter`, `title-check`, `reverse-price`, `discount`, `utm`, `serp-preview`, `vat`, `hashtag`, `image-resize`

## 12종 도구 (전부 로컬 계산)

1. **오픈마켓 마진·수수료 계산기** `#/tool/margin` — 스마트스토어(영세~일반 5등급)·쿠팡·11번가·자사몰 프리셋(2025년 공개 요율 기준, 편집 가능), 판매가·매입가·배송비·포장비·광고비·과세유형(일반/간이+업종 부가가치율) → 순이익·마진율·수수료·정산 예정액·예상 부가세·손익분기 ROAS + 복사
2. **광고비·ROAS·손익분기점 계산기** `#/tool/ad-roi` — 일 예산·CPC·전환율·객단가·주문당 마진 → 1일/7일/30일 클릭·전환·매출·이익·ROAS 표, 손익분기 전환율/ROAS, 허용 CPC, 흑자/적자 판정
3. **키워드 조합기** `#/tool/keyword-mix` — 그룹 A/B/C 조합(핵심 A×B + 롱테일 A×B×C), 공백·중복·핵심조합 옵션, 원클릭 복사, CSV 다운로드
4. **블로그 글자수·키워드 밀도 분석기** `#/tool/text-counter` — 공백 포함/제외 글자수, UTF-8 바이트(+EUC-KR 참고), 문장·단락 수, 읽기 시간, 불용어 제외 TOP 10 단어 밀도(%)
5. **상품명·제목 길이 & 중복·금칙어 점검기** `#/tool/title-check` — 네이버 50자(최대 100자)·쿠팡 100자 게이지, 중복 단어, 과장·주의 표현 22종, 불필요 특수문자·공백 점검, 정리 제안 적용
6. **판매가 역산기** `#/tool/reverse-price` — 목표 마진율(%) 또는 목표 순이익(원) 모드, 원가·배송비·포장비·광고비·수수료율 → 권장 판매가(10원 올림)·예상 순이익·실제 마진율·손익분기 판매가
7. **할인율·쿠폰·최종가 계산기** `#/tool/discount` — 정가 → 즉시할인 → 추가 쿠폰 → 카드할인(각 %/원 선택) 순차 적용, 최종 결제가·총 할인율·단계별 내역
8. **UTM 캠페인 링크 생성기** `#/tool/utm` — URL 자동 보정/검증, source·medium·campaign·term·content, 누락 경고, 복사·새 탭 열기
9. **검색결과(SERP) 제목·설명 미리보기** `#/tool/serp-preview` — 네이버/구글 PC·모바일 4종 목업, 글자 폭 추정으로 잘림 지점·잘린 글자 수 표시
10. **부가세(VAT) 계산기** `#/tool/vat` — 일반과세: 공급가액→합계 / 합계→공급가액·부가세 역산. 간이과세: 공급대가 × 업종별 부가가치율(15·20·25·30·40%) × 10%
11. **해시태그·줄바꿈 정리기** `#/tool/hashtag` — 쉼표/줄바꿈 입력에 # 일괄 부착, 중복 제거, 공백 처리(제거/밑줄/유지), 인스타 30개 초과 경고, 공백/줄바꿈 복사
12. **이미지 리사이즈 & WebP/JPG 경량화** `#/tool/image-resize` — 드래그·선택, 원본/1:1/16:9 + 가로폭(16~4096px), 가운데 크롭, 품질 10~100%, Canvas로 WebP/JPG 변환·용량 표시·다운로드 (서버 업로드 없음)

## 배포 방법

```bash
cd work/toolsnap
# 1) GitHub
git add -A && git commit -m "..." && git push origin main
# 2) Cloudflare Pages (Direct Upload)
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

- 라이브 `https://toolsnap.seriescalc.com/`에서 Desktop(1440×1000)·Mobile(390×844)으로 홈·검색·미니계산기·탭·12종 도구 전부를 실제 입력/클릭/다운로드까지 검사합니다.
- 결과: `scripts/verify-result.json`, 스크린샷: `shots/`
