/* 툴스냅 — 신규 실무 도구 4~6: 정산일 계산(settlement-calc) · 카드뉴스 4:5(cardnews-maker) · 부가세·종합소득세(tax-calc) */
(function () {
  var TS = window.TS;
  var HTML = TS.TOOL_HTML;
  var INIT = TS.TOOL_INIT;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(root, sel) { return root.querySelector(sel); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function numOf(root, sel) {
    var e = $(root, sel); if (!e) return 0;
    var n = parseFloat(String(e.value).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function won(n) {
    var v = Math.round(n);
    return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('ko-KR') + '원';
  }
  function fnum(n, d) {
    if (!isFinite(n)) return '—';
    var p = Math.pow(10, d == null ? 0 : d);
    return (Math.round(n * p) / p).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d });
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function todayStamp() {
    var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }

  /* =========================================================
     D. 오픈마켓 정산일·입금 계산기 (settlement-calc)
     ========================================================= */
  var SC_HOLIDAYS = {
    /* 2025 */
    '2025-01-01': '신정', '2025-01-27': '임시공휴일', '2025-01-28': '설 연휴', '2025-01-29': '설날', '2025-01-30': '설 연휴',
    '2025-03-01': '삼일절', '2025-03-03': '대체공휴일(삼일절)', '2025-05-05': '어린이날·부처님오신날', '2025-05-06': '대체공휴일',
    '2025-06-03': '대통령선거일', '2025-06-06': '현충일', '2025-08-15': '광복절',
    '2025-10-03': '개천절', '2025-10-05': '추석 연휴', '2025-10-06': '추석', '2025-10-07': '추석 연휴', '2025-10-08': '대체공휴일(추석)',
    '2025-10-09': '한글날', '2025-12-25': '성탄절',
    /* 2026 */
    '2026-01-01': '신정', '2026-02-16': '설 연휴', '2026-02-17': '설날', '2026-02-18': '설 연휴',
    '2026-03-01': '삼일절', '2026-03-02': '대체공휴일(삼일절)', '2026-05-01': '노동절', '2026-05-05': '어린이날',
    '2026-05-24': '부처님오신날', '2026-05-25': '대체공휴일(부처님오신날)', '2026-06-03': '지방선거일', '2026-06-06': '현충일',
    '2026-07-17': '제헌절', '2026-08-15': '광복절', '2026-08-17': '대체공휴일(광복절)',
    '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-09-26': '추석 연휴',
    '2026-10-03': '개천절', '2026-10-05': '대체공휴일(개천절)', '2026-10-09': '한글날', '2026-12-25': '성탄절',
    /* 2027 (2027년 월력요항 기준) */
    '2027-01-01': '신정', '2027-02-06': '설 연휴', '2027-02-07': '설날', '2027-02-08': '설 연휴', '2027-02-09': '대체공휴일(설날)',
    '2027-03-01': '삼일절', '2027-05-01': '노동절', '2027-05-03': '대체공휴일(노동절)', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날',
    '2027-06-06': '현충일', '2027-07-17': '제헌절', '2027-07-19': '대체공휴일(제헌절)', '2027-08-15': '광복절', '2027-08-16': '대체공휴일(광복절)',
    '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
    '2027-10-03': '개천절', '2027-10-04': '대체공휴일(개천절)', '2027-10-09': '한글날', '2027-10-11': '대체공휴일(한글날)',
    '2027-12-25': '성탄절', '2027-12-27': '대체공휴일(성탄절)'
  };
  function scPad(x) { return String(x).padStart(2, '0'); }
  function scYmd(d) { return d.getFullYear() + '-' + scPad(d.getMonth() + 1) + '-' + scPad(d.getDate()); }
  function scParseDate(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) ? null : d;
  }
  function scAddDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function scToday() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function scIsBiz(d) { var w = d.getDay(); return w !== 0 && w !== 6 && !SC_HOLIDAYS[scYmd(d)]; }
  function scAddBiz(d, n) {
    var cur = new Date(d.getFullYear(), d.getMonth(), d.getDate()), k = 0;
    while (k < n) { cur = scAddDays(cur, 1); if (scIsBiz(cur)) k++; }
    return cur;
  }
  function scEndOfMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
  function scFirstBizOfMonth(y, m) { var d = new Date(y, m, 1); var guard = 0; while (!scIsBiz(d) && guard < 40) { d = scAddDays(d, 1); guard++; } return d; }
  function scFmtKo(d) {
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
  }
  function scFmtShort(d) {
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
  }
  function scDday(d) {
    var today = scToday();
    var diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - today) / 86400000);
    if (diff === 0) return '오늘';
    return diff > 0 ? 'D-' + diff : 'D+' + Math.abs(diff);
  }
  function scNonBizBetween(from, to) {
    var out = [], cur = scAddDays(from, 1), guard = 0;
    while (cur <= to && guard < 120) { if (!scIsBiz(cur)) out.push(new Date(cur)); cur = scAddDays(cur, 1); guard++; }
    return out;
  }

  var SC_CHANNELS = {
    smart: {
      label: '스마트스토어 (Npay) 일반정산', fee: 4.947, autoDays: 8, dateLabel: '구매확정일', autoLabel: '배송완료일',
      rule: '주문 종료(구매확정·반품완료·교환완료) 다음 1영업일에 100% 정산합니다. 토·일요일과 공휴일은 제외해요.',
      basis: '스마트스토어 고객센터 정산 안내',
      calc: function (base) { return [{ label: '정산 예정일 (100%)', date: scAddBiz(base, 1), steps: 1 }]; }
    },
    smart_fast: {
      label: '스마트스토어 · 빠른정산', fee: 4.947, autoDays: null, dateLabel: '집화처리일', autoLabel: '',
      rule: '빠른정산 대상 주문은 집화처리(집화 정보가 없으면 배송시작일) 다음 1영업일에 정산예정금액 100%를 먼저 지급합니다. 국내사업자 신청·심사 필요, 예약구매·클레임·추적 불가 주문은 일반정산으로 넘어가요.',
      basis: '네이버페이 빠른정산 안내',
      calc: function (base) { return [{ label: '빠른정산 입금일 (100%)', date: scAddBiz(base, 1), steps: 1 }]; }
    },
    coupang_week: {
      label: '쿠팡 · 주정산 (70% 선지급)', fee: 11.88, autoDays: 7, dateLabel: '구매확정일', autoLabel: '배송완료일',
      rule: '월~일 구매확정된 주의 일요일 기준 15영업일 뒤 정산금의 70%를 지급하고, 나머지 30%는 그 달 말일 기준 익익월 첫 영업일에 지급합니다.',
      basis: '쿠팡 마켓플레이스 정산 안내',
      calc: function (base) {
        var sun = scAddDays(base, (7 - base.getDay()) % 7); // 그 주 일요일
        var p70 = scAddBiz(sun, 15);
        var end = scEndOfMonth(base);
        var p30 = scFirstBizOfMonth(end.getFullYear(), end.getMonth() + 2);
        return [
          { label: '1차 정산 (70%)', date: p70, steps: 15, anchor: sun, ratio: 0.7 },
          { label: '2차 정산 (30%)', date: p30, steps: null, anchor: end, ratio: 0.3, note: '말일 기준 익익월 첫 영업일' }
        ];
      }
    },
    coupang_month: {
      label: '쿠팡 · 월정산 (100%)', fee: 11.88, autoDays: 7, dateLabel: '구매확정일', autoLabel: '배송완료일',
      rule: '1일~말일 구매확정된 매출을 그 달 말일 기준 15영업일 뒤에 100% 지급합니다.',
      basis: '쿠팡 마켓플레이스 정산 안내',
      calc: function (base) { var end = scEndOfMonth(base); return [{ label: '월정산 입금일 (100%)', date: scAddBiz(end, 15), steps: 15, anchor: end }]; }
    },
    gmarket: {
      label: 'G마켓 · 계좌송금', fee: 12, autoDays: 8, dateLabel: '구매결정일', autoLabel: '배송완료일',
      rule: '구매결정 다음 영업일(+1영업일)에 정산합니다. 구매결정이 없으면 배송완료 후 8일째 자동 구매결정되고 그 익일 정산돼요.',
      basis: 'G마켓 판매회원 약관 · ESM PLUS 판매자 가이드',
      calc: function (base) { return [{ label: '정산 예정일 (100%)', date: scAddBiz(base, 1), steps: 1 }]; }
    },
    auction: {
      label: '옥션 · 계좌송금', fee: 12, autoDays: 8, dateLabel: '구매결정일', autoLabel: '배송완료일',
      rule: '계좌송금은 구매결정 다음 영업일(+1영업일)에 정산합니다(판매예치금 정산은 구매결정 즉시). 구매결정이 없으면 배송완료 후 8일째 자동 구매결정돼요.',
      basis: 'ESM PLUS 판매자 가이드',
      calc: function (base) { return [{ label: '정산 예정일 (100%)', date: scAddBiz(base, 1), steps: 1 }]; }
    },
    eleven: {
      label: '11번가', fee: 11, autoDays: 8, dateLabel: '구매확정일', autoLabel: '배송완료일',
      rule: '구매확정일 기준 +2영업일에 정산합니다(파트너 1·2등급은 +1영업일). 자동 구매확정은 배송완료 후 8일째(주말·공휴일 포함)예요.',
      basis: '11번가 판매이용약관 · 셀러오피스 정산 안내',
      calc: function (base) { return [{ label: '정산 예정일 (100%)', date: scAddBiz(base, 2), steps: 2 }]; }
    },
    ohou: {
      label: '오늘의집', fee: 15, autoDays: 8, dateLabel: '구매확정일', autoLabel: '배송완료일',
      rule: '구매확정일 기준 +1영업일에 정산금액을 확인하고 +2영업일에 입금됩니다. 자동 구매확정은 배송완료 후 8일째(주말·공휴일 포함)예요.',
      basis: '오늘의집 파트너센터 정산 가이드',
      calc: function (base) { return [{ label: '정산 입금일 (100%)', date: scAddBiz(base, 2), steps: 2 }]; }
    }
  };
  var SC_FEE_NOTES = {
    smart: '스마트스토어 영세 등급 기준 판매수수료 3% + Npay 주문관리 1.947%(VAT 포함 실효율). 등급·결제수단에 따라 달라요.',
    coupang_week: '쿠팡 마켓플레이스 판매수수료 10.8% + VAT(11.88%) 기준. 카테고리별 4~10.9%, 배송비 수수료 별도.',
    coupang_month: '쿠팡 마켓플레이스 판매수수료 10.8% + VAT(11.88%) 기준. 카테고리별 4~10.9%, 배송비 수수료 별도.',
    smart_fast: '스마트스토어 영세 등급 기준 판매수수료 3% + Npay 주문관리 1.947%(VAT 포함 실효율). 등급·결제수단에 따라 달라요.',
    coupang: '쿠팡 마켓플레이스 판매수수료 10.8% + VAT(11.88%) 기준. 카테고리별 4~10.9%, 배송비 수수료 별도.',
    gmarket: 'G마켓 표준마진율은 카테고리별로 달라요(참고 기본값 12%). 판매자센터에서 내 카테고리 요율을 확인하세요.',
    auction: '옥션 표준마진율은 카테고리별로 달라요(참고 기본값 12%). 판매자센터에서 내 카테고리 요율을 확인하세요.',
    eleven: '11번가 서비스이용료는 카테고리별로 달라요(참고 기본값 11%, VAT 포함).',
    ohou: '오늘의집 표준수수료율은 카테고리별 9~23%(참고 기본값 15%). 카테고리별 요율을 확인하세요.'
  };

  HTML['settlement-calc'] = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>정산 조건 입력</h2><span class="hint">입력 즉시 계산</span></div>' +
        '<label class="field"><span class="field-label">판매 채널</span>' +
          '<select class="select" id="sc-channel">' +
            '<option value="smart" selected>스마트스토어 (Npay) 일반정산</option>' +
            '<option value="smart_fast">스마트스토어 · 빠른정산</option>' +
            '<option value="coupang_week">쿠팡 · 주정산 (70% 선지급)</option>' +
            '<option value="coupang_month">쿠팡 · 월정산 (100%)</option>' +
            '<option value="gmarket">G마켓 · 계좌송금</option>' +
            '<option value="auction">옥션 · 계좌송금</option>' +
            '<option value="eleven">11번가</option>' +
            '<option value="ohou">오늘의집</option>' +
          '</select></label>' +
        '<div class="field" id="sc-mode-wrap"><span class="field-label">기준일 입력 방식</span>' +
          '<div class="seg" id="sc-mode" role="group" aria-label="기준일 입력 방식">' +
            '<button type="button" class="seg-btn" data-mode="confirm" aria-pressed="true">구매확정일 직접 입력</button>' +
            '<button type="button" class="seg-btn" data-mode="delivered" aria-pressed="false">배송완료일 → 자동확정</button>' +
          '</div></div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label" id="sc-date-label">구매확정일</span>' +
            '<input class="input" id="sc-date" type="date" style="text-align:left"></label>' +
          '<label class="field"><span class="field-label">판매가 <span class="opt">부가세 포함</span></span>' +
            '<span class="input-wrap"><input class="input" id="sc-amount" type="number" inputmode="numeric" min="0" step="100" value="30000"><span class="suffix">원</span></span></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">수수료율 <span class="opt">부가세 포함 실효율</span></span>' +
            '<span class="input-wrap"><input class="input" id="sc-fee" type="number" inputmode="decimal" min="0" max="100" step="0.001" value="4.947"><span class="suffix">%</span></span></label>' +
          '<div class="field"><span class="field-label">빠른 날짜</span><div class="action-row" style="margin-top:0">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="sc-today">오늘</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="sc-reset">' + TS.icon('refresh') + '초기화</button></div></div>' +
        '</div>' +
        '<div class="field-hint" id="sc-fee-note"></div>' +
        '<div class="note" id="sc-rule"></div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>정산 예정일</h3><span class="badge badge-info" id="sc-badge">계산됨</span></div>' +
        '<div class="result-big"><span class="r-label" id="sc-big-label">정산 예정 입금일</span><span class="r-value pos" id="sc-big-date">—</span><span class="r-sub" id="sc-big-sub">—</span></div>' +
        '<div class="stat-grid three">' +
          '<div class="stat"><div class="s-label">기준일</div><div class="s-value" id="sc-stat-base">—</div></div>' +
          '<div class="stat accent"><div class="s-label">영업일 계산</div><div class="s-value" id="sc-stat-biz">—</div></div>' +
          '<div class="stat"><div class="s-label">건너뛴 주말·공휴일</div><div class="s-value" id="sc-stat-skip">—</div></div>' +
        '</div>' +
        '<dl class="kv-list" style="margin-top:10px">' +
          '<div><dt>판매가 (부가세 포함)</dt><dd id="sc-kv-amount">—</dd></div>' +
          '<div><dt>예상 수수료 (<span id="sc-kv-fee-rate">—</span>)</dt><dd id="sc-kv-fee">—</dd></div>' +
          '<div><dt>예상 정산액 (수수료 차감 후)</dt><dd class="pos" id="sc-kv-net">—</dd></div>' +
        '</dl>' +
        '<div id="sc-results"></div>' +
        '<div id="sc-holidays"></div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="sc-copy">' + TS.icon('copy') + '결과 복사</button>' +
        '</div>' +
        '<div class="note" id="sc-note"></div>' +
      '</section>' +
      '</div>';
  };
  INIT['settlement-calc'] = function (root) {
    var channelSel = $(root, '#sc-channel'), dateInput = $(root, '#sc-date'), modeWrap = $(root, '#sc-mode-wrap');
    var mode = 'confirm', lastText = '';
    dateInput.value = scYmd(scToday());

    function channel() { return SC_CHANNELS[channelSel.value] || SC_CHANNELS.smart; }
    function syncChannel() {
      var ch = channel();
      $(root, '#sc-fee').value = ch.fee;
      $(root, '#sc-fee-note').textContent = SC_FEE_NOTES[channelSel.value] || '';
      $(root, '#sc-rule').textContent = ch.rule;
      if (!ch.autoDays) { modeWrap.setAttribute('hidden', ''); }
      else modeWrap.removeAttribute('hidden');
      $(root, '#sc-date-label').textContent = ch.dateLabel + (mode === 'delivered' && ch.autoDays ? ' 입력 (배송완료일)' : ' 입력');
      $$(root, '#sc-mode .seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false'); });
    }
    function calc() {
      var ch = channel();
      var picked = scParseDate(dateInput.value);
      if (!picked) {
        $(root, '#sc-big-date').textContent = '날짜를 선택하세요';
        $(root, '#sc-big-sub').textContent = '';
        $(root, '#sc-results').innerHTML = '';
        $(root, '#sc-holidays').innerHTML = '';
        return;
      }
      var useDelivered = mode === 'delivered' && ch.autoDays;
      var autoNote = '';
      var baseDate = picked;
      if (useDelivered) {
        baseDate = scAddDays(picked, ch.autoDays);
        autoNote = '배송완료일 ' + scYmd(picked) + ' + ' + ch.autoDays + '일 자동구매확정 → 구매확정일 ' + scYmd(baseDate);
        $(root, '#sc-date-label').textContent = ch.dateLabel + ' 입력 (' + scYmd(baseDate) + ')';
      } else {
        $(root, '#sc-date-label').textContent = ch.dateLabel + ' 입력';
      }

      var results = ch.calc(baseDate);
      var main = results[0];
      var amount = Math.max(0, numOf(root, '#sc-amount'));
      var feeRate = clamp(numOf(root, '#sc-fee'), 0, 100);
      var fee = Math.round(amount * feeRate / 100);
      var net = amount - fee;

      $(root, '#sc-big-label').textContent = main.label;
      $(root, '#sc-big-date').textContent = scFmtKo(main.date);
      var sub = scDday(main.date) + ' · ' + baseDate.getFullYear() + '년 반영';
      if (main.steps) sub = scDday(main.date) + ' · 기준일 ' + scFmtShort(baseDate) + ' + ' + main.steps + '영업일';
      if (autoNote) sub += ' · ' + autoNote;
      $(root, '#sc-big-sub').textContent = sub;
      $(root, '#sc-badge').textContent = scDday(main.date);
      $(root, '#sc-badge').className = 'badge ' + (scDday(main.date).indexOf('D+') === 0 ? 'badge-bad' : 'badge-info');

      $(root, '#sc-stat-base').textContent = scFmtShort(baseDate);
      $(root, '#sc-stat-biz').textContent = main.steps != null ? '+' + main.steps + '영업일' : '월 기준';
      var skipped = scNonBizBetween(baseDate, main.date);
      $(root, '#sc-stat-skip').textContent = skipped.length + '일';

      $(root, '#sc-kv-amount').textContent = won(amount);
      $(root, '#sc-kv-fee-rate').textContent = fnum(feeRate, 3).replace(/0+$/, '').replace(/\.$/, '') + '%';
      $(root, '#sc-kv-fee').textContent = '−' + won(fee);
      $(root, '#sc-kv-net').textContent = won(net);

      // 결과 목록 (쿠팡 주정산은 1차/2차, 그 외 단일)
      var rowsHtml = '';
      if (results.length > 1) {
        rowsHtml = '<div class="sc-splits">' + results.map(function (r) {
          var share = r.ratio != null ? Math.round(net * r.ratio) : null;
          return '<div class="sc-split"><div class="sc-split-head"><span>' + esc(r.label) + '</span><span>' + (share != null ? won(share) : '') + '</span></div>' +
            '<strong>' + scFmtKo(r.date) + '</strong><span class="sc-split-sub">' + (r.note || (r.anchor ? '기준 ' + scYmd(r.anchor) + ' + ' + r.steps + '영업일' : '')) + ' · ' + scDday(r.date) + '</span></div>';
        }).join('') + '</div>';
      } else if (main.note || main.anchor) {
        rowsHtml = '<div class="sc-splits"><div class="sc-split"><div class="sc-split-head"><span>' + esc(main.label) + '</span><span>' + won(net) + '</span></div><strong>' + scFmtKo(main.date) + '</strong><span class="sc-split-sub">' + (main.note || ('기준 ' + scYmd(main.anchor) + ' + ' + main.steps + '영업일')) + '</span></div></div>';
      }
      $(root, '#sc-results').innerHTML = rowsHtml;

      // 건너뛴 공휴일만 칩으로
      var hols = skipped.filter(function (d) { return !!SC_HOLIDAYS[scYmd(d)]; });
      $(root, '#sc-holidays').innerHTML = hols.length
        ? '<div class="field-label" style="margin-top:8px">건너뛴 공휴일</div><div class="chips" style="margin-top:4px">' +
          hols.map(function (d) { return '<span class="chip warn">' + scYmd(d) + ' ' + esc(SC_HOLIDAYS[scYmd(d)]) + '</span>'; }).join('') + '</div>'
        : '';

      $(root, '#sc-note').textContent = '참고 기준: ' + ch.basis + ' · 2025~2027년 관공서 공휴일 반영(임시공휴일·선거일은 반영되지 않을 수 있음). 실제 입금일은 마켓 마감 시각·은행 처리·보류 여부에 따라 하루 정도 달라질 수 있으니 판매자센터 정산 예정일을 함께 확인하세요.';

      lastText = '[툴스냅 · 정산일 계산]\n채널: ' + ch.label + '\n기준일: ' + scYmd(baseDate) + (autoNote ? ' (' + autoNote + ')' : '') +
        '\n' + results.map(function (r) { return r.label + ': ' + scFmtKo(r.date) + (r.ratio != null ? ' (' + won(net * r.ratio) + ')' : ''); }).join('\n') +
        '\n판매가 ' + won(amount) + ' · 수수료 ' + won(fee) + ' (' + feeRate + '%) · 예상 정산액 ' + won(net);
    }

    channelSel.addEventListener('change', function () { mode = 'confirm'; syncChannel(); calc(); });
    $$(root, '#sc-mode .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); syncChannel(); calc(); });
    });
    dateInput.addEventListener('input', calc);
    $(root, '#sc-amount').addEventListener('input', calc);
    $(root, '#sc-fee').addEventListener('input', calc);
    $(root, '#sc-today').addEventListener('click', function () { dateInput.value = scYmd(scToday()); calc(); });
    $(root, '#sc-reset').addEventListener('click', function () {
      channelSel.value = 'smart'; mode = 'confirm'; dateInput.value = scYmd(scToday());
      $(root, '#sc-amount').value = 30000; syncChannel(); calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    $(root, '#sc-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '정산일 계산 결과를 복사했어요'); });
    syncChannel();
    calc();
  };

  /* =========================================================
     블로그·SNS 카드뉴스 4:5 이미지 생성기 (cardnews-maker)
     — HTML Canvas 1080×1350, 프리셋 4종 + 형광 마커 + 숫자 자동 강조
     ========================================================= */
  var CN_PALETTES = {
    snap: { paper: '#FBF6EC', ink: '#161616', sub: '#57534A', accent: '#D92D20', accentText: '#FFFFFF', mark: '#FFD84D', soft: '#F1EADB', source: '#8A8272' },
    blue: { paper: '#F2F7FF', ink: '#0F172A', sub: '#475569', accent: '#2563EB', accentText: '#FFFFFF', mark: '#FDE68A', soft: '#E4EEFF', source: '#7C8BA1' },
    green: { paper: '#F1F9F4', ink: '#0E2A22', sub: '#3F5F55', accent: '#059669', accentText: '#FFFFFF', mark: '#FDE68A', soft: '#DDF1E5', source: '#7E9489' },
    ink: { paper: '#111827', ink: '#F9FAFB', sub: '#CBD5E1', accent: '#FACC15', accentText: '#111827', mark: '#FACC15', soft: '#1B2537', source: '#94A3B8' }
  };
  var CN_FONT = '"Pretendard Variable", Pretendard, "Malgun Gothic", "Noto Sans KR", sans-serif';

  function cnRoundRect(ctx, x, y, w, h, r) {
    r = Math.min(r == null ? 0 : r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function cnFont(ctx, weight, size) { ctx.font = weight + ' ' + Math.round(size) + 'px ' + CN_FONT; }

  function cnTokenizeRich(text, marker, emphasizeNumbers) {
    text = String(text || '');
    var styles = new Array(text.length);
    for (var i = 0; i < text.length; i++) styles[i] = 0; // 0 plain, 1 marker, 2 number
    if (marker) {
      var lower = text.toLowerCase(), mm = String(marker).toLowerCase(), from = 0, idx;
      while (mm && (idx = lower.indexOf(mm, from)) !== -1) {
        for (var k = idx; k < idx + mm.length; k++) styles[k] = 1;
        from = idx + mm.length;
      }
    }
    if (emphasizeNumbers) {
      var numRe = /\d[\d.,]*\s?(?:%|원|만원|천원|일|개|건|배|명|회|년|월|시|분|초|위|등)?/g, nm;
      while ((nm = numRe.exec(text)) !== null) {
        for (var k2 = nm.index; k2 < nm.index + nm[0].length; k2++) if (styles[k2] === 0) styles[k2] = 2;
        if (nm[0].length === 0) numRe.lastIndex++;
      }
    }
    var tokens = [], cur = '', curStyle = -1;
    for (var j = 0; j < text.length; j++) {
      var ch = text[j], st = styles[j];
      if (/\s/.test(ch)) {
        if (cur) { cur += ch; tokens.push({ text: cur, style: curStyle }); cur = ''; curStyle = -1; }
        else if (tokens.length) tokens[tokens.length - 1].text += ch;
        continue;
      }
      if (cur && st === curStyle) cur += ch;
      else {
        if (cur) tokens.push({ text: cur, style: curStyle });
        cur = ch; curStyle = st;
      }
    }
    if (cur) tokens.push({ text: cur, style: curStyle });
    return tokens;
  }
  function cnWrapTokens(ctx, tokens, maxW) {
    var lines = [], cur = [], curW = 0;
    tokens.forEach(function (tk) {
      var t = tk.text, w = ctx.measureText(t).width;
      if (cur.length && curW + w > maxW) {
        lines.push({ tokens: cur, width: curW });
        cur = []; curW = 0;
        t = t.replace(/^\s+/, '');
        w = ctx.measureText(t).width;
      }
      if (w > maxW) {
        var part = '', pw = 0, chars = Array.from(t);
        chars.forEach(function (ch) {
          var cw = ctx.measureText(ch).width;
          if (pw + cw > maxW && part) {
            cur.push({ text: part, style: tk.style });
            lines.push({ tokens: cur, width: pw });
            cur = []; part = ''; pw = 0;
          }
          part += ch; pw += cw;
        });
        if (part) { cur.push({ text: part, style: tk.style }); curW += pw; }
        return;
      }
      cur.push({ text: t, style: tk.style });
      curW += w;
    });
    if (cur.length) lines.push({ tokens: cur, width: curW });
    return lines;
  }
  function cnWrapText(ctx, text, marker, nums, maxW) {
    return cnWrapTokens(ctx, cnTokenizeRich(text, marker, nums), maxW);
  }

  HTML['cardnews-maker'] = function () {
    return '' +
      '<div class="tool-layout wide-left">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>카드뉴스 문구</h2><span class="hint">1080×1350 (4:5) · 입력 즉시 미리보기</span></div>' +
        '<div class="field"><span class="field-label">컬러 프리셋</span><div class="seg" id="cn-palette" role="group" aria-label="컬러 프리셋">' +
          '<button type="button" class="seg-btn" data-pal="snap" aria-pressed="true">스냅 레드</button>' +
          '<button type="button" class="seg-btn" data-pal="blue" aria-pressed="false">블루</button>' +
          '<button type="button" class="seg-btn" data-pal="green" aria-pressed="false">그린</button>' +
          '<button type="button" class="seg-btn" data-pal="ink" aria-pressed="false">블랙·옐로</button>' +
        '</div></div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">상단 브랜드 칩</span><input class="input" id="cn-brand" type="text" maxlength="16" value="툴스냅" style="text-align:left"></label>' +
          '<label class="field"><span class="field-label">키커(라벨) <span class="opt">선택</span></span><input class="input" id="cn-kicker" type="text" maxlength="18" value="오늘의 이슈" style="text-align:left"></label>' +
        '</div>' +
        '<label class="field"><span class="field-label">제목 <span class="opt">최대 3줄 자동 맞춤</span></span>' +
          '<input class="input" id="cn-title" type="text" maxlength="80" value="스마트스토어 정산일, 이렇게 계산하세요" style="text-align:left"></label>' +
        '<label class="field"><span class="field-label">부제 <span class="opt">선택</span></span>' +
          '<input class="input" id="cn-sub" type="text" maxlength="90" value="구매확정 다음 영업일이 기본!" style="text-align:left"></label>' +
        '<label class="field"><span class="field-label">핵심 포인트 <span class="opt">한 줄에 하나 · 3~5줄</span></span>' +
          '<textarea class="textarea" id="cn-points" rows="5">주말·공휴일은 빼고 세요&#10;쿠팡 주정산은 일요일 기준 15영업일&#10;오늘의집은 구매확정 +2영업일&#10;신고·입금 전 판매자센터에서 확인</textarea></label>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">강조 마커 <span class="opt">노란 형광펜</span></span><input class="input" id="cn-marker" type="text" maxlength="24" value="다음 영업일" style="text-align:left"></label>' +
          '<label class="field"><span class="field-label">출처·푸터</span><input class="input" id="cn-source" type="text" maxlength="44" value="툴스냅 · toolsnap.seriescalc.com" style="text-align:left"></label>' +
        '</div>' +
        '<label class="check-line"><input type="checkbox" id="cn-nums" checked> 숫자 자동 강조 (예: 15영업일, 100%)</label>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="cn-download">' + TS.icon('download') + 'PNG 다운로드 (1080×1350)</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="cn-example">예시 문구</button>' +
        '</div>' +
        '<div class="note">렌더링은 브라우저 Canvas에서만 처리됩니다(서버 업로드 없음). 제목은 3줄을 넘지 않게 글자 크기가 자동으로 맞춰지고, 마커 문구는 형광펜·숫자는 강조색으로 그려져요.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>미리보기</h3><span class="badge badge-info" id="cn-badge">1080×1350</span></div>' +
        '<div class="cn-preview"><canvas id="cn-canvas" width="1080" height="1350" aria-label="카드뉴스 4:5 미리보기"></canvas></div>' +
        '<div class="field-hint" id="cn-meta">4:5 · PNG 1080×1350px · Pretendard</div>' +
      '</section>' +
      '</div>';
  };
  INIT['cardnews-maker'] = function (root) {
    var cv = $(root, '#cn-canvas');
    var state = { pal: 'snap' };
    var MARGIN = 64, TOPBAR = 62;
    var W = 1080, H = 1350;

    function readData() {
      var points = $(root, '#cn-points').value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 5);
      return {
        brand: $(root, '#cn-brand').value.trim(),
        kicker: $(root, '#cn-kicker').value.trim(),
        title: $(root, '#cn-title').value.trim(),
        sub: $(root, '#cn-sub').value.trim(),
        points: points,
        marker: $(root, '#cn-marker').value.trim(),
        source: $(root, '#cn-source').value.trim(),
        nums: $(root, '#cn-nums').checked
      };
    }

    function layout(ctx, data, s) {
      var contentW = W - MARGIN * 2;
      var y = 112;
      var L = { scale: s, contentW: contentW, top: y };

      L.kickerTop = 112;
      // kicker
      if (data.kicker) {
        L.kickerSize = Math.max(20, Math.round(25 * s));
        cnFont(ctx, 700, L.kickerSize);
        L.kickerW = ctx.measureText(data.kicker).width;
        L.kicker = data.kicker;
        L.kickerH = Math.round(L.kickerSize + 22);
        y += L.kickerH + 18;
      }

      // title: 3줄 이내가 되는 가장 큰 크기 (최소 크기 제한 — 미달 시 더 작은 스케일로 넘어감)
      var titleSize = Math.round(76 * s);
      var tsMin = Math.max(34, Math.round(52 * s));
      var titleLines = [], titleOverflow = false, found = false;
      for (var ts = titleSize; ts >= tsMin; ts -= 2) {
        cnFont(ctx, 800, ts);
        titleLines = cnWrapText(ctx, data.title || '제목을 입력하세요', '', data.nums, contentW);
        if (titleLines.length <= 3) { titleSize = ts; found = true; break; }
      }
      if (!found) {
        titleSize = tsMin;
        cnFont(ctx, 800, tsMin);
        titleLines = cnWrapText(ctx, data.title || '제목을 입력하세요', '', data.nums, contentW);
        if (titleLines.length > 3) {
          titleOverflow = true;
          titleLines = titleLines.slice(0, 3);
          titleLines[2].tokens.push({ text: '…', style: 0 });
        }
      }
      L.titleSize = titleSize;
      L.titleLines = titleLines;
      L.titleOverflow = titleOverflow;
      L.titleLineH = Math.round(titleSize * 1.18);
      L.titleTop = y;
      y += titleLines.length * L.titleLineH + 10;

      // sub
      if (data.sub) {
        L.subSize = Math.max(22, Math.round(33 * s));
        cnFont(ctx, 600, L.subSize);
        L.subLines = cnWrapText(ctx, data.sub, data.marker, data.nums, contentW).slice(0, 2);
        L.subLineH = Math.round(L.subSize * 1.34);
        L.subTop = y;
        y += L.subLines.length * L.subLineH + 16;
      }

      // rule
      L.ruleY = y + 2;
      y += 4 + 26;

      // points card
      L.pointSize = Math.max(22, Math.round(33 * s));
      L.pointLineH = Math.round(L.pointSize * 1.36);
      L.circle = Math.round(42 * s);
      L.pad = Math.round(28 * s);
      L.pointsTop = y;
      var textMaxW = contentW - L.pad * 2 - L.circle - 16;
      L.items = [];
      var totalH = L.pad;
      data.points.forEach(function (pt, idx) {
        cnFont(ctx, 700, L.pointSize);
        var lines = cnWrapText(ctx, pt, data.marker, data.nums, textMaxW);
        var h = Math.max(L.circle, lines.length * L.pointLineH);
        L.items.push({ lines: lines, h: h, top: totalH });
        totalH += h + 14;
      });
      L.cardH = totalH - 14 + L.pad;
      L.cardBottom = L.pointsTop + L.cardH;

      L.bottomLimit = H - 96;
      L.fits = !titleOverflow && L.cardBottom <= L.bottomLimit;

      // 내용이 짧아 아래가 비면 살짝 아래로 내려 시각적 중심을 맞춤
      var spare = L.bottomLimit - L.cardBottom;
      L.offset = L.fits && spare > 160 ? Math.min(72, Math.round((spare - 80) / 2)) : 0;
      if (L.offset) {
        L.kickerTop += L.offset; L.titleTop += L.offset; L.pointsTop += L.offset; L.cardBottom += L.offset;
        if (L.ruleY != null) L.ruleY += L.offset;
        if (L.subTop != null) L.subTop += L.offset;
      }
      return L;
    }

    function drawRichLines(ctx, lines, x, yTop, lineH, pal, plainColor) {
      lines.forEach(function (line, li) {
        var cx = x;
        line.tokens.forEach(function (tk) {
          var w = ctx.measureText(tk.text).width;
          if (tk.style === 1) {
            ctx.fillStyle = pal.mark;
            var rh = Math.round(lineH * 0.74);
            var ry = yTop + li * lineH + Math.round((lineH - rh) / 2);
            cnRoundRect(ctx, cx - 4, ry, w + 8, rh, 7);
            ctx.fill();
            ctx.fillStyle = pal.ink;
          } else if (tk.style === 2) {
            ctx.fillStyle = pal.accent;
          } else {
            ctx.fillStyle = plainColor;
          }
          ctx.fillText(tk.text, cx, yTop + li * lineH + lineH / 2);
          cx += w;
        });
      });
    }

    function draw() {
      if (!cv || !cv.getContext) return;
      var ctx = cv.getContext('2d');
      var pal = CN_PALETTES[state.pal] || CN_PALETTES.snap;
      var data = readData();
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      // 맞춤 스케일 찾기 (글자가 적으면 크게, 넘치면 줄여서 3줄·카드 안에 맞춤)
      var scales = [1.45, 1.38, 1.3, 1.22, 1.14, 1.06, 1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58];
      var L = null;
      for (var i = 0; i < scales.length; i++) {
        L = layout(ctx, data, scales[i]);
        if (L.fits) break;
      }

      // 배경
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, W, H);

      // 상단 바
      ctx.fillStyle = pal.accent;
      ctx.fillRect(0, 0, W, TOPBAR);
      var brand = data.brand || '툴스냅';
      cnFont(ctx, 800, 22);
      var bw = ctx.measureText(brand).width;
      ctx.fillStyle = pal.accent === '#FACC15' ? '#111827' : '#FFFFFF';
      cnRoundRect(ctx, MARGIN, 14, bw + 32, 34, 17);
      ctx.fill();
      ctx.fillStyle = pal.accent;
      ctx.textAlign = 'center';
      ctx.fillText(brand, MARGIN + (bw + 32) / 2, 32);
      ctx.textAlign = 'right';
      cnFont(ctx, 700, 21);
      ctx.fillStyle = pal.accentText;
      var today = new Date();
      ctx.fillText(today.getFullYear() + '.' + String(today.getMonth() + 1).padStart(2, '0') + '.' + String(today.getDate()).padStart(2, '0'), W - MARGIN, 32);
      ctx.textAlign = 'left';

      // 키커
      if (L.kicker) {
        cnFont(ctx, 700, L.kickerSize);
        var kw = L.kickerW + 40, kh = L.kickerH;
        ctx.fillStyle = pal.accent === '#FACC15' ? pal.accent : pal.ink;
        cnRoundRect(ctx, MARGIN, L.kickerTop, kw, kh, kh / 2);
        ctx.fill();
        ctx.fillStyle = pal.accent === '#FACC15' ? '#111827' : '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(L.kicker, MARGIN + kw / 2, L.kickerTop + kh / 2 + 1);
        ctx.textAlign = 'left';
      }

      // 제목
      cnFont(ctx, 800, L.titleSize);
      ctx.fillStyle = pal.ink;
      L.titleLines.forEach(function (line, li) {
        var cx = MARGIN, cy = L.titleTop + li * L.titleLineH + L.titleLineH / 2;
        line.tokens.forEach(function (tk) {
          var w = ctx.measureText(tk.text).width;
          ctx.fillStyle = tk.style === 2 ? pal.accent : pal.ink;
          ctx.fillText(tk.text, cx, cy);
          cx += w;
        });
      });

      // 부제
      if (L.subLines && L.subLines.length) {
        cnFont(ctx, 600, L.subSize);
        drawRichLines(ctx, L.subLines, MARGIN, L.subTop, L.subLineH, pal, pal.sub);
      }

      // 구분선
      ctx.fillStyle = pal.ink;
      ctx.fillRect(MARGIN, L.ruleY, L.contentW, 4);

      // 포인트 카드
      ctx.fillStyle = pal.soft;
      cnRoundRect(ctx, MARGIN, L.pointsTop, L.contentW, L.cardH, 22);
      ctx.fill();

      L.items.forEach(function (it, idx) {
        var iy = L.pointsTop + L.pad + it.top;
        var cx0 = MARGIN + L.pad;
        var cy0 = iy + Math.min(it.h, L.pointLineH) / 2;
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(cx0 + L.circle / 2, cy0, L.circle / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.accentText;
        cnFont(ctx, 800, Math.round(L.circle * 0.52));
        ctx.textAlign = 'center';
        ctx.fillText(String(idx + 1), cx0 + L.circle / 2, cy0 + 1);
        ctx.textAlign = 'left';

        cnFont(ctx, 700, L.pointSize);
        drawRichLines(ctx, it.lines, cx0 + L.circle + 16, iy, L.pointLineH, pal, pal.ink);
      });

      // 푸터
      if (data.source) {
        ctx.fillStyle = pal.accent;
        cnRoundRect(ctx, MARGIN, H - 56, 10, 10, 3);
        ctx.fill();
        cnFont(ctx, 600, 21);
        ctx.fillStyle = pal.source;
        ctx.fillText(data.source, MARGIN + 22, H - 51);
      }
      $(root, '#cn-meta').textContent = '4:5 · PNG 1080×1350px · 글자 맞춤 ' + Math.round(L.scale * 100) + '% · Pretendard';
    }

    var drawTimer = null;
    function scheduleDraw() { clearTimeout(drawTimer); drawTimer = setTimeout(draw, 90); }

    $$(root, '#cn-palette .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.pal = b.getAttribute('data-pal');
        $$(root, '#cn-palette .seg-btn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        draw();
      });
    });
    $$(root, '#cn-brand, #cn-kicker, #cn-title, #cn-sub, #cn-points, #cn-marker, #cn-source').forEach(function (el) {
      el.addEventListener('input', scheduleDraw);
    });
    $(root, '#cn-nums').addEventListener('change', draw);
    $(root, '#cn-example').addEventListener('click', function () {
      $(root, '#cn-brand').value = '툴스냅';
      $(root, '#cn-kicker').value = '셀러 TIP';
      $(root, '#cn-title').value = '상품명 금지어, 이 표현부터 빼세요';
      $(root, '#cn-sub').value = '표시광고법·플랫폼 정책에서 자주 걸리는 표현';
      $(root, '#cn-points').value = '최고·100%·완벽 같은 절대 표현\n질병 치료·예방 표현은 건강기능식품만\n특수문자·중복 어절은 검색 노출에 방해\n금지어 점검기로 3초 만에 확인';
      $(root, '#cn-marker').value = '절대 표현';
      $(root, '#cn-source').value = '툴스냅 · toolsnap.seriescalc.com';
      draw();
    });
    $(root, '#cn-download').addEventListener('click', function () {
      draw();
      try {
        cv.toBlob(function (blob) {
          if (!blob) { TS.toast('이미지 생성에 실패했어요'); return; }
          TS.downloadBlob('cardnews-' + todayStamp() + '.png', blob);
          TS.toast('카드뉴스 PNG (1080×1350)를 내려받았어요');
        }, 'image/png');
      } catch (e) {
        TS.toast('이미지 저장을 지원하지 않는 브라우저예요');
      }
    });

    draw();
    if (document.fonts && document.fonts.load) {
      document.fonts.load('800 60px "Pretendard Variable"', '툴스냅').then(function () { draw(); }).catch(function () { });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });
  };

  /* =========================================================
     셀러 부가세·종합소득세 간편 계산기 (tax-calc)
     ========================================================= */
  var TX_BRACKETS = [
    { max: 14000000, rate: 0.06, ded: 0, label: '1,400만 원 이하 · 6%' },
    { max: 50000000, rate: 0.15, ded: 1260000, label: '5,000만 원 이하 · 15%' },
    { max: 88000000, rate: 0.24, ded: 5760000, label: '8,800만 원 이하 · 24%' },
    { max: 150000000, rate: 0.35, ded: 15440000, label: '1억 5천만 원 이하 · 35%' },
    { max: 300000000, rate: 0.38, ded: 19940000, label: '3억 원 이하 · 38%' },
    { max: 500000000, rate: 0.40, ded: 25940000, label: '5억 원 이하 · 40%' },
    { max: 1000000000, rate: 0.42, ded: 35940000, label: '10억 원 이하 · 42%' },
    { max: Infinity, rate: 0.45, ded: 65940000, label: '10억 원 초과 · 45%' }
  ];
  function txBracket(base) {
    for (var i = 0; i < TX_BRACKETS.length; i++) if (base <= TX_BRACKETS[i].max) return TX_BRACKETS[i];
    return TX_BRACKETS[TX_BRACKETS.length - 1];
  }

  HTML['tax-calc'] = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>매출·매입 입력</h2><span class="hint">입력 즉시 계산</span></div>' +
        '<div class="field"><span class="field-label">과세유형</span>' +
          '<div class="seg" id="tx-type" role="group" aria-label="과세유형">' +
            '<button type="button" class="seg-btn" data-type="general" aria-pressed="true">일반과세자</button>' +
            '<button type="button" class="seg-btn" data-type="simple" aria-pressed="false">간이과세자</button>' +
          '</div></div>' +
        '<div class="field-row">' +
          '<label class="field" id="tx-va-wrap" hidden><span class="field-label">업종 부가가치율</span><select class="select" id="tx-va">' +
            '<option value="15" selected>소매업·음식점업 15%</option><option value="20">제조업·농림어업 20%</option><option value="25">숙박업 25%</option>' +
            '<option value="30">건설·운수·정보통신·기타 서비스 30%</option><option value="40">부동산임대업 등 40%</option></select></label>' +
          '<label class="field"><span class="field-label">연간 매출 <span class="opt">공급가액 · 부가세 별도</span></span>' +
            '<span class="input-wrap"><input class="input" id="tx-sales" type="number" inputmode="numeric" min="0" step="100000" value="120000000"><span class="suffix">원</span></span></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">연간 매입 <span class="opt">세금계산서·카드 등 공급가액</span></span>' +
            '<span class="input-wrap"><input class="input" id="tx-buy" type="number" inputmode="numeric" min="0" step="100000" value="60000000"><span class="suffix">원</span></span></label>' +
          '<label class="field"><span class="field-label">기타 필요경비 <span class="opt">임차료·인건비·광고비 등</span></span>' +
            '<span class="input-wrap"><input class="input" id="tx-exp" type="number" inputmode="numeric" min="0" step="100000" value="12000000"><span class="suffix">원</span></span></label>' +
        '</div>' +
        '<label class="check-line"><input type="checkbox" id="tx-ded" checked> 본인 기본공제 150만 원 적용 (종합소득세)</label>' +
        '<div class="note" id="tx-desc"></div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>예상 세금</h3><span class="badge badge-info" id="tx-badge">일반과세</span></div>' +
        '<div class="result-big"><span class="r-label">부가세 + 종합소득세(지방소득세 포함) 합계</span><span class="r-value pos" id="tx-total">—</span><span class="r-sub" id="tx-total-sub">—</span></div>' +
        '<div class="stat-grid three">' +
          '<div class="stat accent"><div class="s-label">예상 부가세</div><div class="s-value" id="tx-vat">—</div></div>' +
          '<div class="stat"><div class="s-label">종합소득세 (국세)</div><div class="s-value" id="tx-income">—</div></div>' +
          '<div class="stat"><div class="s-label">지방소득세</div><div class="s-value" id="tx-local">—</div></div>' +
        '</div>' +
        '<dl class="kv-list" style="margin-top:10px">' +
          '<div><dt>사업소득금액 (매출 − 매입 − 경비)</dt><dd id="tx-business">—</dd></div>' +
          '<div><dt>종합소득 과세표준</dt><dd id="tx-base">—</dd></div>' +
          '<div><dt>적용 세율 · 누진공제</dt><dd id="tx-rate">—</dd></div>' +
          '<div><dt>산출세액</dt><dd id="tx-calc">—</dd></div>' +
          '<div><dt id="tx-vat-detail-label">부가세 (매출세액 − 매입세액)</dt><dd id="tx-vat-detail">—</dd></div>' +
          '<div><dt>총 세금 ÷ 연매출 (실효세율)</dt><dd id="tx-eff">—</dd></div>' +
        '</dl>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="tx-copy">' + TS.icon('copy') + '결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="tx-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
        '<div class="note" id="tx-note"></div>' +
        '<div class="note" id="tx-schedule"></div>' +
      '</section>' +
      '</div>';
  };
  INIT['tax-calc'] = function (root) {
    var type = 'general', lastText = '';
    function syncUI() {
      $$(root, '#tx-type .seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-type') === type ? 'true' : 'false'); });
      if (type === 'simple') {
        $(root, '#tx-va-wrap').removeAttribute('hidden');
        $(root, '#tx-desc').textContent = '간이과세자는 부가세 = 공급대가(매출 공급가액 × 1.1) × 업종별 부가가치율 × 10%로 계산합니다(매입 공제 전). 연매출 4,800만 원 미만이면 납부의무가 면제될 수 있고, 세금계산서 발급분은 별도로 계산돼요.';
        $(root, '#tx-vat-detail-label').textContent = '부가세 (공급대가 × 부가가치율 × 10%)';
      } else {
        $(root, '#tx-va-wrap').setAttribute('hidden', '');
        $(root, '#tx-desc').textContent = '일반과세자는 부가세 = (매출세액 − 매입세액) 10%로 계산합니다. 신용카드 발행세액공제·매입세액 불공제 등은 반영하지 않은 참고값이에요.';
        $(root, '#tx-vat-detail-label').textContent = '부가세 (매출세액 − 매입세액)';
      }
    }
    function calc() {
      var sales = Math.max(0, numOf(root, '#tx-sales'));
      var buy = Math.max(0, numOf(root, '#tx-buy'));
      var exp = Math.max(0, numOf(root, '#tx-exp'));
      var vat, vatDetail;
      if (type === 'simple') {
        var va = clamp(numOf(root, '#tx-va'), 0, 100);
        var supplyTotal = Math.round(sales * 1.1);
        vat = Math.round(supplyTotal * (va / 100) * 0.1);
        vatDetail = '공급대가 ' + won(supplyTotal) + ' × ' + va + '% × 10% = ' + won(vat);
        $(root, '#tx-badge').textContent = '간이과세 · 실효 ' + (va / 10).toFixed(1) + '%';
        $(root, '#tx-badge').className = 'badge badge-warn';
      } else {
        var outVat = Math.round(sales * 0.1), inVat = Math.round(buy * 0.1);
        vat = outVat - inVat;
        vatDetail = '매출세액 ' + won(outVat) + ' − 매입세액 ' + won(inVat) + ' = ' + won(vat);
        $(root, '#tx-badge').textContent = '일반과세 · 10%';
        $(root, '#tx-badge').className = 'badge badge-info';
      }
      var business = Math.max(0, sales - buy - exp);
      var ded = $(root, '#tx-ded').checked ? 1500000 : 0;
      var base = Math.max(0, business - ded);
      var br = txBracket(base);
      var incomeTax = base > 0 ? Math.max(0, Math.round(base * br.rate - br.ded)) : 0;
      var localTax = Math.round(incomeTax * 0.1);
      var total = vat + incomeTax + localTax;

      $(root, '#tx-total').textContent = won(total);
      $(root, '#tx-total').className = 'r-value ' + (total < 0 ? 'neg' : 'pos');
      $(root, '#tx-total-sub').textContent = '부가세 ' + won(vat) + ' + 종합소득세 ' + won(incomeTax) + ' + 지방소득세 ' + won(localTax);
      $(root, '#tx-vat').textContent = won(vat);
      $(root, '#tx-income').textContent = won(incomeTax);
      $(root, '#tx-local').textContent = won(localTax);
      $(root, '#tx-business').textContent = won(business);
      $(root, '#tx-base').textContent = won(base);
      $(root, '#tx-rate').textContent = base > 0 ? (br.label + ' · −' + fnum(br.ded)) : '과세표준 없음';
      $(root, '#tx-calc').textContent = won(incomeTax);
      $(root, '#tx-vat-detail').textContent = vatDetail;
      $(root, '#tx-eff').textContent = sales > 0 ? ((total / sales) * 100).toFixed(1) + '%' : '—';
      $(root, '#tx-note').textContent = '단순 추정치입니다. 실제 세금은 단순·기준경비율, 복식부기 여부, 부양가족·노란우산·국민연금·성실신고 등 각종 소득공제·세액공제, 부가세 매입세액 불공제·신용카드 발행세액공제 등에 따라 달라집니다. 신고 전 홈택스 또는 세무대리인과 확인하세요.';
      $(root, '#tx-schedule').textContent = type === 'simple'
        ? '신고 일정: 간이과세 부가세는 다음 해 1월 1~25일 연 1회 신고 · 종합소득세는 다음 해 5월 1~31일.'
        : '신고 일정(일반과세자): 1기 예정 4월 1~25일(1~3월) · 1기 확정 7월 1~25일(1~6월) · 2기 예정 10월 1~25일(7~9월) · 2기 확정 다음 해 1월 1~25일(7~12월) · 종합소득세는 다음 해 5월 1~31일.';

      lastText = '[툴스냅 · 셀러 부가세·종합소득세 추정]\n과세유형: ' + (type === 'simple' ? '간이과세' : '일반과세') +
        '\n연매출 ' + won(sales) + ' · 매입 ' + won(buy) + ' · 기타 경비 ' + won(exp) +
        '\n사업소득금액 ' + won(business) + ' · 과세표준 ' + won(base) +
        '\n예상 부가세 ' + won(vat) + ' (' + vatDetail + ')' +
        '\n종합소득세 ' + won(incomeTax) + ' · 지방소득세 ' + won(localTax) +
        '\n합계 ' + won(total) + ' (실효세율 ' + (sales > 0 ? ((total / sales) * 100).toFixed(1) : '0.0') + '%)';
    }
    $$(root, '#tx-type .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () { type = b.getAttribute('data-type'); syncUI(); calc(); });
    });
    ['tx-sales', 'tx-buy', 'tx-exp'].forEach(function (id) { $(root, '#' + id).addEventListener('input', calc); });
    $(root, '#tx-va').addEventListener('change', calc);
    $(root, '#tx-ded').addEventListener('change', calc);
    $(root, '#tx-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '세금 계산 결과를 복사했어요'); });
    $(root, '#tx-reset').addEventListener('click', function () {
      type = 'general'; $(root, '#tx-sales').value = 120000000; $(root, '#tx-buy').value = 60000000; $(root, '#tx-exp').value = 12000000;
      $(root, '#tx-va').value = '15'; $(root, '#tx-ded').checked = true; syncUI(); calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    syncUI();
    calc();
  };
})();
