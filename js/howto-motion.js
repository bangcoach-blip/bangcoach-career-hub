/* 연습 도구 공통: "이렇게 쓰면 돼요" 사용법 모션
   각 도구 첫 화면의 단계 안내(.howgo, .flow, .steps, table.steps-t, .how) 아래에
   [프롬프트 복사 → 내 AI와 대화 → 결과 코드 복사 → 붙여넣으면 완성] 흐름을 움직이는 화면으로 보여 줍니다.
   화면에 보일 때만 움직이고, 움직임 줄이기 설정이면 완성 장면만 보여 줍니다. */
(function () {
  if (window.__howto) return; window.__howto = 1;
  var page = (location.pathname.split('/').pop() || '').replace('.html', '');
  var CFG = {
    'spark-map': { steps: ['프롬프트 복사', 'AI와 대화하며 정리', '데이터 코드 복사', '붙여넣으면 지도 완성'], ask: '경험을 하나씩 알려 주세요. 언제, 어디서, 무엇을 했나요?', me: '카페 아르바이트 때 신메뉴 판매를 늘린 경험이 있어요.', done: '경험 지도 완성', cards: ['경험 카드', '항목 연결 지도', '경험 원고'] },
    'cover-letter': { steps: ['요청문 복사', '내 AI에 붙여넣기', '답변 코드 복사', '붙여넣으면 글·첨삭'], copy: '요청문 복사', ask: '문항에 맞춰 자기소개서를 쓰고 첨삭했어요.', me: '', done: '자기소개서와 첨삭 완성', cards: ['작성한 글', '방코치 첨삭', '유형별 버전'] },
    'self-intro': { done: '1분 자기소개 완성', cards: ['자기소개 원고', '연결 멘트', '말하기 타이머'] },
    'pt-interview': { done: 'PT 문제 은행 완성', cards: ['영역별 문제', '모범 답안', '발표 대본'] },
    'discussion-interview': { done: '토론 연습 준비 완료', cards: ['토론 주제', '가상 지원자 4명', '피드백'] },
    'portfolio-interview': { done: '예상 질문 완성', cards: ['질문 10개', '베스트 답변', '꼬리 질문'] },
    'experience-interview': { done: '경험 면접 질문 완성', cards: ['역량별 질문', '빈칸 점검', '면접관 모드'] },
    'personality-interview': { done: '인성 면접 준비 완료', cards: ['영역별 질문', '답변 첨삭', '5WHY 타임라인'] },
    'situational-interview': { done: '상황 면접 준비 완료', cards: ['상황 질문', '답변 구조', '꼬리 질문'] }
  };
  var D = { steps: ['프롬프트 복사', '내 AI와 대화', '결과 코드 복사', '붙여넣으면 완성'], copy: '프롬프트 복사', ask: '지원 기업·직무와 경험을 알려 주세요.', me: '코카콜라음료 마케팅에 지원해요. 카페 아르바이트 경험이 있어요.', done: '완성', cards: ['결과 1', '결과 2', '결과 3'] };
  var C = {}; Object.keys(D).forEach(function (k) { C[k] = (CFG[page] && CFG[page][k] != null) ? CFG[page][k] : D[k]; });
  if (page === 'cover-letter') C.me = '';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = '.hm{max-width:760px;margin:26px auto 8px;font-size:13px;color:#111111}.hm *{box-sizing:border-box}' +
    '.hm-cap{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:10px}.hm-cap span{padding:5px 11px;border-radius:999px;background:#f0f0f0;color:#6b6b6b;font-weight:700;font-size:12px;transition:background .3s,color .3s}.hm-cap span.on{background:#c41a1f;color:#fff}' +
    '.hm-stage{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px;border-radius:18px;background:linear-gradient(160deg,#f7f7f7,#f0f0f0);border:1px solid #e6e6e6;overflow:hidden;min-height:300px}' +
    '.hm-win{background:#fff;border-radius:12px;border:1px solid #e6e6e6;box-shadow:0 6px 18px rgba(17,17,17,.07);display:flex;flex-direction:column;overflow:hidden;min-width:0}' +
    '.hm-bar{display:flex;align-items:center;gap:5px;padding:7px 10px;border-bottom:1px solid #eeeeee;font-size:11px;font-weight:800;color:#555555}.hm-bar i{width:7px;height:7px;border-radius:50%;background:#e3e3e3}.hm-bar i:first-child{background:#f0a7a0}.hm-bar b{margin-left:4px}' +
    '.hm-body{padding:10px;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}' +
    '.hm-btn{align-self:flex-start;padding:7px 12px;border-radius:9px;background:#c41a1f;color:#fff;font-weight:800;font-size:12px;transition:transform .12s}.hm-btn.g{background:#fff;color:#c41a1f;border:1px solid #d6d6d6}.hm-btn.press{transform:scale(.92)}' +
    '.hm-paste{border:1.5px dashed #d6d6d6;border-radius:9px;padding:7px 9px;min-height:44px;color:#9a9a9a;font-size:11px;font-family:ui-monospace,Consolas,monospace;line-height:1.5;transition:border-color .3s,background .3s}.hm-paste.full{border-style:solid;border-color:#c41a1f;background:#f7f7f7;color:#c41a1f}' +
    '.hm-res{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.hm-res div{border-radius:8px;background:#fcefef;border:1px solid #f0c4c5;padding:7px 6px;font-size:11px;font-weight:800;color:#c41a1f;text-align:center;opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s}.hm-res div.in{opacity:1;transform:none}' +
    '.hm-done{font-weight:800;color:#c41a1f;font-size:12px;opacity:0;transition:opacity .3s}.hm-done.in{opacity:1}' +
    '.hm-log{flex:1;display:flex;flex-direction:column;gap:6px;overflow:hidden;justify-content:flex-end}.hm-msg{max-width:88%;padding:6px 9px;border-radius:11px;font-size:11.5px;line-height:1.45;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s}.hm-msg.in{opacity:1;transform:none}.hm-msg.me{align-self:flex-end;background:#c41a1f;color:#fff;border-bottom-right-radius:3px}.hm-msg.ai{align-self:flex-start;background:#f3f3f3;border-bottom-left-radius:3px}' +
    '.hm-code{margin-top:5px;padding:6px 8px;border-radius:7px;background:#111111;color:#f0c4c5;font-family:ui-monospace,Consolas,monospace;font-size:10.5px;position:relative}.hm-code em{position:absolute;right:5px;top:4px;font-style:normal;font-size:10px;background:#333333;color:#fff;border-radius:5px;padding:1px 6px;transition:background .2s}.hm-code em.ok{background:#c41a1f}' +
    '.hm-dots span{display:inline-block;width:5px;height:5px;margin:0 1px;border-radius:50%;background:#9a9a9a;animation:hmd 1s infinite}.hm-dots span:nth-child(2){animation-delay:.15s}.hm-dots span:nth-child(3){animation-delay:.3s}@keyframes hmd{0%,80%,100%{opacity:.3}40%{opacity:1}}' +
    '.hm-in{display:flex;align-items:center;gap:6px;border:1px solid #e6e6e6;border-radius:999px;padding:6px 10px;font-size:11px;color:#9a9a9a;transition:border-color .2s}.hm-in.on{border-color:#c41a1f;color:#111111}.hm-in i{margin-left:auto;width:18px;height:18px;border-radius:50%;background:#c41a1f;flex:none}' +
    '.hm-toast{position:absolute;left:50%;top:12px;transform:translate(-50%,-8px);background:#111111;color:#fff;font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:3}.hm-toast.in{opacity:1;transform:translate(-50%,0)}' +
    '.hm-cur{position:absolute;left:0;top:0;width:20px;height:20px;z-index:4;pointer-events:none;transition:transform .7s cubic-bezier(.4,.1,.2,1)}.hm-cur::after{content:"";position:absolute;left:-7px;top:-7px;width:20px;height:20px;border-radius:50%;background:rgba(196,26,31,.25);transform:scale(0);opacity:0}.hm-cur.click::after{animation:hmc .45s ease-out}@keyframes hmc{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.6);opacity:0}}' +
    '.hm-note{text-align:center;color:#6b6b6b;font-size:12px;margin-top:8px}' +
    '@media (max-width:620px){.hm-stage{grid-template-columns:1fr;min-height:0}.hm-log{min-height:150px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function build() {
    var el = document.createElement('div'); el.className = 'hm'; el.setAttribute('aria-label', '사용 방법 움직이는 화면');
    el.innerHTML = '<div class="hm-cap">' + C.steps.map(function (s, i) { return '<span>' + '①②③④'[i] + ' ' + e(s) + '</span>'; }).join('') + '</div>' +
      '<div class="hm-stage"><div class="hm-toast">복사했어요</div>' +
      '<div class="hm-win"><div class="hm-bar"><i></i><i></i><i></i><b>방코치 솔루션</b></div><div class="hm-body">' +
      '<span class="hm-btn" data-k="copy">' + e(C.copy) + '</span>' +
      '<div class="hm-paste" data-k="paste">AI가 준 코드를 여기에 붙여넣기</div>' +
      '<span class="hm-btn g" data-k="go">붙여넣기</span>' +
      '<div class="hm-res">' + C.cards.map(function (c) { return '<div>' + e(c) + '</div>'; }).join('') + '</div><div class="hm-done">✓ ' + e(C.done) + '</div></div></div>' +
      '<div class="hm-win"><div class="hm-bar"><i></i><i></i><i></i><b>내 AI 채팅 (ChatGPT·제미나이·Claude)</b></div><div class="hm-body">' +
      '<div class="hm-log"></div><div class="hm-in" data-k="in"><span>메시지 입력</span><i></i></div></div></div>' +
      '<div class="hm-cur"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 2l13 7.2-5.6 1.3 3.3 6.1-2.4 1.3-3.3-6.1L4 15.6z" fill="#111111" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg></div></div>' +
      '<p class="hm-note">이 순서대로 하면 됩니다. 결과 코드는 처음부터 끝까지 통째로 복사하세요.</p>';
    return el;
  }
  function run(el) {
    var q = function (s) { return el.querySelector(s); }, stage = q('.hm-stage'), cur = q('.hm-cur'), log = q('.hm-log'), T = [], live = false;
    var caps = el.querySelectorAll('.hm-cap span');
    function at(ms, f) { T.push(setTimeout(f, ms)); }
    function step(n) { caps.forEach(function (c, i) { c.classList.toggle('on', i === n); }); }
    function move(t) { var a = stage.getBoundingClientRect(), b = t.getBoundingClientRect(); cur.style.transform = 'translate(' + (b.left - a.left + Math.min(b.width * .5, 40)) + 'px,' + (b.top - a.top + b.height * .55) + 'px)'; }
    function click(t) { cur.classList.remove('click'); void cur.offsetWidth; cur.classList.add('click'); if (t) { t.classList.add('press'); setTimeout(function () { t.classList.remove('press'); }, 160); } }
    function msg(cls, html) { var m = document.createElement('div'); m.className = 'hm-msg ' + cls; m.innerHTML = html; log.appendChild(m); requestAnimationFrame(function () { m.classList.add('in'); }); return m; }
    function reset() {
      T.forEach(clearTimeout); T = []; log.innerHTML = ''; step(0);
      var p = q('[data-k=paste]'); p.classList.remove('full'); p.textContent = 'AI가 준 코드를 여기에 붙여넣기';
      q('[data-k=in]').classList.remove('on'); q('[data-k=in] span').textContent = '메시지 입력';
      el.querySelectorAll('.hm-res div').forEach(function (d) { d.classList.remove('in'); }); q('.hm-done').classList.remove('in');
      var a = stage.getBoundingClientRect(); cur.style.transition = 'none'; cur.style.transform = 'translate(' + (a.width * .5) + 'px,' + (a.height - 30) + 'px)'; void cur.offsetWidth; cur.style.transition = '';
    }
    function finalState() {
      step(3); var p = q('[data-k=paste]'); p.classList.add('full'); p.textContent = '{ "data": … }';
      msg('me', '방코치 프롬프트 붙여넣기'); msg('ai', e(C.ask) + '<div class="hm-code">{ "data": … }<em>복사</em></div>');
      el.querySelectorAll('.hm-res div').forEach(function (d) { d.classList.add('in'); }); q('.hm-done').classList.add('in');
    }
    function play() {
      if (!el.isConnected) { live = false; T.forEach(clearTimeout); T = []; return; }
      if (!live) return; reset();
      var copy = q('[data-k=copy]'), inp = q('[data-k=in]'), paste = q('[data-k=paste]'), go = q('[data-k=go]'), code;
      at(500, function () { move(copy); });
      at(1300, function () { click(copy); q('.hm-toast').classList.add('in'); });
      at(2200, function () { q('.hm-toast').classList.remove('in'); step(1); move(inp); });
      at(2900, function () { click(); inp.classList.add('on'); q('[data-k=in] span').textContent = '방코치 프롬프트 붙여넣기…'; });
      at(3500, function () { inp.classList.remove('on'); q('[data-k=in] span').textContent = '메시지 입력'; msg('me', '방코치 ' + (C.copy === '요청문 복사' ? '요청문' : '프롬프트') + ' 붙여넣기'); });
      at(3900, function () { msg('ai', '<span class="hm-dots"><span></span><span></span><span></span></span>'); });
      at(4700, function () { log.lastChild.innerHTML = e(C.ask); });
      if (C.me) {
        at(5500, function () { msg('me', e(C.me)); });
        at(6100, function () { msg('ai', '<span class="hm-dots"><span></span><span></span><span></span></span>'); });
      }
      at(C.me ? 6900 : 5500, function () { var m = C.me ? log.lastChild : msg('ai', ''); m.innerHTML = '정리했어요. 아래 코드를 통째로 복사하세요.<div class="hm-code">{ "data": … }<em>복사</em></div>'; code = m.querySelector('em'); step(2); });
      at(C.me ? 7500 : 6100, function () { move(code); });
      at(C.me ? 8200 : 6800, function () { click(); code.classList.add('ok'); code.textContent = '복사됨'; });
      var b = C.me ? 9000 : 7600;
      at(b, function () { step(3); move(paste); });
      at(b + 700, function () { click(); paste.classList.add('full'); paste.textContent = '{ "data": { … } }'; });
      at(b + 1400, function () { move(go); });
      at(b + 2100, function () { click(go); });
      el.querySelectorAll('.hm-res div').forEach(function (d, i) { at(b + 2400 + i * 220, function () { d.classList.add('in'); }); });
      at(b + 3200, function () { q('.hm-done').classList.add('in'); });
      at(b + 6200, play);
    }
    if (calm || !('IntersectionObserver' in window)) { finalState(); return; }
    new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting && !live) { live = true; play(); } else if (!x.isIntersecting && live) { live = false; T.forEach(clearTimeout); T = []; } }); }, { threshold: .3 }).observe(el);
  }
  var SEL = ['.howgo', '.hero .flow', '.flow', '.hero .steps', 'table.steps-t', '.how'];
  function place() {
    var a = null; for (var i = 0; i < SEL.length && !a; i++) a = document.querySelector(SEL[i]); if (!a || a.closest('.hm')) return;
    var host = a.closest('.hero') || a, nx = host.nextElementSibling;
    if (nx && !nx.classList.contains('hm') && /(^|\s)(acts|row|btns)(\s|$)/.test(nx.className) && nx.querySelector('button')) host = nx;
    if (host.nextElementSibling && host.nextElementSibling.classList.contains('hm')) return;
    var el = build(); host.parentNode.insertBefore(el, host.nextSibling); run(el);
  }
  var pend = 0;
  new MutationObserver(function () { if (!pend) pend = requestAnimationFrame(function () { pend = 0; place(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') place(); else document.addEventListener('DOMContentLoaded', place);
})();
