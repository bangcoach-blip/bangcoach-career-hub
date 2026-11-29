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
    note: function (t, warn) { return '<p class="sb-note' + (warn ? ' warn' : '') + '">' + t + '</p>'; },
    paint: function (html) {
      var el = document.getElementById('sideNav'); if (!el) return;
      var sc = el.scrollTop; el.innerHTML = html; el.scrollTop = sc;
      var on = el.querySelector('.sb-q.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    }
  };
})();
