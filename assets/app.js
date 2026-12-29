/* 툴스냅 — 앱 셸: 라우터, 홈, 도구 목록, 검색, 테마 */
(function () {
  var TS = window.TS;
  var app = document.getElementById('app');

  /* ---------- 공용 도우미 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function numeric(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
  function won(n) { var v = Math.round(n); return (v < 0 ? '-' : '') + Math.abs(v).toLocaleString('ko-KR') + '원'; }
  function nfmt(n, d) { if (!isFinite(n)) return '—'; var v = Math.round(n * Math.pow(10, d || 0)) / Math.pow(10, d || 0); return v.toLocaleString('ko-KR', { maximumFractionDigits: d == null ? 0 : d }); }
  function pct(n, d) { return (isFinite(n) ? n.toFixed(d == null ? 1 : d) : '—') + '%'; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  TS.esc = esc; TS.num = numeric; TS.fmtWon = won; TS.fmtNum = nfmt;

  TS.store = {
    get: function (k) { try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    remove: function (k) { try { sessionStorage.removeItem(k); } catch (e) { } }
  };

  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  TS.toast = function (msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  };
  TS.copy = function (text, okMsg) {
    var done = function () { TS.toast(okMsg || '복사했어요'); };
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand('copy'); ta.remove();
        if (ok) done(); else TS.toast('복사에 실패했어요. 직접 선택해 복사해 주세요.');
      } catch (e) { TS.toast('복사에 실패했어요. 직접 선택해 복사해 주세요.'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(text)).then(done).catch(fallback);
    } else fallback();
  };
  TS.downloadBlob = function (filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } }, 2000);
  };
  TS.downloadText = function (filename, content, mime) {
    TS.downloadBlob(filename, new Blob([content], { type: mime || 'text/plain;charset=utf-8' }));
  };

  /* ---------- 테마 ---------- */
  var THEME_KEY = 'ts:theme';
  function applyTheme(theme) {
    var dark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0B1220' : '#FFFFFF');
  }
  (function initTheme() {
    var saved = 'light';
    try { saved = localStorage.getItem(THEME_KEY) || 'light'; } catch (e) { }
    applyTheme(saved === 'dark' ? 'dark' : 'light');
    var btn = document.getElementById('themeToggle');
    if (btn) btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { }
    });
  })();

  /* ---------- 메타/카테고리 도우미 ---------- */
  function catName(id) { return TS.catById(id).name; }
  function catLabel(t) { return t.cats.map(function (c) { return c === 'seller' ? '셀러' : c === 'blog' ? '블로그·SEO' : c === 'ads' ? '광고' : '이미지·유틸'; }).join(' · '); }
  function setMeta(title, desc) {
    document.title = title;
    if (desc) {
      var m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute('content', desc);
      var ogt = document.querySelector('meta[property="og:title"]'); if (ogt) ogt.setAttribute('content', title);
      var ogd = document.querySelector('meta[property="og:description"]'); if (ogd) ogd.setAttribute('content', desc);
    }
  }

  /* ---------- 도구 검색 ---------- */
  function searchTools(q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return TS.TOOLS.slice();
    var terms = q.split(/\s+/).filter(Boolean);
    var scored = [];
    TS.TOOLS.forEach(function (t) {
      var nameL = t.name.toLowerCase(), shortL = t.short.toLowerCase();
      var hay = [nameL, shortL, t.desc.toLowerCase(), t.keywords.join(' ').toLowerCase(), t.cats.map(catName).join(' ').toLowerCase()].join(' ');
      var score = 0, all = true;
      terms.forEach(function (term) {
        if (hay.indexOf(term) === -1) { all = false; return; }
        score += 1;
        if (nameL.indexOf(term) !== -1) score += 6;
        if (shortL.indexOf(term) !== -1) score += 5;
        if (t.keywords.some(function (k) { return k.toLowerCase() === term; })) score += 5;
        else if (t.keywords.some(function (k) { return k.toLowerCase().indexOf(term) !== -1; })) score += 2;
      });
      if (all && score > 0) scored.push({ t: t, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.t.name.localeCompare(b.t.name, 'ko'); });
    return scored.map(function (x) { return x.t; });
  }
  function qrItemHTML(t, hi) {
    return '<li class="qr-item' + (hi ? ' is-hi' : '') + '" role="option"><a href="#/tool/' + t.id + '" data-tool-link="' + t.id + '">' +
      '<span class="tile ' + t.color + '">' + TS.icon(t.icon) + '</span>' +
      '<span class="qr-main"><span class="qr-name">' + esc(t.name) + '</span>' +
      '<span class="qr-desc">' + esc(t.desc) + '</span></span>' +
      '<span class="badge badge-muted">' + catLabel(t) + '</span></a></li>';
  }

  /* ---------- 검색 모달 ---------- */
  var modal = document.getElementById('searchModal');
  var modalInput = document.getElementById('searchModalInput');
  var modalResults = document.getElementById('searchModalResults');
  var modalHi = 0;
  function modalList(q) { return searchTools(q).slice(0, 12); }
  function renderModal(q) {
    var list = modalList(q);
    modalHi = 0;
    if (!list.length) {
      modalResults.innerHTML = '<div class="modal-empty">일치하는 도구가 없어요.<br>예: 마진, 글자수, UTM, 부가세, 이미지</div>';
      return;
    }
    modalResults.innerHTML = '<ul class="qr-list">' + list.map(function (t, i) { return qrItemHTML(t, i === modalHi); }).join('') + '</ul>';
  }
  function moveModalHi(delta) {
    var items = $$('.qr-item', modalResults);
    if (!items.length) return;
    modalHi = (modalHi + delta + items.length) % items.length;
    items.forEach(function (li, i) { li.classList.toggle('is-hi', i === modalHi); if (i === modalHi) li.scrollIntoView({ block: 'nearest' }); });
  }
  function openSearch() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    modalInput.value = '';
    renderModal('');
    setTimeout(function () { modalInput.focus(); }, 20);
  }
  function closeSearch() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }
  if (modal) {
    $('#openSearch').addEventListener('click', openSearch);
    $('#searchModalClose').addEventListener('click', closeSearch);
    modal.querySelector('[data-close]').addEventListener('click', closeSearch);
    modalResults.addEventListener('click', function (e) {
      if (e.target.closest('[data-tool-link]')) closeSearch();
    });
    modalInput.addEventListener('input', function () { renderModal(modalInput.value); });
    modalInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveModalHi(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveModalHi(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var list = modalList(modalInput.value);
        if (list.length) { closeSearch(); location.hash = '#/tool/' + list[clamp(modalHi, 0, list.length - 1)].id; }
      } else if (e.key === 'Escape') { closeSearch(); }
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (e.key === '/' && !typing && modal.hasAttribute('hidden')) { e.preventDefault(); openSearch(); }
      if (e.key === 'Escape' && !modal.hasAttribute('hidden')) closeSearch();
    });
  }

  /* ---------- 카드/탭 HTML ---------- */
  function toolCardHTML(t) {
    return '<a class="tool-card" href="#/tool/' + t.id + '" data-cats="' + t.cats.join(' ') + '" data-tool-card="' + t.id + '">' +
      '<div class="tool-card-head"><span class="tile ' + t.color + '">' + TS.icon(t.icon) + '</span><span class="badge badge-muted">' + esc(catLabel(t)) + '</span></div>' +
      '<div class="tool-card-name">' + esc(t.name) + '</div>' +
      '<div class="tool-card-desc">' + esc(t.desc) + '</div>' +
      '<div class="tool-card-foot"><span>' + esc(t.short) + '</span><span class="go">열기 ' + TS.icon('arrowRight') + '</span></div>' +
      '</a>';
  }
  function homeCatTabsHTML(active) {
    return TS.CATEGORIES.map(function (c) {
      var n = TS.toolsInCat(c.id).length;
      return '<button type="button" class="cat-tab" role="tab" data-cat="' + c.id + '" aria-selected="' + (c.id === active ? 'true' : 'false') + '">' + esc(c.name) + ' <span class="cnt">' + n + '</span></button>';
    }).join('');
  }
  function linkCatTabsHTML(active) {
    return TS.CATEGORIES.map(function (c) {
      var n = TS.toolsInCat(c.id).length;
      var href = c.id === 'all' ? '#/tools' : '#/tools/' + c.id;
      return '<a class="cat-tab" href="' + href + '" aria-selected="' + (c.id === active ? 'true' : 'false') + '">' + esc(c.name) + ' <span class="cnt">' + n + '</span></a>';
    }).join('');
  }
  function shortTileHTML(s) {
    if (s.all) return '<a class="shortcut" href="#/tools"><span class="tile slate">' + TS.icon('grid') + '</span><span>' + esc(s.label) + '</span></a>';
    var t = TS.toolById(s.tool);
    if (!t) return '';
    return '<a class="shortcut" href="#/tool/' + t.id + '" data-shortcut="' + t.id + '"><span class="tile ' + t.color + '">' + TS.icon(t.icon) + '</span><span>' + esc(s.label) + '</span></a>';
  }

  /* ---------- 홈 ---------- */
  function renderHome() {
    setMeta('툴스냅 (ToolSnap) — 셀러·블로거·마케터를 위한 무료 실무 도구 12종',
      '스마트스토어·쿠팡 마진 계산, 광고비 ROAS, 키워드 조합, 블로그 글자수, 상품명 진단, 판매가 역산, 할인 계산, UTM, 검색결과 미리보기, 부가세, 해시태그, 이미지 리사이즈까지. 설치·로그인 없이 브라우저에서 바로 쓰는 무료 실무 도구 12종.');

    var html = '' +
      '<section class="hero" aria-label="툴스냅 소개와 빠른 검색">' +
        '<span class="hero-badge"><span class="pulse"></span>무료 실무 도구 12종 · 설치·로그인 없음 · 브라우저 로컬 처리</span>' +
        '<div class="hero-title">' +
          '<div class="hero-logo">' +
            '<svg viewBox="0 0 32 32" width="54" height="54" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#2563EB"/><path d="M8.5 9h15v4.2h-5.2V24h-4.6V13.2H8.5z" fill="#fff"/><circle cx="24" cy="8" r="2.6" fill="#BFDBFE"/></svg>' +
            '<h1>툴스냅</h1>' +
          '</div>' +
          '<p class="hero-sub">셀러·블로거·마케터가 매일 쓰는 계산기를 <strong>한 곳에</strong>. 검색하고, 바로 계산하고, 복사하세요.</p>' +
        '</div>' +

        '<div class="search-card" id="heroSearchCard">' +
          '<div class="mode-tabs" role="tablist" aria-label="빠른 도구 모드">' +
            '<button type="button" class="mode-tab" role="tab" data-mode="find" aria-selected="true">' + TS.icon('search') + '도구 찾기</button>' +
            '<button type="button" class="mode-tab" role="tab" data-mode="keyword" aria-selected="false">' + TS.icon('layers') + '빠른 키워드 조합</button>' +
            '<button type="button" class="mode-tab" role="tab" data-mode="margin" aria-selected="false">' + TS.icon('percent') + '빠른 마진 계산</button>' +
          '</div>' +
          '<form class="search-row" id="heroForm" autocomplete="off" novalidate>' +
            '<div class="search-input-wrap">' + TS.icon('search', 'ic') +
              '<input class="search-input" id="heroInput" type="text" placeholder="도구 검색 (예: 마진, UTM, 글자수)" aria-label="도구 검색어 또는 빠른 계산 입력" spellcheck="false">' +
            '</div>' +
            '<button type="submit" class="btn btn-primary search-run" id="heroRun">실행 ' + TS.icon('arrowRight') + '</button>' +
          '</form>' +
          '<div class="search-hint" id="heroHint"></div>' +
          '<div class="quick-results" id="heroResults" aria-live="polite"></div>' +
        '</div>' +

        '<div class="shortcuts" aria-label="자주 쓰는 도구">' + TS.SHORTCUTS.map(shortTileHTML).join('') + '</div>' +
      '</section>' +

      '<section class="section soft" id="home-adcalc" aria-labelledby="homeAdTitle">' +
        '<div class="section-head">' +
          '<div><div class="section-eyebrow">Live Calculator</div>' +
            '<h2 class="section-title" id="homeAdTitle">실시간 광고비·손익분기점 계산기</h2>' +
            '<p class="section-desc">하루 예산·클릭당 비용·주문당 이익을 조절하면 1일·7일·30일 예상 클릭과 지출, 필요한 전환 수와 전환율이 바로 바뀝니다.</p></div>' +
          '<a class="btn btn-ghost btn-sm" href="#/tool/ad-roi">' + TS.icon('trending') + '광고비·ROAS 계산기</a>' +
        '</div>' +
        '<div class="mini-calc">' +
          '<div class="mini-grid">' +
            '<div class="mini-inputs">' +
              sliderFieldHTML('mc-budget', '하루 예산', 10000, 2000000, 10000, 300000, '원') +
              sliderFieldHTML('mc-cpc', '클릭당 비용 (CPC)', 50, 10000, 50, 500, '원') +
              sliderFieldHTML('mc-profit', '주문당 이익', 1000, 100000, 1000, 15000, '원') +
              '<div class="mini-calc-note">필요 전환 수 = 지출 ÷ 주문당 이익. 전환율이 이보다 높으면 흑자 구간입니다.</div>' +
            '</div>' +
            '<div class="mini-results">' +
              '<div class="mini-periods" id="mc-periods"></div>' +
              '<div class="mini-summary">' +
                '<span class="be">손익분기 전환율 <strong id="mc-becvr">—</strong></span>' +
                '<span class="be">클릭당 허용 이익 <strong id="mc-perclick">—</strong></span>' +
              '</div>' +
              '<div class="mini-foot">' +
                '<button type="button" class="btn btn-primary btn-sm" id="mc-copy">' + TS.icon('copy') + '결과 복사</button>' +
                '<button type="button" class="btn btn-ghost btn-sm" id="mc-reset">' + TS.icon('refresh') + '초기화</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section" id="home-tools" aria-labelledby="homeToolsTitle">' +
        '<div class="section-head">' +
          '<div><div class="section-eyebrow">All Tools</div>' +
            '<h2 class="section-title" id="homeToolsTitle">업무별 도구 탐색</h2>' +
            '<p class="section-desc">스마트스토어·쿠팡 셀러 계산부터 블로그·SEO, 광고·유입, 이미지 유틸까지 12종. 카드를 누르면 바로 도구 화면으로 이동합니다.</p></div>' +
          '<a class="btn btn-ghost btn-sm" href="#/tools">전체 도구 페이지 ' + TS.icon('arrowRight') + '</a>' +
        '</div>' +
        '<div class="cat-tabs" id="homeToolTabs" role="tablist" aria-label="업무별 도구 분류">' + homeCatTabsHTML('all') + '</div>' +
        '<div class="tool-grid" id="homeToolGrid">' + TS.TOOLS.map(toolCardHTML).join('') + '</div>' +
      '</section>' +

      '<section class="section" id="home-family" aria-labelledby="homeFamilyTitle">' +
        '<div class="section-head">' +
          '<div><div class="section-eyebrow">SeriesSnap Family</div>' +
            '<h2 class="section-title" id="homeFamilyTitle">시리즈스냅 패밀리 &amp; 스폰서</h2>' +
            '<p class="section-desc">같은 팀이 직접 만들고 운영하는 서비스입니다. 필요한 도구가 있으면 편하게 둘러보세요.</p></div>' +
        '</div>' +
        '<div class="family-grid">' + TS.FAMILY.map(function (f) {
          return '<a class="family-card" href="' + f.url + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="f-top"><span class="tile ' + f.color + '">' + TS.icon(f.icon) + '</span>' + TS.icon('external') + '</div>' +
            '<div class="f-name">' + esc(f.name) + ' <span class="f-ko">' + esc(f.ko) + '</span></div>' +
            '<div class="f-desc">' + esc(f.desc) + '</div>' +
            '<span class="f-url">' + esc(f.url.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</span></a>';
        }).join('') + '</div>' +
        '<div class="sponsor-card">' +
          '<div><h3>이 자리에 스폰서 배너를 노출해 보세요</h3>' +
          '<p>셀러·블로거·마케터가 도구를 찾으러 오는 페이지입니다. 배너·제휴 문의는 메일로 보내 주세요.</p></div>' +
          '<div class="sponsor-cta">' +
            '<a class="btn btn-primary btn-sm" href="mailto:' + TS.BRAND.email + '?subject=%5B%ED%88%B4%EC%8A%A4%EB%83%85%5D%20%EC%8A%A4%ED%8F%B0%EC%84%9C%20%EB%B0%B0%EB%84%88%20%EB%AC%B8%EC%9D%98">' + TS.icon('info') + TS.BRAND.email + '</a>' +
          '</div>' +
        '</div>' +
      '</section>';

    app.innerHTML = html;
    initHero();
    initHomeTools();
    initMiniCalc();
    window.scrollTo(0, 0);
  }

  function sliderFieldHTML(id, label, min, max, step, value, unit) {
    return '<div class="slider-field">' +
      '<div class="slider-head"><label for="' + id + '">' + label + '</label>' +
      '<span class="slider-value"><input type="number" id="' + id + '-num" inputmode="numeric" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '" aria-label="' + label + ' 숫자 입력"><span>' + unit + '</span></span></div>' +
      '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '" aria-label="' + label + ' 조절">' +
      '</div>';
  }

  /* ---------- 홈: 히어로 빠른 검색/계산 ---------- */
  function parseQuickMargin(text) {
    var t = String(text || '').replace(/,/g, ' ');
    function toWon(n, unit) {
      var v = parseFloat(n);
      if (!isFinite(v)) return null;
      if (unit === '만원') return v * 10000;
      if (unit === '천원') return v * 1000;
      return v;
    }
    function pick(words) {
      for (var i = 0; i < words.length; i++) {
        var re = new RegExp('(?:' + words[i] + ')\\s*(?:[:=]|은|는|이|가|을|를)?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*(만원|천원|원)?');
        var m = t.match(re);
        if (m) return toWon(m[1], m[2]);
      }
      return null;
    }
    var out = {
      price: pick(['판매가', '판매가격', '판매', '정가']),
      cost: pick(['매입가', '원가', '매입', '원가격']),
      ship: pick(['배송비', '배송']),
      ad: pick(['광고비', '광고'])
    };
    if (out.price == null || out.cost == null) {
      var nums = t.match(/[0-9]+(?:\.[0-9]+)?/g);
      if (nums && nums.length >= 2) {
        if (out.price == null) out.price = parseFloat(nums[0]);
        if (out.cost == null) out.cost = parseFloat(nums[1]);
        if (out.ship == null && nums.length >= 3) out.ship = parseFloat(nums[2]);
      }
    }
    return out;
  }

  function initHero() {
    var card = $('#heroSearchCard'), form = $('#heroForm'), input = $('#heroInput'), hint = $('#heroHint'), results = $('#heroResults');
    if (!card) return;
    var tabs = $$('.mode-tab', card);
    var mode = 'find';
    var placeholders = {
      find: '도구 검색 (예: 마진, UTM, 글자수)',
      keyword: '예: 강남, 역삼 / 피부과 / 추천, 예약',
      margin: '예: 판매가 25000 원가 12000 배송비 3000'
    };
    var hints = {
      find: { text: '자주 찾는 검색어', chips: ['마진', '광고비 ROAS', '키워드 조합', '블로그 글자수', '상품명 진단', 'UTM', '부가세', '이미지 리사이즈'] },
      keyword: { text: '그룹은 / 로, 같은 그룹 안 단어는 쉼표(,)로 나눕니다.', chips: ['강남, 역삼 / 피부과 / 추천, 예약', '여름 침구 / 순면, 시어서커 / 세일'] },
      margin: { text: '판매가·원가를 넣으면 스마트스토어 영세 수수료(4.947%)로 바로 계산합니다.', chips: ['판매가 25000 원가 12000 배송비 3000', '판매가 39900 원가 21000'] }
    };

    function renderHint() {
      var h = hints[mode];
      hint.innerHTML = '<span>' + h.text + '</span>' + h.chips.map(function (c) {
        return '<button type="button" class="example-chip" data-ex="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('');
    }
    function setMode(m) {
      mode = m;
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-mode') === m ? 'true' : 'false'); });
      input.value = '';
      input.placeholder = placeholders[m];
      results.innerHTML = '';
      renderHint();
      input.focus();
    }

    function showFind(q) {
      if (!q.trim()) { results.innerHTML = ''; return; }
      var list = searchTools(q);
      if (!list.length) {
        results.innerHTML = '<div class="qr-empty">일치하는 도구가 없어요. <a href="#/tools">전체 도구 보기 →</a></div>';
        return;
      }
      results.innerHTML = '<div class="qr-head"><span>도구 ' + list.length + '개 찾음</span><span>Enter로 첫 번째 도구 열기</span></div>' +
        '<ul class="qr-list" role="listbox">' + list.slice(0, 6).map(function (t, i) { return qrItemHTML(t, i === 0); }).join('') + '</ul>';
    }
    function submitFind() {
      var q = input.value.trim();
      if (!q) {
        var sec = document.getElementById('home-tools');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var list = searchTools(q);
      if (!list.length) { showFind(q); return; }
      location.hash = '#/tool/' + list[0].id;
    }

    function runKeywordQuick() {
      var raw = input.value.trim();
      if (!raw) { results.innerHTML = '<div class="qr-empty">키워드 단어를 입력하세요. 예: 강남, 역삼 / 피부과 / 추천, 예약</div>'; return; }
      var segs;
      if (/[\/|]/.test(raw)) segs = raw.split(/[\/|]/).map(function (s) { return s.trim(); }).filter(Boolean);
      else if (raw.indexOf(',') !== -1) segs = raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      else segs = raw.split(/\s+/).filter(Boolean);
      var groups = segs.slice(0, 3).map(function (s) { return TS.kwParse(s); });
      var a = groups[0] || [], b = groups[1] || [], c = groups[2] || [];
      var res = TS.kwCombine(a, b, c, { space: true, includeCore: true, dedupe: true });
      if (!res.list.length || (!b.length && !c.length)) {
        results.innerHTML = '<div class="qr-empty">조합하려면 단어가 2개 이상 필요해요. 예: <b>강남, 역삼 / 피부과 / 예약</b></div>';
        return;
      }
      var shown = res.list.slice(0, 24);
      results.innerHTML = '<div class="qr-head"><span>키워드 조합 <b>' + res.list.length + '개</b> 생성</span><span>공백 포함 · 중복 제거</span></div>' +
        '<div class="qr-tags">' + shown.map(function (r) { return '<span class="qr-tag">' + esc(r.term) + '</span>'; }).join('') +
        (res.list.length > shown.length ? '<span class="qr-tag">… 외 ' + (res.list.length - shown.length) + '개</span>' : '') + '</div>' +
        '<div class="qr-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="copy-kw">' + TS.icon('copy') + '전체 복사</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-act="edit-kw">' + TS.icon('layers') + '키워드 조합기에서 더 편집</button>' +
        '</div>';
      var copyBtn = results.querySelector('[data-act="copy-kw"]');
      if (copyBtn) copyBtn.addEventListener('click', function () { TS.copy(res.list.map(function (r) { return r.term; }).join('\n'), res.list.length + '개 조합을 복사했어요'); });
      var editBtn = results.querySelector('[data-act="edit-kw"]');
      if (editBtn) editBtn.addEventListener('click', function () {
        TS.store.set('ts:kwseed', { a: a, b: b, c: c, space: true });
        location.hash = '#/tool/keyword-mix';
      });
    }

    function runMarginQuick() {
      var q = parseQuickMargin(input.value);
      if (q.price == null || q.cost == null) {
        results.innerHTML = '<div class="qr-empty qr-error">판매가와 원가를 찾지 못했어요. 예: <b>판매가 25000 원가 12000 배송비 3000</b></div>';
        return;
      }
      var P = Math.max(0, q.price), cost = Math.max(0, q.cost), ship = Math.max(0, q.ship || 0), ad = Math.max(0, q.ad || 0);
      var feeRate = 0.04947;
      var fees = P * feeRate;
      var profit = P - fees - (cost + ship + ad);
      var margin = P > 0 ? (profit / P) * 100 : 0;
      results.innerHTML = '<div class="qr-head"><span>빠른 마진 계산 · 스마트스토어 영세(판매 3% + 주문관리 1.947%)</span></div>' +
        '<div class="qr-out">' +
          '<div class="qr-stat-row">' +
            '<span class="qr-stat">판매가<strong>' + won(P) + '</strong></span>' +
            '<span class="qr-stat">수수료<strong>−' + won(fees) + '</strong></span>' +
            '<span class="qr-stat">원가·비용<strong>−' + won(cost + ship + ad) + '</strong></span>' +
            '<span class="qr-stat">순이익<strong style="color:' + (profit >= 0 ? 'var(--blue-text)' : 'var(--red)') + '">' + won(profit) + '</strong></span>' +
            '<span class="qr-stat">마진율<strong>' + pct(margin) + '</strong></span>' +
          '</div>' +
          '<div class="qr-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-act="copy-mg">' + TS.icon('copy') + '결과 복사</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="open-mg">' + TS.icon('percent') + '마진 계산기에서 열기</button>' +
          '</div>' +
        '</div>';
      var copyBtn = results.querySelector('[data-act="copy-mg"]');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        TS.copy('[툴스냅 · 빠른 마진 계산]\n판매가 ' + won(P) + ' · 수수료 ' + won(fees) + ' · 원가·비용 ' + won(cost + ship + ad) + '\n순이익 ' + won(profit) + ' (마진율 ' + pct(margin) + ')', '계산 결과를 복사했어요');
      });
      var openBtn = results.querySelector('[data-act="open-mg"]');
      if (openBtn) openBtn.addEventListener('click', function () {
        TS.store.set('ts:marginSeed', { price: P, cost: cost, ship: ship, ad: ad, pack: 0 });
        location.hash = '#/tool/margin';
      });
    }

    function runQuick() {
      if (mode === 'keyword') runKeywordQuick();
      else if (mode === 'margin') runMarginQuick();
    }

    tabs.forEach(function (t) { t.addEventListener('click', function () { setMode(t.getAttribute('data-mode')); }); });
    hint.addEventListener('click', function (e) {
      var b = e.target.closest('.example-chip');
      if (!b) return;
      input.value = b.getAttribute('data-ex');
      if (mode === 'find') { showFind(input.value); input.focus(); } else runQuick();
    });
    input.addEventListener('input', function () {
      if (mode === 'find') showFind(input.value);
      else if (!input.value.trim()) results.innerHTML = '';
    });
    input.addEventListener('focus', function () { card.classList.add('is-focus'); });
    input.addEventListener('blur', function () { card.classList.remove('is-focus'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (mode === 'find') submitFind(); else runQuick();
    });
    renderHint();
  }

  /* ---------- 홈: 도구 탭 필터 ---------- */
  function initHomeTools() {
    var tabs = $$('#homeToolTabs .cat-tab');
    var cards = $$('#homeToolGrid .tool-card');
    function apply(cat) {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-cat') === cat ? 'true' : 'false'); });
      cards.forEach(function (c) {
        var cats = (c.getAttribute('data-cats') || '').split(' ');
        c.hidden = !(cat === 'all' || cats.indexOf(cat) !== -1);
      });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { apply(t.getAttribute('data-cat')); }); });
  }

  /* ---------- 홈: 실시간 광고비·손익분기점 미니 계산기 ---------- */
  function initMiniCalc() {
    var ids = ['mc-budget', 'mc-cpc', 'mc-profit'];
    var defaults = { 'mc-budget': 300000, 'mc-cpc': 500, 'mc-profit': 15000 };
    var lastText = '';
    function read() {
      return { budget: Math.max(0, numeric($('#mc-budget-num').value)), cpc: Math.max(0, numeric($('#mc-cpc-num').value)), profit: Math.max(0, numeric($('#mc-profit-num').value)) };
    }
    function syncFill(id) {
      var el = $('#' + id);
      var min = parseFloat(el.min), max = parseFloat(el.max), v = parseFloat(el.value);
      el.style.setProperty('--fill', clamp(((v - min) / (max - min)) * 100, 0, 100) + '%');
    }
    function calc() {
      var v = read();
      var clicksDay = v.cpc > 0 ? v.budget / v.cpc : 0;
      var cvrDay = clicksDay > 0 && v.profit > 0 ? ((v.budget / v.profit) / clicksDay) * 100 : null;
      var beCvr = v.profit > 0 ? (v.cpc / v.profit) * 100 : null;
      var perClick = v.cpc > 0 ? v.profit * (1 / 1) : 0;
      var periodEl = $('#mc-periods');
      var days = [1, 7, 30];
      periodEl.innerHTML = days.map(function (d) {
        var spend = v.budget * d;
        var clicks = clicksDay * d;
        var conv = v.profit > 0 ? Math.ceil(spend / v.profit) : 0;
        var cvr = clicks > 0 ? (conv / clicks) * 100 : null;
        return '<div class="period-card' + (d === 7 ? ' is-active' : '') + '" data-days="' + d + '">' +
          '<h4>' + d + '일' + (d === 7 ? ' · 기준' : '') + '</h4>' +
          '<div class="p-main">' + nfmt(clicks, 0) + '<small>회 클릭</small></div>' +
          '<dl>' +
            '<div><dt>지출</dt><dd>' + won(spend) + '</dd></div>' +
            '<div><dt>필요 전환</dt><dd>' + nfmt(conv, 0) + '건</dd></div>' +
            '<div><dt>필요 전환율</dt><dd>' + (cvr == null ? '—' : pct(cvr, 2)) + '</dd></div>' +
          '</dl></div>';
      }).join('');
      $('#mc-becvr').textContent = beCvr == null ? '—' : pct(beCvr, 2);
      $('#mc-perclick').textContent = v.cpc > 0 ? won(v.profit) + ' / 주문' : '—';
      lastText = '[툴스냅 · 광고비 손익분기]\n하루 예산 ' + won(v.budget) + ' · CPC ' + won(v.cpc) + ' · 주문당 이익 ' + won(v.profit) + '\n' +
        '1일: 지출 ' + won(v.budget) + ' · 클릭 ' + nfmt(clicksDay, 0) + '회 · 필요 전환 ' + (v.profit > 0 ? Math.ceil(v.budget / v.profit) : 0) + '건 · 필요 전환율 ' + (cvrDay == null ? '—' : pct(cvrDay, 2)) + '\n' +
        '7일: 지출 ' + won(v.budget * 7) + ' · 클릭 ' + nfmt(clicksDay * 7, 0) + '회 · 필요 전환 ' + (v.profit > 0 ? Math.ceil(v.budget * 7 / v.profit) : 0) + '건\n' +
        '30일: 지출 ' + won(v.budget * 30) + ' · 클릭 ' + nfmt(clicksDay * 30, 0) + '회 · 필요 전환 ' + (v.profit > 0 ? Math.ceil(v.budget * 30 / v.profit) : 0) + '건\n' +
        '손익분기 전환율: ' + (beCvr == null ? '—' : pct(beCvr, 2));
    }
    ids.forEach(function (id) {
      var range = $('#' + id), numEl = $('#' + id + '-num');
      range.addEventListener('input', function () {
        numEl.value = range.value; syncFill(id); calc();
      });
      numEl.addEventListener('input', function () {
        var v = numeric(numEl.value);
        if (numEl.value !== '' && isFinite(v)) { range.value = clamp(v, parseFloat(range.min), parseFloat(range.max)); syncFill(id); }
        calc();
      });
      numEl.addEventListener('blur', function () {
        var v = numeric(numEl.value);
        v = clamp(v, parseFloat(range.min), parseFloat(range.max));
        numEl.value = v; range.value = v; syncFill(id); calc();
      });
      syncFill(id);
    });
    $('#mc-copy').addEventListener('click', function () { calc(); TS.copy(lastText, '계산 결과를 복사했어요'); });
    $('#mc-reset').addEventListener('click', function () {
      ids.forEach(function (id) {
        $('#' + id).value = defaults[id]; $('#' + id + '-num').value = defaults[id]; syncFill(id);
      });
      calc(); TS.toast('처음 값으로 되돌렸어요');
    });
    calc();
  }

  /* ---------- 전체 도구 페이지 ---------- */
  function renderToolsPage(catId) {
    var cat = TS.catById(catId);
    if (catId !== 'all' && cat.id !== catId) cat = TS.catById('all');
    var list = TS.toolsInCat(cat.id);
    setMeta((cat.id === 'all' ? '전체 도구' : cat.name + ' 도구') + ' — 툴스냅',
      (cat.id === 'all' ? TS.CATEGORIES[0].desc : cat.desc + ' 무료 도구') + ' — 툴스냅(ToolSnap)');
    app.innerHTML =
      '<nav class="crumbs" aria-label="breadcrumb"><a href="#/">홈</a><span class="sep">/</span><span class="cur">' + esc(cat.id === 'all' ? '전체 도구' : cat.name) + '</span></nav>' +
      '<header class="tool-head"><span class="tile blue">' + TS.icon('grid') + '</span><div>' +
        '<h1>' + esc(cat.id === 'all' ? '전체 도구' : cat.name) + '</h1>' +
        '<p>' + esc(cat.id === 'all' ? TS.CATEGORIES[0].desc : cat.name + ' 업무에 바로 쓰는 무료 도구입니다. ' + cat.desc) + ' · 설치·로그인 없이 브라우저에서 바로 계산하고 복사하세요.</p>' +
        '<div class="tool-badges"><span class="tool-badge">무료 · 로그인 없음</span><span class="tool-badge">브라우저 로컬 처리</span><span class="tool-badge cat">' + list.length + '개 도구</span></div>' +
      '</div></header>' +
      '<div class="cat-tabs" role="tablist" aria-label="업무별 도구 분류">' + linkCatTabsHTML(cat.id) + '</div>' +
      '<div class="tool-grid" id="toolsPageGrid">' + list.map(toolCardHTML).join('') + '</div>' +
      '<div class="sponsor-card" style="margin-top:28px">' +
        '<div><h3>이 자리에 스폰서 배너를 노출해 보세요</h3><p>셀러·블로거·마케터가 도구를 찾으러 오는 페이지입니다. 배너·제휴 문의를 받고 있습니다.</p></div>' +
        '<div class="sponsor-cta"><a class="btn btn-primary btn-sm" href="mailto:' + TS.BRAND.email + '?subject=%5B%ED%88%B4%EC%8A%A4%EB%83%85%5D%20%EC%8A%A4%ED%8F%B0%EC%84%9C%20%EB%B0%B0%EB%84%88%20%EB%AC%B8%EC%9D%98">' + TS.icon('info') + TS.BRAND.email + '</a></div>' +
      '</div>';
    window.scrollTo(0, 0);
  }

  /* ---------- 도구 페이지 ---------- */
  function renderToolPage(id) {
    var t = TS.toolById(id);
    if (!t) { renderNotFound('요청하신 도구를 찾을 수 없어요.'); return; }
    setMeta(t.name + ' — 툴스냅', t.desc + ' 무료 · 설치·로그인 없이 브라우저에서 바로.');
    var related = TS.TOOLS.filter(function (x) { return x.id !== t.id && x.cats.some(function (c) { return t.cats.indexOf(c) !== -1; }); });
    TS.TOOLS.forEach(function (x) { if (related.length < 3 && x.id !== t.id && related.indexOf(x) === -1) related.push(x); });
    related = related.slice(0, 3);
    var render = TS.TOOL_HTML && TS.TOOL_HTML[t.id];
    if (!render) { renderNotFound('도구를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.'); return; }
    app.innerHTML =
      '<nav class="crumbs" aria-label="breadcrumb">' +
        '<a href="#/">홈</a><span class="sep">/</span><a href="#/tools">전체 도구</a><span class="sep">/</span>' +
        '<a href="#/tools/' + t.cats[0] + '">' + esc(catName(t.cats[0])) + '</a><span class="sep">/</span>' +
        '<span class="cur">' + esc(t.short) + '</span>' +
      '</nav>' +
      '<header class="tool-head">' +
        '<span class="tile ' + t.color + '">' + TS.icon(t.icon) + '</span>' +
        '<div><h1>' + esc(t.name) + '</h1><p>' + esc(t.desc) + '</p>' +
          '<div class="tool-badges"><span class="tool-badge">무료 · 로그인 없음</span><span class="tool-badge">브라우저 로컬 처리</span>' +
          t.cats.map(function (c) { return '<a class="tool-badge cat" href="#/tools/' + c + '">' + esc(catName(c)) + '</a>'; }).join('') + '</div>' +
        '</div>' +
      '</header>' +
      render() +
      '<h2 class="related-title">다른 도구도 써 보세요</h2>' +
      '<div class="related-grid">' + related.map(toolCardHTML).join('') + '</div>';
    if (TS.TOOL_INIT && TS.TOOL_INIT[t.id]) TS.TOOL_INIT[t.id](app);
    window.scrollTo(0, 0);
  }

  function renderNotFound(msg) {
    setMeta('페이지를 찾을 수 없습니다 — 툴스냅');
    app.innerHTML = '<div class="notfound"><span class="tile slate">' + TS.icon('alert') + '</span><h1>페이지를 찾을 수 없어요</h1><p>' + esc(msg || '주소를 다시 확인하거나 홈에서 도구를 골라 주세요.') + '</p>' +
      '<div class="action-row"><a class="btn btn-primary" href="#/">홈으로</a><a class="btn btn-ghost" href="#/tools">전체 도구 보기</a></div></div>';
  }

  /* ---------- 라우터 ---------- */
  function currentRoute() {
    var h = location.hash || '#/';
    if (h.indexOf('#/') !== 0) return null;
    var raw = h.slice(2);
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var segs = path.split('/').filter(Boolean).map(function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } });
    return { segs: segs, path: '/' + segs.join('/') };
  }
  function updateNav(r) {
    var active = '';
    if (r.segs.length === 0) active = 'home';
    else if (r.segs[0] === 'tools') {
      var c = r.segs[1] || 'all';
      active = c === 'seller' || c === 'blog' || c === 'ads' ? c : 'tools';
    } else if (r.segs[0] === 'tool') {
      var t = TS.toolById(r.segs[1]);
      var primary = t ? (t.cats.indexOf('seller') !== -1 ? 'seller' : t.cats.indexOf('blog') !== -1 ? 'blog' : t.cats.indexOf('ads') !== -1 ? 'ads' : 'tools') : 'tools';
      active = primary;
    }
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-nav') === active); });
  }
  function render() {
    var r = currentRoute();
    if (!r) return;
    var segs = r.segs;
    if (segs.length === 0) renderHome();
    else if (segs[0] === 'tools') renderToolsPage(segs[1] || 'all');
    else if (segs[0] === 'tool' && segs[1]) renderToolPage(segs[1]);
    else renderNotFound();
    updateNav(r);
  }
  window.addEventListener('hashchange', render);
  render();
})();
