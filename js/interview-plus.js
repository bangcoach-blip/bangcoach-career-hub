/* 면접 솔루션 공통 보강: ① 결과 코드 자동 정리·닫기 경고 ② 말로 답하기·시간 재기 ③ 녹음 다시 듣기 */
(function () {
  var me = document.currentScript || {};
  var opt = (me.dataset || {});

  /* ① 결과 코드 자동 정리: 원래 해석이 실패할 때만 고쳐서 다시 읽어요 */
  var nativeParse = JSON.parse;
  function repair(src) {
    var t = String(src).replace(/^﻿/, '').replace(/```[a-zA-Z]*\s*/g, '').replace(/```/g, '');
    var a = t.search(/[{\[]/);
    if (a < 0) return null;
    t = t.slice(a);
    var out = '', stack = [], inStr = false, esc = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (inStr) {
        if (esc) { out += c; esc = false; continue; }
        if (c === '\\') { out += c; esc = true; continue; }
        if (c === '"') { inStr = false; out += c; continue; }
        if (c === '\n') { out += '\\n'; continue; }
        if (c === '\r') continue;
        if (c === '\t') { out += '\\t'; continue; }
        out += c; continue;
      }
      if (c === '"') { inStr = true; out += c; continue; }
      if (c === '{' || c === '[') { stack.push(c === '{' ? '}' : ']'); out += c; continue; }
      if (c === '}' || c === ']') {
        out = out.replace(/,\s*$/, '');
        stack.pop(); out += c;
        if (!stack.length) break;
        continue;
      }
      if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; continue; }
      out += c;
    }
    if (inStr) out += '"';
    out = out.replace(/,\s*$/, '').replace(/:\s*$/, ': null');
    while (stack.length) out += stack.pop();
    return out;
  }
  JSON.parse = function (text, reviver) {
    try { return nativeParse(text, reviver); }
    catch (e) {
      if (typeof text !== 'string' || text.length < 2) throw e;
      var fixed = repair(text);
      if (!fixed) throw e;
      try { return nativeParse(fixed, reviver); } catch (e2) { throw e; }
    }
  };

  /* ① 닫기 경고: 직접 입력한 내용이 있으면 창을 닫기 전에 한 번 물어봐요 */
  var dirty = false;
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (ev.isTrusted && el && el.tagName === 'TEXTAREA' && el.value.trim().length > 10) dirty = true;
  }, true);
  window.addEventListener('beforeunload', function (ev) {
    if (!dirty && !rec.blob) return;
    ev.preventDefault(); ev.returnValue = '';
    return '';
  });

  var css = document.createElement('style');
  css.textContent =
    '.ip-bar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px;align-items:center}' +
    '.ip-btn{font:inherit;font-size:12.5px;padding:5px 11px;border:1px solid #d1d5db;border-radius:999px;background:#fff;color:#111;cursor:pointer;line-height:1.3}' +
    '.ip-btn:hover{border-color:#111}' +
    '.ip-btn.on{background:#c41a1f;border-color:#c41a1f;color:#fff}' +
    '.ip-hint{font-size:12px;color:#6b7280}' +
    '.ip-rec{position:fixed;right:14px;bottom:62px;z-index:46;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:inherit}' +
    '.ip-rec .ip-btn{box-shadow:0 2px 10px rgba(0,0,0,.12);font-size:13px;padding:8px 14px}' +
    '.ip-panel{background:#fff;border:1px solid #d1d5db;border-radius:12px;padding:12px;width:min(300px,calc(100vw - 28px));box-shadow:0 6px 24px rgba(0,0,0,.14);font-size:13px;color:#111}' +
    '.ip-panel audio{width:100%;margin:8px 0 6px}' +
    '.ip-panel p{margin:0;color:#6b7280;font-size:12px;line-height:1.5}' +
    '.ip-panel .ip-row{display:flex;gap:6px;flex-wrap:wrap}' +
    '@media print{.ip-bar,.ip-rec{display:none!important}}';
  document.head.appendChild(css);

  function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function btn(label, title) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ip-btn'; b.textContent = label;
    if (title) b.title = title;
    return b;
  }

  /* ② 말로 답하기 (data-voice) · 시간 재기 (data-timer) */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var activeSR = null;
  var PASTE = /JSON|결과 코드|붙여 ?넣|\{"/;
  var target = opt.target || 'textarea';

  function speechButton(ta) {
    var b = btn('🎙 말로 답하기', '말한 내용이 글로 바뀌어 칸에 들어가요');
    if (!SR) { b.disabled = true; b.title = '크롬·엣지 브라우저에서 쓸 수 있어요'; b.style.opacity = '.5'; return b; }
    var r = null, base = '';
    function stop() { if (r) { try { r.stop(); } catch (e) {} } }
    b.addEventListener('click', function () {
      if (r) { stop(); return; }
      if (activeSR) activeSR();
      r = new SR(); r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true;
      base = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
      r.onresult = function (ev) {
        var fin = '', tmp = '';
        for (var i = 0; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) fin += ev.results[i][0].transcript; else tmp += ev.results[i][0].transcript;
        }
        ta.value = base + fin + tmp;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        dirty = true;
      };
      r.onend = function () {
        r = null; activeSR = null; b.classList.remove('on'); b.textContent = '🎙 말로 답하기';
        ta.dispatchEvent(new Event('change', { bubbles: true }));
      };
      r.onerror = function (ev) {
        if (ev.error === 'not-allowed') alert('마이크 사용을 허용해야 말로 답할 수 있어요. 주소창 왼쪽 자물쇠 아이콘에서 마이크를 허용해 주세요.');
      };
      try { r.start(); } catch (e) { r = null; return; }
      activeSR = stop;
      b.classList.add('on'); b.textContent = '■ 그만 말하기';
    });
    return b;
  }

  function timerButton() {
    var b = btn('⏱ 시간 재기', '1분 안팎으로 답하는 연습을 해 보세요'), id = null, t0 = 0;
    b.addEventListener('click', function () {
      if (id) { clearInterval(id); id = null; b.classList.remove('on'); b.textContent = '⏱ ' + fmt((Date.now() - t0) / 1000) + ' · 다시 재기'; return; }
      t0 = Date.now(); b.classList.add('on'); b.textContent = '⏱ 0:00';
      id = setInterval(function () {
        var s = (Date.now() - t0) / 1000;
        b.textContent = '⏱ ' + fmt(s) + (s >= 90 ? ' · 길어요' : '');
      }, 250);
    });
    return b;
  }

  function attach(ta) {
    if (ta.dataset.ipDone || PASTE.test(ta.placeholder || '') || PASTE.test(ta.getAttribute('aria-label') || '')) return;
    ta.dataset.ipDone = '1';
    var bar = document.createElement('div');
    bar.className = 'ip-bar';
    if (opt.voice) bar.appendChild(speechButton(ta));
    if (opt.timer) bar.appendChild(timerButton());
    if (!bar.children.length) return;
    var nx = ta.nextElementSibling;
    ((nx && /(^| )(cnt|count)/.test(nx.className)) ? nx : ta).insertAdjacentElement('afterend', bar);
  }
  function scan(root) {
    if (!opt.voice && !opt.timer) return;
    (root.querySelectorAll ? root : document).querySelectorAll(target).forEach(attach);
  }

  /* ③ 녹음 다시 듣기: 내 답변을 녹음해 바로 들어 봐요 (기기 안에서만, 서버로 보내지 않아요) */
  var rec = { mr: null, chunks: [], blob: null, url: '', t0: 0, id: null };
  function buildRecorder() {
    if (!window.MediaRecorder || !navigator.mediaDevices) return;
    var wrap = document.createElement('div'); wrap.className = 'ip-rec';
    var panel = document.createElement('div'); panel.className = 'ip-panel'; panel.hidden = true;
    var main = btn('⏺ 내 답변 녹음', '녹음해서 말투·속도·군말을 스스로 점검해 보세요');
    wrap.appendChild(panel); wrap.appendChild(main);

    function showPanel() {
      panel.hidden = false; panel.innerHTML = '';
      var h = document.createElement('b'); h.textContent = '방금 녹음한 답변 (' + fmt((rec.dur || 0)) + ')';
      var au = document.createElement('audio'); au.controls = true; au.src = rec.url;
      var p = document.createElement('p'); p.textContent = '들으면서 군말(음, 어, 그)·말 빠르기·결론이 먼저 나오는지 확인해 보세요. 녹음은 이 창을 닫으면 사라져요.';
      var row = document.createElement('div'); row.className = 'ip-row';
      var dl = btn('저장하기'); dl.addEventListener('click', function () {
        var a = document.createElement('a'); a.href = rec.url; a.download = '면접답변-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '') + (rec.ext || '.webm'); a.click();
      });
      var del = btn('지우기'); del.addEventListener('click', function () { clear(); panel.hidden = true; });
      var cls = btn('닫기'); cls.addEventListener('click', function () { panel.hidden = true; });
      row.appendChild(dl); row.appendChild(del); row.appendChild(cls);
      panel.appendChild(h); panel.appendChild(au); panel.appendChild(p); panel.appendChild(row);
    }
    function clear() { if (rec.url) URL.revokeObjectURL(rec.url); rec.blob = null; rec.url = ''; }

    main.addEventListener('click', function () {
      if (rec.mr) { rec.mr.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        clear(); rec.chunks = [];
        var mr = new MediaRecorder(stream); rec.mr = mr; rec.t0 = Date.now();
        rec.ext = /mp4/.test(mr.mimeType || '') ? '.m4a' : '.webm';
        mr.ondataavailable = function (e) { if (e.data && e.data.size) rec.chunks.push(e.data); };
        mr.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          clearInterval(rec.id); rec.mr = null; rec.dur = (Date.now() - rec.t0) / 1000;
          rec.blob = new Blob(rec.chunks, { type: mr.mimeType || 'audio/webm' });
          rec.url = URL.createObjectURL(rec.blob);
          main.classList.remove('on'); main.textContent = '⏺ 다시 녹음';
          showPanel();
        };
        mr.start();
        main.classList.add('on'); main.textContent = '■ 녹음 끝내기 0:00'; panel.hidden = true;
        rec.id = setInterval(function () { main.textContent = '■ 녹음 끝내기 ' + fmt((Date.now() - rec.t0) / 1000); }, 250);
      }).catch(function () {
        alert('마이크 사용을 허용해야 녹음할 수 있어요. 주소창 왼쪽 자물쇠 아이콘에서 마이크를 허용해 주세요.');
      });
    });
    document.body.appendChild(wrap);
  }

  function init() {
    buildRecorder();
    scan(document);
    if (opt.voice || opt.timer) {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
          var n = ms[i].addedNodes[j];
          if (n.nodeType !== 1) continue;
          if (n.matches && n.matches(target)) attach(n); else if (n.querySelectorAll) scan(n);
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
