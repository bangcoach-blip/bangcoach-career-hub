/* 연습 도구 공통: 왼쪽 메뉴 그리기 도우미 (각 도구의 sidebar()가 사용) */
window.SB = (function () {
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  return {
    esc: e,
    /* acts: [[속성 문자열, 글자], ...] 첫 번째가 강조 버튼 */
    top: function (eye, title, acts) {
      return '<div class="sb-brand"><small>' + e(eye) + '</small><b>' + e(title) + '</b></div><div class="sb-acts">' +
        acts.map(function (a, i) { return '<button type="button" class="sb-btn' + (i === 0 ? ' w' : '') + '" ' + a[0] + '>' + e(a[1]) + '</button>'; }).join('') + '</div>';
    },
    btns: function (acts) { return '<div class="sb-acts" style="margin-top:0">' + acts.map(function (a) { return '<button type="button" class="sb-btn" ' + a[0] + '>' + e(a[1]) + '</button>'; }).join('') + '</div>'; },
    link: function (attrs, label, on) { var tag = /^\s*href=/.test(attrs) ? 'a' : 'button'; return '<' + tag + (tag === 'button' ? ' type="button"' : '') + ' class="sb-link' + (on ? ' on' : '') + '" ' + attrs + '><span>' + e(label) + '</span></' + tag + '>'; },
    prog: function (ok, n, label) { return '<div class="sb-prog">' + e(label) + ' <b>' + ok + '</b> / ' + n + '<div class="sb-bar"><i style="width:' + (n ? ok / n * 100 : 0) + '%"></i></div></div>'; },
    group: function (title, cnt, open, items) { return '<details class="sb-area"' + (open ? ' open' : '') + '><summary><span>' + e(title) + '</span><em>' + e(cnt) + '</em></summary>' + items + '</details>'; },
    empty: function (title, attrs, label) { return '<div class="sb-empty"><span>' + e(title) + '</span>' + (attrs ? '<button type="button" class="sb-btn" ' + attrs + '>' + e(label) + '</button>' : '') + '</div>'; },
    item: function (attrs, n, text, on, ok) { var tag = /^\s*href=/.test(attrs) ? 'a' : 'button'; return '<' + tag + (tag === 'button' ? ' type="button"' : '') + ' class="sb-q' + (on ? ' on' : '') + (ok ? ' ok' : '') + '" ' + attrs + '><i>' + e(n) + '</i><span>' + e(text) + '</span></' + tag + '>'; },
    /* 내 답변 저장 안내 (색 띠 없는 타일형) */
    saveCard: function (fileHint) {
      var T = [['💾', '자동 저장', '쓰는 즉시 <b>이 컴퓨터의 이 브라우저</b>에 저장됩니다. 새로고침하거나 창을 닫아도 남아 있습니다.'],
        ['💻', '같은 컴퓨터·같은 브라우저', '다른 컴퓨터, 다른 브라우저(크롬↔엣지), 휴대폰에서는 보이지 않습니다.'],
        ['🕶️', '시크릿 창은 주의', '시크릿 창은 닫으면 지워지고, 방문 기록·쿠키를 지워도 사라집니다.'],
        ['📄', '파일로 남기기', (fileHint || '다운로드(MD/Word/PDF)') + '로 결과를 남기고, 왼쪽 아래 <b>💾 내 기록</b>으로 기록 파일을 저장해 두세요.']];
      return '<div class="sb-card"><h3>내 답변은 이렇게 저장돼요</h3><div class="sb-tiles">' + T.map(function (x) { return '<div><b><span>' + x[0] + '</span>' + x[1] + '</b><p>' + x[2] + '</p></div>'; }).join('') + '</div></div>';
    },
    /* 막혔을 때: 사용 가이드로 안내 */
    helpCard: function (slug, prompt) {
      return '<div class="sb-card sb-help"><div><h3>막혔을 때</h3><p>AI가 JSON을 안 주거나, 붙여넣기가 안 되거나, 답변이 사라진 것 같다면 사용 가이드의 해결 방법을 보세요.</p></div><a class="sb-btn w" href="/tools/guide.html#' + slug + '" target="_blank" rel="noopener">📘 사용 가이드 열기</a>' +
        (prompt ? '<details class="sb-pv" data-noexport><summary>프롬프트 전문 보기 (' + prompt.length.toLocaleString() + '자)</summary><pre>' + e(prompt) + '</pre></details>' : '') + '</div>';
    },
    note: function (t, warn) { return '<p class="sb-note' + (warn ? ' warn' : '') + '">' + t + '</p>'; },
    /* 질문을 열면 질문 맨 위로 (휴대폰에서는 메뉴 아래 본문으로) */
    toTop: function () {
      var app = document.getElementById('app');
      if (window.innerWidth <= 900 && app) app.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
    },
    /* 다시 그린 뒤에도 보던 탭을 유지 (같은 화면 안에서만 쓰기) */
    restoreTab: function () { var k = this._tab; if (!k) return; var b = document.querySelector('.qtabs [data-tab="' + k + '"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); },
    paint: function (html) {
      var el = document.getElementById('sideNav'); if (!el) return;
      var sc = el.scrollTop; el.innerHTML = html; el.scrollTop = sc;
      /* 고른 질문이 메뉴 안에서 보이게 (페이지 전체는 움직이지 않음) */
      var on = el.querySelector('.sb-q.on');
      if (on) { var a = el.getBoundingClientRect(), b = on.getBoundingClientRect(); if (b.top < a.top || b.bottom > a.bottom) el.scrollTop += b.top - a.top - el.clientHeight / 2 + b.height / 2; }
    }
  };
})();

/* 질문 화면 탭(답변·해설·꼬리질문)과 ⋯ 메뉴 */
document.addEventListener('click', function (e) {
  var b = e.target.closest('.qtabs [data-tab]');
  if (b) {
    var k = b.dataset.tab, root = document.getElementById('app') || document;
    root.querySelectorAll('.qtabs [data-tab]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
    root.querySelectorAll('.tp').forEach(function (p) { p.hidden = p.dataset.tp !== k; });
    window.SB && (SB._tab = k);
    return;
  }
  var gt = e.target.closest('[data-gotab]');
  if (gt) { var tb = document.querySelector('.qtabs [data-tab="' + gt.dataset.gotab + '"]'); if (tb) { tb.click(); SB.toTop(); } return; }
  var sw = e.target.closest('.swt [data-sw]');
  if (sw) {
    var card = sw.closest('.card') || document;
    card.querySelectorAll('.swt [data-sw]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === sw)); });
    card.querySelectorAll('.swp').forEach(function (p) { p.hidden = p.dataset.swp !== sw.dataset.sw; });
    return;
  }
  document.querySelectorAll('details.more[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
});
