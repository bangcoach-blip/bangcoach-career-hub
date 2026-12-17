// AI 도구 쇼케이스: 왼쪽은 도구별 가상 AI 대화가 흘러나오고, 오른쪽은 도구 설명(인용 카드).
// 원본 카드(#tool6Rail .tool6)에서 내용을 읽어 만든다. JS가 없으면 원본 카드가 그대로 보인다.
(() => {
  const rail = document.getElementById('tool6Rail');
  if (!rail) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AUTO = 11000, SPEED = 18;
  const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // 도구별 예시 대화(실제 사용자 대화가 아닌 시연용)
  const CHATS = [
    { q: '동아리 회장, 카페 알바, 공모전 경험이 있어요. 자소서에 어떻게 써야 할지 모르겠어요.',
      a: [{ t: 'text', s: '세 경험을 SPARK 구조로 나눠 볼게요. 카페 알바부터 정리했어요.' },
          { t: 'code', lang: 'SPARK', s: 'S 상황  주말 주문이 몰리는 매장\nP 문제  음료 대기 시간이 길어짐\nA 행동  제조 동선을 바꾸자고 제안\nR 결과  대기 줄이 눈에 띄게 줄어듦\nK 배운 점  현장에서 문제를 먼저 찾는 태도' },
          { t: 'text', s: '이 경험은 “문제 해결”과 “고객 지향” 문항에 바로 쓸 수 있어요.' }],
      chips: ['문제 해결', '고객 지향', '협업'] },
    { q: '지원 동기 문항에 내 경험을 연결해 줘.',
      a: [{ t: 'text', s: '문항이 묻는 것은 “왜 이 회사·이 직무인가”예요. 경험 지도에서 맞는 재료를 골랐어요.' },
          { t: 'code', lang: '문항 분석', s: '핵심 키워드  지원 동기 · 입사 후 목표\n연결 경험    카페 동선 개선 (SPARK #2)\n첫 문장      “현장의 불편을 먼저 찾는 사람”' },
          { t: 'text', s: '이 흐름으로 초안을 쓰고, 밑줄 친 문장부터 다듬어 볼까요?' }],
      chips: ['지원 동기', '입사 후 포부'] },
    { q: '1분 자기소개를 경험 2개로 만들어 줘.',
      a: [{ t: 'text', s: '첫 문장–경험 1–연결 멘트–경험 2–마무리 순서로 짰어요.' },
          { t: 'code', lang: '1분 자기소개', s: '안녕하십니까, 현장의 불편을 먼저 찾는 지원자입니다.\n카페에서 일하며 제조 동선을 바꿔 대기 시간을 줄였고,\n이 태도를 공모전에서도 이어 갔습니다. …' },
          { t: 'text', s: '소리 내어 읽으면 약 55초예요. 타이머로 연습해 보세요.' }],
      chips: ['합쇼체', '55초'] },
    { q: '인성면접에서 “갈등 경험”을 물으면 어떻게 답하죠?',
      a: [{ t: 'text', s: '면접관은 갈등 자체보다 “어떻게 풀었는지”를 봐요. 5WHY로 원인부터 짚어 볼게요.' },
          { t: 'code', lang: '답변 구조', s: '상황 → 내 입장 → 상대 입장 이해 → 조율 행동 → 결과 → 배운 점' },
          { t: 'text', s: '이어서 꼬리질문 “다시 그 상황이라면?”도 준비해 둘게요.' }],
      chips: ['갈등 해결', '꼬리질문'] },
    { q: '내 경험으로 경험면접 질문을 뽑아 줘.',
      a: [{ t: 'text', s: '역량별로 질문 3개를 만들었어요. 답하면 꼬리질문이 이어져요.' },
          { t: 'code', lang: '예상 질문', s: '1. 동선을 바꾸자고 했을 때 반대는 없었나요?\n2. 결과를 어떻게 확인했나요?\n3. 그 경험이 우리 직무와 어떻게 이어지나요?' }],
      chips: ['주도성', '성과 확인', '직무 연결'] },
    { q: '상황면접 연습하고 싶어. 고객 불만 상황으로.',
      a: [{ t: 'text', s: '가상 상황을 드릴게요. 먼저 우선순위를 정하고 답해 보세요.' },
          { t: 'code', lang: '상황', s: '마감 10분 전, 주문이 잘못 나간 고객이 항의합니다.\n다른 손님도 기다리는 중입니다. 어떻게 하시겠습니까?' },
          { t: 'text', s: '답변 후에는 판단 기준과 대안을 같이 첨삭해 드려요.' }],
      chips: ['우선순위', '고객 응대'] },
    { q: 'PT면접 주제 하나 주고, 발표 흐름 잡아 줘.',
      a: [{ t: 'text', s: '주제를 드리고 PREP 구조로 발표 뼈대를 잡았어요.' },
          { t: 'code', lang: 'PREP', s: 'P 주장  매장 대기 문제는 동선 개선이 우선\nR 근거  주문 데이터 · 현장 관찰\nE 사례  피크 시간 제조대 재배치\nP 정리  비용 없이 바로 실행 가능' },
          { t: 'text', s: '발표 뒤 나올 꼬리질문 3개도 이어서 드릴게요.' }],
      chips: ['PREP', '꼬리질문'] },
    { q: '토론·토의면접 연습하고 싶어.',
      a: [{ t: 'text', s: 'AI 지원자 4명과 함께 모의 토의를 시작할게요. 주제는 “주 4일제 도입”이에요.' },
          { t: 'code', lang: '토의', s: '지원자 A  생산성이 떨어질 수 있습니다.\n지원자 B  업무 집중도가 오히려 높아집니다.\n당신의 차례  …' },
          { t: 'text', s: '끝나면 발언 비중·경청·합의 기여도를 피드백해 드려요.' }],
      chips: ['찬반 토론', '합의 도출'] },
    { q: '내 포트폴리오로 나올 면접 질문은?',
      a: [{ t: 'text', s: '포트폴리오에서 질문이 나올 만한 문장을 찾아 10개를 뽑았어요.' },
          { t: 'code', lang: '출처 문장 → 질문', s: '“대시보드로 업무 시간을 줄였다”\n→ 줄어든 시간은 어떻게 측정했나요?\n→ 다른 팀도 쓰고 있나요?' },
          { t: 'text', s: '질문마다 베스트 답변 예시도 함께 보여 드려요.' }],
      chips: ['출처 문장', '베스트 답변'] },
  ];

  const items = [...rail.querySelectorAll('.tool6')].map((a, i) => {
    const h3 = a.querySelector('h3');
    const go = a.querySelector('.tool6-go');
    return {
      title: h3.firstChild.textContent.trim(),
      badge: (h3.querySelector('.tool6-badge') || {}).textContent || '',
      text: a.querySelector('p').textContent.trim(),
      href: go.getAttribute('href'),
      cta: go.firstChild.textContent.trim(),
      chat: CHATS[i] || CHATS[0],
    };
  });
  if (!items.length) return;
  const N = items.length, pad = n => String(n).padStart(2, '0');

  const I = {
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M7 10v11H3V10zM7 10l4-8a3 3 0 0 1 3 3v4h6a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.6 21H7"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M17 14V3h4v11zM17 14l-4 8a3 3 0 0 1-3-3v-4H4a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.4 3H17"/></svg>',
  };

  const box = document.createElement('div');
  box.className = 'tsc';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-roledescription', 'carousel');
  box.setAttribute('aria-label', 'AI 취업 솔루션');
  box.innerHTML = `
    <div class="tsc-chat">
      <div class="chat-head"><span class="chat-logo" aria-hidden="true">AI</span><b>방코치 AI</b><small>예시 대화</small><span class="tsc-num"></span></div>
      <div class="chat-body">
        <p class="chat-user"></p>
        <div class="chat-ai" aria-live="off">
          <div class="chat-blocks"></div>
          <div class="chat-chips"></div>
          <div class="chat-bar" role="toolbar" aria-label="답변 도구">
            <button type="button" data-act="copy" aria-label="답변 복사">${I.copy}</button>
            <button type="button" data-act="redo" aria-label="다시 생성">${I.redo}</button>
            <button type="button" data-act="up" aria-label="좋아요" aria-pressed="false">${I.up}</button>
            <button type="button" data-act="down" aria-label="별로예요" aria-pressed="false">${I.down}</button>
            <span class="chat-toast" role="status"></span>
          </div>
        </div>
      </div>
    </div>
    <div class="tsc-main">
      <svg class="tsc-quote" viewBox="0 0 48 36" aria-hidden="true"><path d="M0 36V20Q0 6 14 0l3 5Q9 9 8 18h9v18zm27 0V20Q27 6 41 0l3 5q-8 4-9 13h9v18z"/></svg>
      <div class="tsc-slide" aria-live="polite">
        <p class="tsc-text"></p>
        <div class="tsc-who">
          <span class="tsc-ava" aria-hidden="true"></span>
          <span><b class="tsc-name"></b><small class="tsc-badge"></small></span>
        </div>
      </div>
      <div class="tsc-foot">
        <a class="tsc-go" href="#"></a>
        <div class="tsc-nav">
          <button type="button" class="tsc-btn" data-d="-1" aria-label="이전 솔루션">←</button>
          <span class="tsc-count" aria-hidden="true"></span>
          <button type="button" class="tsc-btn" data-d="1" aria-label="다음 솔루션">→</button>
        </div>
      </div>
    </div>
    <div class="tsc-dots" role="tablist" aria-label="솔루션 선택">
      ${items.map((it, i) => `<button type="button" role="tab" class="tsc-dot" data-i="${i}" aria-label="${i + 1}. ${esc(it.title)}"><i aria-hidden="true">${pad(i + 1)}</i><span>${esc(it.title)}</span></button>`).join('')}
    </div>`;
  rail.after(box);
  rail.hidden = true;

  const $ = s => box.querySelector(s);
  const chat = $('.tsc-chat'), body = $('.chat-body'), blocksEl = $('.chat-blocks'), chipsEl = $('.chat-chips'),
    bar = $('.chat-bar'), toast = $('.chat-toast'), slide = $('.tsc-slide'), dots = [...box.querySelectorAll('.tsc-dot')];
  let cur = -1, busy = false, run = 0, streaming = false;

  // ── 대화 흘려 쓰기 ──
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const caret = document.createElement('span');
  caret.className = 'chat-caret';
  caret.setAttribute('aria-hidden', 'true');

  async function stream(i) {
    const id = ++run, c = items[i].chat;
    streaming = true;
    $('.chat-user').textContent = c.q;
    blocksEl.innerHTML = ''; chipsEl.innerHTML = '';
    bar.classList.remove('show');
    bar.querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    body.scrollTop = 0;
    if (!reduce) await sleep(450);
    for (const b of c.a) {
      if (id !== run) return;
      let target;
      if (b.t === 'code') {
        const wrap = document.createElement('div');
        wrap.className = 'chat-code';
        wrap.innerHTML = `<div class="chat-code-head"><span>${esc(b.lang || '')}</span><button type="button" aria-label="이 블록 복사">${I.copy}<em>복사</em></button></div><pre></pre>`;
        wrap.querySelector('button').onclick = () => copyText(b.s);
        blocksEl.appendChild(wrap);
        target = wrap.querySelector('pre');
      } else {
        target = document.createElement('p');
        blocksEl.appendChild(target);
      }
      if (reduce) { target.textContent = b.s; continue; }
      target.appendChild(caret);
      const node = document.createTextNode('');
      target.insertBefore(node, caret);
      for (let k = 0; k < b.s.length; k += 2) {
        if (id !== run) return;
        node.data = b.s.slice(0, k + 2);
        body.scrollTop = body.scrollHeight;
        await sleep(SPEED);
      }
      await sleep(160);
    }
    if (id !== run) return;
    caret.remove();
    chipsEl.innerHTML = c.chips.map((t, k) => `<span><b>${k + 1}</b>${esc(t)}</span>`).join('');
    bar.classList.add('show');
    body.scrollTop = body.scrollHeight;
    streaming = false;
  }

  function copyText(t) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => say('복사했어요'), () => say('복사할 수 없어요'));
  }
  let toastT;
  function say(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 1600); }

  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'copy') copyText(items[cur].chat.a.map(x => x.s).join('\n\n'));
    else if (act === 'redo') { stream(cur); restart(); }
    else {
      const on = b.getAttribute('aria-pressed') !== 'true';
      bar.querySelectorAll('[aria-pressed]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', on);
      if (on) say(act === 'up' ? '의견 고마워요' : '더 나은 답을 준비할게요');
    }
  });

  // ── 오른쪽 설명 ──
  function fill(i) {
    const it = items[i];
    $('.tsc-num').textContent = pad(i + 1) + ' / ' + pad(N);
    $('.tsc-text').textContent = it.text;
    $('.tsc-ava').textContent = pad(i + 1);
    $('.tsc-name').textContent = it.title;
    $('.tsc-badge').textContent = it.badge;
    const go = $('.tsc-go');
    go.href = it.href;
    go.innerHTML = `${esc(it.cta)} <span aria-hidden="true">→</span>`;
    $('.tsc-count').textContent = `${pad(i + 1)} / ${pad(N)}`;
    dots.forEach((d, k) => { d.setAttribute('aria-selected', k === i); d.tabIndex = k === i ? 0 : -1; });
  }

  const ease = 'cubic-bezier(.22,1,.36,1)';
  async function show(i, dir = 1) {
    i = (i + N) % N;
    if (i === cur || busy) return;
    if (cur < 0 || reduce) { cur = i; fill(i); stream(i); return; }
    busy = true;
    const parts = [...slide.children, chat];
    await Promise.all(parts.map((el, k) => el.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-12 * dir}px)` }],
      { duration: 220, delay: k * 40, easing: 'ease-in', fill: 'forwards' }).finished));
    cur = i; fill(i); stream(i);
    await Promise.all(parts.map((el, k) => el.animate(
      [{ opacity: 0, transform: `translateY(${18 * dir}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 520, delay: k * 70, easing: ease, fill: 'forwards' }).finished));
    parts.forEach(el => el.getAnimations().forEach(a => a.cancel()));
    busy = false;
  }

  box.addEventListener('click', e => {
    const b = e.target.closest('.tsc-btn'); if (b) { show(cur + +b.dataset.d, +b.dataset.d); restart(); return; }
    const d = e.target.closest('.tsc-dot'); if (d) { show(+d.dataset.i, +d.dataset.i >= cur ? 1 : -1); restart(); }
  });
  box.addEventListener('keydown', e => {
    if (e.target.closest('a, .chat-bar, .chat-code')) return;
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); show(cur + d, d); restart();
    if (e.target.classList.contains('tsc-dot')) setTimeout(() => dots[cur].focus(), 0);
  });

  // 자동 넘김: 대화가 끝난 뒤에만, 마우스·포커스가 안에 있거나 화면 밖이면 멈춤
  let timer = null, hover = false, visible = false;
  const tick = () => { if (visible && !hover && !streaming && !box.contains(document.activeElement) && !document.hidden) show(cur + 1, 1); };
  const restart = () => { if (reduce) return; clearInterval(timer); timer = setInterval(tick, AUTO); };
  box.addEventListener('pointerenter', () => { hover = true; });
  box.addEventListener('pointerleave', () => { hover = false; });
  new IntersectionObserver(es => {
    const was = visible; visible = es[0].isIntersecting;
    if (visible && !was && cur >= 0 && !streaming && !reduce) stream(cur); // 화면에 들어올 때 대화 다시 시작
  }, { threshold: .4 }).observe(box);

  show(0);
  restart();
})();
