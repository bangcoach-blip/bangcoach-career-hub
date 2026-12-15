/* 내 취업 자료함: 경험 정리·기업별 자기소개서·이력서를 한곳에 모아
   1분 자기소개와 면접 솔루션의 프롬프트에 자동으로 붙인다. 이 브라우저에만 저장. */
(function () {
  'use strict';
  var ANS = 'bc:answers', RES = 'bc:resume', ON = 'bc:docs:on', CUR = 'bc:docs:cur', MAX = 14000;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function json(k) { try { return JSON.parse(get(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function arr(a) { return Array.isArray(a) ? a : []; }

  /* 자기소개서 솔루션에 저장된 기업들 (예시 제외) */
  function apps() {
    return arr(json('cover1:apps')).filter(function (m) { return m && !m.sample; }).map(function (m) {
      var st = json('cover1:app:' + m.id) || {};
      var items = arr(st.items).filter(function (it) { return it && it.result && it.result.body; }).map(function (it) {
        return { q: it.question || it.name || '문항', text: it.result.body };
      });
      return { id: m.id, company: m.company || st.company || '', job: m.job || st.job || '', items: items, exps: arr(st.exps), upd: m.upd || 0 };
    });
  }
  function exps(list) {
    var best = []; list.forEach(function (a) { if (a.exps.length > best.length) best = a.exps; });
    if (!best.length) { var s = json('cover1:state'); if (s && !(s.co && s.co.sample)) best = arr(s.exps); }
    return best;
  }
  /* 면접 답변 기록: 솔루션에서 쓴 답변을 질문별로 모은다 */
  var TOOLS = { 'self-intro': ['1분 자기소개', 'intro1:src'], 'personality-interview': ['인성면접', 'ins3:src'], 'experience-interview': ['경험면접', 'exp1:src'], 'situational-interview': ['상황면접', 'sit1:src'] };
  var PAGE = (location.pathname.match(/([a-z-]+?)(?:\.html)?$/) || [])[1] || '';
  function answers() { return arr(json(ANS)).filter(function (x) { return x && x.q; }); }
  function saveAnswer(tool, q, a) {
    var L = answers().filter(function (x) { return !(x.tool === tool && x.q === q); });
    L.unshift({ tool: tool, q: q, a: a, upd: Date.now() });
    set(ANS, JSON.stringify(L.slice(0, 60)));
  }
  function delAnswer(i) { var L = answers(); L.splice(i, 1); set(ANS, L.length ? JSON.stringify(L) : null); }
  var timer = null;
  function capture(t) {
    var T = TOOLS[PAGE]; if (!T) return;
    if ((get(T[1]) || '').indexOf('sample:') === 0) return;
    var a = (t.value || '').trim(); if (a.length < 30) return;
    var h = document.querySelector('#app .qhead h2'), q = PAGE === 'self-intro' ? '1분 자기소개' : (h ? h.textContent.replace(/^Q\d+\.\s*/, '').trim() : '');
    if (!q) return;
    clearTimeout(timer); timer = setTimeout(function () { saveAnswer(T[0], q, a); }, 800);
  }

  function state() {
    var list = apps(), cur = get(CUR), pick = list.filter(function (a) { return a.id === cur; })[0] || list[0] || null;
    return { apps: list, pick: pick, exps: exps(list), resume: (get(RES) || '').trim(), ans: answers(), on: get(ON) !== '0' };
  }

  function expText(e) {
    var sp = e.spark || {}, line = [];
    ['S', 'P', 'A', 'R', 'K'].forEach(function (k) { if (sp[k]) line.push(k + ': ' + String(sp[k]).replace(/\s+/g, ' ')); });
    var nums = arr(e.nums).filter(Boolean);
    return '- ' + (e.name || e.title || '경험') + (e.when ? ' (' + e.when + ')' : '') + (line.length ? '\n  ' + line.join('\n  ') : '') + (nums.length ? '\n  숫자: ' + nums.join(', ') : '');
  }
  function block(s) {
    s = s || state();
    if (!s.exps.length && !s.pick && !s.resume && !s.ans.length) return '';
    var p = s.pick, out = ['', '', '────────', '[내 자료] 방코치 자료함에서 자동으로 붙였습니다.',
      '아래 자료로 답이 되는 STEP 1 질문(기업·직무·경험·이력서·자기소개서)은 다시 묻지 말고, 빠진 것만 짧게 확인한 뒤 바로 진행하세요.',
      '경험과 숫자는 아래 자료에 있는 것만 쓰고, 자기소개서와 다른 말을 지어내지 마세요.'];
    if (p) out.push('', '지원 기업 / 직무: ' + (p.company || '미정') + ' / ' + (p.job || '미정'));
    if (s.exps.length) out.push('', '[경험 정리]', s.exps.map(expText).join('\n'));
    if (p && p.items.length) out.push('', '[자기소개서: ' + (p.company || '지원 기업') + ']', p.items.map(function (it, i) { return (i + 1) + '. ' + it.q + '\n' + it.text; }).join('\n\n'));
    if (s.resume) out.push('', '[이력서]', s.resume);
    if (s.ans.length) out.push('', '[지금까지 연습한 면접 답변] 같은 경험을 다르게 말하지 않도록 이 답변과 내용을 맞추세요.', s.ans.slice(0, 12).map(function (x) {
      var a = x.a.length > 600 ? x.a.slice(0, 600) + '…' : x.a; return '- (' + x.tool + ') ' + x.q + '\n  ' + a.replace(/\n+/g, ' ');
    }).join('\n'));
    var t = out.join('\n');
    return t.length > MAX ? t.slice(0, MAX) + '\n…(길어서 여기까지만 붙였습니다)' : t;
  }
  function wrap(prompt) { var s = state(); return s.on ? prompt + block(s) : prompt; }

  /* 시작 화면에 붙는 자료함 카드 */
  var CSS = '.bcd{margin:16px 0 0;padding:18px 20px;border:1.5px solid #e6e6e6;border-radius:14px;background:#fff;font-size:14px;color:#111}' +
    '.bcd h3{margin:0 0 4px;font-size:16px}.bcd p.s{margin:0 0 12px;color:#555;font-size:13px}' +
    '.bcd .chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.bcd .chips span{padding:4px 10px;border-radius:99px;background:#f5f5f5;font-size:12.5px;font-weight:700}' +
    '.bcd .chips span.ok{background:#fcefef;color:#c41a1f}.bcd .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}' +
    '.bcd select{padding:8px 10px;border:1px solid #ddd;border-radius:8px;font:inherit;max-width:100%}.bcd label{display:flex;gap:6px;align-items:center;font-weight:700;cursor:pointer}' +
    '.bcd details{margin-top:12px}.bcd summary{cursor:pointer;font-weight:700;color:#c41a1f}.bcd textarea{width:100%;min-height:140px;margin-top:8px;padding:10px;border:1px solid #ddd;border-radius:8px;font:inherit;font-size:13px;box-sizing:border-box}' +
    '.bcd .empty a{color:#c41a1f;font-weight:700}' +
    '.bcd ul.ans{list-style:none;margin:0;padding:0;max-height:320px;overflow:auto}.bcd ul.ans li{position:relative;padding:10px 34px 10px 0;border-top:1px solid #eee;font-size:13px}' +
    '.bcd ul.ans b{color:#c41a1f;margin-right:4px}.bcd ul.ans p{margin:4px 0 0;color:#555}.bcd ul.ans button{position:absolute;right:4px;top:8px;border:0;background:none;font-size:16px;color:#999;cursor:pointer}.bcd ul.ans button:hover{color:#c41a1f}';
  function card() {
    var s = state(), n = s.apps.filter(function (a) { return a.items.length; }).length;
    var chips = '<span class="' + (s.exps.length ? 'ok' : '') + '">경험 ' + s.exps.length + '개</span>' +
      '<span class="' + (n ? 'ok' : '') + '">자기소개서 ' + n + '개 기업</span>' +
      '<span class="' + (s.resume ? 'ok' : '') + '">이력서 ' + (s.resume ? '있음' : '없음') + '</span>' +
      '<span class="' + (s.ans.length ? 'ok' : '') + '">면접 답변 ' + s.ans.length + '개</span>';
    var sel = s.apps.length ? '<select data-bcd="cur" aria-label="연결할 기업">' + s.apps.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (s.pick && s.pick.id === a.id ? ' selected' : '') + '>' + esc((a.company || '기업 미정') + (a.job ? ' · ' + a.job : '') + ' (' + a.items.length + '문항)') + '</option>';
    }).join('') + '</select>' : '';
    var has = s.exps.length || s.apps.length || s.resume || s.ans.length;
    return '<div class="bcd" data-bcd-card><h3>내 취업 자료함</h3>' +
      '<p class="s">' + (has ? '경험 정리·자기소개서·이력서를 프롬프트에 같이 붙여 복사합니다. AI가 같은 내용을 다시 묻지 않고 내 자료로 바로 만듭니다.' : '아직 모인 자료가 없습니다. <span class="empty"><a href="/tools/cover-letter.html">자기소개서 작성</a>에서 경험을 불러오고 문항을 쓰면 여기로 자동으로 이어집니다.</span>') + '</p>' +
      '<div class="chips">' + chips + '</div>' +
      (has ? '<div class="row">' + sel + '<label><input type="checkbox" data-bcd="on"' + (s.on ? ' checked' : '') + '> 프롬프트에 내 자료 붙이기</label></div>' : '') +
      '<details><summary>이력서 ' + (s.resume ? '고치기' : '붙여넣기') + '</summary><textarea data-bcd="res" placeholder="학력·경력·활동·자격증을 붙여넣으세요. 이 브라우저에만 저장되고, 모든 면접 솔루션에서 같이 씁니다.">' + esc(s.resume) + '</textarea></details>' +
      (s.ans.length ? '<details><summary>쌓인 면접 답변 보기 (' + s.ans.length + ')</summary><p class="s" style="margin:8px 0">답변 칸에 30자 넘게 쓰면 질문별로 자동 저장됩니다. 최근 12개가 프롬프트에 같이 붙습니다.</p><ul class="ans">' +
        s.ans.map(function (x, i) { return '<li><b>' + esc(x.tool) + '</b> ' + esc(x.q) + '<p>' + esc(x.a.length > 160 ? x.a.slice(0, 160) + '…' : x.a) + '</p><button type="button" data-bcd-del="' + i + '" aria-label="이 답변 지우기">×</button></li>'; }).join('') + '</ul></details>' : '') + '</div>';
  }
  /* 시작 화면의 '프롬프트 복사' 큰 버튼 줄 */
  function promptRow(app) {
    var btn = app.querySelector('.acts [data-act="prompt"]');
    if (!btn) btn = [].slice.call(app.querySelectorAll('button.big')).filter(function (b) { return /프롬프트 복사/.test(b.textContent); })[0];
    return btn ? (btn.closest('.acts') || btn.parentElement) : null;
  }
  function mount() {
    var app = document.getElementById('app'); if (!app) return;
    var acts = promptRow(app); if (!acts || app.querySelector('[data-bcd-card]')) return;
    acts.insertAdjacentHTML('afterend', card());
  }
  function refresh() { var c = document.querySelector('[data-bcd-card]'); if (c) { c.outerHTML = card(); } }

  document.addEventListener('change', function (e) {
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-bcd'); if (!k) return;
    if (k === 'cur') set(CUR, t.value);
    else if (k === 'on') set(ON, t.checked ? '1' : '0');
    else if (k === 'res') { set(RES, t.value.trim() ? t.value : null); refresh(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-bcd') === 'res') set(RES, t.value.trim() ? t.value : null);
    else if (t.tagName === 'TEXTAREA' && (t.id === 'ta' || t.id === 'tr') && t.closest('#app')) capture(t);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bcd-del]'); if (!b) return;
    if (!confirm('이 답변을 자료함에서 지울까요?')) return;
    delAnswer(+b.getAttribute('data-bcd-del')); refresh();
    var d = document.querySelector('[data-bcd-card] details:last-of-type'); if (d) d.open = true;
  });

  function boot() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var app = document.getElementById('app'); if (!app) return;
    mount(); new MutationObserver(mount).observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.BCDocs = { promptRow: promptRow, state: state, block: block, wrap: wrap, setCurrent: function (id) { if (id) set(CUR, id); } };
})();
