/* 툴스냅 — 앱 셸: 라우터, 홈, 카테고리, 계산기, 패밀리, 도구, 검색, 테마 */
(function () {
  var TS = window.TS;
  var app = document.getElementById('app');
  var LOGO_SVG = '<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#2563EB"/><path d="M8.5 9h15v4.2h-5.2V24h-4.6V13.2H8.5z" fill="#fff"/><circle cx="24" cy="8" r="2.6" fill="#BFDBFE"/></svg>';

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
    if (meta) meta.setAttribute('content', dark ? '#0B1220' : '#F3F5F8');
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

  /* ---------- 4탭 내비 (상단·하단 공용) ---------- */
  function renderNav() {
    var html = TS.TABS.map(function (t) {
      return '<a href="' + t.href + '" data-tab="' + t.id + '">' + TS.icon(t.icon) + '<span>' + esc(t.label) + '</span></a>';
    }).join('');
    var top = document.getElementById('topTabs');
    var bot = document.getElementById('bottomNav');
    if (top) top.innerHTML = html;
    if (bot) bot.innerHTML = html;
  }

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
      '<span class="qr-desc">' + esc(t.short) + ' · ' + esc(catLabel(t)) + '</span></span>' +
      TS.icon('chevronRight', 'row-chev') + '</a></li>';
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

  /* ---------- 공용 HTML 조각 ---------- */
  function shortcutHTML(s) {
    if (s.all) return '<a class="shortcut" href="#/tools" data-shortcut="all"><span class="sh-icon slate">' + TS.icon('grid') + '</span><span class="sh-label">' + esc(s.label) + '</span></a>';
    var t = TS.toolById(s.tool);
    if (!t) return '';
    return '<a class="shortcut" href="#/tool/' + t.id + '" data-shortcut="' + t.id + '"><span class="sh-icon ' + t.color + '">' + TS.icon(t.icon) + '</span><span class="sh-label">' + esc(s.label) + '</span></a>';
  }
  function toolRowHTML(t, i, rich) {
    return '<li><a class="tool-row" href="#/tool/' + t.id + '" data-tool-row="' + t.id + '">' +
      '<span class="row-num">' + (i + 1) + '</span>' +
      '<span class="row-main"><span class="row-name">' + esc(t.name) + '</span>' +
      (rich ? '<span class="row-sub">' + esc(t.desc) + '</span>' : '') + '</span>' +
      TS.icon('chevronRight', 'row-chev') + '</a></li>';
  }
  function catTabHTML(c, selected, link) {
    var inner = TS.icon(c.icon) + '<span>' + esc(c.tab) + '</span>';
    if (link) {
      return '<a class="cat-tab" href="' + (c.id === 'all' ? '#/tools' : '#/tools/' + c.id) + '" data-cat="' + c.id + '" aria-selected="' + (selected ? 'true' : 'false') + '">' + inner + '</a>';
    }
    return '<button type="button" class="cat-tab" role="tab" data-cat="' + c.id + '" aria-selected="' + (selected ? 'true' : 'false') + '">' + inner + '</button>';
  }

  /* ---------- 홈: 히어로 (로고 + 3모드 검색 + 4×2 바로가기) ---------- */
  function heroHTML() {
    return '<section class="hero-card" id="heroCard" aria-label="툴스냅 도구 검색">' +
      '<div class="hero-brand"><span class="hero-logo">' + LOGO_SVG + '</span><h1>툴스냅</h1></div>' +
      '<p class="hero-sub">셀러·블로거·마케터가 매일 쓰는 실무 도구 18종</p>' +
      '<div class="hero-search" id="heroSearchCard">' +
        '<div class="mode-tabs" role="tablist" aria-label="빠른 도구 모드">' +
          '<button type="button" class="mode-tab" role="tab" data-mode="find" aria-selected="true">도구 찾기</button>' +
          '<button type="button" class="mode-tab" role="tab" data-mode="margin" aria-selected="false">마진 빠른 계산</button>' +
          '<button type="button" class="mode-tab" role="tab" data-mode="keyword" aria-selected="false">키워드 조회</button>' +
        '</div>' +
        '<form class="search-row" id="heroForm" autocomplete="off" novalidate>' +
          '<div class="search-input-wrap">' + TS.icon('search', 'ic') +
            '<input class="search-input" id="heroInput" type="text" placeholder="도구 이름·하고 싶은 일 (예: 마진, UTM)" aria-label="도구 검색어 또는 빠른 계산 입력" spellcheck="false">' +
          '</div>' +
          '<button type="submit" class="search-run" id="heroRun" aria-label="실행">' + TS.icon('arrowRight') + '</button>' +
        '</form>' +
        '<div class="hero-hint" id="heroHint"></div>' +
        '<div class="quick-results" id="heroResults" aria-live="polite"></div>' +
      '</div>' +
      '<div class="shortcuts" aria-label="자주 쓰는 도구">' + TS.SHORTCUTS.map(shortcutHTML).join('') + '</div>' +
    '</section>';
  }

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
      find: '도구 이름·하고 싶은 일 (예: 마진, UTM)',
      keyword: '예) 캠핑의자 — 입력하면 실시간 연관검색어',
      margin: '예) 판매가 25000 원가 12000 배송비 3000'
    };
    var hints = {
      find: '마진 · ROAS · 실시간 키워드 · 금지어 · 정산일 · 글자수 · 카드뉴스 · 부가세',
      keyword: '네이버·구글 실시간 자동완성 + 네이버 월간 검색량(PC·모바일)·경쟁정도까지 바로 불러와요.',
      margin: '스마트스토어 영세 수수료 4.947% 기준으로 바로 계산해요.'
    };

    function renderHint() { hint.textContent = hints[mode]; }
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
        var sec = document.getElementById('toolExplore');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var list = searchTools(q);
      if (!list.length) { showFind(q); return; }
      location.hash = '#/tool/' + list[0].id;
    }

    /* 키워드 조회 — /api/autocomplete 실시간 연관검색어 + /api/naver-rank 월간 검색량 */
    var kwSeq = 0, kwTimer = null, kwCache = { q: '', data: null };
    var hvState = { q: '', data: null, err: null, loading: false, sort: 'rel', seq: 0 };
    function hvDec(v) { return (v == null || !isFinite(v)) ? '-' : Number(v).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
    function hvPct(v) { return (v == null || !isFinite(v)) ? '-' : (Math.round(v * 10) / 10).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; }
    function hvNum(n) { return n && n.value != null ? n.value : 0; }
    function hvSort(items, mode) {
      var arr = items.slice();
      if (!mode || mode === 'rel') return arr;
      arr.sort(function (a, b) {
        var d = 0;
        if (mode === 'total') d = hvNum(b.total) - hvNum(a.total);
        else if (mode === 'pc') d = hvNum(b.pc) - hvNum(a.pc);
        else if (mode === 'mobile') d = hvNum(b.mobile) - hvNum(a.mobile);
        if (d !== 0) return d;
        return hvNum(b.total) - hvNum(a.total);
      });
      return arr;
    }
    function hvRows(list) {
      var rows = [['순위', '키워드', '월간 PC 검색수', '월간 모바일 검색수', '월간 총 검색수', '경쟁정도']];
      list.forEach(function (it, i) { rows.push([i + 1, it.keyword, it.pc.label, it.mobile.label, it.total.label, it.competition]); });
      return rows;
    }
    function renderHeroVol() {
      var box = document.getElementById('heroVol');
      if (!box) return;
      box.removeAttribute('hidden');
      if (hvState.loading) { box.innerHTML = '<div class="field-hint">네이버 월간 검색량을 불러오는 중…</div>'; return; }
      if (hvState.err) { box.innerHTML = '<div class="field-hint">네이버 월간 검색량을 불러오지 못했어요: ' + esc(hvState.err) + '</div>'; return; }
      var r = hvState.data;
      if (!r) { box.setAttribute('hidden', ''); return; }
      if (!r.ok) { box.innerHTML = '<div class="field-hint">' + esc(r.notice || '월간 검색량을 불러오지 못했어요.') + '</div>'; return; }
      var items = r.items || [];
      if (!items.length) { box.innerHTML = '<div class="field-hint">네이버 검색광고 연관 키워드를 찾지 못했어요.</div>'; return; }
      var ex = r.exact;
      var list = hvSort(items, hvState.sort).slice(0, 8);
      var stats = '';
      if (ex) {
        stats = '<div class="qr-vol-stats">' +
          '<span class="qr-vol-stat">월간 총 검색수<strong>' + esc(ex.total.label) + '</strong></span>' +
          '<span class="qr-vol-stat">PC<strong>' + esc(ex.pc.label) + '</strong></span>' +
          '<span class="qr-vol-stat">모바일<strong>' + esc(ex.mobile.label) + '</strong></span>' +
          '<span class="qr-vol-stat">경쟁정도<strong>' + esc(ex.competition) + '</strong></span>' +
          '<span class="qr-vol-stat">월평균 클릭수<strong>' + (ex.avgClicks == null ? '-' : hvDec(ex.avgClicks)) + '</strong></span>' +
          '<span class="qr-vol-stat">월평균 CTR(PC·모바일)<strong>' + hvPct(ex.avgPcCtr) + ' · ' + hvPct(ex.avgMobileCtr) + '</strong></span>' +
          '</div>';
      }
      box.innerHTML = '<div class="qr-vol-head"><span>네이버 월간 검색량 · <b>' + esc(r.q) + '</b></span><span>연관 키워드 ' + Number(r.totalCount || 0).toLocaleString('ko-KR') + '개</span></div>' +
        stats +
        '<div class="qr-vol-bar">' +
          '<select class="select" id="heroVolSort" aria-label="검색량 정렬" style="width:auto;height:32px;font-size:12.5px;border-radius:10px;padding:0 26px 0 10px">' +
            [['rel', '관련도순'], ['total', '총 검색수순'], ['pc', 'PC 검색수순'], ['mobile', '모바일 검색수순']].map(function (o) { return '<option value="' + o[0] + '"' + (hvState.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
          '</select>' +
          '<span class="qr-vol-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="heroVolCopy">' + TS.icon('copy') + '표 복사</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="heroVolCsv">' + TS.icon('download') + 'CSV</button>' +
          '</span>' +
        '</div>' +
        '<div class="qr-vol-table"><table class="tbl"><thead><tr><th>#</th><th>키워드</th><th>PC</th><th>모바일</th><th>합계</th><th>경쟁</th></tr></thead><tbody>' +
          list.map(function (it, i) {
            return '<tr' + (it.exact ? ' class="is-exact"' : '') + '><td>' + (i + 1) + '</td><td><button type="button" class="kl-kwbtn" data-kw="' + esc(it.keyword) + '">' + esc(it.keyword) + '</button></td><td>' + esc(it.pc.label) + '</td><td>' + esc(it.mobile.label) + '</td><td class="pos">' + esc(it.total.label) + '</td><td><span class="kl-comp kl-comp-' + esc(it.compLevel) + '">' + esc(it.competition) + '</span></td></tr>';
          }).join('') +
        '</tbody></table></div>';
      var sortSel = document.getElementById('heroVolSort');
      if (sortSel) sortSel.addEventListener('change', function () { hvState.sort = sortSel.value; renderHeroVol(); });
      var copyBtn = document.getElementById('heroVolCopy');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        TS.copy(hvRows(list).map(function (row) { return row.join('\t'); }).join('\n'), list.length + '개 키워드 검색량을 복사했어요');
      });
      var csvBtn = document.getElementById('heroVolCsv');
      if (csvBtn) csvBtn.addEventListener('click', function () {
        var csv = '\uFEFF' + hvRows(list).map(function (row) { return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
        TS.downloadText('toolsnap-search-volume-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '.csv', csv, 'text/csv;charset=utf-8');
        TS.toast('키워드 검색량 CSV를 내려받았어요');
      });
      box.querySelectorAll('.kl-kwbtn').forEach(function (b) {
        b.addEventListener('click', function () { input.value = b.getAttribute('data-kw'); runKeywordLookup(); });
      });
    }
    function loadHeroVol(raw, seq) {
      var hv = ++hvState.seq;
      hvState.q = raw; hvState.data = null; hvState.err = null; hvState.loading = true;
      renderHeroVol();
      fetch('/api/naver-rank?q=' + encodeURIComponent(raw), { headers: { accept: 'application/json' } })
        .then(function (res) { return res.text().then(function (t) { var d = null; try { d = JSON.parse(t); } catch (e) { } if (!res.ok || !d) throw new Error((d && (d.notice || d.error)) || ('HTTP ' + res.status)); return d; }); })
        .then(function (d) {
          if (hv !== hvState.seq || seq !== kwSeq) return;
          hvState.data = d; hvState.loading = false;
          renderHeroVol();
        })
        .catch(function (e) {
          if (hv !== hvState.seq || seq !== kwSeq) return;
          hvState.err = e.message; hvState.loading = false;
          renderHeroVol();
        });
    }

    function runKeywordLookup() {
      var raw = input.value.trim();
      if (!raw) { results.innerHTML = '<div class="qr-empty">시드 키워드를 입력하세요. 예: <b>캠핑의자</b> — 네이버·구글 실시간 연관검색어를 불러와요.</div>'; return; }
      var seq = ++kwSeq;
      results.innerHTML = '<div class="qr-empty">네이버·구글 실시간 자동완성을 불러오는 중…</div>';
      fetch('/api/autocomplete?q=' + encodeURIComponent(raw), { headers: { accept: 'application/json' } })
        .then(function (res) { return res.text().then(function (t) { var d = null; try { d = JSON.parse(t); } catch (e) { } if (!res.ok || !d || !d.ok) throw new Error((d && d.error) || ('HTTP ' + res.status)); return d; }); })
        .then(function (d) {
          if (seq !== kwSeq) return;
          kwCache = { q: raw, data: d };
          var items = d.items || [];
          if (!items.length) {
            results.innerHTML = '<div class="qr-empty qr-error">"' + esc(raw) + '"에 대한 실시간 연관검색어가 없어요. 다른 시드 키워드를 입력해 보세요.</div>';
            return;
          }
          results.innerHTML = '<div class="qr-head"><span>실시간 연관 키워드 <b>' + items.length + '개</b> · ' + esc(raw) + '</span><span>네이버 ' + d.counts.naver + ' · 구글 ' + d.counts.google + '</span></div>' +
            '<div class="qr-tags kl-tags">' + items.slice(0, 24).map(function (it) {
              var e = it.engines || [];
              return '<button type="button" class="qr-tag kl-tag" data-kw="' + esc(it.keyword) + '">' + esc(it.keyword) +
                (e.indexOf('naver') !== -1 ? '<span class="src-tag n">N</span>' : '') +
                (e.indexOf('google') !== -1 ? '<span class="src-tag g">G</span>' : '') + '</button>';
            }).join('') +
            (items.length > 24 ? '<span class="qr-tag">… 외 ' + (items.length - 24) + '개</span>' : '') + '</div>' +
            '<div class="qr-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" data-act="copy-kw">' + TS.icon('copy') + '전체 복사</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-act="more-kw">' + TS.icon('flame') + '급상승·연관 키워드에서 더 보기</button>' +
            '</div>' +
            '<div class="qr-vol" id="heroVol" hidden></div>';
          var copyBtn = results.querySelector('[data-act="copy-kw"]');
          if (copyBtn) copyBtn.addEventListener('click', function () { TS.copy(items.map(function (it) { return it.keyword; }).join('\n'), items.length + '개 연관 키워드를 복사했어요'); });
          var moreBtn = results.querySelector('[data-act="more-kw"]');
          if (moreBtn) moreBtn.addEventListener('click', function () {
            TS.store.set('ts:kwliveSeed', raw);
            location.hash = '#/tool/keywords-live';
          });
          results.querySelectorAll('.kl-tag').forEach(function (b) {
            b.addEventListener('click', function () { input.value = b.getAttribute('data-kw'); runKeywordLookup(); });
          });
          loadHeroVol(raw, seq);
        })
        .catch(function (e) {
          if (seq !== kwSeq) return;
          results.innerHTML = '<div class="qr-empty qr-error">연관 키워드를 불러오지 못했어요: ' + esc(e.message) + '</div>';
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
      if (mode === 'keyword') runKeywordLookup();
      else if (mode === 'margin') runMarginQuick();
    }

    tabs.forEach(function (t) { t.addEventListener('click', function () { setMode(t.getAttribute('data-mode')); }); });
    input.addEventListener('input', function () {
      if (mode === 'find') showFind(input.value);
      else if (mode === 'keyword') {
        clearTimeout(kwTimer);
        if (!input.value.trim()) { results.innerHTML = ''; return; }
        kwTimer = setTimeout(runKeywordLookup, 320);
      }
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

  /* ---------- 공용: 빠른 계산기 카드 (마진 / 광고비 ROAS) ---------- */
  function qcFieldHTML(id, label, value) {
    return '<label class="qc-field" for="' + id + '"><span class="qc-label">' + label + '</span>' +
      '<span class="qc-input-wrap"><input class="qc-input" id="' + id + '" type="number" inputmode="numeric" min="0" step="100" value="' + value + '" aria-label="' + label + '">' +
      '<em>원</em></span></label>';
  }
  function quickCalcHTML() {
    return '<section class="card quick-calc" id="quickCalc" aria-labelledby="qcTitle">' +
      '<div class="card-head"><h2 id="qcTitle">빠른 계산기</h2></div>' +
      '<div class="seg-toggle" id="qcMode" role="tablist" aria-label="계산기 선택">' +
        '<button type="button" role="tab" data-qc="margin" aria-selected="true">마진 계산</button>' +
        '<button type="button" role="tab" data-qc="roas" aria-selected="false">광고비 ROAS</button>' +
      '</div>' +
      '<div class="qc-panel" data-qc-panel="margin">' +
        qcFieldHTML('qc-price', '판매가', 25000) +
        qcFieldHTML('qc-cost', '원가', 12000) +
        qcFieldHTML('qc-ship', '배송비', 3000) +
        '<div class="result-box" id="qc-margin-box">' +
          '<div class="rb-top"><span class="rb-label">예상 순이익</span><span class="rb-note">스마트스토어 영세 수수료 4.947%</span></div>' +
          '<div class="rb-main"><strong id="qc-margin-profit">—</strong><span class="rb-sub">마진율 <b id="qc-margin-rate">—</b> · 수수료 <span id="qc-margin-fee">—</span></span></div>' +
        '</div>' +
        '<div class="qc-foot"><a class="calc-link" href="#/tool/margin" id="qc-margin-more">자세히 계산하기 ' + TS.icon('chevronRight') + '</a></div>' +
      '</div>' +
      '<div class="qc-panel" data-qc-panel="roas" hidden>' +
        qcFieldHTML('qc-budget', '하루 예산', 300000) +
        qcFieldHTML('qc-cpc', '클릭당 비용', 500) +
        qcFieldHTML('qc-profit', '주문당 이익', 15000) +
        '<div class="result-box" id="qc-roas-box">' +
          '<div class="rb-top"><span class="rb-label">7일 기준 필요 전환</span><span class="rb-note" id="qc-roas-note">—</span></div>' +
          '<div class="rb-main"><strong id="qc-roas-conv">—</strong><span class="rb-sub">손익분기 전환율 <b id="qc-roas-cvr">—</b></span></div>' +
        '</div>' +
        '<div class="qc-foot"><a class="calc-link" href="#/tool/ad-roi" id="qc-roas-more">자세히 계산하기 ' + TS.icon('chevronRight') + '</a></div>' +
      '</div>' +
    '</section>';
  }
  function initQuickCalc() {
    var root = $('#quickCalc');
    if (!root) return;
    var tabs = $$('#qcMode [data-qc]', root);
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-qc');
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        $$('[data-qc-panel]', root).forEach(function (p) { p.hidden = p.getAttribute('data-qc-panel') !== mode; });
      });
    });
    function marginCalc() {
      var P = Math.max(0, numeric($('#qc-price').value));
      var cost = Math.max(0, numeric($('#qc-cost').value));
      var ship = Math.max(0, numeric($('#qc-ship').value));
      var fees = P * 0.04947;
      var profit = P - fees - (cost + ship);
      var rate = P > 0 ? (profit / P) * 100 : 0;
      var profitEl = $('#qc-margin-profit');
      profitEl.textContent = won(profit);
      profitEl.classList.toggle('neg', profit < 0);
      $('#qc-margin-rate').textContent = pct(rate, 1);
      $('#qc-margin-fee').textContent = won(fees);
    }
    function roasCalc() {
      var budget = Math.max(0, numeric($('#qc-budget').value));
      var cpc = Math.max(0, numeric($('#qc-cpc').value));
      var profit = Math.max(0, numeric($('#qc-profit').value));
      var clicksDay = cpc > 0 ? budget / cpc : 0;
      var convDay = profit > 0 ? budget / profit : 0;
      var conv7 = Math.ceil(convDay * 7);
      var cvr = clicksDay > 0 && profit > 0 ? (convDay / clicksDay) * 100 : null;
      $('#qc-roas-conv').textContent = nfmt(conv7, 0) + '건';
      $('#qc-roas-cvr').textContent = cvr == null ? '—' : pct(cvr, 2);
      $('#qc-roas-note').textContent = '7일 지출 ' + won(budget * 7);
    }
    ['qc-price', 'qc-cost', 'qc-ship'].forEach(function (id) { $('#' + id).addEventListener('input', marginCalc); });
    ['qc-budget', 'qc-cpc', 'qc-profit'].forEach(function (id) { $('#' + id).addEventListener('input', roasCalc); });
    marginCalc();
    roasCalc();
  }

  /* ---------- 홈: 업무별 도구 탐색 카드 ---------- */
  function exploreCardHTML() {
    return '<section class="card explore" id="toolExplore" aria-labelledby="exploreTitle">' +
      '<div class="card-head"><h2 id="exploreTitle">업무별 도구</h2>' +
        '<a class="more-link" href="#/tools" id="exploreAll">전체 ' + TS.TOOLS.length + '종 보기' + TS.icon('chevronRight') + '</a></div>' +
      '<div class="explore-search">' + TS.icon('search') +
        '<input class="explore-input" id="exploreSearch" type="search" placeholder="이름으로 도구 찾기" aria-label="이름으로 도구 찾기" autocomplete="off" spellcheck="false"></div>' +
      '<div class="cat-icon-tabs" id="homeCatTabs" role="tablist" aria-label="업무별 분류">' +
        TS.CATEGORIES.map(function (c) { return catTabHTML(c, c.id === 'all', false); }).join('') +
      '</div>' +
      '<ol class="tool-rows" id="homeToolList"></ol>' +
      '<div class="explore-empty" id="exploreEmpty" hidden>검색 결과가 없어요. 다른 이름으로 찾아보세요.</div>' +
    '</section>';
  }
  function initExplore() {
    var tabs = $$('#homeCatTabs .cat-tab');
    var listEl = $('#homeToolList');
    var emptyEl = $('#exploreEmpty');
    var input = $('#exploreSearch');
    if (!listEl) return;
    var cat = 'all';
    function apply() {
      var q = input ? input.value.trim() : '';
      var list = q ? searchTools(q) : TS.toolsInCat(cat);
      var shown = q ? list.slice(0, 8) : list.slice(0, 5);
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-cat') === cat ? 'true' : 'false'); });
      listEl.innerHTML = shown.map(function (t, i) { return toolRowHTML(t, i, false); }).join('');
      if (emptyEl) emptyEl.hidden = shown.length > 0;
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        cat = t.getAttribute('data-cat');
        if (input) input.value = '';
        apply();
      });
    });
    if (input) input.addEventListener('input', apply);
    apply();
  }

  /* ---------- 홈: 시리즈스냅 스포트라이트 카드 ---------- */
  function flowListHTML() {
    return TS.FLOWS.map(function (fl, i) {
      var links = fl.steps.map(function (id) {
        var t = TS.toolById(id);
        return t ? '<a href="#/tool/' + t.id + '">' + esc(t.short) + '</a>' : '';
      }).filter(Boolean).join('<span class="flow-sep" aria-hidden="true">›</span>');
      return '<li class="flow-row"><span class="flow-idx">' + (i + 1) + '</span><div class="flow-main"><span class="flow-title">' + esc(fl.title) + '</span><span class="flow-links">' + links + '</span></div></li>';
    }).join('');
  }
  function spotlightHTML() {
    return '<section class="card spotlight" id="familySpotlight" aria-labelledby="spotTitle">' +
      '<div class="spot-head">' +
        '<span class="spot-kicker">SERIESSNAP</span>' +
        '<h2 id="spotTitle">시리즈스냅이 만든 실무 앱</h2>' +
        '<p>툴스냅과 함께 쓰면 좋은 시리즈스냅 서비스예요.</p>' +
      '</div>' +
      '<div class="spot-cols">' +
        '<div class="spot-list">' + TS.FAMILY.map(function (f) {
          return '<a class="spot-row" href="' + f.url + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="tile ' + f.color + '">' + TS.icon(f.icon) + '</span>' +
            '<span class="spot-main"><strong>' + esc(f.name) + '</strong><small>' + esc(f.short) + '</small></span>' +
            TS.icon('external', 'spot-ext') + '</a>';
        }).join('') + '</div>' +
        '<div class="flow-block"><h3>추천 동선</h3><ol class="flow-list">' + flowListHTML() + '</ol></div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- 홈 ---------- */
  function renderHome() {
    setMeta('툴스냅 (ToolSnap) — 셀러·블로거·마케터를 위한 무료 실무 도구 18종',
      '스마트스토어·쿠팡 마진 계산, 광고비 ROAS, 실시간 급상승·연관 키워드, 상품명 금지어 점검, 단어 빈도 분석, 정산일 계산, 카드뉴스 4:5, 부가세·종합소득세, 블로그 글자수, UTM, 이미지 리사이즈까지. 설치·로그인 없이 브라우저에서 바로 쓰는 무료 실무 도구 18종.');

    app.innerHTML = heroHTML() +
      '<div class="home-grid">' + quickCalcHTML() + exploreCardHTML() + '</div>' +
      spotlightHTML();

    initHero();
    initQuickCalc();
    initExplore();
    window.scrollTo(0, 0);
  }

  /* ---------- 카테고리(전체 도구) 페이지 ---------- */
  function renderToolsPage(catId) {
    var cat = TS.catById(catId);
    var isAll = cat.id === 'all';
    var list = TS.toolsInCat(cat.id);
    setMeta((isAll ? '전체 도구' : cat.name + ' 도구') + ' — 툴스냅',
      (isAll ? TS.CATEGORIES[0].desc : cat.desc + ' 무료 도구') + ' — 툴스냅(ToolSnap)');
    app.innerHTML =
      '<header class="page-head"><h1>' + esc(isAll ? '전체 도구' : cat.name) + '</h1>' +
        '<p>' + esc(isAll ? '무료 실무 도구 ' + TS.TOOLS.length + '종 · 설치·로그인 없이 바로' : cat.desc + ' · ' + list.length + '개') + '</p></header>' +
      '<section class="card explore" id="toolsCard" aria-label="도구 목록">' +
        '<div class="explore-search">' + TS.icon('search') +
          '<input class="explore-input" id="toolsSearch" type="search" placeholder="이름으로 도구 찾기" aria-label="이름으로 도구 찾기" autocomplete="off" spellcheck="false"></div>' +
        '<div class="cat-icon-tabs" id="toolsCatTabs" role="tablist" aria-label="업무별 분류">' +
          TS.CATEGORIES.map(function (c) { return catTabHTML(c, c.id === cat.id, true); }).join('') +
        '</div>' +
        '<ol class="tool-rows rich" id="toolsPageGrid">' + list.map(function (t, i) { return toolRowHTML(t, i, true); }).join('') + '</ol>' +
        '<div class="explore-empty" id="toolsEmpty" hidden>검색 결과가 없어요. 다른 이름으로 찾아보세요.</div>' +
      '</section>';
    var input = $('#toolsSearch');
    var grid = $('#toolsPageGrid');
    var empty = $('#toolsEmpty');
    if (input) input.addEventListener('input', function () {
      var q = input.value.trim();
      var res = q ? list.filter(function (t) { return searchTools(q).indexOf(t) !== -1; }) : list;
      grid.innerHTML = res.map(function (t, i) { return toolRowHTML(t, i, true); }).join('');
      empty.hidden = res.length > 0;
    });
    window.scrollTo(0, 0);
  }

  /* ---------- 계산기 탭 페이지 ---------- */
  function renderCalcPage() {
    setMeta('빠른 계산기 — 툴스냅', '마진·수수료 계산과 광고비 ROAS 계산을 브라우저에서 바로. 판매가 역산, 할인율, 부가세 계산기까지.');
    var others = ['settlement-calc', 'tax-calc', 'reverse-price', 'discount', 'vat'];
    app.innerHTML =
      '<header class="page-head"><h1>계산기</h1><p>숫자만 넣으면 바로 계산되는 실무 계산기예요.</p></header>' +
      quickCalcHTML() +
      '<section class="card" id="moreCalcs" aria-labelledby="moreCalcsTitle" style="margin-top:12px">' +
        '<div class="card-head"><h2 id="moreCalcsTitle">다른 계산기</h2>' +
          '<a class="more-link" href="#/tools">전체 도구' + TS.icon('chevronRight') + '</a></div>' +
        '<ol class="tool-rows rich">' + others.map(function (id, i) { return toolRowHTML(TS.toolById(id), i, true); }).join('') + '</ol>' +
      '</section>';
    initQuickCalc();
    window.scrollTo(0, 0);
  }

  /* ---------- 패밀리 탭 페이지 ---------- */
  function renderFamilyPage() {
    setMeta('시리즈스냅 패밀리 — 툴스냅', '툴스냅과 함께 쓰면 좋은 시리즈스냅 서비스: AppRadar, PlanDesk, PackLoop, 갓생지도.');
    app.innerHTML =
      '<header class="page-head"><h1>시리즈스냅 패밀리</h1><p>같은 팀이 직접 만들고 운영하는 실무 서비스예요.</p></header>' +
      '<section class="card" id="familyList" aria-label="시리즈스냅 패밀리 목록">' +
        '<ol class="family-rows">' + TS.FAMILY.map(function (f) {
          return '<li><a class="family-row" href="' + f.url + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="tile ' + f.color + '">' + TS.icon(f.icon) + '</span>' +
            '<span class="row-main"><span class="row-name">' + esc(f.name) + ' <em>' + esc(f.ko) + '</em></span>' +
            '<span class="row-desc">' + esc(f.desc) + '</span>' +
            '<span class="family-url">' + esc(f.url.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</span></span>' +
            TS.icon('external', 'spot-ext') + '</a></li>';
        }).join('') + '</ol>' +
      '</section>' +
      '<section class="card" id="flowCard" aria-labelledby="flowCardTitle" style="margin-top:12px">' +
        '<div class="card-head"><h2 id="flowCardTitle">추천 동선</h2></div>' +
        '<ol class="flow-list">' + flowListHTML() + '</ol>' +
      '</section>' +
      '<section class="card contact-card" aria-labelledby="contactTitle" style="margin-top:12px">' +
        '<div class="card-head"><h2 id="contactTitle">스폰서·제휴 문의</h2></div>' +
        '<p class="contact-p">배너·제휴 문의는 메일로 보내 주세요. <a href="mailto:' + TS.BRAND.email + '?subject=%5B%ED%88%B4%EC%8A%A4%EB%83%85%5D%20%EC%8A%A4%ED%8F%B0%EC%84%9C%20%EB%B0%B0%EB%84%88%20%EB%AC%B8%EC%9D%98">' + TS.BRAND.email + '</a></p>' +
      '</section>';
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
        '<a href="#/">도구홈</a><span class="sep">/</span><a href="#/tools">카테고리</a><span class="sep">/</span>' +
        '<a href="#/tools/' + t.cats[0] + '">' + esc(catName(t.cats[0])) + '</a><span class="sep">/</span>' +
        '<span class="cur">' + esc(t.short) + '</span>' +
      '</nav>' +
      '<header class="tool-head">' +
        '<span class="tile ' + t.color + '">' + TS.icon(t.icon) + '</span>' +
        '<div><h1>' + esc(t.name) + '</h1><p>' + esc(t.desc) + '</p></div>' +
      '</header>' +
      render() +
      '<section class="card related-card" aria-labelledby="relatedTitle">' +
        '<div class="card-head"><h2 id="relatedTitle">다른 도구도 써 보세요</h2></div>' +
        '<ol class="tool-rows rich">' + related.map(function (x, i) { return toolRowHTML(x, i, true); }).join('') + '</ol>' +
      '</section>';
    if (TS.TOOL_INIT && TS.TOOL_INIT[t.id]) TS.TOOL_INIT[t.id](app);
    window.scrollTo(0, 0);
  }

  function renderNotFound(msg) {
    setMeta('페이지를 찾을 수 없습니다 — 툴스냅');
    app.innerHTML = '<div class="notfound"><span class="tile slate">' + TS.icon('alert') + '</span><h1>페이지를 찾을 수 없어요</h1><p>' + esc(msg || '주소를 다시 확인하거나 도구홈에서 도구를 골라 주세요.') + '</p>' +
      '<div class="action-row"><a class="btn btn-primary" href="#/">도구홈으로</a><a class="btn btn-ghost" href="#/tools">전체 도구 보기</a></div></div>';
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
    var active = 'home';
    if (r.segs.length === 0) active = 'home';
    else if (r.segs[0] === 'tools' || r.segs[0] === 'tool') active = 'tools';
    else if (r.segs[0] === 'calc') active = 'calc';
    else if (r.segs[0] === 'family') active = 'family';
    else active = '';
    $$('[data-tab]').forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-tab') === active); });
  }
  function render() {
    var r = currentRoute();
    if (!r) return;
    var segs = r.segs;
    if (segs.length === 0) renderHome();
    else if (segs[0] === 'tools') renderToolsPage(segs[1] || 'all');
    else if (segs[0] === 'tool' && segs[1]) renderToolPage(segs[1]);
    else if (segs[0] === 'calc') renderCalcPage();
    else if (segs[0] === 'family') renderFamilyPage();
    else renderNotFound();
    updateNav(r);
  }
  renderNav();
  window.addEventListener('hashchange', render);
  render();
})();
