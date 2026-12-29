/* 툴스냅 — 도구 메타데이터 & 아이콘 (핵심 6종 + 기타 5종 = 11종) */
(function () {
  var TS = (window.TS = window.TS || {});

  TS.BRAND = { name: '툴스냅', en: 'ToolSnap', email: 'seriessnap.co@gmail.com' };

  /* group: 'core' = 핵심 도구 6종, 'etc' = 기타 도구 5종
     ui: 도구 페이지에 렌더할 기존 UI 모듈(key)과 탭 라벨. 2개 이상이면 페이지 안에서 탭으로 전환합니다. */
  TS.TOOLS = [
    {
      id: 'margin', name: '마진·수수료 계산기', short: '마진·수수료', group: 'core', color: 'blue', icon: 'percent',
      desc: '판매가·원가·수수료를 넣으면 순이익, 마진율, 예상 부가세, 손익분기 ROAS까지 한 번에. 판매가 역산과 할인율 계산도 함께.',
      keywords: ['마진', '마진율', '수수료', '스마트스토어', '쿠팡', '11번가', '자사몰', '부가세', '순이익', '손익분기', 'roas', '오픈마켓', '판매가', '원가', '정산', '판매가 역산', '할인율', '쿠폰', '가격'],
      ui: [{ key: 'margin', label: '마진·수수료' }, { key: 'reverse-price', label: '판매가 역산' }, { key: 'discount', label: '할인율' }]
    },
    {
      id: 'settlement', name: '정산일 계산기', short: '정산일', group: 'core', color: 'emerald', icon: 'wallet',
      desc: '스마트스토어·쿠팡 주/월정산·G마켓·옥션·11번가·오늘의집의 구매확정일 기준 영업일 입금일과 예상 수수료·정산액을 계산.',
      keywords: ['정산', '정산일', '입금일', '스마트스토어', '쿠팡', '주정산', '월정산', 'g마켓', '옥션', '11번가', '오늘의집', '공휴일', '영업일', '수수료', '빠른정산'],
      ui: [{ key: 'settlement-calc', label: '정산일' }]
    },
    {
      id: 'vat', name: '부가세·종합소득세 계산기', short: '부가세·종합소득세', group: 'core', color: 'orange', icon: 'coins',
      desc: '공급가액↔합계 부가세 계산과 일반·간이과세 부가세, 사업소득금액·과세표준·종합소득세·지방소득세·실효세율까지 간편 추정.',
      keywords: ['부가세', 'vat', '종합소득세', '소득세', '지방소득세', '간이과세', '일반과세', '공급가액', '합계금액', '세금', '과세표준', '부가가치세', '셀러'],
      ui: [{ key: 'vat', label: '부가세 계산' }, { key: 'tax-calc', label: '부가세·종합소득세' }]
    },
    {
      id: 'forbidden', name: '상품명 금칙어 점검', short: '상품명 금칙어', group: 'core', color: 'amber', icon: 'shieldAlert',
      desc: '최고·100%·완치·특효 같은 과장·의약품 오인 표현과 금지 특수문자·중복 어절을 진단하고 수정안을 제시. 단어 빈도 분석도 함께.',
      keywords: ['금지어', '금칙어', '과장광고', '상품명', '표시광고법', '화장품', '건강기능식품', '의료기기', '특효', '완치', '최고', '수정안', '단어 빈도', '리뷰', '키워드 분석'],
      ui: [{ key: 'forbidden-check', label: '금지어·과장 점검' }, { key: 'word-freq', label: '단어 빈도 분석' }]
    },
    {
      id: 'roas', name: '광고비 ROAS 계산기', short: '광고비 ROAS', group: 'core', color: 'indigo', icon: 'trending',
      desc: '일 예산·CPC·전환율·객단가·주문당 마진으로 1일/7일/30일 클릭·매출·ROAS와 손익분기 전환율·허용 CPC까지 계산.',
      keywords: ['광고비', 'roas', '손익분기', '전환율', 'cpc', '클릭당', '예산', '객단가', '광고', '마케팅', '수익', '클릭', '허용 cpc'],
      ui: [{ key: 'ad-roi', label: '광고비 ROAS' }]
    },
    {
      id: 'charcount', name: '글자수 계산기', short: '글자수', group: 'core', color: 'teal', icon: 'fileText',
      desc: '공백 포함·제외 글자수, UTF-8·EUC-KR 바이트, 문장·단락 수, 읽기 시간과 자주 쓴 단어 TOP 10 밀도까지.',
      keywords: ['글자수', '글자', '바이트', '밀도', '단어', '키워드', '블로그', '원고지', '읽기시간', '문장', '글자 수', '상세문구'],
      ui: [{ key: 'text-counter', label: '글자수' }]
    },
    {
      id: 'utm', name: 'UTM 캠페인 링크 생성기', short: 'UTM', group: 'etc', color: 'sky', icon: 'link',
      desc: '랜딩 URL에 source·medium·campaign·term·content를 붙여 GA4 캠페인 추적 링크를 만들고 복사.',
      keywords: ['utm', '링크', '캠페인', '유입', '추적', 'url', 'ga4', '마케팅', '소스', '매체', '추적링크'],
      ui: [{ key: 'utm', label: 'UTM' }]
    },
    {
      id: 'hashtag', name: '해시태그 정리기', short: '해시태그', group: 'etc', color: 'pink', icon: 'hash',
      desc: '쉼표·줄바꿈으로 넣은 태그에 #을 일괄로 붙이고 중복 제거·공백 정리 후 복사. 인스타 30개 초과도 경고.',
      keywords: ['해시태그', '태그', '#', '인스타', '스레드', '블로그', '정리', '줄바꿈', '중복', '해시태그 정리'],
      ui: [{ key: 'hashtag', label: '해시태그' }]
    },
    {
      id: 'resize', name: '이미지 리사이즈', short: '이미지 리사이즈', group: 'etc', color: 'green', icon: 'image',
      desc: '브라우저에서만 이미지를 1:1·16:9·지정 폭으로 리사이즈하고 WebP/JPG로 가볍게 저장.',
      keywords: ['이미지', '리사이즈', '웹피', 'webp', 'jpg', '압축', '용량', '경량화', '썸네일', '사진', '변환'],
      ui: [{ key: 'image-resize', label: '이미지 리사이즈' }]
    },
    {
      id: 'serp', name: 'SERP 미리보기', short: 'SERP 미리보기', group: 'etc', color: 'cyan', icon: 'serp',
      desc: '네이버·구글 PC·모바일 검색결과에서 제목과 설명이 어디서 잘리는지 실시간으로 미리보기.',
      keywords: ['serp', '검색결과', '미리보기', '제목', '설명', '네이버', '구글', 'seo', '메타', '잘림', '메타디스크립션'],
      ui: [{ key: 'serp-preview', label: 'SERP 미리보기' }]
    },
    {
      id: 'cardnews', name: '카드뉴스 4:5 생성기', short: '카드뉴스', group: 'etc', color: 'violet', icon: 'slide',
      desc: '제목·부제·핵심 포인트를 넣으면 1080×1350(4:5) 카드뉴스 이미지를 Canvas로 바로 렌더하고 PNG로 저장.',
      keywords: ['카드뉴스', '4:5', '이미지', 'png', '인스타', '블로그', '썸네일', '1080', '1350', '표지', '제작', 'sns'],
      ui: [{ key: 'cardnews-maker', label: '카드뉴스' }]
    }
  ];

  /* 첫 화면에서 크게 보여 줄 핵심 도구 3개 */
  TS.HOME_FEATURED = ['margin', 'settlement', 'forbidden'];

  TS.FAMILY = [
    { name: 'AppRadar', ko: '앱레이더', short: '스토어 리뷰 별점 분석', desc: '플레이스토어 리뷰를 별점별로 분석해 앱 틈새 기회를 찾는 레이더.', url: 'https://appradar.seriescalc.com/', color: 'indigo', icon: 'radar' },
    { name: 'PlanDesk', ko: '플랜데스크', short: '일정·공정 간트 협업', desc: '가족·팀 일정과 공정을 한눈에 보는 드래그 간트 협업 도구.', url: 'https://plandesk.seriescalc.com/', color: 'blue', icon: 'calendar' },
    { name: 'PackLoop', ko: '팩루프', short: '앱 쇼케이스·주간 랭킹', desc: '앱·웹 쇼케이스와 주간 랭킹, 테스터 매칭을 묶은 메이커 플랫폼.', url: 'https://packloop.seriescalc.com/', color: 'violet', icon: 'loop' },
    { name: '갓생지도', ko: 'Godsaeng Map', short: '생활 정보 지도', desc: '좋은가격 업소·연봉·생활 정보를 지도에서 찾아보는 생활 지도.', url: 'https://www.xn--739ax9lnxl9ti.com/', color: 'emerald', icon: 'map' }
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
  TS.coreTools = function () { return TS.TOOLS.filter(function (t) { return t.group === 'core'; }); };
  TS.etcTools = function () { return TS.TOOLS.filter(function (t) { return t.group === 'etc'; }); };
})();
