/* 툴스냅 — 도구 메타데이터 & 아이콘 */
(function () {
  var TS = (window.TS = window.TS || {});

  TS.BRAND = { name: '툴스냅', en: 'ToolSnap', email: 'seriessnap.co@gmail.com' };

  TS.CATEGORIES = [
    { id: 'all', name: '전체', tab: '전체', icon: 'grid', desc: '셀러·블로거·마케터가 매일 쓰는 무료 도구 18종' },
    { id: 'seller', name: '스마트스토어·쿠팡', tab: '셀러', icon: 'bag', desc: '마진·수수료·판매가·정산일·부가세·상품명' },
    { id: 'blog', name: '블로그·SEO', tab: '블로그', icon: 'fileText', desc: '글자수·실시간 키워드·검색 노출·카드뉴스·해시태그' },
    { id: 'ads', name: '광고·마케팅', tab: '광고', icon: 'trending', desc: 'ROAS·손익분기·UTM·실시간 키워드' },
    { id: 'util', name: '이미지·유틸', tab: '유틸', icon: 'image', desc: '이미지 리사이즈·WebP 경량화·카드뉴스' }
  ];

  TS.TOOLS = [
    {
      id: 'margin', name: '오픈마켓 마진·수수료 계산기', short: '마진 계산기', color: 'blue', icon: 'percent',
      cats: ['seller'],
      desc: '판매가·원가·수수료를 넣으면 순이익, 마진율, 예상 부가세, 손익분기 ROAS까지 한 번에.',
      keywords: ['마진', '마진율', '수수료', '스마트스토어', '쿠팡', '11번가', '자사몰', '부가세', '순이익', '손익분기', 'roas', '오픈마켓', '판매가', '원가', '정산']
    },
    {
      id: 'ad-roi', name: '광고비·ROAS·손익분기점 계산기', short: '광고비 ROAS', color: 'indigo', icon: 'trending',
      cats: ['ads'],
      desc: '일 예산·CPC·전환율·객단가·주문당 마진으로 1일/7일/30일 클릭·매출·ROAS와 손익분기 전환율을 계산.',
      keywords: ['광고비', 'roas', '손익분기', '전환율', 'cpc', '클릭당', '예산', '객단가', '광고', '마케팅', '수익', '클릭']
    },
    {
      id: 'keyword-mix', name: '키워드 조합기', short: '키워드 조합기', color: 'violet', icon: 'layers',
      cats: ['blog', 'ads'],
      desc: '지역·핵심어·수식어를 넣어 검색 키워드 조합을 한 번에 만들고 복사·CSV로 저장.',
      keywords: ['키워드', '조합', '조합기', 'seo', '검색어', '지역', '상품명', '태그', 'csv', '롱테일']
    },
    {
      id: 'text-counter', name: '블로그 글자수·키워드 밀도 분석기', short: '블로그 글자수', color: 'emerald', icon: 'fileText',
      cats: ['blog'],
      desc: '공백 포함·제외 글자수, 바이트, 문장·단락 수, 읽기 시간과 자주 쓴 단어 TOP 10 밀도까지.',
      keywords: ['글자수', '글자', '바이트', '밀도', '단어', '키워드', '블로그', '원고지', '읽기시간', '문장', '글자 수']
    },
    {
      id: 'title-check', name: '상품명·제목 길이 & 중복·금칙어 점검기', short: '상품명 진단', color: 'amber', icon: 'clipboardCheck',
      cats: ['seller', 'blog'],
      desc: '네이버·쿠팡 권장 길이 게이지, 중복 단어, 과장·주의 표현, 불필요 특수문자를 한 번에 점검.',
      keywords: ['상품명', '제목', '길이', '금칙어', '중복', '과장', '특수문자', '스마트스토어', '쿠팡', '진단', '블로그', '타이틀']
    },
    {
      id: 'reverse-price', name: '판매가 역산기', short: '판매가 역산', color: 'cyan', icon: 'reverse',
      cats: ['seller'],
      desc: '목표 마진율이나 목표 순이익을 정하면 원가·배송비·수수료를 빼고 권장 판매가를 역산.',
      keywords: ['판매가', '역산', '원가', '마진', '수수료', '목표', '가격', '책정', '가격계산', '판매가격']
    },
    {
      id: 'discount', name: '할인율·쿠폰·최종가 계산기', short: '할인 계산', color: 'rose', icon: 'ticket',
      cats: ['seller'],
      desc: '정가에 즉시할인·쿠폰·카드할인을 차례로 적용한 최종 결제가와 총 할인율을 계산.',
      keywords: ['할인', '할인율', '쿠폰', '카드할인', '최종가', '결제가', '세일', '프로모션', '즉시할인']
    },
    {
      id: 'utm', name: 'UTM 캠페인 링크 생성기', short: 'UTM 생성기', color: 'sky', icon: 'link',
      cats: ['ads'],
      desc: '랜딩 URL에 source·medium·campaign·term·content를 붙여 추적 링크를 만들고 복사.',
      keywords: ['utm', '링크', '캠페인', '유입', '추적', 'url', 'ga4', '마케팅', '소스', '매체', '추적링크']
    },
    {
      id: 'serp-preview', name: '검색결과(SERP) 제목·설명 미리보기', short: '검색결과 미리보기', color: 'teal', icon: 'serp',
      cats: ['blog'],
      desc: '네이버·구글 PC·모바일 검색결과에서 제목과 설명이 어디서 잘리는지 실시간으로 미리보기.',
      keywords: ['serp', '검색결과', '미리보기', '제목', '설명', '네이버', '구글', 'seo', '메타', '잘림', '메타디스크립션']
    },
    {
      id: 'vat', name: '부가세(VAT) 계산기', short: '부가세 계산', color: 'orange', icon: 'receipt',
      cats: ['seller'],
      desc: '공급가액→합계 또는 합계→공급가액·부가세 역산. 일반·간이과세(업종별 부가가치율) 지원.',
      keywords: ['부가세', 'vat', '간이과세', '일반과세', '공급가액', '합계', '세금', '합계금액', '역산', '부가가치세']
    },
    {
      id: 'hashtag', name: '해시태그·줄바꿈 정리기', short: '해시태그 정리', color: 'pink', icon: 'hash',
      cats: ['blog'],
      desc: '쉼표·줄바꿈으로 넣은 태그에 #을 일괄로 붙이고 중복 제거·공백 정리 후 복사.',
      keywords: ['해시태그', '태그', '#', '인스타', '스레드', '블로그', '정리', '줄바꿈', '중복', '해시태그 정리']
    },
    {
      id: 'image-resize', name: '이미지 리사이즈 & WebP/JPG 경량화', short: '이미지 리사이즈', color: 'green', icon: 'image',
      cats: ['util'],
      desc: '브라우저에서만 이미지를 1:1·16:9·지정 폭으로 리사이즈하고 WebP/JPG로 가볍게 저장.',
      keywords: ['이미지', '리사이즈', '웹피', 'webp', 'jpg', '압축', '용량', '경량화', '썸네일', '사진', '변환']
    },
    {
      id: 'keywords-live', name: '실시간 급상승·연관 키워드 찾기', short: '실시간 키워드', color: 'rose', icon: 'flame',
      cats: ['blog', 'ads'],
      desc: '네이버 검색광고 월간 검색량(PC·모바일)·경쟁정도·연관 키워드와 네이버·구글 실시간 자동완성, 오늘의 급상승 검색어·뉴스 이슈까지 한 번에.',
      keywords: ['실시간', '급상승', '연관키워드', '자동완성', '롱테일', '키워드', '네이버', '구글', '트렌드', '검색어', '소싱', '이슈', '뉴스', '조회', '월간검색량', '검색량', '검색광고', '경쟁정도', '검색수']
    },
    {
      id: 'forbidden-check', name: '상품명 금지어·과장광고 점검기', short: '상품명 금지어', color: 'amber', icon: 'shieldAlert',
      cats: ['seller', 'blog'],
      desc: '최고·100%·완치·특효 같은 과장·의약품 오인 표현과 금지 특수문자·중복 어절을 하이라이트 진단하고 수정안을 제시.',
      keywords: ['금지어', '과장광고', '상품명', '표시광고법', '화장품', '건강기능식품', '의료기기', '특효', '완치', '최고', '수정안', '금칙어', '점검', '과대광고']
    },
    {
      id: 'word-freq', name: '상품명·리뷰 단어 빈도 분석기', short: '단어 빈도 분석', color: 'teal', icon: 'barChart',
      cats: ['seller', 'blog'],
      desc: '경쟁 상품명·고객 리뷰를 붙여 넣으면 1어절 TOP 30과 2어절 조합 키워드, 제외어 필터, CSV까지 한 번에.',
      keywords: ['단어', '빈도', '리뷰', '상품명', '키워드', '분석', '조합', '2어절', 'csv', '빈도분석', '불용어', '키워드추출']
    },
    {
      id: 'settlement-calc', name: '오픈마켓 정산일·입금 계산기', short: '정산일 계산', color: 'emerald', icon: 'wallet',
      cats: ['seller'],
      desc: '스마트스토어·쿠팡 주/월정산·G마켓·옥션·11번가·오늘의집의 구매확정일 기준 영업일 입금일과 예상 수수료·정산액을 계산.',
      keywords: ['정산', '정산일', '입금일', '스마트스토어', '쿠팡', '주정산', '월정산', 'g마켓', '옥션', '11번가', '오늘의집', '공휴일', '영업일', '수수료']
    },
    {
      id: 'cardnews-maker', name: '블로그·SNS 카드뉴스 4:5 이미지 생성기', short: '카드뉴스 4:5', color: 'violet', icon: 'slide',
      cats: ['blog', 'util'],
      desc: '제목·부제·핵심 포인트를 넣으면 1080×1350(4:5) 카드뉴스 이미지를 Canvas로 바로 렌더하고 PNG로 저장.',
      keywords: ['카드뉴스', '4:5', '이미지', 'png', '인스타', '블로그', '썸네일', '1080', '1350', '표지', '제작', 'sns']
    },
    {
      id: 'tax-calc', name: '셀러 부가세·종합소득세 간편 계산기', short: '부가세·소득세', color: 'orange', icon: 'coins',
      cats: ['seller'],
      desc: '유형(일반/간이)별 부가세와 사업소득금액·과세표준·종합소득세·지방소득세, 실효세율까지 간편 추정.',
      keywords: ['부가세', '종합소득세', '소득세', '지방소득세', '간이과세', '일반과세', '셀러', '세금', '과세표준', '부가가치세', '절세']
    }
  ];

  /* 상단(데스크톱) · 하단(모바일) 공통 4탭 */
  TS.TABS = [
    { id: 'home', label: '도구홈', href: '#/', icon: 'home' },
    { id: 'tools', label: '카테고리', href: '#/tools', icon: 'grid' },
    { id: 'calc', label: '계산기', href: '#/calc', icon: 'calculator' },
    { id: 'family', label: '패밀리', href: '#/family', icon: 'layers' }
  ];

  TS.FAMILY = [
    { name: 'AppRadar', ko: '앱레이더', short: '스토어 리뷰 별점 분석', desc: '플레이스토어 리뷰를 별점별로 분석해 앱 틈새 기회를 찾는 레이더.', url: 'https://appradar.seriescalc.com/', color: 'indigo', icon: 'radar' },
    { name: 'PlanDesk', ko: '플랜데스크', short: '일정·공정 간트 협업', desc: '가족·팀 일정과 공정을 한눈에 보는 드래그 간트 협업 도구.', url: 'https://plandesk.seriescalc.com/', color: 'blue', icon: 'calendar' },
    { name: 'PackLoop', ko: '팩루프', short: '앱 쇼케이스·주간 랭킹', desc: '앱·웹 쇼케이스와 주간 랭킹, 테스터 매칭을 묶은 메이커 플랫폼.', url: 'https://packloop.seriescalc.com/', color: 'violet', icon: 'loop' },
    { name: '갓생지도', ko: 'Godsaeng Map', short: '생활 정보 지도', desc: '좋은가격 업소·연봉·생활 정보를 지도에서 찾아보는 생활 지도.', url: 'https://www.xn--739ax9lnxl9ti.com/', color: 'emerald', icon: 'map' }
  ];

  /* 홈 스포트라이트 하단 추천 동선 (도구 id 순서) */
  TS.FLOWS = [
    { title: '판매가 정하기', steps: ['margin', 'reverse-price', 'tax-calc'] },
    { title: '상품 등록 전 점검', steps: ['keywords-live', 'forbidden-check', 'settlement-calc'] },
    { title: '블로그·카드뉴스 발행', steps: ['text-counter', 'cardnews-maker', 'serp-preview'] },
    { title: '광고 수익 점검', steps: ['ad-roi', 'utm'] }
  ];

  var I = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7h.01"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
    home: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    calculator: '<rect x="4.5" y="2.5" width="15" height="19" rx="3"/><path d="M8 7h8"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
    bag: '<path d="M5.5 8h13l1 12h-15z"/><path d="M9 8V6.2A3 3 0 0 1 12 3.2a3 3 0 0 1 3 3V8"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    layers: '<rect x="3" y="3" width="8" height="8" rx="1.6"/><rect x="13" y="3" width="8" height="8" rx="1.6"/><rect x="3" y="13" width="8" height="8" rx="1.6"/><path d="M17 13v8M13 17h8"/>',
    fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    clipboardCheck: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m8.5 13 2.4 2.4 4.6-5"/>',
    reverse: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    ticket: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a2.5 2.5 0 0 0 0-5z"/><path d="M14.5 8v8" stroke-dasharray="2 3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>',
    serp: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/><path d="M8 10h6M8 13h4"/>',
    receipt: '<path d="M5 3v18l2.5-1.5L10 21l2-1.5L14 21l2.5-1.5L19 21V3z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 19 5"/>',
    loop: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    map: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-3.5L3 10"/><path d="M4 13a8 8 0 0 0 14.5 3.5L21 14"/><path d="M3 5v5h5M21 19v-5h-5"/>',
    flame: '<path d="M12 3c1.5 2.6 4.5 4.9 4.5 8.5a4.5 4.5 0 0 1-9 0c0-1.4.6-2.6 1.4-3.7.3 1.2.9 1.9 1.6 2.1C10.2 7.6 11 5.1 12 3z"/>',
    shieldAlert: '<path d="M12 3 5 6v5.5c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V6z"/><path d="M12 8.5v4"/><path d="M12 16h.01"/>',
    barChart: '<path d="M4 20h16"/><rect x="5" y="11" width="3.6" height="7" rx="1"/><rect x="10.2" y="5.5" width="3.6" height="12.5" rx="1"/><rect x="15.4" y="14" width="3.6" height="4" rx="1"/>',
    wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5z"/><path d="M4 9.5h16"/><circle cx="16.5" cy="13.8" r="1.2"/>',
    slide: '<rect x="3" y="4" width="18" height="14" rx="2.5"/><path d="M8 21h8M12 18v3"/><path d="M7 9h10M7 12.5h6"/>',
    coins: '<circle cx="12" cy="12" r="8.5"/><path d="M15 9.2c-.6-.8-1.7-1.2-3-1.2-1.8 0-3 .9-3 2.1 0 2.8 6 1.3 6 4 0 1.2-1.2 2.1-3 2.1-1.4 0-2.5-.5-3.2-1.3"/><path d="M12 6.5v11"/>'
  };

  TS.icon = function (name, cls) {
    var inner = I[name] || I.info;
    var c = ' class="ic' + (cls ? ' ' + cls : '') + '"';
    return '<svg' + c + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  };

  TS.toolById = function (id) {
    for (var i = 0; i < TS.TOOLS.length; i++) if (TS.TOOLS[i].id === id) return TS.TOOLS[i];
    return null;
  };
  TS.catById = function (id) {
    for (var i = 0; i < TS.CATEGORIES.length; i++) if (TS.CATEGORIES[i].id === id) return TS.CATEGORIES[i];
    return TS.CATEGORIES[0];
  };
  TS.toolsInCat = function (id) {
    if (!id || id === 'all') return TS.TOOLS.slice();
    return TS.TOOLS.filter(function (t) { return t.cats.indexOf(id) !== -1; });
  };

  /* 자주 쓰는 도구 8개 (홈 4×2 바로가기) */
  TS.SHORTCUTS = [
    { label: '마진 계산기', tool: 'margin' },
    { label: '실시간 키워드', tool: 'keywords-live' },
    { label: '상품명 금지어', tool: 'forbidden-check' },
    { label: '정산일 계산', tool: 'settlement-calc' },
    { label: '단어 빈도', tool: 'word-freq' },
    { label: '카드뉴스 4:5', tool: 'cardnews-maker' },
    { label: '부가세·소득세', tool: 'tax-calc' },
    { label: '전체 도구', all: true }
  ];
})();
