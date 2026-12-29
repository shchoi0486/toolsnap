/* 툴스냅 — 앱 셸: 공용 도우미, 테마, 도구 검색(홈·모달), 도구 UI 마운트
   페이지는 정적 HTML(클린 URL)로 서빙되고, 이 스크립트는 검색·테마·도구 입력 UI만 붙입니다. */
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

  /* ---------- 도구 검색 ---------- */
  function groupName(g) { return g === 'core' ? '핵심 도구' : '기타'; }
  function searchTools(q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return TS.TOOLS.slice();
    var terms = q.split(/\s+/).filter(Boolean);
    var scored = [];
    TS.TOOLS.forEach(function (t) {
      var nameL = t.name.toLowerCase(), shortL = t.short.toLowerCase();
      var hay = [nameL, shortL, t.desc.toLowerCase(), t.keywords.join(' ').toLowerCase(), groupName(t.group).toLowerCase()].join(' ');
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
  function toolHref(t) { return '/tool/' + t.id; }
  function qrItemHTML(t, hi) {
    return '<li class="qr-item' + (hi ? ' is-hi' : '') + '" role="option"><a href="' + toolHref(t) + '" data-tool-link="' + t.id + '">' +
      '<span class="tile ' + t.color + '">' + TS.icon(t.icon) + '</span>' +
      '<span class="qr-main"><span class="qr-name">' + esc(t.name) + '</span>' +
      '<span class="qr-desc">' + esc(t.short) + ' · ' + esc(groupName(t.group)) + '</span></span>' +
      TS.icon('chevronRight', 'row-chev') + '</a></li>';
  }

  /* ---------- 검색 모달 ---------- */
  var modal = document.getElementById('searchModal');
  var modalInput = document.getElementById('searchModalInput');
  var modalResults = document.getElementById('searchModalResults');
  var modalHi = 0;
  function modalList(q) { return searchTools(q).slice(0, 12); }
  function renderModal(q) {
    if (!modalResults) return;
    var list = modalList(q);
    modalHi = 0;
    if (!list.length) {
      modalResults.innerHTML = '<div class="modal-empty">일치하는 도구가 없어요.<br>예: 마진, 정산일, 금칙어, 글자수, UTM</div>';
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
        if (list.length) { closeSearch(); location.href = toolHref(list[clamp(modalHi, 0, list.length - 1)]); }
      } else if (e.key === 'Escape') { closeSearch(); }
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (e.key === '/' && !typing && modal.hasAttribute('hidden')) { e.preventDefault(); openSearch(); }
      if (e.key === 'Escape' && !modal.hasAttribute('hidden')) closeSearch();
    });
  }

  /* ---------- 홈: 도구 검색 입력창 하나 ---------- */
  function initHero() {
    var form = document.getElementById('heroForm');
    var card = document.getElementById('heroSearchCard');
    var input = document.getElementById('heroInput');
    var results = document.getElementById('heroResults');
    if (!form || !input || !results) return;

    function showFind(q) {
      if (!q.trim()) { results.innerHTML = ''; return; }
      var list = searchTools(q);
      if (!list.length) {
        results.innerHTML = '<div class="qr-empty">일치하는 도구가 없어요. <a href="/tools">전체 도구 보기 →</a></div>';
        return;
      }
      results.innerHTML = '<div class="qr-head"><span>도구 <b>' + list.length + '개</b> 찾음</span><span>Enter로 첫 번째 도구 열기</span></div>' +
        '<ul class="qr-list" role="listbox">' + list.slice(0, 6).map(function (t, i) { return qrItemHTML(t, i === 0); }).join('') + '</ul>';
    }
    input.addEventListener('input', function () { showFind(input.value); });
    input.addEventListener('focus', function () { if (card) card.classList.add('is-focus'); });
    input.addEventListener('blur', function () { if (card) card.classList.remove('is-focus'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) {
        var sec = document.getElementById('allTools');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var list = searchTools(q);
      if (!list.length) { showFind(q); return; }
      location.href = toolHref(list[0]);
    });
  }

  /* ---------- 도구 페이지: 정적 안내 아래에 입력 UI 마운트 ---------- */
  function initTool() {
    var mount = document.getElementById('toolMount');
    if (!mount) return;
    var id = document.body.getAttribute('data-tool');
    var t = TS.toolById(id);
    if (!t) return;
    var items = (t.ui || []).filter(function (u) { return TS.TOOL_HTML && TS.TOOL_HTML[u.key]; });
    if (!items.length) return;
    if (items.length === 1) {
      mount.innerHTML = '<div class="tool-panel" data-ui-key="' + items[0].key + '">' + TS.TOOL_HTML[items[0].key]() + '</div>';
      var el = mount.querySelector('.tool-panel');
      if (TS.TOOL_INIT && TS.TOOL_INIT[items[0].key]) TS.TOOL_INIT[items[0].key](el);
      return;
    }
    var tabsHtml = '<div class="tool-tabs" role="tablist" aria-label="' + esc(t.short) + ' 계산 종류">' +
      items.map(function (u, i) { return '<button type="button" class="tool-tab" role="tab" data-ui-tab="' + u.key + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + esc(u.label) + '</button>'; }).join('') +
      '</div>';
    var panelsHtml = items.map(function (u, i) {
      return '<div class="tool-panel" role="tabpanel" data-ui-panel="' + u.key + '"' + (i === 0 ? '' : ' hidden') + '>' + TS.TOOL_HTML[u.key]() + '</div>';
    }).join('');
    mount.innerHTML = tabsHtml + panelsHtml;
    var tabs = $$('.tool-tab', mount);
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-ui-tab');
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        $$('[data-ui-panel]', mount).forEach(function (p) { p.hidden = p.getAttribute('data-ui-panel') !== key; });
      });
    });
    items.forEach(function (u) {
      var panel = mount.querySelector('[data-ui-panel="' + u.key + '"]');
      if (panel && TS.TOOL_INIT && TS.TOOL_INIT[u.key]) TS.TOOL_INIT[u.key](panel);
    });
  }

  initHero();
  initTool();
})();
