/* 툴스냅 — 실무 도구: 상품명 금지어 점검(forbidden-check) · 단어 빈도(word-freq) */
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
  function fnum(n, d) {
    if (!isFinite(n)) return '—';
    var p = Math.pow(10, d == null ? 0 : d);
    return (Math.round(n * p) / p).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d });
  }
  function todayStamp() {
    var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function csvCell(s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; }
  function downloadCsv(name, rows) {
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    TS.downloadText(name, csv, 'text/csv;charset=utf-8');
  }
  function fetchJson(url) {
    return fetch(url, { headers: { accept: 'application/json' } }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        if (!res.ok || !data) {
          var msg = (data && (data.error || data.notice)) || ('HTTP ' + res.status);
          var err = new Error(msg);
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }
  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* =========================================================
  /* =========================================================
     상품명 금지어·과장광고 점검기 (forbidden-check)
     — 표시광고법·식품표시광고법·화장품법·의료기기법 + 플랫폼 특수문자/중복 점검
     ========================================================= */
  var FC_RULES = [
    {
      id: 'general', label: '일반 과장·절대 표현', level: 'bad',
      desc: '표시광고법 제3조 — 객관적 근거 없는 최상급·절대적 표현은 과대광고로 제재될 수 있어요.',
      items: [
        ['최고급', '고급'], ['최고', '뛰어난'], ['최상급', '우수한'], ['최상', '우수한'], ['제일', '가장 뛰어난'], ['최강', '강력한'],
        ['최저가 보장', '합리적 가격'], ['최저가', '합리적 가격'], ['100%', '높은'], ['완벽', '꼼꼼한'], ['만능', '다용도'], ['무조건', '안심하고'],
        ['절대', '믿을 수 있는'], ['영구적', '오래 가는'], ['영구', '오래 가는'], ['반영구', '오래 가는'], ['평생 보장', '오래 가는'], ['평생', '오래 가는'],
        ['특효', '도움'], ['기적', '놀라운'], ['신비', ''], ['마법', ''], ['즉시', '빠른'], ['단번에', '간편하게'], ['단숨에', '간편하게'],
        ['유일무이', '차별화된'], ['유일', '차별화된'], ['최초', '새로운'], ['국내 1위', '인기'], ['국내1위', '인기'], ['세계 1위', '인기'], ['세계1위', '인기'],
        ['판매 1위', '인기'], ['판매1위', '인기'], ['1위 보장', '인기'], ['1위', '인기'],
        ['부작용 없음', '순한 사용감'], ['부작용 無', '순한 사용감'], ['무자극', '순한'], ['완전 안전', '안심'], ['안전 보장', '안심'],
        ['만족 보장', '만족'], ['환불 보장', '환불 가능'], ['정품 보장', '정품'], ['보장', '약속'], ['파격', '알뜰'], ['초특가', '할인가'], ['대박', '알찬'],
        ['폭발', ''], ['미쳤다', ''], ['무료', '0원'], ['공짜', '0원']
      ]
    },
    {
      id: 'food', label: '식품·건강기능식품 질병 예방·치료 표현', level: 'bad',
      desc: '식품표시광고법 제8조 — 일반식품에 질병의 예방·치료 효과를 표방하면 금지됩니다. 건강기능식품은 별도 기능성 심사·인정 범위만 표시할 수 있어요.',
      items: [
        ['완치', '관리'], ['치료', '관리'], ['치유', '회복'], ['예방', '관리'], ['항암', ''], ['암 예방', ''], ['암 치료', ''],
        ['면역력 상승', '건강 관리'], ['면역력', '건강 관리'], ['혈압', '컨디션'], ['혈당', '컨디션'], ['당뇨', ''], ['콜레스테롤', ''], ['중성지방', ''],
        ['고지혈증', ''], ['동맥경화', ''], ['뇌졸중', ''], ['심근경색', ''], ['비염', ''], ['천식', ''], ['위염', ''], ['역류성식도염', ''], ['변비', ''], ['설사', ''],
        ['숙취 해소', ''], ['숙취', ''], ['간 보호', ''], ['간 건강', ''], ['간염', ''], ['지방간', ''],
        ['피로 회복', '활력'], ['정력', '활력'], ['발기', ''], ['조루', ''], ['탈모 예방', '모발 관리'], ['탈모', '모발 관리'], ['발모', ''], ['흰머리', ''], ['새치', ''],
        ['노화 방지', '탄탄한 관리'], ['노화 억제', ''], ['항노화', ''], ['다이어트', '체중 관리'], ['체지방 감소', '체중 관리'], ['뱃살', ''], ['요요', ''],
        ['키 크는', ''], ['키 성장', ''], ['성장', ''], ['집중력', ''], ['기억력', ''], ['치매', ''], ['우울증', ''], ['불면증', ''], ['숙면', ''],
        ['진통', ''], ['소염', ''], ['항균', ''], ['항바이러스', ''], ['항염', ''], ['해독', ''], ['독소', ''], ['디톡스', ''], ['혈액순환', ''], ['혈관 청소', ''],
        ['인슐린', ''], ['의약품', ''], ['처방', ''], ['약효', ''], ['복용', '섭취']
      ]
    },
    {
      id: 'cosmetic', label: '화장품·의약품 오인 표현', level: 'bad',
      desc: '화장품법 제13조 — 질병을 치료·완화하거나 의약품으로 오인시키는 효능·효과 표시는 금지됩니다. 기능성 화장품(미백·주름개선·자외선차단 등)은 심사·보고 후에만 표시할 수 있어요.',
      items: [
        ['여드름 치료', '트러블 케어'], ['여드름 흉터', '트러블 케어'], ['좁쌀 여드름', '트러블 케어'], ['흉터 치료', '진정 케어'], ['상처 치료', '진정 케어'],
        ['아토피', '민감성 케어'], ['피부 재생', '탄력 케어'], ['세포 재생', ''], ['재생', '탄력 케어'], ['줄기세포', ''], ['필러', ''], ['보톡스', ''],
        ['리프팅', '탄력 케어'], ['주름 제거', '탄력 케어'], ['주름개선', '탄력 케어'], ['주름 개선', '탄력 케어'], ['기미 제거', '톤업'], ['잡티 제거', '톤업'],
        ['블랙헤드 제거', '모공 케어'], ['피부암', ''], ['피부염', ''], ['건선', ''], ['무좀', ''], ['독소 배출', ''], ['피부 청소', '클렌징'], ['모공 청소', '모공 케어'],
        ['살균', ''], ['소독', ''], ['방부', ''], ['피부과 처방', ''], ['병원용', ''], ['압출', ''], ['미백', '브라이트닝'], ['탈색', ''], ['염색약', ''],
        ['셀룰라이트', '탄력 케어'], ['슬리밍', '탄력 케어']
      ]
    },
    {
      id: 'medical', label: '의료기기·전문가 추천 오인 표현', level: 'bad',
      desc: '의료기기법·표시광고법 — 일반 상품을 의료기기로 오인시키거나 근거 없는 전문가 추천·인증을 표방하면 제재 대상입니다.',
      items: [
        ['치료기', ''], ['의료기기', ''], ['의료용', ''], ['진단기', ''], ['진단', ''], ['의사 추천', ''], ['전문의 추천', ''], ['의대 교수 추천', ''],
        ['임상 완료', ''], ['임상 시험', ''], ['FDA 승인', ''], ['식약처 허가', ''], ['식약처 인증', ''], ['특허 받은', ''], ['1등급 의료기기', '']
      ]
    },
    {
      id: 'platform', label: '가격·실적 과장 표현', level: 'warn',
      desc: '플랫폼 정책·표시광고법 — 근거 자료가 없는 실적·순위·가격 과장은 주의가 필요해요.',
      items: [
        ['역대급', ''], ['역대 최저', ''], ['역대 최고', ''], ['사상 최저', ''], ['사상 최고', ''], ['최다 판매', ''], ['누적 판매 1위', ''],
        ['국민 상품', ''], ['인기 폭발', ''], ['강력 추천', '추천'], ['강추', '추천'], ['품절 대란', ''], ['한정 수량', ''], ['마감 임박', '']
      ]
    }
  ];
  var FC_DICT = (function () {
    var map = {}; // lower term -> { term, alt, rule, level }
    FC_RULES.forEach(function (rule) {
      rule.items.forEach(function (pair) {
        var term = pair[0], key = term.toLowerCase();
        if (map[key]) return; // 같은 단어는 먼저 정의된 분류만 사용
        map[key] = { term: term, alt: pair[1], rule: rule.id, ruleLabel: rule.label, level: rule.level };
      });
    });
    return map;
  })();
  var FC_TERMS = Object.keys(FC_DICT).map(function (k) { return FC_DICT[k].term; }).sort(function (a, b) { return b.length - a.length; });
  var FC_RE = new RegExp(FC_TERMS.map(escapeRe).join('|'), 'gi');
  var FC_SPECIAL_RE = /[^가-힣a-zA-Z0-9\s,.()\[\]/+\-&%]/g;

  function fcAnalyze(text) {
    var raw = String(text || '');
    var matches = [];
    var counts = {};
    FC_RE.lastIndex = 0;
    var m;
    while ((m = FC_RE.exec(raw)) !== null) {
      if (m[0].length === 0) { FC_RE.lastIndex++; continue; }
      var d = FC_DICT[m[0].toLowerCase()];
      if (!d) continue;
      counts[d.rule] = (counts[d.rule] || 0) + 1;
      matches.push({ term: d.term, alt: d.alt, rule: d.rule, ruleLabel: d.ruleLabel, level: d.level, index: m.index, length: m[0].length });
    }
    // 하이라이트 HTML (겹치는 매치는 먼저 나온 것만)
    var html = '', pos = 0;
    matches.forEach(function (x) {
      if (x.index < pos) return;
      html += esc(raw.slice(pos, x.index));
      html += '<mark class="fc-hl fc-' + x.level + '" title="' + esc(x.ruleLabel) + '">' + esc(raw.slice(x.index, x.index + x.length)) + '</mark>';
      pos = x.index + x.length;
    });
    html += esc(raw.slice(pos));

    // 불필요한 특수문자
    var spMap = {}, sm;
    FC_SPECIAL_RE.lastIndex = 0;
    while ((sm = FC_SPECIAL_RE.exec(raw)) !== null) spMap[sm[0]] = (spMap[sm[0]] || 0) + 1;
    var specials = Object.keys(spMap).map(function (ch) { return { ch: ch, count: spMap[ch] }; }).sort(function (a, b) { return b.count - a.count; });

    // 중복 어절 + 같은 말 붙여쓰기 반복 (완전완전)
    var tokens = (raw.toLowerCase().match(/[가-힣]{2,}|[a-z]{2,}[a-z0-9]*|\d{2,}/g) || []);
    var tcount = {}, dups = [];
    tokens.forEach(function (w) { tcount[w] = (tcount[w] || 0) + 1; });
    Object.keys(tcount).forEach(function (w) { if (tcount[w] > 1) dups.push({ word: w, count: tcount[w] }); });
    dups.sort(function (a, b) { return b.count - a.count; });
    var repeatRe = /([가-힣]{2,5})\1+/g, rm, repeats = [];
    while ((rm = repeatRe.exec(raw)) !== null) repeats.push(rm[0]);

    // 수정안
    var suggested = raw.replace(FC_RE, function (mm) {
      var d = FC_DICT[String(mm).toLowerCase()];
      if (!d) return mm;
      return d.alt == null ? '' : d.alt;
    }).replace(FC_SPECIAL_RE, ' ').replace(/\s+/g, ' ').trim();
    // 연속 중복 어절 하나만 남기기
    var words = suggested.split(' ').filter(Boolean), dedup = [];
    words.forEach(function (w) { if (!dedup.length || dedup[dedup.length - 1].toLowerCase() !== w.toLowerCase()) dedup.push(w); });
    suggested = dedup.join(' ');

    return { raw: raw, matches: matches, counts: counts, html: html, specials: specials, dups: dups, repeats: repeats, suggested: suggested };
  }
  TS.fcAnalyze = fcAnalyze;

  HTML['forbidden-check'] = function () {
    var sample = '최고급 천연 마스크팩 100% 완벽 밀착! 여드름 치료 · 피부 재생 특효 / 부작용 없음 최저가 보장!!';
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>상품명·문구 입력</h2><span><button type="button" class="link-btn" id="fc-example">예시</button> · <button type="button" class="link-btn" id="fc-clear">비우기</button></span></div>' +
        '<label class="field"><span class="field-label">점검할 상품명 또는 광고 문구 <span class="opt">입력 즉시 진단</span></span>' +
          '<textarea class="textarea" id="fc-text" rows="4" spellcheck="false" placeholder="예) 최고급 천연 마스크팩 100% 완벽 밀착!">' + esc(sample) + '</textarea></label>' +
        '<div class="field"><span class="field-label">위험 표현 하이라이트</span><div class="fc-preview" id="fc-preview"></div></div>' +
        '<div class="field"><span class="field-label">수정안 미리보기</span><div class="suggest-box" id="fc-suggest-box"><div id="fc-suggest-text"></div></div></div>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="fc-apply">' + TS.icon('refresh') + '수정안 적용</button>' +
          '<button type="button" class="btn btn-soft btn-sm" id="fc-suggest-copy">' + TS.icon('copy') + '수정안 복사</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="fc-copy">' + TS.icon('clipboardCheck') + '진단 결과 복사</button>' +
        '</div>' +
        '<div class="note">점검 기준: 표시광고법 제3조(거짓·과장 광고 금지), 식품표시광고법 제8조(질병 예방·치료 표방 금지), 화장품법 제13조(의약품 오인 표시 금지), 의료기기법, 네이버·쿠팡 상품명 정책의 일반 금지 사례를 참고한 자동 점검입니다. 기능성 화장품·건강기능식품·의료기기는 별도 심사·허가 표시를 확인하세요. 최종 판단은 각 플랫폼 심의·판매자센터 기준입니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>점검 결과</h3><span class="badge badge-muted" id="fc-badge">대기</span></div>' +
        '<div id="fc-summary"></div>' +
        '<div id="fc-checks"></div>' +
        '<div class="note" id="fc-note">입력한 문구는 브라우저에서만 검사합니다.</div>' +
      '</section>' +
      '</div>';
  };
  INIT['forbidden-check'] = function (root) {
    var textEl = $(root, '#fc-text'), lastText = '', badge = $(root, '#fc-badge');
    function item(iconName, cls, title, badgeCls, badgeText, desc, extra) {
      var color = cls === 'ok' ? 'var(--green)' : cls === 'warn' ? 'var(--amber)' : cls === 'bad' ? 'var(--red)' : 'var(--muted)';
      return '<div class="check-item"><span class="ci-icon" style="color:' + color + '">' + TS.icon(iconName) + '</span>' +
        '<div class="ci-body"><div class="ci-title"><span>' + title + '</span><span class="badge ' + badgeCls + '">' + badgeText + '</span></div>' +
        (desc ? '<div class="ci-desc">' + desc + '</div>' : '') + (extra || '') + '</div></div>';
    }
    function calc() {
      var text = textEl.value;
      var r = fcAnalyze(text);
      $(root, '#fc-preview').innerHTML = text.trim() ? r.html : '<span class="field-hint">문구를 입력하면 위험 표현이 빨간색·노란색으로 표시됩니다.</span>';
      var sugEl = $(root, '#fc-suggest-text');
      var changed = r.suggested && r.suggested !== text.trim();
      sugEl.textContent = changed ? r.suggested : (text.trim() ? text.trim() : '—');
      $(root, '#fc-apply').disabled = !changed;

      var badTotal = 0, warnTotal = 0;
      FC_RULES.forEach(function (rule) { var c = r.counts[rule.id] || 0; if (c) { if (rule.level === 'bad') badTotal += c; else warnTotal += c; } });

      var html = '';
      if (!text.trim()) {
        html = '<div class="callout info">' + TS.icon('info') + '<span>상품명을 입력하면 금지어·과장 표현·특수문자·중복 어절을 분류별로 바로 진단합니다.</span></div>';
      } else if (!r.matches.length && !r.specials.length && !r.dups.length && !r.repeats.length) {
        html = '<div class="callout ok">' + TS.icon('check') + '<span>금지어·과장 표현·불필요한 특수문자·중복 어절이 발견되지 않았습니다. 다만 표시 내용이 사실과 일치하는지 최종 확인하세요.</span></div>';
      } else {
        html = '<div class="callout ' + (badTotal ? 'bad' : 'warn') + '">' + TS.icon('alert') + '<span>위험 표현 <b>' + (badTotal + warnTotal) + '건</b> 발견' +
          (badTotal ? ' — 그중 제재 위험이 큰 표현 ' + badTotal + '건' : '') + '. 아래에서 추천 대안으로 바꿔 보세요.</span></div>';
      }
      html += '<div class="chips" style="margin-top:8px">';
      FC_RULES.forEach(function (rule) {
        var c = r.counts[rule.id] || 0;
        if (!c) return;
        var found = [], seen = {};
        r.matches.forEach(function (mt) { if (mt.rule === rule.id && !seen[mt.term]) { seen[mt.term] = 1; found.push(mt); } });
        html += item('alert', rule.level, esc(rule.label), rule.level === 'bad' ? 'badge-bad' : 'badge-warn', c + '건', esc(rule.desc),
          '<div class="chips" style="margin-top:6px">' + found.map(function (mt) {
            return '<span class="chip ' + (rule.level === 'bad' ? 'danger' : 'warn') + '">' + esc(mt.term) + ' → ' + (mt.alt ? esc(mt.alt) : '삭제') + '</span>';
          }).join('') + '</div>');
      });
      if (r.specials.length) {
        html += item('alert', 'warn', '불필요한 특수문자·이모지', 'badge-warn', r.specials.length + '종',
          '허용 기호( , . ( ) [ ] / + - & % ) 외의 기호는 검색 노출에 도움이 되지 않고 상품명 정책 위반 사유가 될 수 있어요.',
          '<div class="chips" style="margin-top:6px">' + r.specials.map(function (s) { return '<span class="chip warn">' + esc(s.ch === ' ' ? '공백' : s.ch) + ' ×' + s.count + '</span>'; }).join('') + '</div>');
      }
      if (r.dups.length) {
        html += item('alert', 'warn', '중복 어절', 'badge-warn', r.dups.length + '개',
          '두 번 이상 반복된 단어는 빼면 상품명이 더 깔끔해지고 글자수도 절약됩니다.',
          '<div class="chips" style="margin-top:6px">' + r.dups.map(function (d) { return '<span class="chip warn">' + esc(d.word) + ' ×' + d.count + '</span>'; }).join('') + '</div>');
      }
      if (r.repeats.length) {
        html += item('alert', 'warn', '같은 말 붙여쓰기 반복', 'badge-warn', r.repeats.length + '개',
          '예: 완전완전 → 완전. 한 번만 쓰는 편이 자연스럽습니다.',
          '<div class="chips" style="margin-top:6px">' + r.repeats.map(function (w) { return '<span class="chip warn">' + esc(w) + '</span>'; }).join('') + '</div>');
      }
      // 특수문자만 있고 통과인 경우에도 표시
      html += '</div>';
      $(root, '#fc-checks').innerHTML = html;

      if (!text.trim()) { badge.textContent = '대기'; badge.className = 'badge badge-muted'; }
      else if (badTotal > 0) { badge.textContent = '개선 필요 ' + (badTotal + warnTotal) + '건'; badge.className = 'badge badge-bad'; }
      else if (warnTotal > 0 || r.specials.length || r.dups.length || r.repeats.length) { badge.textContent = '주의 ' + (warnTotal + r.specials.length + r.dups.length + r.repeats.length) + '건'; badge.className = 'badge badge-warn'; }
      else { badge.textContent = '통과 ✓'; badge.className = 'badge badge-ok'; }

      var lines = ['[툴스냅 · 상품명 금지어 점검]'];
      lines.push('입력: ' + (text.trim() || '(없음)'));
      if (r.matches.length) {
        lines.push('위험 표현: ' + r.matches.map(function (mt) { return mt.term + (mt.alt ? '→' + mt.alt : '→삭제'); }).join(', '));
      }
      if (r.specials.length) lines.push('특수문자: ' + r.specials.map(function (s) { return s.ch + '×' + s.count; }).join(' '));
      if (r.dups.length) lines.push('중복 어절: ' + r.dups.map(function (d) { return d.word + '×' + d.count; }).join(', '));
      if (changed) lines.push('수정안: ' + r.suggested);
      lastText = lines.join('\n');
    }
    textEl.addEventListener('input', calc);
    $(root, '#fc-example').addEventListener('click', function () { textEl.value = '최고급 천연 마스크팩 100% 완벽 밀착! 여드름 치료 · 피부 재생 특효 / 부작용 없음 최저가 보장!!'; calc(); });
    $(root, '#fc-clear').addEventListener('click', function () { textEl.value = ''; calc(); textEl.focus(); });
    $(root, '#fc-apply').addEventListener('click', function () {
      var s = $(root, '#fc-suggest-text').textContent;
      if (s && s !== textEl.value.trim()) { textEl.value = s; calc(); TS.toast('수정안을 적용했어요'); }
    });
    $(root, '#fc-suggest-copy').addEventListener('click', function () { TS.copy($(root, '#fc-suggest-text').textContent, '수정안을 복사했어요'); });
    $(root, '#fc-copy').addEventListener('click', function () { TS.copy(lastText || '[툴스냅 · 상품명 금지어 점검]\n점검할 문구가 없어요.', '진단 결과를 복사했어요'); });
    calc();
  };

  /* =========================================================
     상품명·리뷰 단어 빈도 분석기 (word-freq)
     — 어절/조사 제거 토큰화 + 불용어 + 2어절 조합 + CSV
     ========================================================= */
  var WF_STOP = ['그리고', '하지만', '그래서', '그러나', '또는', '등등', '등을', '등의', '것을', '것은', '것이', '수가', '수도', '때문', '때문에', '있다', '있습니다', '없습니다', '합니다', '입니다', '하는', '있는', '없는', '되는', '에서', '으로', '에게', '까지', '부터', '보다', '처럼', '같은', '같이', '매우', '정말', '아주', '너무', '조금', '좀', '잘', '더', '가장', '많이', '다시', '이런', '그런', '저런', '위해', '위한', '대한', '통해', '경우', '그냥', '이제', '어떤', '무슨', '어디', '언제', '얼마나', '이렇게', '그렇게', '저렇게', '것들', '우리', '저희', '여러', '모든', '각각', '이미', '아직', '또한', '그래도', '그럼', '그러면', '해서', '하면', '해도', '하고', '하다', '됩니다', '드립니다', '때문입니다', '있어요', '없어요', '좋아요', '같아요', '해요', '이고', '이며', '해서요', '인데요', '는데', '으면', '면서'];
  var WF_JOSA = ['에서는', '으로는', '에게서', '한테서', '까지도', '부터는', '이라고', '라고는', '에서', '에게', '한테', '부터', '까지', '처럼', '보다', '으로', '하고', '이랑', '와는', '과는', '이나', '라도', '을', '를', '은', '는', '이', '가', '의', '에', '로', '와', '과', '도', '만'];

  function wfStripJosa(w) {
    if (!/[가-힣]/.test(w)) return w;
    for (var i = 0; i < WF_JOSA.length; i++) {
      var j = WF_JOSA[i];
      if (w.length - j.length >= 2 && w.slice(-j.length) === j) return w.slice(0, w.length - j.length);
    }
    return w;
  }
  function wfTokenize(text, opts) {
    var stopSet = {}, stops = WF_STOP.concat(opts.stops || []);
    stops.forEach(function (s) { s = String(s).toLowerCase().trim(); if (s) stopSet[s] = 1; });
    var uni = {}, bi = {}, total = 0, biTotal = 0, lines = 0, tokens = [];
    String(text || '').split(/\n+/).forEach(function (line) {
      if (!line.trim()) return;
      lines++;
      var raw = line.toLowerCase().replace(/[^가-힣a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
      var toks = raw.map(function (w) { return opts.josa ? wfStripJosa(w) : w; })
        .filter(function (w) { return w.length >= opts.min && !stopSet[w] && !/^\d+$/.test(w); });
      toks.forEach(function (w) { uni[w] = (uni[w] || 0) + 1; total++; tokens.push(w); });
      for (var i = 0; i < toks.length - 1; i++) {
        var k = toks[i] + ' ' + toks[i + 1];
        bi[k] = (bi[k] || 0) + 1; biTotal++;
      }
    });
    function toList(obj) {
      return Object.keys(obj).map(function (k) { return { word: k, count: obj[k], pct: total > 0 ? (obj[k] / total) * 100 : 0 }; })
        .sort(function (a, b) { return b.count - a.count || (a.word < b.word ? -1 : 1); });
    }
    var biList = Object.keys(bi).map(function (k) { return { word: k, count: bi[k], pct: biTotal > 0 ? (bi[k] / biTotal) * 100 : 0 }; })
      .sort(function (a, b) { return b.count - a.count || (a.word < b.word ? -1 : 1); })
      .filter(function (x) { return x.count > 1; });
    return { unigrams: toList(uni), bigrams: biList, total: total, unique: Object.keys(uni).length, biTotal: biTotal, lines: lines, tokens: tokens };
  }
  TS.wfTokenize = wfTokenize;

  HTML['word-freq'] = function () {
    var sample = [
      '경량 접이식 캠핑의자 각도조절 리클라이너',
      '다이소 캠핑의자 경량 휴대용 의자',
      '캠핑의자 추천 경량 각도조절 접이식 의자',
      '캠핑의자 블랙 경량 2kg 접이식',
      '리클라이너 캠핑의자 크림 경량 휴대용',
      '캠핑의자 추천 블랙 각도조절 의자',
      '배송이 빠르고 가벼워서 캠핑 갈 때 들고 다니기 좋아요 접이식 의자 최고',
      '경량이라 캠핑의자 치고 정말 가볍고 각도조절도 잘 돼요',
      '캠핑의자 디자인도 예쁘고 접이식이라 보관하기 편해요 배송 빠름',
      '리클라이너 기능이 있어서 낚시할 때도 편하게 쓰는 캠핑의자예요'
    ].join('\n');
    return '' +
      '<div class="tool-layout">' +
      '<section class="panel">' +
        '<div class="panel-title"><h2>상품명·리뷰 입력</h2><span><button type="button" class="link-btn" id="wf-example">예시</button> · <button type="button" class="link-btn" id="wf-clear">비우기</button></span></div>' +
        '<label class="field"><span class="field-label">텍스트 <span class="opt">한 줄에 상품명 1개 또는 리뷰 1개</span></span>' +
          '<textarea class="textarea" id="wf-text" rows="10" spellcheck="false" placeholder="경쟁 상품명이나 고객 리뷰를 줄 단위로 붙여넣으세요">' + esc(sample) + '</textarea></label>' +
        '<div class="field-row">' +
          '<label class="field"><span class="field-label">제외어 <span class="opt">쉼표로 구분</span></span>' +
            '<input class="input" id="wf-stop" type="text" value="배송, 빠르다, 정말, 너무, 진짜, 좋아요, 있어요" style="text-align:left" spellcheck="false" aria-label="제외어"></label>' +
          '<label class="field"><span class="field-label">최소 글자 수</span><select class="select" id="wf-min">' +
            '<option value="2" selected>2글자 이상</option><option value="3">3글자 이상</option><option value="1">1글자 이상</option></select></label>' +
        '</div>' +
        '<label class="check-line"><input type="checkbox" id="wf-josa" checked> 한국어 조사 제거 (예: 의자가 → 의자, 캠핑의자에 → 캠핑의자)</label>' +
        '<div class="action-row">' +
          '<button type="button" class="btn btn-primary btn-sm" id="wf-copy">' + TS.icon('copy') + '추천 키워드 복사</button>' +
          '<button type="button" class="btn btn-soft btn-sm" id="wf-csv">' + TS.icon('download') + 'CSV 저장</button>' +
        '</div>' +
        '<div class="note">브라우저에서만 분석합니다. 상품명은 어절 단위, 리뷰는 조사 제거·불용어 제외 후 단어로 셉니다. 2어절 조합은 같은 줄에서 이어 나온 단어만 묶습니다.</div>' +
      '</section>' +
      '<section class="panel result-panel" aria-live="polite">' +
        '<div class="panel-title"><h3>빈도 분석 결과</h3><span class="badge badge-muted" id="wf-badge">대기</span></div>' +
        '<div class="stat-grid three" style="margin-bottom:12px">' +
          '<div class="stat"><div class="s-label">분석 단어</div><div class="s-value" id="wf-stat-total">—</div></div>' +
          '<div class="stat accent"><div class="s-label">고유 단어</div><div class="s-value" id="wf-stat-unique">—</div></div>' +
          '<div class="stat"><div class="s-label">2어절 조합</div><div class="s-value" id="wf-stat-bi">—</div></div>' +
        '</div>' +
        '<div class="panel-title" style="margin-bottom:4px"><h3 style="font-size:15px">단어 TOP 30</h3><span class="hint">1어절 빈도</span></div>' +
        '<div id="wf-top" class="wf-top"></div>' +
        '<div class="panel-title" style="margin:14px 0 4px"><h3 style="font-size:15px">2어절 조합 TOP 20</h3><span class="hint">누르면 복사</span></div>' +
        '<div class="chips" id="wf-bigrams"></div>' +
      '</section>' +
      '</div>';
  };
  INIT['word-freq'] = function (root) {
    var textEl = $(root, '#wf-text'), stopEl = $(root, '#wf-stop'), minEl = $(root, '#wf-min'), josaEl = $(root, '#wf-josa');
    var state = { res: null };
    function stops() { return stopEl.value.split(/[,\n]+/).map(function (s) { return s.trim(); }).filter(Boolean); }
    function calc() {
      var min = parseInt(minEl.value, 10) || 2;
      var res = wfTokenize(textEl.value, { min: min, josa: josaEl.checked, stops: stops() });
      state.res = res;
      $(root, '#wf-stat-total').textContent = fnum(res.total) + '개';
      $(root, '#wf-stat-unique').textContent = fnum(res.unique) + '개';
      $(root, '#wf-stat-bi').textContent = fnum(res.bigrams.length) + '개';
      var top = res.unigrams.slice(0, 30);
      var max = top.length ? top[0].count : 1;
      $(root, '#wf-top').innerHTML = top.length ? top.map(function (t, i) {
        var w = Math.max(4, Math.round((t.count / Math.max(1, max)) * 100));
        return '<div class="density-row"><span class="rank">' + (i + 1) + '</span>' +
          '<div><div class="word"><span>' + esc(t.word) + '</span><small>' + fnum(t.count) + '회</small></div>' +
          '<div class="density-bar"><i style="--w:' + w + '%"></i></div></div>' +
          '<span class="pct">' + t.pct.toFixed(1) + '%</span></div>';
      }).join('') : '<div class="callout info">' + TS.icon('info') + '<span>분석할 상품명이나 리뷰를 입력해 주세요. 예시 버튼으로 샘플을 넣어 볼 수 있어요.</span></div>';
      var bi = res.bigrams.slice(0, 20);
      $(root, '#wf-bigrams').innerHTML = bi.length ? bi.map(function (b) {
        return '<button type="button" class="kl-tag" data-copy="' + esc(b.word) + '">' + esc(b.word) + ' <em>' + fnum(b.count) + '</em></button>';
      }).join('') : '<span class="field-hint">한 줄에 단어가 2개 이상인 줄이 있어야 2어절 조합이 만들어져요.</span>';
      var badge = $(root, '#wf-badge');
      if (!res.total) { badge.textContent = '입력 필요'; badge.className = 'badge badge-muted'; }
      else { badge.textContent = res.unique + '개 고유 단어'; badge.className = 'badge badge-info'; }
    }
    function csv() {
      var res = state.res || { unigrams: [], bigrams: [], total: 0 };
      if (!res.total) return TS.toast('저장할 분석 결과가 없어요');
      var rows = [['순위', '구분', '키워드', '빈도', '비율(%)']];
      res.unigrams.slice(0, 30).forEach(function (t, i) { rows.push([i + 1, '1어절', t.word, t.count, t.pct.toFixed(2)]); });
      res.bigrams.slice(0, 20).forEach(function (b, i) { rows.push([i + 1, '2어절', b.word, b.count, b.pct.toFixed(2)]); });
      downloadCsv('toolsnap-wordfreq-' + todayStamp() + '.csv', rows);
      TS.toast('단어 빈도 CSV를 내려받았어요');
    }
    textEl.addEventListener('input', calc);
    stopEl.addEventListener('input', calc);
    minEl.addEventListener('change', calc);
    josaEl.addEventListener('change', calc);
    $(root, '#wf-clear').addEventListener('click', function () { textEl.value = ''; calc(); textEl.focus(); });
    $(root, '#wf-example').addEventListener('click', function () {
      textEl.value = [
        '경량 접이식 캠핑의자 각도조절 리클라이너',
        '다이소 캠핑의자 경량 휴대용 의자',
        '캠핑의자 추천 경량 각도조절 접이식 의자',
        '캠핑의자 블랙 경량 2kg 접이식',
        '리클라이너 캠핑의자 크림 경량 휴대용',
        '캠핑의자 추천 블랙 각도조절 의자',
        '배송이 빠르고 가벼워서 캠핑 갈 때 들고 다니기 좋아요 접이식 의자 최고',
        '경량이라 캠핑의자 치고 정말 가볍고 각도조절도 잘 돼요',
        '캠핑의자 디자인도 예쁘고 접이식이라 보관하기 편해요 배송 빠름',
        '리클라이너 기능이 있어서 낚시할 때도 편하게 쓰는 캠핑의자예요'
      ].join('\n');
      calc();
    });
    $(root, '#wf-copy').addEventListener('click', function () {
      var res = state.res;
      if (!res || !res.unigrams.length) return TS.toast('복사할 키워드가 없어요');
      TS.copy(res.unigrams.slice(0, 30).map(function (t) { return t.word; }).join(', '), '상위 단어 30개를 복사했어요');
    });
    $(root, '#wf-csv').addEventListener('click', csv);
    $(root, '#wf-bigrams').addEventListener('click', function (e) {
      var b = e.target.closest('.kl-tag');
      if (b) TS.copy(b.getAttribute('data-copy'), '조합 키워드를 복사했어요');
    });
    calc();
  };
})();
