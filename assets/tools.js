/* 툴스냅 — 12종 실무 도구 렌더/계산 로직 (전부 브라우저 로컬 처리) */
(function () {
  var TS = window.TS;
  var HTML = (TS.TOOL_HTML = {});
  var INIT = (TS.TOOL_INIT = {});

  /* ---------- 작은 도우미 ---------- */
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
  function intOf(root, sel, d) {
    var e = $(root, sel); if (!e) return d || 0;
    var n = parseInt(String(e.value).replace(/[^0-9\-]/g, ''), 10);
    return isFinite(n) ? n : (d || 0);
  }
  function won(n) {
    var v = Math.round(n);
    return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('ko-KR') + '원';
  }
  function wonShort(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function fnum(n, d) {
    if (!isFinite(n)) return '—';
    var v = Math.round(n * Math.pow(10, d == null ? 0 : d)) / Math.pow(10, d == null ? 0 : d);
    return v.toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d });
  }
  function fpct(n, d) { return (isFinite(n) ? n.toFixed(d == null ? 1 : d) : '—') + '%'; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function bytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }
  function hexColor(name) {
    return { blue: '#2563EB', indigo: '#4F46E5', violet: '#7C3AED', emerald: '#059669', amber: '#D97706', cyan: '#0891B2', rose: '#E11D48', sky: '#0284C7', teal: '#0D9488', orange: '#EA580C', pink: '#DB2777', green: '#16A34A' }[name] || '#2563EB';
  }
  function todayStamp() {
    var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function seededRoot() { return document.getElementById('app'); }

  /* ---------- 공통: 판매 수수료 프리셋 ---------- */
  var MARKET_PRESETS = (TS.MARKET_PRESETS = {
    smart_young: { label: '스마트스토어 · 영세', fee1: 3.0, fee2: 1.947, note: '스마트스토어 판매수수료 3%(VAT 포함) + Npay 주문관리수수료 1.947%(영세 등급, 2025-10 기준).' },
    smart_mid1: { label: '스마트스토어 · 중소1', fee1: 3.0, fee2: 2.563, note: '스마트스토어 판매수수료 3%(VAT 포함) + Npay 주문관리수수료 2.563%(중소1 등급, 2025-10 기준).' },
    smart_mid2: { label: '스마트스토어 · 중소2', fee1: 3.0, fee2: 2.728, note: '스마트스토어 판매수수료 3%(VAT 포함) + Npay 주문관리수수료 2.728%(중소2 등급, 2025-10 기준).' },
    smart_mid3: { label: '스마트스토어 · 중소3', fee1: 3.0, fee2: 3.003, note: '스마트스토어 판매수수료 3%(VAT 포함) + Npay 주문관리수수료 3.003%(중소3 등급, 2025-10 기준).' },
    smart_gen: { label: '스마트스토어 · 일반', fee1: 3.0, fee2: 3.63, note: '스마트스토어 판매수수료 3%(VAT 포함) + Npay 주문관리수수료 3.63%(일반 등급, 2025-10 기준).' },
    coupang: { label: '쿠팡 마켓플레이스', fee1: 11.88, fee2: 0, note: '쿠팡 판매수수료 10.8% + VAT(11.88%) 기준. 카테고리에 따라 4~10.9%로 다르며 배송비 수수료 3.3%는 별도입니다.' },
    eleven: { label: '11번가', fee1: 11, fee2: 0, note: '11번가 판매수수료 대표 11%(카테고리별 6~13%). 신규 입점·프로모션 요율은 셀러존에서 확인하세요.' },
    own: { label: '자사몰 · PG 결제', fee1: 0, fee2: 3.3, note: '자사몰은 플랫폼 수수료 없이 PG 결제수수료 약 3.3%(카드 3% + VAT 가정)만 반영했습니다.' },
    custom: { label: '직접 입력', fee1: null, fee2: null, note: '수수료율을 직접 입력하세요. 부가세 포함 실효율 기준으로 넣으면 정산액과 비슷해집니다.' }
  });
  function presetOptions(selected, withCustom) {
    return Object.keys(MARKET_PRESETS).filter(function (k) { return withCustom || k !== 'custom'; }).map(function (k) {
      return '<option value="' + k + '"' + (k === selected ? ' selected' : '') + '>' + esc(MARKET_PRESETS[k].label) + '</option>';
    }).join('');
  }
  function fieldNum(id, label, value, opt) {
    opt = opt || {};
    return '<label class="field"><span class="field-label">' + label + (opt.opt ? ' <span class="opt">' + opt.opt + '</span>' : '') + '</span>' +
      '<span class="input-wrap' + (opt.text ? ' text' : '') + '"><input class="input" id="' + id + '" type="number" inputmode="' + (opt.text ? 'text' : 'decimal') + '"' +
      (opt.min != null ? ' min="' + opt.min + '"' : '') + (opt.max != null ? ' max="' + opt.max + '"' : '') + ' step="' + (opt.step || 'any') + '" value="' + value + '"' +
      ' placeholder="' + (opt.ph || '0') + '"' + (opt.aria ? ' aria-label="' + esc(opt.aria) + '"' : '') + '>' +
      (opt.suffix ? '<span class="suffix">' + opt.suffix + '</span>' : '') + '</span></label>';
  }

  /* =========================================================
     1. 오픈마켓 마진·수수료 계산기
     ========================================================= */
  HTML.margin = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>판매 정보 입력</h2><span class="hint">입력 즉시 계산</span></div>' +
        '<label class="field"><span class="field-label">마켓 수수료 프리셋</span>' +
          '<select class="select" id="mg-preset">' + presetOptions('smart_young', true) + '</select>' +
          '<span class="field-hint" id="mg-preset-note"></span></label>' +
        '<div class="field-row">' +
          fieldNum('mg-price', '판매가', '25000', { opt: '부가세 포함', suffix: '원', step: '100', min: '0' }) +
          fieldNum('mg-cost', '매입가(원가)', '12000', { suffix: '원', step: '100', min: '0' }) +
        '</div>' +
        '<div class="field-row three">' +
          fieldNum('mg-ship', '배송비', '3000', { opt: '판매자 부담', suffix: '원', step: '100', min: '0' }) +
          fieldNum('mg-pack', '포장비·기타', '500', { suffix: '원', step: '100', min: '0' }) +
          fieldNum('mg-ad', '주문당 광고비', '0', { suffix: '원', step: '100', min: '0' }) +
        '</div>' +
        '<div class="field-row">' +
          fieldNum('mg-fee1', '마켓 판매수수료율', '3', { opt: '부가세 포함 실효율', suffix: '%', step: '0.01', min: '0', max: '100' }) +
          fieldNum('mg-fee2', '결제·주문관리 수수료율', '1.947', { opt: '부가세 포함 실효율', suffix: '%', step: '0.001', min: '0', max: '100' }) +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">과세유형</span><select class="select" id="mg-tax">' +
            '<option value="general" selected>일반과세자 (부가세 10%)</option><option value="simple">간이과세자 (업종별 부가가치율)</option>' +
          '</select></label>' +
          '<label class="field" id="mg-va-wrap" hidden><span class="field-label">업종 부가가치율</span><select class="select" id="mg-va">' +
            '<option value="15" selected>소매업·음식점업 15%</option><option value="20">제조업·농림어업 20%</option><option value="25">숙박업 25%</option>' +
            '<option value="30">건설·운수·정보통신·기타 서비스 30%</option><option value="40">부동산임대업 등 40%</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="note">수수료 프리셋은 2025년 공개 요율 기준 참고값입니다. 카테고리·등급·계약에 따라 달라지니 실제 정산 전 각 판매자센터에서 확인하세요. 수수료는 판매가에 대한 실효율(%)로 계산합니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>계산 결과</h3><span class="badge badge-muted" id="mg-badge">대기</span></div>' +
        '<div class="result-big"><span class="r-label">예상 순이익 (주문 1건당)</span><span class="r-value pos" id="mg-profit">—</span><span class="r-sub" id="mg-profit-sub">—</span></div>' +
        '<div class="stat-grid three">' +
          '<div class="stat accent"><div class="s-label">마진율</div><div class="s-value" id="mg-margin">—</div></div>' +
          '<div class="stat"><div class="s-label">수수료 합계</div><div class="s-value" id="mg-fees">—</div></div>' +
          '<div class="stat"><div class="s-label">정산 예정액</div><div class="s-value" id="mg-settle">—</div></div>' +
        '</div>' +
        '<dl class="kv-list">' +
          '<div><dt>원가·비용 합계 (매입+배송+포장+광고)</dt><dd id="mg-cost-total">—</dd></div>' +
          '<div><dt>수수료율 합계</dt><dd id="mg-fee-rate">—</dd></div>' +
          '<div><dt id="mg-vat-label">예상 부가세</dt><dd id="mg-vat">—</dd></div>' +
          '<div><dt>손익분기 ROAS (광고비 제외)</dt><dd id="mg-beroas">—</dd></div>' +
        '</dl>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="mg-copy">' + TS.icon('copy') + '결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="mg-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
        '<div class="note" id="mg-note">순이익 = 판매가 − (매입가+배송비+포장비+광고비) − 수수료.</div>' +
      '</section>' +
      '</div>';
  };
  INIT.margin = function (root) {
    var preset = $(root, '#mg-preset');
    var out = {};
    function applyPreset() {
      var p = MARKET_PRESETS[preset.value];
      if (!p) return;
      if (p.fee1 != null) $(root, '#mg-fee1').value = p.fee1;
      if (p.fee2 != null) $(root, '#mg-fee2').value = p.fee2;
      if (p.note) $(root, '#mg-preset-note').textContent = p.note;
      calc();
    }
    var lastText = '';
    function calc() {
      var P = Math.max(0, numOf(root, '#mg-price'));
      var cost = Math.max(0, numOf(root, '#mg-cost'));
      var ship = Math.max(0, numOf(root, '#mg-ship'));
      var pack = Math.max(0, numOf(root, '#mg-pack'));
      var ad = Math.max(0, numOf(root, '#mg-ad'));
      var f1 = clamp(numOf(root, '#mg-fee1'), 0, 100);
      var f2 = clamp(numOf(root, '#mg-fee2'), 0, 100);
      var feeRate = (f1 + f2) / 100;
      var fees = P * feeRate;
      var costTotal = cost + ship + pack + ad;
      var profit = P - fees - costTotal;
      var margin = P > 0 ? (profit / P) * 100 : 0;
      var settle = P - fees;
      var contrib = P - cost - ship - pack - fees;
      var beRoas = contrib > 0 ? (P / contrib) * 100 : null;

      var taxMode = $(root, '#mg-tax').value;
      var vaWrap = $(root, '#mg-va-wrap');
      if (taxMode === 'simple') vaWrap.removeAttribute('hidden'); else vaWrap.setAttribute('hidden', '');
      var vat, vatLabel;
      if (taxMode === 'simple') {
        var va = clamp(numOf(root, '#mg-va'), 0, 100);
        vat = P * (va / 100) * 0.1;
        vatLabel = '간이과세 예상 납부세액 (공급대가×' + va + '%×10%)';
      } else {
        var outVat = P - P / 1.1;
        var inVat = cost - cost / 1.1;
        vat = outVat - inVat;
        vatLabel = '일반과세 예상 부가세 (매출세액−매입세액)';
      }

      var profitEl = $(root, '#mg-profit');
      profitEl.textContent = P > 0 ? won(profit) : '—';
      profitEl.className = 'r-value ' + (profit >= 0 ? 'pos' : 'neg');
      $(root, '#mg-profit-sub').textContent = P > 0 ? ('마진율 ' + fpct(margin) + ' · 판매가의 ' + (P > 0 ? ((profit / P) * 100).toFixed(1) : '0') + '%') : '판매가를 입력하세요';
      var badge = $(root, '#mg-badge');
      if (P <= 0) { badge.textContent = '대기'; badge.className = 'badge badge-muted'; }
      else if (profit >= 0) { badge.textContent = '흑자 · 마진 ' + fpct(margin); badge.className = 'badge badge-ok'; }
      else { badge.textContent = '적자 · 마진 ' + fpct(margin); badge.className = 'badge badge-bad'; }

      $(root, '#mg-margin').textContent = P > 0 ? fpct(margin) : '—';
      $(root, '#mg-fees').textContent = P > 0 ? won(fees) : '—';
      $(root, '#mg-settle').textContent = P > 0 ? won(settle) : '—';
      $(root, '#mg-cost-total').textContent = won(costTotal);
      $(root, '#mg-fee-rate').textContent = (f1 + f2).toFixed(2) + '%';
      $(root, '#mg-vat-label').textContent = vatLabel;
      var vatEl = $(root, '#mg-vat'); vatEl.textContent = P > 0 ? won(vat) : '—';
      vatEl.className = vat < 0 ? 'neg' : 'pos';
      var beEl = $(root, '#mg-beroas');
      beEl.textContent = beRoas == null ? '계산 불가 (수익 없음)' : fpct(beRoas);
      beEl.className = beRoas == null ? 'neg' : '';

      lastText = '[툴스냅 · 마진 계산]\n' +
        '판매가: ' + won(P) + '\n' +
        '수수료(' + (f1 + f2).toFixed(2) + '%): ' + won(fees) + '\n' +
        '원가·비용 합계: ' + won(costTotal) + '\n' +
        '순이익: ' + won(profit) + ' (마진율 ' + fpct(margin) + ')\n' +
        '정산 예정액: ' + won(settle) + '\n' +
        vatLabel + ': ' + won(vat) + '\n' +
        '손익분기 ROAS: ' + (beRoas == null ? '계산 불가' : fpct(beRoas));
      return lastText;
    }
    function reset() {
      $(root, '#mg-price').value = 25000; $(root, '#mg-cost').value = 12000; $(root, '#mg-ship').value = 3000;
      $(root, '#mg-pack').value = 500; $(root, '#mg-ad').value = 0;
      preset.value = 'smart_young'; $(root, '#mg-tax').value = 'general'; $(root, '#mg-va').value = '15';
      applyPreset();
    }
    // 빠른 마진 계산(홈) 시드
    var seed = TS.store.get('ts:marginSeed');
    if (seed) {
      TS.store.remove('ts:marginSeed');
      preset.value = 'smart_young';
      if (seed.price != null) $(root, '#mg-price').value = seed.price;
      if (seed.cost != null) $(root, '#mg-cost').value = seed.cost;
      if (seed.ship != null) $(root, '#mg-ship').value = seed.ship;
      if (seed.pack != null) $(root, '#mg-pack').value = seed.pack;
      if (seed.ad != null) $(root, '#mg-ad').value = seed.ad;
      applyPreset();
    } else {
      applyPreset();
    }
    preset.addEventListener('change', function () {
      if (preset.value !== 'custom') { $(root, '#mg-fee1').value = MARKET_PRESETS[preset.value].fee1; $(root, '#mg-fee2').value = MARKET_PRESETS[preset.value].fee2; }
      $(root, '#mg-preset-note').textContent = MARKET_PRESETS[preset.value].note || '';
      calc();
    });
    $$(root, '.input, .select').forEach(function (el) {
      if (el.id === 'mg-preset' || el.id === 'mg-va') return;
      el.addEventListener('input', function () {
        if (el.id === 'mg-fee1' || el.id === 'mg-fee2') { preset.value = 'custom'; $(root, '#mg-preset-note').textContent = MARKET_PRESETS.custom.note; }
        calc();
      });
      el.addEventListener('change', function () { if (el.id === 'mg-fee1' || el.id === 'mg-fee2') { preset.value = 'custom'; } calc(); });
    });
    $(root, '#mg-va').addEventListener('change', calc);
    $(root, '#mg-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '계산 결과를 복사했어요'); });
    $(root, '#mg-reset').addEventListener('click', function () { reset(); TS.toast('처음 값으로 되돌렸어요'); });
    calc();
  };

  /* =========================================================
     2. 광고비·ROAS·손익분기점 계산기
     ========================================================= */
  HTML['ad-roi'] = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>광고 조건 입력</h2><span class="hint">입력 즉시 계산</span></div>' +
        '<div class="field-row">' +
          fieldNum('ad-budget', '일 예산', '100000', { suffix: '원', step: '10000', min: '0' }) +
          fieldNum('ad-cpc', '클릭당 비용(CPC)', '500', { suffix: '원', step: '50', min: '0' }) +
        '</div>' +
        '<div class="field-row">' +
          fieldNum('ad-cvr', '전환율', '3', { opt: '클릭→구매', suffix: '%', step: '0.1', min: '0', max: '100' }) +
          fieldNum('ad-aov', '객단가', '50000', { opt: '주문 1건 매출', suffix: '원', step: '1000', min: '0' }) +
        '</div>' +
        fieldNum('ad-margin', '주문당 마진', '15000', { opt: '매출 − 원가·수수료', suffix: '원', step: '500', min: '0' }) +
        '<div class="note">클릭·전환은 일정한 단가와 전환율이 유지된다고 가정한 추정치입니다. 주문당 마진은 광고비를 빼기 전 금액(공헌이익)으로 넣으세요.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>계산 결과</h3><span class="badge badge-muted" id="ad-badge">대기</span></div>' +
        '<div class="result-big"><span class="r-label">예상 ROAS (1일)</span><span class="r-value pos" id="ad-roas">—</span><span class="r-sub" id="ad-roas-sub">—</span></div>' +
        '<div class="callout info" id="ad-verdict" style="margin-top:12px"></div>' +
        '<div class="table-wrap" style="margin-top:12px"><table class="tbl" id="ad-table">' +
          '<thead><tr><th>구분</th><th>1일</th><th>7일</th><th>30일</th></tr></thead><tbody></tbody>' +
        '</table></div>' +
        '<div class="stat-grid three" style="margin-top:12px">' +
          '<div class="stat accent"><div class="s-label">손익분기 전환율</div><div class="s-value" id="ad-becvr">—</div></div>' +
          '<div class="stat"><div class="s-label">손익분기 ROAS</div><div class="s-value" id="ad-beroas">—</div></div>' +
          '<div class="stat"><div class="s-label">허용 CPC</div><div class="s-value" id="ad-allowcpc">—</div></div>' +
        '</div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="ad-copy">' + TS.icon('copy') + '결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="ad-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT['ad-roi'] = function (root) {
    var lastText = '';
    function calc() {
      var budget = Math.max(0, numOf(root, '#ad-budget'));
      var cpc = Math.max(0, numOf(root, '#ad-cpc'));
      var cvr = clamp(numOf(root, '#ad-cvr'), 0, 100);
      var aov = Math.max(0, numOf(root, '#ad-aov'));
      var margin = Math.max(0, numOf(root, '#ad-margin'));
      var clicks = cpc > 0 ? budget / cpc : 0;
      var conv = clicks * (cvr / 100);
      var revenue = conv * aov;
      var profit = conv * margin - budget;
      var roas = budget > 0 ? (revenue / budget) * 100 : 0;
      var beCvr = margin > 0 ? (cpc / margin) * 100 : null;
      var beRoas = margin > 0 ? (aov / margin) * 100 : null;
      var allowCpc = margin * (cvr / 100);

      var roasEl = $(root, '#ad-roas');
      roasEl.textContent = budget > 0 && cpc > 0 ? fpct(roas) : '—';
      roasEl.className = 'r-value ' + (profit >= 0 ? 'pos' : 'neg');
      $(root, '#ad-roas-sub').textContent = budget > 0 ? ('1일 매출 ' + won(revenue) + ' · 전환 ' + fnum(conv, 1) + '건 · 이익 ' + won(profit)) : '예산과 CPC를 입력하세요';

      var badge = $(root, '#ad-badge');
      if (budget <= 0 || cpc <= 0) { badge.textContent = '대기'; badge.className = 'badge badge-muted'; }
      else if (cvr >= beCvr) { badge.textContent = '흑자 구간'; badge.className = 'badge badge-ok'; }
      else { badge.textContent = '적자 구간'; badge.className = 'badge badge-bad'; }

      var verdict = $(root, '#ad-verdict');
      if (budget <= 0 || cpc <= 0 || margin <= 0) {
        verdict.className = 'callout info';
        verdict.innerHTML = TS.icon('info') + '<span>예산·CPC·주문당 마진을 입력하면 손익분기 구간을 알려드려요.</span>';
      } else if (cvr >= beCvr) {
        verdict.className = 'callout ok';
        verdict.innerHTML = TS.icon('check') + '<span>흑자 구간입니다. 현재 전환율 ' + fpct(cvr) + ' ≥ 손익분기 ' + fpct(beCvr) + '. 전환율이 1%p 오르면 1일 이익이 ' + won(clicks * 0.01 * margin) + ' 늘어요.</span>';
      } else {
        verdict.className = 'callout bad';
        verdict.innerHTML = TS.icon('alert') + '<span>적자 구간입니다. 손익분기까지 전환율 ' + fpct(beCvr - cvr, 2) + 'p 부족해요. 허용 CPC는 ' + won(allowCpc) + '입니다.</span>';
      }

      var rows = [
        ['광고비(지출)', function (n) { return won(budget * n); }],
        ['예상 클릭', function (n) { return fnum(clicks * n, 0) + '회'; }],
        ['예상 전환', function (n) { return fnum(conv * n, 1) + '건'; }],
        ['예상 매출', function (n) { return won(revenue * n); }],
        ['예상 이익', function (n) { return won(profit * n); }],
        ['ROAS', function () { return budget > 0 ? fpct(roas) : '—'; }]
      ];
      var tb = $(root, '#ad-table tbody');
      tb.innerHTML = rows.map(function (r, i) {
        var cls = i === 4 ? (profit >= 0 ? ' class="pos"' : ' class="neg"') : '';
        return '<tr><th>' + r[0] + '</th><td' + cls + '>' + r[1](1) + '</td><td' + cls + '>' + r[1](7) + '</td><td' + cls + '>' + r[1](30) + '</td></tr>';
      }).join('');

      $(root, '#ad-becvr').textContent = beCvr == null ? '—' : fpct(beCvr, 2);
      $(root, '#ad-beroas').textContent = beRoas == null ? '—' : fpct(beRoas, 0);
      $(root, '#ad-allowcpc').textContent = won(allowCpc);

      lastText = '[툴스냅 · 광고비 ROAS 계산]\n' +
        '일 예산 ' + won(budget) + ' · CPC ' + won(cpc) + ' · 전환율 ' + fpct(cvr) + ' · 객단가 ' + won(aov) + ' · 주문당 마진 ' + won(margin) + '\n' +
        '1일: 클릭 ' + fnum(clicks, 0) + '회 · 전환 ' + fnum(conv, 1) + '건 · 매출 ' + won(revenue) + ' · ROAS ' + fpct(roas) + ' · 이익 ' + won(profit) + '\n' +
        '7일: 지출 ' + won(budget * 7) + ' · 클릭 ' + fnum(clicks * 7, 0) + '회 · 매출 ' + won(revenue * 7) + ' · 이익 ' + won(profit * 7) + '\n' +
        '30일: 지출 ' + won(budget * 30) + ' · 클릭 ' + fnum(clicks * 30, 0) + '회 · 매출 ' + won(revenue * 30) + ' · 이익 ' + won(profit * 30) + '\n' +
        '손익분기 전환율: ' + (beCvr == null ? '계산 불가' : fpct(beCvr, 2)) + ' · 손익분기 ROAS: ' + (beRoas == null ? '계산 불가' : fpct(beRoas, 0)) + ' · 허용 CPC: ' + won(allowCpc);
    }
    $$(root, '.input').forEach(function (el) { el.addEventListener('input', calc); });
    $(root, '#ad-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '계산 결과를 복사했어요'); });
    $(root, '#ad-reset').addEventListener('click', function () {
      $(root, '#ad-budget').value = 100000; $(root, '#ad-cpc').value = 500; $(root, '#ad-cvr').value = 3;
      $(root, '#ad-aov').value = 50000; $(root, '#ad-margin').value = 15000; calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    calc();
  };

  /* =========================================================
     3. 키워드 조합기
     ========================================================= */
  function kwParse(text) {
    var seen = {}, out = [];
    String(text || '').split(/[\n,]+/).forEach(function (s) {
      s = s.replace(/\s+/g, ' ').trim();
      if (!s) return;
      var k = s.toLowerCase();
      if (seen[k]) return; seen[k] = 1; out.push(s);
    });
    return out;
  }
  function kwCombine(a, b, c, opt) {
    opt = opt || {};
    var sep = opt.space === false ? '' : ' ';
    var groups = [a || [], b || [], c || []].filter(function (g) { return g.length > 0; });
    if (!groups.length || (a.length === 0 && b.length === 0)) return { list: [], total: 0, truncated: false };
    var results = [];
    function addProduct(gs) {
      var idx = new Array(gs.length).fill(0);
      while (true) {
        var parts = [], ok = true;
        for (var i = 0; i < gs.length; i++) { if (idx[i] >= gs[i].length) { ok = false; break; } parts.push(gs[i][idx[i]]); }
        if (!ok) break;
        results.push({ term: parts.join(sep), parts: parts.slice() });
        // increment
        var p = gs.length - 1;
        while (p >= 0) { idx[p]++; if (idx[p] < gs[p].length) break; idx[p] = 0; p--; }
        if (p < 0) break;
        if (results.length > 20000) break;
      }
    }
    if (a.length && b.length && c.length) {
      if (opt.includeCore !== false) addProduct([a, b]);
      addProduct([a, b, c]);
    } else if (a.length && b.length) {
      addProduct([a, b]);
    } else {
      addProduct(groups);
    }
    var seen = {}, list = [], truncated = false;
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      var key = r.term.toLowerCase();
      if (opt.dedupe !== false) { if (seen[key]) continue; seen[key] = 1; }
      list.push(r);
      if (list.length >= 5000) { truncated = i < results.length - 1; break; }
    }
    return { list: list, total: results.length, truncated: truncated };
  }
  TS.kwCombine = kwCombine;
  TS.kwParse = kwParse;

  HTML['keyword-mix'] = function () {
    return '' +
      '<div class="tool-layout wide-left">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>키워드 그룹 입력</h2><span class="hint">줄바꿈 또는 쉼표로 구분</span></div>' +
        '<label class="field"><span class="field-label">그룹 A <span class="opt">지역·대상</span></span>' +
          '<textarea class="textarea" id="kw-a" rows="3" placeholder="예: 강남, 역삼, 선릉">강남, 역삼&#10;선릉</textarea></label>' +
        '<label class="field"><span class="field-label">그룹 B <span class="opt">핵심어</span></span>' +
          '<textarea class="textarea" id="kw-b" rows="3" placeholder="예: 피부과, 레이저">피부과&#10;레이저</textarea></label>' +
        '<label class="field"><span class="field-label">그룹 C <span class="opt">수식어·행동 (선택)</span></span>' +
          '<textarea class="textarea" id="kw-c" rows="2" placeholder="예: 추천, 예약, 가격">추천, 예약</textarea></label>' +
        '<div class="check-row">' +
          '<label class="check"><input type="checkbox" id="kw-space" checked> 공백 포함 (띄어쓰기)</label>' +
          '<label class="check"><input type="checkbox" id="kw-core" checked> 핵심 조합(A+B)도 함께</label>' +
          '<label class="check"><input type="checkbox" id="kw-dedupe" checked> 중복 제거</label>' +
        '</div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="kw-reset">' + TS.icon('refresh') + '초기화</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="kw-example">예시 넣기</button>' +
        '</div>' +
        '<div class="note">A×B(핵심)와 A×B×C(롱테일) 조합을 만듭니다. C가 비어 있으면 A×B만 생성합니다. 그룹 안 중복 단어는 자동으로 정리됩니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>생성된 조합 <span class="kw-count" id="kw-count"></span></h3>' +
          '<span class="badge badge-muted" id="kw-badge">대기</span></div>' +
        '<ul class="kw-result-list" id="kw-list"></ul>' +
        '<div class="note" id="kw-limit-note" hidden></div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="kw-copy">' + TS.icon('copy') + '전체 복사</button>' +
          '<button type="button" class="btn btn-soft btn-sm" id="kw-csv">' + TS.icon('download') + 'CSV 다운로드</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT['keyword-mix'] = function (root) {
    var state = { list: [] };
    function render() {
      var a = kwParse($(root, '#kw-a').value), b = kwParse($(root, '#kw-b').value), c = kwParse($(root, '#kw-c').value);
      var res = kwCombine(a, b, c, { space: $(root, '#kw-space').checked, includeCore: $(root, '#kw-core').checked, dedupe: $(root, '#kw-dedupe').checked });
      state.list = res.list;
      $(root, '#kw-count').innerHTML = '· <strong>' + fnum(res.list.length) + '개</strong>';
      var badge = $(root, '#kw-badge');
      if (!res.list.length) { badge.textContent = '그룹을 입력하세요'; badge.className = 'badge badge-muted'; }
      else { badge.textContent = fnum(res.list.length) + '개 조합'; badge.className = 'badge badge-info'; }
      var shown = res.list.slice(0, 300);
      $(root, '#kw-list').innerHTML = shown.length ? shown.map(function (r, i) {
        return '<li><span class="n">' + (i + 1) + '</span><span class="t">' + esc(r.term) + '</span><button type="button" class="link-btn kw-one" data-copy="' + esc(r.term) + '">복사</button></li>';
      }).join('') : '<li><span class="t" style="color:var(--muted);font-weight:500">그룹 A와 B에 단어를 입력하면 조합이 만들어집니다.</span></li>';
      var note = $(root, '#kw-limit-note');
      if (res.list.length > 300 || res.truncated) {
        note.removeAttribute('hidden');
        note.textContent = (res.truncated ? '조합이 5,000개를 넘어 앞 5,000개만 생성했습니다. ' : '') + '화면에는 앞 300개만 표시하지만 복사·CSV에는 ' + fnum(res.list.length) + '개 전체가 들어갑니다.';
      } else note.setAttribute('hidden', '');
    }
    function csv() {
      var lines = ['키워드,그룹A,그룹B,그룹C'];
      state.list.forEach(function (r) {
        var parts = r.parts || [r.term];
        var q = function (s) { return '"' + String(s || '').replace(/"/g, '""') + '"'; };
        lines.push([q(r.term), q(parts[0] || ''), q(parts[1] || ''), q(parts[2] || '')].join(','));
      });
      TS.downloadText('toolsnap-keywords-' + todayStamp() + '.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
      TS.toast('CSV 파일을 내려받았어요 (' + fnum(state.list.length) + '개)');
    }
    var seed = TS.store.get('ts:kwseed');
    if (seed) {
      TS.store.remove('ts:kwseed');
      $(root, '#kw-a').value = (seed.a || []).join(', ');
      $(root, '#kw-b').value = (seed.b || []).join(', ');
      $(root, '#kw-c').value = (seed.c || []).join(', ');
      $(root, '#kw-space').checked = seed.space !== false;
    }
    $$(root, '#kw-a, #kw-b, #kw-c').forEach(function (el) { el.addEventListener('input', render); });
    $$(root, '#kw-space, #kw-core, #kw-dedupe').forEach(function (el) { el.addEventListener('change', render); });
    $(root, '#kw-list').addEventListener('click', function (e) {
      var b = e.target.closest('.kw-one');
      if (b) TS.copy(b.getAttribute('data-copy'), '키워드를 복사했어요');
    });
    $(root, '#kw-copy').addEventListener('click', function () {
      if (!state.list.length) return TS.toast('복사할 조합이 없어요');
      TS.copy(state.list.map(function (r) { return r.term; }).join('\n'), state.list.length + '개 조합을 복사했어요');
    });
    $(root, '#kw-csv').addEventListener('click', function () {
      if (!state.list.length) return TS.toast('내려받을 조합이 없어요');
      csv();
    });
    $(root, '#kw-reset').addEventListener('click', function () {
      $(root, '#kw-a').value = ''; $(root, '#kw-b').value = ''; $(root, '#kw-c').value = ''; render(); TS.toast('입력을 비웠어요');
    });
    $(root, '#kw-example').addEventListener('click', function () {
      $(root, '#kw-a').value = '강남, 역삼\n선릉'; $(root, '#kw-b').value = '피부과\n레이저'; $(root, '#kw-c').value = '추천, 예약'; render();
    });
    render();
  };

  /* =========================================================
     4. 블로그 글자수·키워드 밀도 분석기
     ========================================================= */
  var TC_SAMPLE = '스마트스토어를 처음 시작하면 가장 먼저 부딪히는 문제가 마진 계산입니다. 판매가에서 수수료와 배송비를 빼고 나면 생각보다 남는 돈이 적기 때문입니다. 오늘은 초보 셀러도 5분 만에 따라 할 수 있는 마진 계산 방법과 수수료율을 낮추는 팁을 정리해 드립니다. 광고비까지 더하면 손익분기점은 더 높아집니다.';
  var STOPWORDS = {};
  ('그리고 하지만 그래서 그러나 또는 및 등등 등을 등의 것을 것은 것이 수가 수도 때문 때문에 있다 있습니다 없습니다 합니다 입니다 하는 있는 없는 되는 에서 으로 으로는 에게 까지 부터 보다 처럼 같은 같이 매우 정말 아주 너무 조금 좀 잘 더 가장 많이 다시 이런 그런 저런 위해 위한 대한 통해 경우 그냥 즉 이제 어떤 무슨 어디 언제 누가 얼마나 이렇게 그렇게 저렇게 것들 우리 저희 여러 모든 각각 이미 아직 또한 그리고나서 그래도 그럼 그러면 해서 하면 해도 하고 합니다 하다 됩니다 되는지 인지 대로 만에 따라 드립니다 때문입니다 있습니다').split(' ').forEach(function (w) { STOPWORDS[w] = 1; });
  function analyzeText(text) {
    var charsAll = Array.from(text).length;
    var noSpaceStr = text.replace(/\s/g, '');
    var charsNoSpace = Array.from(noSpaceStr).length;
    var utf8 = 0;
    try { utf8 = new TextEncoder().encode(text).length; } catch (e) { utf8 = text.length * 3; }
    var euckr = 0;
    for (var i = 0; i < text.length; i++) { var c = text.charCodeAt(i); euckr += c === 10 ? 1 : (c < 128 ? 1 : 2); }
    var sentences = text.split(/[.!?。！？\n]+/).filter(function (s) { return s.trim().length > 0; }).length;
    var paragraphs = text.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).length;
    var readSec = Math.round((charsNoSpace / 500) * 60);
    var readLabel;
    if (charsNoSpace === 0) readLabel = '0초';
    else if (readSec < 60) readLabel = '약 ' + Math.max(1, readSec) + '초';
    else readLabel = '약 ' + Math.floor(readSec / 60) + '분 ' + (readSec % 60) + '초';

    var tokens = (text.toLowerCase().match(/[가-힣]{2,}|[a-z][a-z0-9]{1,}|\d{2,}/g) || []).filter(function (w) { return !STOPWORDS[w]; });
    var counts = {}, total = tokens.length;
    tokens.forEach(function (w) { counts[w] = (counts[w] || 0) + 1; });
    var top = Object.keys(counts).map(function (w) { return { word: w, count: counts[w], density: total > 0 ? (counts[w] / total) * 100 : 0 }; })
      .sort(function (a, b) { return b.count - a.count || (a.word < b.word ? -1 : 1); }).slice(0, 10);
    return { charsAll: charsAll, charsNoSpace: charsNoSpace, utf8: utf8, euckr: euckr, sentences: sentences, paragraphs: paragraphs, readLabel: readLabel, total: total, top: top };
  }
  HTML['text-counter'] = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>분석할 글 붙여넣기</h2>' +
          '<span><button type="button" class="link-btn" id="tc-example">예시</button> · <button type="button" class="link-btn" id="tc-clear">비우기</button></span></div>' +
        '<label class="field"><span class="field-label">본문 <span class="opt">입력 즉시 분석</span></span>' +
          '<textarea class="textarea" id="tc-text" rows="12" placeholder="블로그 글·상품 상세문구를 붙여넣으면 글자수와 키워드 밀도를 분석합니다.">' + esc(TC_SAMPLE) + '</textarea></label>' +
        '<div class="note">글자수는 공백·줄바꿈 포함 여부를 그대로 반영합니다. 단어 밀도는 조사·접속사 같은 불용어를 뺀 상위 10개 단어 기준입니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>분석 결과</h3><span class="badge badge-info" id="tc-badge"></span></div>' +
        '<div class="stat-grid three">' +
          '<div class="stat accent"><div class="s-label">공백 포함 글자수</div><div class="s-value" id="tc-all">0</div></div>' +
          '<div class="stat"><div class="s-label">공백 제외 글자수</div><div class="s-value" id="tc-nospace">0</div></div>' +
          '<div class="stat"><div class="s-label">UTF-8 바이트</div><div class="s-value" id="tc-bytes">0</div></div>' +
        '</div>' +
        '<div class="stat-grid three" style="margin-top:10px">' +
          '<div class="stat"><div class="s-label">문장 수</div><div class="s-value" id="tc-sent">0</div></div>' +
          '<div class="stat"><div class="s-label">단락(줄) 수</div><div class="s-value" id="tc-para">0</div></div>' +
          '<div class="stat"><div class="s-label">예상 읽기 시간</div><div class="s-value" id="tc-read" style="font-size:15px">0초</div></div>' +
        '</div>' +
        '<div class="field-hint" id="tc-euckr" style="margin-top:8px"></div>' +
        '<hr class="divider">' +
        '<div class="panel-title"><h3>자주 나온 단어 TOP 10</h3><span class="hint" id="tc-words-total"></span></div>' +
        '<div id="tc-density"></div>' +
        '<div class="action-row"><button type="button" class="btn btn-primary btn-sm" id="tc-copy">' + TS.icon('copy') + '결과 복사</button></div>' +
      '</section>' +
      '</div>';
  };
  INIT['text-counter'] = function (root) {
    var lastText = '';
    function calc() {
      var text = $(root, '#tc-text').value;
      var r = analyzeText(text);
      $(root, '#tc-all').textContent = fnum(r.charsAll) + '자';
      $(root, '#tc-nospace').textContent = fnum(r.charsNoSpace) + '자';
      $(root, '#tc-bytes').textContent = fnum(r.utf8) + 'B';
      $(root, '#tc-sent').textContent = fnum(r.sentences) + '문장';
      $(root, '#tc-para').textContent = fnum(r.paragraphs) + '단락';
      $(root, '#tc-read').textContent = r.readLabel;
      $(root, '#tc-euckr').textContent = '참고: 한글 2바이트(EUC-KR) 기준 약 ' + fnum(r.euckr) + '바이트';
      $(root, '#tc-words-total').textContent = '분석 단어 ' + fnum(r.total) + '개';
      var badge = $(root, '#tc-badge');
      if (r.charsNoSpace === 0) { badge.textContent = '글을 입력하세요'; badge.className = 'badge badge-muted'; }
      else if (r.charsNoSpace >= 1500) { badge.textContent = '장문 · 충분한 분량'; badge.className = 'badge badge-ok'; }
      else if (r.charsNoSpace >= 600) { badge.textContent = '보통 분량'; badge.className = 'badge badge-info'; }
      else { badge.textContent = '짧은 글'; badge.className = 'badge badge-warn'; }
      var maxDensity = r.top.length ? r.top[0].density : 1;
      $(root, '#tc-density').innerHTML = r.top.length ? r.top.map(function (t, i) {
        var w = Math.max(4, Math.round((t.density / Math.max(1, maxDensity)) * 100));
        return '<div class="density-row"><span class="rank">' + (i + 1) + '</span>' +
          '<div><div class="word"><span>' + esc(t.word) + '</span><small>' + fnum(t.count) + '회</small></div>' +
          '<div class="density-bar"><i style="--w:' + w + '%"></i></div></div>' +
          '<span class="pct">' + t.density.toFixed(1) + '%</span></div>';
      }).join('') : '<div class="field-hint">단어를 분석할 수 있을 만큼 글을 입력해 주세요.</div>';
      lastText = '[툴스냅 · 글자수 분석]\n공백 포함 ' + fnum(r.charsAll) + '자 · 공백 제외 ' + fnum(r.charsNoSpace) + '자 · UTF-8 ' + fnum(r.utf8) + 'B (EUC-KR 약 ' + fnum(r.euckr) + 'B)\n' +
        '문장 ' + fnum(r.sentences) + '개 · 단락 ' + fnum(r.paragraphs) + '개 · 읽기 ' + r.readLabel + '\n' +
        '상위 단어: ' + r.top.slice(0, 5).map(function (t) { return t.word + ' ' + t.count + '회(' + t.density.toFixed(1) + '%)'; }).join(', ');
    }
    $(root, '#tc-text').addEventListener('input', calc);
    $(root, '#tc-clear').addEventListener('click', function () { $(root, '#tc-text').value = ''; calc(); $(root, '#tc-text').focus(); });
    $(root, '#tc-example').addEventListener('click', function () { $(root, '#tc-text').value = TC_SAMPLE; calc(); });
    $(root, '#tc-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '분석 결과를 복사했어요'); });
    calc();
  };

  /* =========================================================
     5. 상품명·제목 길이 & 중복·금칙어 점검기
     ========================================================= */
  var TITLE_BANNED = ['최고', '최상', '최저가', '100%', '완치', '만능', '유일무이', '유일', '1위', '최초', '특효', '부작용 없음', '무조건', '영구', '절대', '보장', '파격', '세계최고', '국내최고', '전세계', '인기폭발', '강력추천'];
  function analyzeTitle(title) {
    var len = Array.from(title).length;
    var cleanSpaces = title.replace(/\s/g, '');
    var lenNoSpace = Array.from(cleanSpaces).length;
    var tokens = (title.toLowerCase().match(/[가-힣]{2,}|[a-z]{2,}[a-z0-9]*/g) || []);
    var counts = {}, dups = [];
    tokens.forEach(function (w) { counts[w] = (counts[w] || 0) + 1; });
    Object.keys(counts).forEach(function (w) { if (counts[w] > 1) dups.push({ word: w, count: counts[w] }); });
    var banned = TITLE_BANNED.filter(function (b) { return title.indexOf(b) !== -1; });
    var specialMap = {}, specialRe = /[^가-힣a-zA-Z0-9\s,.()\[\]/+\-&%°]/g, m;
    while ((m = specialRe.exec(title)) !== null) { specialMap[m[0]] = (specialMap[m[0]] || 0) + 1; }
    var specials = Object.keys(specialMap).map(function (s) { return { ch: s, count: specialMap[s] }; });
    var badSpace = /^\s|\s$|\s{2,}/.test(title);
    // 정리 제안
    var suggested = title.replace(specialRe, '').replace(/\s+/g, ' ').trim();
    var st = suggested.split(' ').filter(Boolean), dedup = [];
    st.forEach(function (w) { if (!dedup.length || dedup[dedup.length - 1].toLowerCase() !== w.toLowerCase()) dedup.push(w); });
    suggested = dedup.join(' ');
    return { len: len, lenNoSpace: lenNoSpace, dups: dups, banned: banned, specials: specials, badSpace: badSpace, suggested: suggested };
  }
  function truncByWidth(text, limit) {
    var units = 0, out = '', cut = false;
    var arr = Array.from(text);
    for (var i = 0; i < arr.length; i++) {
      var ch = arr[i], code = ch.codePointAt(0);
      var w = (code >= 0x1100 && (code <= 0x11FF || (code >= 0x2E80 && code <= 0xA4CF) || (code >= 0xAC00 && code <= 0xD7A3) || (code >= 0xF900 && code <= 0xFAFF) || (code >= 0xFF00 && code <= 0xFF60))) ? 1 : (ch === ' ' ? 0.35 : 0.55);
      if (units + w > limit) { cut = true; break; }
      units += w; out += ch;
    }
    return { shown: cut ? out.replace(/\s+$/, '') + '…' : text, cut: cut, shownChars: Array.from(out).length, totalChars: arr.length };
  }
  TS.truncByWidth = truncByWidth;

  HTML['title-check'] = function () {
    var sample = '강남 피부과 최고의 레이저 시술 100% 만족 보장!! 추천';
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>상품명·제목 입력</h2>' +
          '<span><button type="button" class="link-btn" id="th-example">예시</button> · <button type="button" class="link-btn" id="th-clear">비우기</button></span></div>' +
        '<label class="field"><span class="field-label">제목 <span class="opt">입력 즉시 점검</span></span>' +
          '<input class="input" id="th-title" type="text" maxlength="200" value="' + esc(sample) + '" placeholder="상품명 또는 블로그 제목을 입력하세요" style="text-align:left"></label>' +
        '<div class="gauge" id="th-gauge-naver"><div class="gauge-head"><span>네이버 쇼핑 권장 50자 이내 (최대 100자)</span><span id="th-naver-count">0자</span></div><div class="gauge-track"><i id="th-naver-bar"></i></div></div>' +
        '<div class="gauge" id="th-gauge-coupang" style="margin-top:10px"><div class="gauge-head"><span>쿠팡 권장 100자 이내</span><span id="th-coupang-count">0자</span></div><div class="gauge-track"><i id="th-coupang-bar"></i></div></div>' +
        '<div class="field-hint" id="th-len-note" style="margin-top:8px"></div>' +
        '<hr class="divider">' +
        '<div class="note">권장 길이는 검색결과 노출과 등록 정책을 기준으로 한 참고값입니다. 과장·주의 표현은 표시광고법과 플랫폼 정책에 따라 제재될 수 있으니 실제 등록 전 최종 확인하세요.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>진단 결과</h3><span class="badge badge-muted" id="th-badge">대기</span></div>' +
        '<div id="th-checks"></div>' +
        '<div class="suggest-box" id="th-suggest" hidden><div class="field-label" style="margin-bottom:4px">정리 제안 <button type="button" class="link-btn" id="th-suggest-copy">복사</button></div><div id="th-suggest-text"></div></div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="th-copy">' + TS.icon('copy') + '진단 결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="th-apply" disabled>정리 제안 적용</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT['title-check'] = function (root) {
    var lastText = '';
    function item(iconName, cls, title, badgeCls, badgeText, desc, extra) {
      return '<div class="check-item"><span class="ci-icon" style="color:' + (cls === 'ok' ? 'var(--green)' : cls === 'warn' ? 'var(--amber)' : cls === 'bad' ? 'var(--red)' : 'var(--muted)') + '">' + TS.icon(iconName) + '</span>' +
        '<div class="ci-body"><div class="ci-title"><span>' + title + '</span><span class="badge ' + badgeCls + '">' + badgeText + '</span></div>' +
        (desc ? '<div class="ci-desc">' + desc + '</div>' : '') + (extra || '') + '</div></div>';
    }
    function calc() {
      var title = $(root, '#th-title').value;
      var r = analyzeTitle(title);
      var gN = $(root, '#th-gauge-naver'), gC = $(root, '#th-gauge-coupang');
      var barN = $(root, '#th-naver-bar'), barC = $(root, '#th-coupang-bar');
      barN.style.setProperty('--w', Math.min(100, (r.len / 100) * 100) + '%');
      barC.style.setProperty('--w', Math.min(100, (r.len / 100) * 100) + '%');
      gN.className = 'gauge' + (r.len > 100 ? ' bad' : r.len > 50 ? ' warn' : '');
      gC.className = 'gauge' + (r.len > 100 ? ' bad' : '');
      $(root, '#th-naver-count').textContent = r.len + '자';
      $(root, '#th-coupang-count').textContent = r.len + '자';
      $(root, '#th-len-note').textContent = '공백 제외 ' + r.lenNoSpace + '자 · 남은 네이버 권장 ' + Math.max(0, 50 - r.len) + '자';

      var notes = [], bad = 0, warn = 0;
      // 1) 길이
      var lenStatus = r.len === 0 ? 'idle' : r.len <= 50 ? 'ok' : r.len <= 100 ? 'warn' : 'bad';
      if (lenStatus === 'warn') notes.push('길이'); if (lenStatus === 'bad') notes.push('길이');
      // 2) 중복 단어
      var dupStatus = r.dups.length ? 'warn' : (r.len ? 'ok' : 'idle');
      if (dupStatus === 'warn') notes.push('중복 단어');
      // 3) 과장·주의 표현
      var banStatus = r.banned.length ? 'bad' : (r.len ? 'ok' : 'idle');
      if (banStatus === 'bad') notes.push('과장 표현');
      // 4) 특수문자
      var spStatus = r.specials.length ? 'warn' : (r.len ? 'ok' : 'idle');
      if (spStatus === 'warn') notes.push('특수문자');
      // 5) 공백
      var spcStatus = r.badSpace ? 'warn' : (r.len ? 'ok' : 'idle');
      if (spcStatus === 'warn') notes.push('공백');

      var html = '';
      if (r.len === 0) {
        html = '<div class="callout info">' + TS.icon('info') + '<span>제목을 입력하면 5가지를 바로 점검해 드려요.</span></div>';
      } else {
        html += item(lenStatus === 'ok' ? 'check' : 'alert', lenStatus, '길이 점검', lenStatus === 'ok' ? 'badge-ok' : lenStatus === 'warn' ? 'badge-warn' : 'badge-bad',
          lenStatus === 'ok' ? '적정' : lenStatus === 'warn' ? '권장 초과' : '최대 초과',
          lenStatus === 'ok' ? ('네이버 권장 50자 이내입니다 (' + r.len + '자).') : lenStatus === 'warn' ? ('네이버 권장 50자를 ' + (r.len - 50) + '자 넘었어요. 검색결과에서 잘릴 수 있습니다.') : ('최대 100자를 ' + (r.len - 100) + '자 넘었습니다. 상품 등록이 거절될 수 있어요.'));
        html += item(dupStatus === 'ok' ? 'check' : 'alert', dupStatus, '중복 단어', dupStatus === 'ok' ? 'badge-ok' : 'badge-warn', dupStatus === 'ok' ? '없음' : r.dups.length + '개',
          dupStatus === 'ok' ? '두 번 이상 반복된 단어가 없습니다.' : '반복 단어를 빼면 제목이 더 깔끔해집니다.',
          dupStatus === 'warn' ? '<div class="chips" style="margin-top:6px">' + r.dups.map(function (d) { return '<span class="chip warn">' + esc(d.word) + ' ×' + d.count + '</span>'; }).join('') + '</div>' : '');
        html += item(banStatus === 'ok' ? 'check' : 'alert', banStatus, '과장·주의 표현', banStatus === 'ok' ? 'badge-ok' : 'badge-bad', banStatus === 'ok' ? '없음' : r.banned.length + '개',
          banStatus === 'ok' ? '주의가 필요한 표현이 없습니다.' : '표시광고법·플랫폼 정책에서 제재될 수 있는 표현이에요.',
          banStatus === 'bad' ? '<div class="chips" style="margin-top:6px">' + r.banned.map(function (b) { return '<span class="chip danger">' + esc(b) + '</span>'; }).join('') + '</div>' : '');
        html += item(spStatus === 'ok' ? 'check' : 'alert', spStatus, '불필요한 특수문자', spStatus === 'ok' ? 'badge-ok' : 'badge-warn', spStatus === 'ok' ? '없음' : r.specials.length + '종',
          spStatus === 'ok' ? '허용된 기호( , . ( ) / + - & % )만 사용했어요.' : '느낌표·물결·이모지 같은 기호는 검색 노출에 도움이 되지 않습니다.',
          spStatus === 'warn' ? '<div class="chips" style="margin-top:6px">' + r.specials.map(function (s) { return '<span class="chip warn">' + esc(s.ch) + ' ×' + s.count + '</span>'; }).join('') + '</div>' : '');
        html += item(spcStatus === 'ok' ? 'check' : 'alert', spcStatus, '앞뒤·연속 공백', spcStatus === 'ok' ? 'badge-ok' : 'badge-warn', spcStatus === 'ok' ? '없음' : '발견',
          spcStatus === 'ok' ? '공백 정리가 잘 되어 있습니다.' : '앞뒤 공백이나 연속 공백을 하나로 정리하세요.');
      }
      $(root, '#th-checks').innerHTML = html;

      var badge = $(root, '#th-badge');
      var warnCount = notes.length;
      if (r.len === 0) { badge.textContent = '대기'; badge.className = 'badge badge-muted'; }
      else if (banStatus === 'bad' || lenStatus === 'bad') { badge.textContent = '개선 필요 ' + warnCount + '건'; badge.className = 'badge badge-bad'; }
      else if (warnCount > 0) { badge.textContent = '주의 ' + warnCount + '건'; badge.className = 'badge badge-warn'; }
      else { badge.textContent = '통과 ✓'; badge.className = 'badge badge-ok'; }

      var sug = $(root, '#th-suggest');
      var changed = r.suggested && r.suggested !== title;
      if (changed) { sug.removeAttribute('hidden'); $(root, '#th-suggest-text').textContent = r.suggested; $(root, '#th-apply').removeAttribute('disabled'); }
      else { sug.setAttribute('hidden', ''); $(root, '#th-apply').setAttribute('disabled', ''); }

      lastText = '[툴스냅 · 상품명 진단]\n제목: ' + title + '\n길이: ' + r.len + '자 (공백 제외 ' + r.lenNoSpace + '자)\n' +
        '진단: ' + (bad || warnCount ? '주의 ' + warnCount + '건 (' + notes.join(', ') + ')' : '통과') +
        (r.dups.length ? '\n중복 단어: ' + r.dups.map(function (d) { return d.word + '×' + d.count; }).join(', ') : '') +
        (r.banned.length ? '\n과장·주의 표현: ' + r.banned.join(', ') : '') +
        (r.specials.length ? '\n특수문자: ' + r.specials.map(function (s) { return s.ch + '×' + s.count; }).join(' ') : '') +
        (changed ? '\n정리 제안: ' + r.suggested : '');
    }
    $(root, '#th-title').addEventListener('input', calc);
    $(root, '#th-clear').addEventListener('click', function () { $(root, '#th-title').value = ''; calc(); $(root, '#th-title').focus(); });
    $(root, '#th-example').addEventListener('click', function () { $(root, '#th-title').value = '강남 피부과 최고의 레이저 시술 100% 만족 보장!! 추천'; calc(); });
    $(root, '#th-suggest-copy').addEventListener('click', function () { TS.copy($(root, '#th-suggest-text').textContent, '정리 제안을 복사했어요'); });
    $(root, '#th-apply').addEventListener('click', function () { $(root, '#th-title').value = $(root, '#th-suggest-text').textContent; calc(); TS.toast('정리 제안을 적용했어요'); });
    $(root, '#th-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '진단 결과를 복사했어요'); });
    calc();
  };

  /* =========================================================
     6. 판매가 역산기
     ========================================================= */
  HTML['reverse-price'] = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>원가·목표 입력</h2><span class="hint">입력 즉시 계산</span></div>' +
        '<div class="field"><span class="field-label">목표 기준</span>' +
          '<div class="seg" id="rp-mode" role="group" aria-label="목표 기준">' +
            '<button type="button" class="seg-btn" data-mode="margin" aria-pressed="true">목표 마진율(%)</button>' +
            '<button type="button" class="seg-btn" data-mode="profit" aria-pressed="false">목표 순이익(원)</button>' +
          '</div></div>' +
        '<div class="field-row">' +
          '<label class="field" id="rp-margin-wrap"><span class="field-label">목표 마진율 <span class="opt">판매가 대비</span></span>' +
            '<span class="input-wrap"><input class="input" id="rp-margin" type="number" inputmode="decimal" min="0" max="99" step="0.5" value="30"><span class="suffix">%</span></span></label>' +
          '<label class="field" id="rp-profit-wrap" hidden><span class="field-label">목표 순이익 <span class="opt">주문 1건당</span></span>' +
            '<span class="input-wrap"><input class="input" id="rp-profit" type="number" inputmode="numeric" min="0" step="100" value="5000"><span class="suffix">원</span></span></label>' +
          '<label class="field"><span class="field-label">수수료 프리셋</span><select class="select" id="rp-preset">' + presetOptions('smart_young', true) + '</select></label>' +
        '</div>' +
        '<div class="field-row three">' +
          fieldNum('rp-cost', '원가(매입가)', '12000', { suffix: '원', step: '100', min: '0' }) +
          fieldNum('rp-ship', '배송비', '3000', { suffix: '원', step: '100', min: '0' }) +
          fieldNum('rp-pack', '포장비·기타', '500', { suffix: '원', step: '100', min: '0' }) +
        '</div>' +
        '<div class="field-row three">' +
          fieldNum('rp-ad', '주문당 광고비', '0', { suffix: '원', step: '100', min: '0' }) +
          fieldNum('rp-fee1', '판매수수료율', '3', { suffix: '%', step: '0.01', min: '0', max: '100' }) +
          fieldNum('rp-fee2', '결제·주문관리 수수료율', '1.947', { suffix: '%', step: '0.001', min: '0', max: '100' }) +
        '</div>' +
        '<div class="note" id="rp-preset-note"></div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>권장 판매가</h3><span class="badge badge-muted" id="rp-badge">대기</span></div>' +
        '<div class="result-big"><span class="r-label">권장 판매가 (10원 단위 올림 · 부가세 포함)</span><span class="r-value pos" id="rp-price">—</span><span class="r-sub" id="rp-sub">—</span></div>' +
        '<div id="rp-error" class="callout bad" hidden style="margin-top:10px"></div>' +
        '<div class="stat-grid three" id="rp-stats">' +
          '<div class="stat accent"><div class="s-label">예상 순이익</div><div class="s-value" id="rp-out-profit">—</div></div>' +
          '<div class="stat"><div class="s-label">실제 마진율</div><div class="s-value" id="rp-out-margin">—</div></div>' +
          '<div class="stat"><div class="s-label">예상 수수료</div><div class="s-value" id="rp-out-fee">—</div></div>' +
        '</div>' +
        '<dl class="kv-list">' +
          '<div><dt>원가·비용 합계 (원가+배송+포장+광고)</dt><dd id="rp-base">—</dd></div>' +
          '<div><dt>수수료율 합계</dt><dd id="rp-feerate">—</dd></div>' +
          '<div><dt>손익분기 판매가 (이익 0원)</dt><dd id="rp-be">—</dd></div>' +
        '</dl>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="rp-copy">' + TS.icon('copy') + '결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="rp-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT['reverse-price'] = function (root) {
    var mode = 'margin';
    var lastText = '';
    function syncMode() {
      $$(root, '#rp-mode .seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false'); });
      if (mode === 'margin') { $(root, '#rp-margin-wrap').removeAttribute('hidden'); $(root, '#rp-profit-wrap').setAttribute('hidden', ''); }
      else { $(root, '#rp-margin-wrap').setAttribute('hidden', ''); $(root, '#rp-profit-wrap').removeAttribute('hidden'); }
    }
    function calc() {
      var preset = $(root, '#rp-preset').value;
      $(root, '#rp-preset-note').textContent = (MARKET_PRESETS[preset] && MARKET_PRESETS[preset].note) || '';
      var cost = Math.max(0, numOf(root, '#rp-cost'));
      var ship = Math.max(0, numOf(root, '#rp-ship'));
      var pack = Math.max(0, numOf(root, '#rp-pack'));
      var ad = Math.max(0, numOf(root, '#rp-ad'));
      var f1 = clamp(numOf(root, '#rp-fee1'), 0, 100), f2 = clamp(numOf(root, '#rp-fee2'), 0, 100);
      var feeRate = (f1 + f2) / 100;
      var base = cost + ship + pack + ad;
      var P = 0, err = '';
      if (mode === 'margin') {
        var m = numOf(root, '#rp-margin') / 100;
        var denom = 1 - feeRate - m;
        if (denom <= 0) err = '목표 마진율(' + (m * 100).toFixed(1) + '%)과 수수료율(' + (f1 + f2).toFixed(2) + '%)의 합이 100%를 넘어 판매가를 계산할 수 없어요. 마진율이나 수수료를 낮춰 주세요.';
        else P = base / denom;
      } else {
        var target = Math.max(0, numOf(root, '#rp-profit'));
        var denom2 = 1 - feeRate;
        if (denom2 <= 0) err = '수수료율 합계가 100%를 넘어 판매가를 계산할 수 없어요.';
        else P = (base + target) / denom2;
      }
      var errEl = $(root, '#rp-error');
      var badge = $(root, '#rp-badge');
      if (err) {
        errEl.removeAttribute('hidden'); errEl.innerHTML = TS.icon('alert') + '<span>' + esc(err) + '</span>';
        $(root, '#rp-price').textContent = '계산 불가';
        $(root, '#rp-sub').textContent = err;
        badge.textContent = '확인 필요'; badge.className = 'badge badge-bad';
        ['#rp-out-profit', '#rp-out-margin', '#rp-out-fee', '#rp-base', '#rp-feerate', '#rp-be'].forEach(function (s) { $(root, s).textContent = '—'; });
        lastText = '[툴스냅 · 판매가 역산] 계산 불가: ' + err;
        return;
      }
      errEl.setAttribute('hidden', '');
      var rec = P > 0 ? Math.ceil(P / 10) * 10 : 0;
      if (base === 0 && P === 0) {
        $(root, '#rp-price').textContent = '—'; $(root, '#rp-sub').textContent = '원가를 입력하면 권장 판매가를 계산합니다.';
        badge.textContent = '대기'; badge.className = 'badge badge-muted';
        ['#rp-out-profit', '#rp-out-margin', '#rp-out-fee', '#rp-be'].forEach(function (s) { $(root, s).textContent = '—'; });
        $(root, '#rp-base').textContent = won(0); $(root, '#rp-feerate').textContent = (f1 + f2).toFixed(2) + '%';
        return;
      }
      var fee = rec * feeRate;
      var profit = rec - fee - base;
      var margin = rec > 0 ? (profit / rec) * 100 : 0;
      var be = feeRate < 1 ? Math.ceil((base / (1 - feeRate)) / 10) * 10 : null;
      $(root, '#rp-price').textContent = won(rec);
      $(root, '#rp-sub').textContent = (P > rec ? '원 단위 계산값 ' + won(P) + ' → 10원 올림' : '목표 기준을 충족하는 최소 판매가입니다');
      badge.textContent = mode === 'margin' ? ('마진율 ' + fpct(margin) + ' 달성') : ('순이익 ' + won(profit));
      badge.className = profit >= 0 ? 'badge badge-ok' : 'badge badge-bad';
      $(root, '#rp-out-profit').textContent = won(profit);
      $(root, '#rp-out-margin').textContent = fpct(margin);
      $(root, '#rp-out-fee').textContent = won(fee);
      $(root, '#rp-base').textContent = won(base);
      $(root, '#rp-feerate').textContent = (f1 + f2).toFixed(2) + '%';
      $(root, '#rp-be').textContent = be == null ? '계산 불가' : won(be);
      lastText = '[툴스냅 · 판매가 역산]\n권장 판매가: ' + won(rec) + '\n예상 순이익: ' + won(profit) + ' (마진율 ' + fpct(margin) + ')\n수수료: ' + won(fee) + ' (' + (f1 + f2).toFixed(2) + '%)\n원가·비용 합계: ' + won(base) + '\n손익분기 판매가: ' + (be == null ? '계산 불가' : won(be));
    }
    $(root, '#rp-preset').addEventListener('change', function () {
      var p = MARKET_PRESETS[$(root, '#rp-preset').value];
      if (p && p.fee1 != null) { $(root, '#rp-fee1').value = p.fee1; $(root, '#rp-fee2').value = p.fee2; }
      calc();
    });
    $$(root, '#rp-mode .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); syncMode(); calc(); });
    });
    $$(root, '.input').forEach(function (el) {
      el.addEventListener('input', function () {
        if (el.id === 'rp-fee1' || el.id === 'rp-fee2') $(root, '#rp-preset').value = 'custom';
        calc();
      });
    });
    $(root, '#rp-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '계산 결과를 복사했어요'); });
    $(root, '#rp-reset').addEventListener('click', function () {
      mode = 'margin'; syncMode();
      $(root, '#rp-margin').value = 30; $(root, '#rp-profit').value = 5000; $(root, '#rp-cost').value = 12000; $(root, '#rp-ship').value = 3000;
      $(root, '#rp-pack').value = 500; $(root, '#rp-ad').value = 0; $(root, '#rp-preset').value = 'smart_young'; $(root, '#rp-fee1').value = 3; $(root, '#rp-fee2').value = 1.947;
      calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    syncMode(); calc();
  };

  /* =========================================================
     7. 할인율·쿠폰·최종가 계산기
     ========================================================= */
  function discStep(base, val, unit) {
    var d = unit === 'pct' ? base * (clamp(val, 0, 100) / 100) : Math.min(base, Math.max(0, val));
    return { discount: d, after: Math.max(0, base - d) };
  }
  HTML.discount = function () {
    function unitSel(id) { return '<select class="select" id="' + id + '" aria-label="단위"><option value="pct">%</option><option value="won">원</option></select>'; }
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>할인 조건 입력</h2><span class="hint">정가 → 즉시할인 → 쿠폰 → 카드할인 순</span></div>' +
        fieldNum('dc-price', '정가', '30000', { suffix: '원', step: '1000', min: '0' }) +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">즉시할인</span><span class="input-wrap"><input class="input" id="dc-1-val" type="number" inputmode="decimal" min="0" step="1" value="10"><span class="suffix">할인</span></span></label>' +
          '<label class="field"><span class="field-label">단위</span>' + unitSel('dc-1-unit') + '</label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">추가 쿠폰</span><span class="input-wrap"><input class="input" id="dc-2-val" type="number" inputmode="decimal" min="0" step="1" value="5"><span class="suffix">할인</span></span></label>' +
          '<label class="field"><span class="field-label">단위</span>' + unitSel('dc-2-unit') + '</label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">카드할인</span><span class="input-wrap"><input class="input" id="dc-3-val" type="number" inputmode="decimal" min="0" step="1" value="5"><span class="suffix">할인</span></span></label>' +
          '<label class="field"><span class="field-label">단위</span>' + unitSel('dc-3-unit') + '</label>' +
        '</div>' +
        '<div class="note">쿠폰과 카드할인은 직전 단계 금액을 기준으로 차례로 적용합니다. (예: 즉시할인 후 금액에서 쿠폰 5%, 쿠폰 적용 후 금액에서 카드 5%) 실제 결제 화면의 적용 순서와 다를 수 있습니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>최종 결제가</h3><span class="badge badge-info" id="dc-badge">—</span></div>' +
        '<div class="result-big"><span class="r-label">할인 적용 후 최종 결제가</span><span class="r-value pos" id="dc-final">—</span><span class="r-sub" id="dc-sub">—</span></div>' +
        '<div class="stat-grid three">' +
          '<div class="stat accent"><div class="s-label">총 할인율</div><div class="s-value" id="dc-rate">—</div></div>' +
          '<div class="stat"><div class="s-label">총 할인액</div><div class="s-value" id="dc-total">—</div></div>' +
          '<div class="stat"><div class="s-label">최종 결제가</div><div class="s-value" id="dc-final2">—</div></div>' +
        '</div>' +
        '<dl class="kv-list">' +
          '<div><dt>정가</dt><dd id="dc-k0">—</dd></div>' +
          '<div><dt>즉시할인</dt><dd id="dc-k1" class="neg">—</dd></div>' +
          '<div><dt>추가 쿠폰</dt><dd id="dc-k2" class="neg">—</dd></div>' +
          '<div><dt>카드할인</dt><dd id="dc-k3" class="neg">—</dd></div>' +
        '</dl>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="dc-copy">' + TS.icon('copy') + '결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="dc-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT.discount = function (root) {
    var lastText = '';
    function calc() {
      var price = Math.max(0, numOf(root, '#dc-price'));
      var s1 = discStep(price, numOf(root, '#dc-1-val'), $(root, '#dc-1-unit').value);
      var s2 = discStep(s1.after, numOf(root, '#dc-2-val'), $(root, '#dc-2-unit').value);
      var s3 = discStep(s2.after, numOf(root, '#dc-3-val'), $(root, '#dc-3-unit').value);
      var final = Math.round(s3.after);
      var totalDisc = Math.max(0, Math.round(price - final));
      var rate = price > 0 ? (totalDisc / price) * 100 : 0;
      $(root, '#dc-final').textContent = won(final);
      $(root, '#dc-sub').textContent = price > 0 ? ('정가 ' + won(price) + ' 대비 ' + won(totalDisc) + ' 절약') : '정가를 입력하세요';
      $(root, '#dc-rate').textContent = fpct(rate);
      $(root, '#dc-total').textContent = won(totalDisc);
      $(root, '#dc-final2').textContent = won(final);
      $(root, '#dc-k0').textContent = won(price);
      $(root, '#dc-k1').textContent = '−' + won(s1.discount);
      $(root, '#dc-k2').textContent = '−' + won(s2.discount);
      $(root, '#dc-k3').textContent = '−' + won(s3.discount);
      $(root, '#dc-badge').textContent = price > 0 ? ('총 ' + fpct(rate) + ' 할인') : '대기';
      lastText = '[툴스냅 · 할인 계산]\n정가 ' + won(price) + '\n즉시할인 −' + won(s1.discount) + ' → ' + won(s1.after) + '\n추가 쿠폰 −' + won(s2.discount) + ' → ' + won(s2.after) + '\n카드할인 −' + won(s3.discount) + ' → ' + won(final) + '\n총 할인 ' + won(totalDisc) + ' (' + fpct(rate) + ')';
    }
    $$(root, '.input, .select').forEach(function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
    $(root, '#dc-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '계산 결과를 복사했어요'); });
    $(root, '#dc-reset').addEventListener('click', function () {
      $(root, '#dc-price').value = 30000; [1, 2, 3].forEach(function (i) { $(root, '#dc-' + i + '-val').value = i === 1 ? 10 : 5; $(root, '#dc-' + i + '-unit').value = 'pct'; });
      calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    calc();
  };

  /* =========================================================
     8. UTM 캠페인 링크 생성기
     ========================================================= */
  HTML.utm = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>캠페인 정보 입력</h2><span class="hint">입력 즉시 링크 생성</span></div>' +
        '<label class="field"><span class="field-label">랜딩 URL <span class="opt">필수</span></span>' +
          '<input class="input" id="utm-url" type="text" inputmode="url" value="https://smartstore.naver.com/mystore" placeholder="https://example.com/page" style="text-align:left" spellcheck="false"></label>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">utm_source <span class="opt">필수</span></span>' +
            '<input class="input" id="utm-source" type="text" list="utm-source-list" value="instagram" placeholder="instagram" style="text-align:left" spellcheck="false">' +
            '<datalist id="utm-source-list"><option value="instagram"><option value="blog"><option value="naver"><option value="kakao"><option value="email"><option value="youtube"><option value="facebook"><option value="google"><option value="threads"></datalist></label>' +
          '<label class="field"><span class="field-label">utm_medium <span class="opt">필수</span></span>' +
            '<input class="input" id="utm-medium" type="text" list="utm-medium-list" value="social" placeholder="social" style="text-align:left" spellcheck="false">' +
            '<datalist id="utm-medium-list"><option value="social"><option value="cpc"><option value="email"><option value="referral"><option value="banner"><option value="blog"><option value="influencer"><option value="qr"></datalist></label>' +
        '</div>' +
        '<label class="field"><span class="field-label">utm_campaign <span class="opt">필수</span></span>' +
          '<input class="input" id="utm-campaign" type="text" value="2026_winter_sale" placeholder="예: 2026_winter_sale" style="text-align:left" spellcheck="false"></label>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">utm_term <span class="opt">선택 · 검색광고 키워드</span></span>' +
            '<input class="input" id="utm-term" type="text" value="" placeholder="예: 마진계산기" style="text-align:left" spellcheck="false"></label>' +
          '<label class="field"><span class="field-label">utm_content <span class="opt">선택 · 소재 구분</span></span>' +
            '<input class="input" id="utm-content" type="text" value="" placeholder="예: banner_a" style="text-align:left" spellcheck="false"></label>' +
        '</div>' +
        '<div class="note">GA4는 utm_source·utm_medium·utm_campaign을 기준으로 캠페인을 묶습니다. 같은 캠페인은 대소문자·띄어쓰기를 똑같이 맞춰야 한 줄로 집계됩니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>추적 링크</h3><span class="badge badge-muted" id="utm-badge">대기</span></div>' +
        '<div class="out-box" id="utm-out">랜딩 URL을 입력하면 추적 링크가 만들어집니다.</div>' +
        '<div id="utm-warn" class="callout warn" hidden style="margin-top:10px"></div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="utm-copy">' + TS.icon('copy') + '링크 복사</button>' +
          '<a class="btn btn-ghost btn-sm" id="utm-open" href="#" target="_blank" rel="noopener noreferrer">' + TS.icon('external') + '새 탭에서 열기</a>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="utm-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
        '<div class="note" id="utm-parts">—</div>' +
      '</section>' +
      '</div>';
  };
  INIT.utm = function (root) {
    var cur = '';
    function build() {
      var rawUrl = $(root, '#utm-url').value.trim();
      var src = $(root, '#utm-source').value.trim();
      var med = $(root, '#utm-medium').value.trim();
      var cmp = $(root, '#utm-campaign').value.trim();
      var term = $(root, '#utm-term').value.trim();
      var content = $(root, '#utm-content').value.trim();
      var outEl = $(root, '#utm-out'), badge = $(root, '#utm-badge'), warn = $(root, '#utm-warn');
      if (!rawUrl) {
        cur = '';
        outEl.textContent = '랜딩 URL을 입력하면 추적 링크가 만들어집니다.';
        outEl.classList.add('empty'); badge.textContent = 'URL 필요'; badge.className = 'badge badge-muted';
        warn.setAttribute('hidden', ''); $(root, '#utm-open').setAttribute('href', '#');
        $(root, '#utm-parts').textContent = '—';
        return;
      }
      var url;
      try {
        url = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl);
      } catch (e) {
        cur = ''; outEl.textContent = '올바른 URL 형식이 아닙니다. 예: https://example.com/page';
        outEl.classList.add('empty'); badge.textContent = 'URL 오류'; badge.className = 'badge badge-bad';
        warn.setAttribute('hidden', ''); $(root, '#utm-open').setAttribute('href', '#');
        return;
      }
      var added = [];
      var setP = function (k, v) { if (v) { url.searchParams.set(k, v); added.push(k); } else url.searchParams.delete(k); };
      setP('utm_source', src); setP('utm_medium', med); setP('utm_campaign', cmp); setP('utm_term', term); setP('utm_content', content);
      cur = url.toString();
      outEl.textContent = cur; outEl.classList.remove('empty');
      $(root, '#utm-open').setAttribute('href', cur);
      var missing = [];
      if (!src) missing.push('utm_source'); if (!med) missing.push('utm_medium'); if (!cmp) missing.push('utm_campaign');
      if (missing.length) {
        warn.removeAttribute('hidden');
        warn.innerHTML = TS.icon('alert') + '<span>GA4에서 캠페인으로 묶이려면 ' + missing.join(', ') + ' 값도 채우는 걸 권장합니다.</span>';
        badge.textContent = '일부 파라미터 누락'; badge.className = 'badge badge-warn';
      } else {
        warn.setAttribute('hidden', '');
        badge.textContent = '완성 · ' + added.length + '개 파라미터'; badge.className = 'badge badge-ok';
      }
      $(root, '#utm-parts').textContent = added.length ? ('붙은 파라미터: ' + added.map(function (k) { return k + '=' + url.searchParams.get(k); }).join(' · ')) : '붙은 파라미터가 없습니다.';
    }
    $$(root, '.input').forEach(function (el) { el.addEventListener('input', build); });
    $(root, '#utm-copy').addEventListener('click', function () {
      if (!cur) return TS.toast('먼저 랜딩 URL을 입력하세요');
      TS.copy(cur, '추적 링크를 복사했어요');
    });
    $(root, '#utm-open').addEventListener('click', function (e) { if (!cur) { e.preventDefault(); TS.toast('먼저 랜딩 URL을 입력하세요'); } });
    $(root, '#utm-reset').addEventListener('click', function () {
      $(root, '#utm-url').value = 'https://smartstore.naver.com/mystore'; $(root, '#utm-source').value = 'instagram'; $(root, '#utm-medium').value = 'social';
      $(root, '#utm-campaign').value = '2026_winter_sale'; $(root, '#utm-term').value = ''; $(root, '#utm-content').value = ''; build(); TS.toast('처음 값으로 되돌렸어요');
    });
    build();
  };

  /* =========================================================
     9. 검색결과(SERP) 제목·설명 미리보기
     ========================================================= */
  var SERP_PLATFORMS = [
    { id: 'naver-pc', name: '네이버 PC', engine: 'naver', device: 'PC', titleLimit: 40, descLimit: 95 },
    { id: 'naver-mobile', name: '네이버 모바일', engine: 'naver', device: '모바일', titleLimit: 28, descLimit: 62 },
    { id: 'google-pc', name: '구글 PC', engine: 'google', device: 'PC', titleLimit: 32, descLimit: 78 },
    { id: 'google-mobile', name: '구글 모바일', engine: 'google', device: '모바일', titleLimit: 26, descLimit: 56 }
  ];
  HTML['serp-preview'] = function () {
    return '' +
      '<div class="tool-layout wide-left">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>검색결과 문구 입력</h2><span class="hint">입력 즉시 미리보기</span></div>' +
        '<label class="field"><span class="field-label">제목 <span class="opt">title</span></span>' +
          '<input class="input" id="pp-title" type="text" value="강남 피부과 레이저 토닝 가격 | 2026년 최신 비용 총정리" placeholder="검색결과에 노출할 제목" style="text-align:left"></label>' +
        '<label class="field"><span class="field-label">설명 <span class="opt">meta description</span></span>' +
          '<textarea class="textarea" id="pp-desc" rows="3" placeholder="검색결과 제목 아래에 노출할 설명">강남 피부과 레이저 토닝의 실제 가격과 주의사항을 정리했습니다. 첫 방문 전 꼭 확인해야 할 5가지와 예약 팁을 확인하세요.</textarea></label>' +
        '<div class="field-row three">' +
          '<label class="field"><span class="field-label">사이트명</span><input class="input" id="pp-site" type="text" value="툴스냅 블로그" style="text-align:left"></label>' +
          '<label class="field"><span class="field-label">표시 URL</span><input class="input" id="pp-url" type="text" value="https://blog.naver.com/toolsnap" style="text-align:left"></label>' +
        '</div>' +
        '<div class="note">잘리는 지점은 한글 1자·영문 0.55자 기준의 글자 폭 추정값입니다. 실제 노출 길이는 기기·화면 폭·검색엔진 정책에 따라 달라질 수 있어요. 노란 물결 표시는 잘릴 수 있는 부분입니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>플랫폼별 미리보기</h3><span class="badge badge-muted" id="pp-badge">대기</span></div>' +
        '<div class="serp-grid" id="pp-grid"></div>' +
      '</section>' +
      '</div>';
  };
  INIT['serp-preview'] = function (root) {
    function renderCard(p, title, desc, site, url) {
      var t = truncByWidth(title, p.titleLimit);
      var d = truncByWidth(desc, p.descLimit);
      var cutAny = t.cut || d.cut;
      var nm = p.engine === 'naver' ? 'serp-naver' : 'serp-google';
      var fav = p.engine === 'naver' ? 'N' : 'G';
      var dispUrl = (url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
      if (dispUrl.length > 40) dispUrl = dispUrl.slice(0, 40) + '…';
      return '<div class="serp-card ' + nm + '">' +
        '<div class="sc-head"><span class="sc-title">' + p.name + '</span><span class="badge ' + (cutAny ? 'badge-warn' : 'badge-ok') + '">' + (cutAny ? '잘림' : '적정') + '</span></div>' +
        '<div class="s-site"><span class="s-fav">' + fav + '</span><div><div class="s-name">' + esc(site || '사이트명') + '</div><div class="s-url">' + esc(dispUrl || 'example.com') + '</div></div></div>' +
        '<div class="s-title">' + (t.cut ? '<span>' + esc(t.shown) + '</span>' : esc(t.shown || '제목을 입력하세요')) + '</div>' +
        '<div class="s-desc">' + esc(d.shown || '설명을 입력하면 여기에 표시됩니다.') + '</div>' +
        '<div class="serp-meta"><span>제목 ' + t.totalChars + '자 → ' + t.shownChars + '자' + (t.cut ? ' (' + (t.totalChars - t.shownChars) + '자 잘림)' : '') + '</span>' +
        '<span>·</span><span>설명 ' + d.totalChars + '자 → ' + d.shownChars + '자' + (d.cut ? ' (' + (d.totalChars - d.shownChars) + '자 잘림)' : '') + '</span></div>' +
        '</div>';
    }
    function calc() {
      var title = $(root, '#pp-title').value.trim();
      var desc = $(root, '#pp-desc').value.trim();
      var site = $(root, '#pp-site').value.trim();
      var url = $(root, '#pp-url').value.trim();
      var cutCount = 0;
      $(root, '#pp-grid').innerHTML = SERP_PLATFORMS.map(function (p) {
        var t = truncByWidth(title, p.titleLimit), d = truncByWidth(desc, p.descLimit);
        if (t.cut || d.cut) cutCount++;
        return renderCard(p, title, desc, site, url);
      }).join('');
      var badge = $(root, '#pp-badge');
      if (!title && !desc) { badge.textContent = '문구를 입력하세요'; badge.className = 'badge badge-muted'; }
      else if (cutCount === 0) { badge.textContent = '4개 플랫폼 모두 적정'; badge.className = 'badge badge-ok'; }
      else { badge.textContent = cutCount + '개 플랫폼에서 잘림'; badge.className = 'badge badge-warn'; }
    }
    $$(root, '#pp-title, #pp-desc, #pp-site, #pp-url').forEach(function (el) { el.addEventListener('input', calc); });
    calc();
  };

  /* =========================================================
     10. 부가세(VAT) 계산기
     ========================================================= */
  HTML.vat = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>부가세 계산 조건</h2><span class="hint">입력 즉시 계산</span></div>' +
        '<div class="field"><span class="field-label">과세유형</span>' +
          '<div class="seg" id="vat-tax" role="group" aria-label="과세유형">' +
            '<button type="button" class="seg-btn" data-tax="general" aria-pressed="true">일반과세자</button>' +
            '<button type="button" class="seg-btn" data-tax="simple" aria-pressed="false">간이과세자</button>' +
          '</div></div>' +
        '<div class="field" id="vat-dir-wrap"><span class="field-label">계산 방향</span>' +
          '<div class="seg" id="vat-dir" role="group" aria-label="계산 방향">' +
            '<button type="button" class="seg-btn" data-dir="supply" aria-pressed="true">공급가액 → 합계</button>' +
            '<button type="button" class="seg-btn" data-dir="total" aria-pressed="false">합계 → 공급가액·부가세</button>' +
          '</div></div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label" id="vat-amount-label">공급가액 <span class="opt">부가세 별도</span></span>' +
            '<span class="input-wrap"><input class="input" id="vat-amount" type="number" inputmode="numeric" min="0" step="1000" value="1000000"><span class="suffix">원</span></span></label>' +
          '<label class="field" id="vat-va-wrap" hidden><span class="field-label">업종 부가가치율</span><select class="select" id="vat-va">' +
            '<option value="15" selected>소매업·음식점업 15%</option><option value="20">제조업·농림어업 20%</option><option value="25">숙박업 25%</option>' +
            '<option value="30">건설·운수·정보통신·기타 서비스 30%</option><option value="40">부동산임대업 등 40%</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="note" id="vat-desc"></div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>계산 결과</h3><span class="badge badge-info" id="vat-badge">일반과세</span></div>' +
        '<div class="result-big"><span class="r-label" id="vat-big-label">합계금액 (부가세 포함)</span><span class="r-value pos" id="vat-big">—</span><span class="r-sub" id="vat-sub">—</span></div>' +
        '<div class="stat-grid three">' +
          '<div class="stat"><div class="s-label" id="vat-s1-label">공급가액</div><div class="s-value" id="vat-s1">—</div></div>' +
          '<div class="stat accent"><div class="s-label" id="vat-s2-label">부가세 (10%)</div><div class="s-value" id="vat-s2">—</div></div>' +
          '<div class="stat"><div class="s-label" id="vat-s3-label">합계금액</div><div class="s-value" id="vat-s3">—</div></div>' +
        '</div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="vat-copy">' + TS.icon('copy') + '결과 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="vat-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
        '<div class="note" id="vat-note"></div>' +
      '</section>' +
      '</div>';
  };
  INIT.vat = function (root) {
    var tax = 'general', dir = 'supply', lastText = '';
    function syncUI() {
      $$(root, '#vat-tax .seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tax') === tax ? 'true' : 'false'); });
      $$(root, '#vat-dir .seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-dir') === dir ? 'true' : 'false'); });
      if (tax === 'simple') {
        $(root, '#vat-dir-wrap').setAttribute('hidden', '');
        $(root, '#vat-va-wrap').removeAttribute('hidden');
        $(root, '#vat-amount-label').innerHTML = '공급대가 <span class="opt">부가세 포함 매출</span>';
        $(root, '#vat-desc').textContent = '간이과세자는 납부세액 = 공급대가(부가세 포함 매출) × 업종별 부가가치율 × 10%로 계산합니다. 매입세금계산서 공제 등 공제세액은 반영하지 않은 참고값이에요.';
      } else {
        $(root, '#vat-dir-wrap').removeAttribute('hidden');
        $(root, '#vat-va-wrap').setAttribute('hidden', '');
        $(root, '#vat-amount-label').innerHTML = dir === 'supply' ? '공급가액 <span class="opt">부가세 별도</span>' : '합계금액 <span class="opt">부가세 포함</span>';
        $(root, '#vat-desc').textContent = '일반과세자는 부가세율 10%를 적용합니다. 공급가액 × 10% = 부가세, 합계금액 ÷ 1.1 = 공급가액.';
      }
    }
    function calc() {
      var amount = Math.max(0, numOf(root, '#vat-amount'));
      var badge = $(root, '#vat-badge');
      if (tax === 'simple') {
        var va = clamp(numOf(root, '#vat-va'), 0, 100);
        var total = Math.round(amount); // 공급대가
        var vat = Math.round(total * (va / 100) * 0.1);
        var supply = Math.round(total / 1.1);
        $(root, '#vat-big-label').textContent = '예상 납부세액 (공제 전)';
        $(root, '#vat-big').textContent = won(vat);
        $(root, '#vat-sub').textContent = '공급대가 ' + won(total) + ' × 부가가치율 ' + va + '% × 10%';
        $(root, '#vat-s1-label').textContent = '공급대가 (매출)';
        $(root, '#vat-s1').textContent = won(total);
        $(root, '#vat-s2-label').textContent = '예상 납부세액';
        $(root, '#vat-s2').textContent = won(vat);
        $(root, '#vat-s3-label').textContent = '공급가액 환산(÷1.1)';
        $(root, '#vat-s3').textContent = won(supply);
        badge.textContent = '간이과세 · 실효 ' + (va / 10).toFixed(1) + '%';
        badge.className = 'badge badge-warn';
        $(root, '#vat-note').textContent = '간이과세 납부세액은 공급대가 × 업종별 부가가치율 × 10%에서 매입 공제세액과 카드·현금영수증 발행 공제를 뺀 금액이 됩니다. 연매출 4,800만 원 미만이면 납부의무가 면제될 수 있어요. 실제 신고는 홈택스·세무 대리인 확인이 필요합니다.';
        lastText = '[툴스냅 · 부가세 계산(간이과세)]\n공급대가: ' + won(total) + '\n업종 부가가치율: ' + va + '%\n예상 납부세액(공제 전): ' + won(vat) + '\n공급가액 환산(÷1.1): ' + won(supply);
      } else {
        var s, v, t;
        if (dir === 'supply') { s = Math.round(amount); v = Math.round(s * 0.1); t = s + v; }
        else { t = Math.round(amount); s = Math.round(t / 1.1); v = t - s; }
        $(root, '#vat-big-label').textContent = dir === 'supply' ? '합계금액 (부가세 포함)' : '공급가액 (부가세 별도)';
        $(root, '#vat-big').textContent = dir === 'supply' ? won(t) : won(s);
        $(root, '#vat-sub').textContent = dir === 'supply' ? ('공급가액 ' + won(s) + ' + 부가세 ' + won(v)) : ('합계금액 ' + won(t) + ' − 부가세 ' + won(v));
        $(root, '#vat-s1-label').textContent = '공급가액';
        $(root, '#vat-s1').textContent = won(s);
        $(root, '#vat-s2-label').textContent = '부가세 (10%)';
        $(root, '#vat-s2').textContent = won(v);
        $(root, '#vat-s3-label').textContent = '합계금액';
        $(root, '#vat-s3').textContent = won(t);
        badge.textContent = '일반과세 · 10%';
        badge.className = 'badge badge-info';
        $(root, '#vat-note').textContent = '공급가액 → 합계: 공급가액 × 1.1. 합계 → 공급가액: 합계 ÷ 1.1 (원 단위 반올림). 세금계산서·현금영수증 금액 확인용 참고 계산입니다.';
        lastText = '[툴스냅 · 부가세 계산(일반과세)]\n공급가액: ' + won(s) + '\n부가세(10%): ' + won(v) + '\n합계금액: ' + won(t);
      }
    }
    $$(root, '#vat-tax .seg-btn').forEach(function (b) { b.addEventListener('click', function () { tax = b.getAttribute('data-tax'); syncUI(); calc(); }); });
    $$(root, '#vat-dir .seg-btn').forEach(function (b) { b.addEventListener('click', function () { dir = b.getAttribute('data-dir'); syncUI(); calc(); }); });
    $(root, '#vat-amount').addEventListener('input', calc);
    $(root, '#vat-va').addEventListener('change', calc);
    $(root, '#vat-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '계산 결과를 복사했어요'); });
    $(root, '#vat-reset').addEventListener('click', function () {
      tax = 'general'; dir = 'supply'; $(root, '#vat-amount').value = 1000000; $(root, '#vat-va').value = '15'; syncUI(); calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    syncUI(); calc();
  };

  /* =========================================================
     11. 해시태그·줄바꿈 정리기
     ========================================================= */
  function parseHashtags(text, opts) {
    opts = opts || {};
    var mode = opts.space || 'none';
    var seen = {}, out = [], dropped = 0;
    String(text || '').split(/[\n,]+/).forEach(function (raw) {
      var t = raw.trim().replace(/^#+/, '').trim();
      if (!t) return;
      t = t.replace(/\s+/g, ' ');
      if (mode === 'none') t = t.replace(/\s+/g, '');
      else if (mode === 'underscore') t = t.replace(/\s+/g, '_');
      t = t.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9_ ]/g, '').trim();
      if (!t) { dropped++; return; }
      var k = t.toLowerCase();
      if (opts.dedupe !== false && seen[k]) return;
      seen[k] = 1; out.push('#' + t);
    });
    return { tags: out, dropped: dropped };
  }
  HTML.hashtag = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>해시태그 입력</h2><span class="hint">쉼표 또는 줄바꿈으로 구분</span></div>' +
        '<label class="field"><span class="field-label">태그 목록 <span class="opt">#이 이미 있어도 OK</span></span>' +
          '<textarea class="textarea" id="ht-text" rows="7" placeholder="예: 강남 피부과, 레이저, #피부관리, 예약 추천">강남 피부과, 레이저, #피부관리, 레이저, 예약 추천</textarea></label>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">공백 처리</span><select class="select" id="ht-space">' +
            '<option value="none" selected>공백 제거 (붙이기)</option><option value="underscore">밑줄(_)로 연결</option><option value="keep">공백 유지 (블로그용)</option>' +
          '</select></label>' +
          '<div class="field"><span class="field-label">옵션</span><label class="check" style="height:44px"><input type="checkbox" id="ht-dedupe" checked> 중복 태그 제거</label></div>' +
        '</div>' +
        '<div class="note">인스타그램은 게시물당 해시태그 30개까지 지원합니다. 스레드는 주제 태그 1개, 블로그는 본문 하단에 5~10개 정도가 보통입니다. 한글·영문·숫자·밑줄 이외의 기호는 자동으로 제거됩니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>정리 결과</h3><span class="badge badge-muted" id="ht-badge">대기</span></div>' +
        '<div id="ht-warn" class="callout warn" hidden style="margin-bottom:10px"></div>' +
        '<div class="chips" id="ht-tags"></div>' +
        '<div class="out-box" id="ht-inline" style="margin-top:12px">#해시태그</div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="ht-copy-inline">' + TS.icon('copy') + '공백으로 구분해 복사</button>' +
          '<button type="button" class="btn btn-soft btn-sm" id="ht-copy-lines">' + TS.icon('copy') + '줄바꿈으로 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="ht-clear">비우기</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT.hashtag = function (root) {
    var state = { tags: [] };
    function calc() {
      var r = parseHashtags($(root, '#ht-text').value, { space: $(root, '#ht-space').value, dedupe: $(root, '#ht-dedupe').checked });
      state.tags = r.tags;
      var badge = $(root, '#ht-badge'), warn = $(root, '#ht-warn');
      $(root, '#ht-tags').innerHTML = r.tags.length ? r.tags.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') : '<span class="field-hint">태그를 입력하면 여기에 표시됩니다.</span>';
      $(root, '#ht-inline').textContent = r.tags.join(' ') || '정리된 해시태그가 여기에 표시됩니다.';
      if (!r.tags.length) { badge.textContent = '대기'; badge.className = 'badge badge-muted'; }
      else if (r.tags.length > 30) { badge.textContent = r.tags.length + '개 · 인스타 30개 초과'; badge.className = 'badge badge-bad'; }
      else { badge.textContent = r.tags.length + '개 태그'; badge.className = 'badge badge-ok'; }
      if (r.tags.length > 30) {
        warn.removeAttribute('hidden');
        warn.innerHTML = TS.icon('alert') + '<span>인스타그램은 해시태그 30개 제한이 있어요. ' + (r.tags.length - 30) + '개를 줄여야 합니다.</span>';
      } else warn.setAttribute('hidden', '');
    }
    $(root, '#ht-text').addEventListener('input', calc);
    $(root, '#ht-space').addEventListener('change', calc);
    $(root, '#ht-dedupe').addEventListener('change', calc);
    $(root, '#ht-copy-inline').addEventListener('click', function () { if (!state.tags.length) return TS.toast('복사할 태그가 없어요'); TS.copy(state.tags.join(' '), state.tags.length + '개 태그를 복사했어요'); });
    $(root, '#ht-copy-lines').addEventListener('click', function () { if (!state.tags.length) return TS.toast('복사할 태그가 없어요'); TS.copy(state.tags.join('\n'), state.tags.length + '개 태그를 줄바꿈으로 복사했어요'); });
    $(root, '#ht-clear').addEventListener('click', function () { $(root, '#ht-text').value = ''; calc(); $(root, '#ht-text').focus(); });
    calc();
  };

  /* =========================================================
     12. 이미지 리사이즈 & WebP/JPG 경량화
     ========================================================= */
  HTML['image-resize'] = function () {
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>이미지 선택</h2><span class="hint">서버 업로드 없음 · 브라우저 로컬 처리</span></div>' +
        '<label class="dropzone" id="ir-drop" for="ir-file">' +
          '<span class="dz-icon">' + TS.icon('upload') + '</span>' +
          '<strong>이미지를 끌어다 놓거나 클릭해서 선택</strong>' +
          '<span>PNG · JPG · WebP · GIF(첫 프레임) · 20MB 이하</span>' +
        '</label>' +
        '<input type="file" id="ir-file" accept="image/*" class="sr-only" aria-label="이미지 파일 선택">' +
        '<hr class="divider">' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">비율</span><select class="select" id="ir-ratio">' +
            '<option value="orig" selected>원본 비율</option><option value="1">1:1 정사각</option><option value="16:9">16:9 가로</option>' +
          '</select></label>' +
          '<label class="field"><span class="field-label">가로폭 <span class="opt">16~4096px</span></span>' +
            '<span class="input-wrap"><input class="input" id="ir-width" type="number" inputmode="numeric" min="16" max="4096" step="10" value="800"><span class="suffix">px</span></span></label>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">형식</span><select class="select" id="ir-format">' +
            '<option value="image/webp" selected>WebP (가볍게)</option><option value="image/jpeg">JPG</option>' +
          '</select></label>' +
          '<label class="field"><span class="field-label">품질 <span class="opt" id="ir-quality-val">80%</span></span>' +
            '<input type="range" id="ir-quality" min="10" max="100" step="5" value="80" aria-label="품질"></label>' +
        '</div>' +
        '<div class="check-row"><label class="check"><input type="checkbox" id="ir-crop" checked> 비율에 맞춰 가운데 크롭</label>' +
          '<button type="button" class="link-btn" id="ir-orig-width">원본 폭 사용</button></div>' +
        '<div class="note">변환한 이미지는 서버로 전송되지 않고 이 브라우저 안에서만 처리됩니다. JPG는 투명 배경이 흰색으로 채워집니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>변환 결과</h3><span class="badge badge-muted" id="ir-badge">이미지 대기</span></div>' +
        '<div class="img-preview-grid">' +
          '<div class="img-preview"><div class="ip-label"><span>원본</span><span id="ir-orig-dim">—</span></div><div class="ip-thumb"><img id="ir-orig-img" alt="원본 미리보기" hidden></div><div class="ip-meta" id="ir-orig-meta">이미지를 선택하세요</div></div>' +
          '<div class="img-preview"><div class="ip-label"><span>변환 후</span><span id="ir-out-dim">—</span></div><div class="ip-thumb"><img id="ir-out-img" alt="변환 미리보기" hidden></div><div class="ip-meta" id="ir-out-meta">—</div></div>' +
        '</div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="ir-download" disabled>' + TS.icon('download') + '다운로드</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="ir-reset">' + TS.icon('refresh') + '초기화</button>' +
        '</div>' +
      '</section>' +
      '</div>';
  };
  INIT['image-resize'] = function (root) {
    var st = { src: null, w: 0, h: 0, name: '', size: 0, outBlob: null, outUrl: '', origUrl: '', token: 0, dim: { w: 0, h: 0, mime: '', ext: 'webp' } };
    var drop = $(root, '#ir-drop'), fileInput = $(root, '#ir-file'), qRange = $(root, '#ir-quality');
    function setRangeFill() {
      var p = ((qRange.value - qRange.min) / (qRange.max - qRange.min)) * 100;
      qRange.style.setProperty('--fill', p + '%');
      $(root, '#ir-quality-val').textContent = qRange.value + '%';
    }
    function revoke(url) { if (url) { try { URL.revokeObjectURL(url); } catch (e) { } } }
    function loadImgEl(file) {
      return new Promise(function (resolve, reject) {
        var img = new Image(), u = URL.createObjectURL(file);
        img.onload = function () { URL.revokeObjectURL(u); resolve(img); };
        img.onerror = function () { URL.revokeObjectURL(u); reject(new Error('load failed')); };
        img.src = u;
      });
    }
    async function handleFile(file) {
      if (!file) return;
      if (!/^image\//.test(file.type)) return TS.toast('이미지 파일만 선택할 수 있어요');
      if (file.size > 20 * 1024 * 1024) return TS.toast('20MB 이하 이미지만 지원합니다');
      try {
        var src;
        if (typeof createImageBitmap === 'function') {
          try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e1) { src = await loadImgEl(file); }
        } else src = await loadImgEl(file);
        var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
        if (!w || !h) throw new Error('no size');
        st.src = src; st.w = w; st.h = h; st.name = file.name || 'image'; st.size = file.size;
        revoke(st.origUrl); st.origUrl = URL.createObjectURL(file);
        var oi = $(root, '#ir-orig-img'); oi.src = st.origUrl; oi.removeAttribute('hidden');
        $(root, '#ir-orig-dim').textContent = w + ' × ' + h + ' px';
        $(root, '#ir-orig-meta').textContent = (file.name || 'image') + ' · ' + bytes(file.size);
        var wInput = $(root, '#ir-width');
        wInput.value = Math.min(w, 4096);
        render();
      } catch (e) {
        TS.toast('이미지를 불러오지 못했어요. 다른 파일로 시도해 주세요.');
      }
    }
    function render() {
      if (!st.src) return;
      var wInput = $(root, '#ir-width');
      var tw = clamp(parseInt(wInput.value, 10) || st.w, 16, 4096);
      if (String(wInput.value) !== String(tw)) wInput.value = tw;
      var ratioSel = $(root, '#ir-ratio').value;
      var th;
      if (ratioSel === 'orig') th = Math.max(1, Math.round(tw * (st.h / st.w)));
      else if (ratioSel === '1') th = tw;
      else th = Math.max(1, Math.round(tw * 9 / 16));
      var mime = $(root, '#ir-format').value;
      var q = clamp(parseInt(qRange.value, 10) || 80, 10, 100);
      var canvas = document.createElement('canvas');
      canvas.width = tw; canvas.height = th;
      var ctx = canvas.getContext('2d');
      if (mime === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, tw, th); }
      ctx.imageSmoothingQuality = 'high';
      var crop = $(root, '#ir-crop').checked && ratioSel !== 'orig';
      if (crop) {
        var targetAspect = tw / th, srcAspect = st.w / st.h, sx = 0, sy = 0, sw = st.w, sh = st.h;
        if (srcAspect > targetAspect) { sw = st.h * targetAspect; sx = (st.w - sw) / 2; }
        else { sh = st.w / targetAspect; sy = (st.h - sh) / 2; }
        ctx.drawImage(st.src, sx, sy, sw, sh, 0, 0, tw, th);
      } else {
        ctx.drawImage(st.src, 0, 0, tw, th);
      }
      var myToken = ++st.token;
      canvas.toBlob(function (blob) {
        if (myToken !== st.token) return;
        if (!blob) { TS.toast('이 형식으로 변환하지 못했어요'); return; }
        var ext = mime === 'image/webp' ? 'webp' : 'jpg';
        revoke(st.outUrl);
        st.outBlob = blob; st.outUrl = URL.createObjectURL(blob);
        st.dim = { w: tw, h: th, mime: mime, ext: ext };
        var oi = $(root, '#ir-out-img'); oi.src = st.outUrl; oi.removeAttribute('hidden');
        $(root, '#ir-out-dim').textContent = tw + ' × ' + th + ' px';
        $(root, '#ir-out-meta').textContent = ext.toUpperCase() + ' · ' + bytes(blob.size) + ' · 원본 대비 ' + (st.size > 0 ? Math.round((blob.size / st.size) * 100) : 0) + '%';
        var badge = $(root, '#ir-badge');
        badge.textContent = '변환 완료 · ' + tw + '×' + th;
        badge.className = 'badge badge-ok';
        $(root, '#ir-download').removeAttribute('disabled');
      }, mime, q / 100);
    }
    fileInput.addEventListener('change', function () { if (fileInput.files && fileInput.files[0]) handleFile(fileInput.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); });
    });
    ['dragleave', 'dragend'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('is-over');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
    $(root, '#ir-ratio').addEventListener('change', render);
    $(root, '#ir-format').addEventListener('change', render);
    $(root, '#ir-crop').addEventListener('change', render);
    $(root, '#ir-width').addEventListener('input', render);
    qRange.addEventListener('input', function () { setRangeFill(); render(); });
    $(root, '#ir-orig-width').addEventListener('click', function () { if (!st.src) return TS.toast('먼저 이미지를 선택하세요'); $(root, '#ir-width').value = Math.min(st.w, 4096); render(); });
    $(root, '#ir-download').addEventListener('click', function () {
      if (!st.outBlob || !st.outUrl) return TS.toast('먼저 이미지를 선택하세요');
      var base = String(st.name).replace(/\.[^.]+$/, '').replace(/[^\w가-힣\-]+/g, '_').slice(0, 40) || 'image';
      var a = document.createElement('a');
      a.href = st.outUrl; a.download = base + '_' + st.dim.w + 'x' + st.dim.h + '.' + st.dim.ext;
      document.body.appendChild(a); a.click(); a.remove();
      TS.toast('다운로드를 시작했어요');
    });
    $(root, '#ir-reset').addEventListener('click', function () {
      st.token++; st.src = null; st.w = 0; st.h = 0; st.name = ''; st.size = 0; st.outBlob = null;
      revoke(st.outUrl); st.outUrl = ''; revoke(st.origUrl); st.origUrl = '';
      fileInput.value = '';
      $(root, '#ir-orig-img').setAttribute('hidden', ''); $(root, '#ir-out-img').setAttribute('hidden', '');
      $(root, '#ir-orig-dim').textContent = '—'; $(root, '#ir-out-dim').textContent = '—';
      $(root, '#ir-orig-meta').textContent = '이미지를 선택하세요'; $(root, '#ir-out-meta').textContent = '—';
      var badge = $(root, '#ir-badge'); badge.textContent = '이미지 대기'; badge.className = 'badge badge-muted';
      $(root, '#ir-download').setAttribute('disabled', '');
      $(root, '#ir-width').value = 800; $(root, '#ir-ratio').value = 'orig'; $(root, '#ir-format').value = 'image/webp'; qRange.value = 80; setRangeFill();
      TS.toast('초기화했어요');
    });
    setRangeFill();
  };
})();
