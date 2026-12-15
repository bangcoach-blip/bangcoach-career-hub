// 내 AI로 해보는 도구: 어드민에 등록된 도구(노션 '도구' 유형)를 홈과 프롬프트 도구 탭 위쪽에 보여줍니다.
if (!document.querySelector('script[src="/js/motion-shot.js"]')) { const m = document.createElement("script"); m.src = "/js/motion-shot.js"; document.head.appendChild(m); } // 도구 화면 움직임
(() => {
  const esc = (v) =>
    String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const safeHref = (u) => (/^(\/(?!\/)|https:\/\/)/.test(u) ? esc(u) : "#");

  // 승인제 도구: 승인 전에는 예시 결과와 사용 신청만 보여 줍니다(잠금은 middleware.js, 신청은 /apply.html)
  const GATE = {
    "/spark-map.html": ["resume", "spark-map", "/samples/spark-cj-marketing.html"],
    "/tools/cover-letter.html": ["resume", "cover-letter", "/tools/samples/cover-letter-cj.html"],
    "/tools/self-intro.html": ["interview", "self-intro", "/tools/samples/self-intro-marketing.html"],
    "/tools/personality-interview.html": ["interview", "personality-interview", "/tools/samples/personality-interview-retail-sales.html"],
    "/tools/experience-interview.html": ["interview", "experience-interview", "/tools/samples/experience-interview-sample.html"],
    "/tools/situational-interview.html": ["interview", "situational-interview", "/tools/samples/situational-interview-sample.html"],
    "/tools/pt-interview.html": ["interview", "pt-interview", "/tools/samples/pt-situational-hanbit-food.html"],
    "/tools/discussion-interview.html": ["interview", "discussion-interview", "/tools/samples/discussion-interview-sample.html"],
    "/tools/portfolio-interview.html": ["interview", "portfolio-interview", "/tools/samples/portfolio-interview-sample.html"],
  };
  let GRANT = {};
  const LOCK_TAG = '<span class="lock-tag gate-tag">승인 후 사용</span>';
  // 승인 전이면 { example, apply } 를, 승인됐거나 승인제가 아니면 null
  function gate(href) {
    const g = GATE[href];
    if (!g || GRANT[g[0]]) return null;
    const apply = `/apply.html?g=${g[0]}&t=${g[1]}`;
    return { apply, example: g[2] || apply };
  }

  const clean = (v) => String(v || "").replace(/\s*시험지\s*메이커/g, " 연습").trim();

  function card(t) {
    const tool = t.tool;
    const gt = gate(tool.href);
    const lock = t.locked && !gt ? ' data-lock="1"' : "";
    const samples = tool.samples.length
      ? `<p class="ai-tool-samples"><span>샘플 보기</span>${tool.samples
          .map((s) => `<a href="${safeHref(s.href)}" target="_blank" rel="noopener"${lock}>${esc(s.name)}</a>`)
          .join("")}</p>`
      : "";
    const claude = tool.claude && !GATE[tool.href]
      ? `<a class="ai-tool-btn" href="${safeHref(tool.claude)}" target="_blank" rel="noopener">Claude로 하기 ↗</a>`
      : "";
    return `<article class="ai-tool-card">
      <div class="ai-tool-card-head">
        <span class="ai-tool-cat">${esc(t.subCategory || "AI 솔루션")}</span>${gt ? LOCK_TAG : Access.lockTag(t.locked)}
        <span class="ai-tool-like">${Likes.button(t.id, "item", t.likes)}</span>
      </div>
      <h3 class="ai-tool-title">${esc(clean(t.title))}</h3>
      <p class="ai-tool-desc">${esc(t.description || "")}</p>
      ${samples}
      <div class="ai-tool-actions">
        ${gt
          ? `<a class="ai-tool-btn ai-tool-btn--primary" href="${safeHref(gt.example)}" target="_blank" rel="noopener">예시 결과 보기 →</a><a class="ai-tool-btn" href="${safeHref(gt.apply)}">사용 신청</a>`
          : `<a class="ai-tool-btn ai-tool-btn--primary" href="${safeHref(tool.href)}" target="_blank" rel="noopener"${lock}>시작하기 →</a>${claude}`}
      </div>
    </article>`;
  }

  // 코드가 필요한 도구: 코드를 입력받은 뒤 같은 창에서 엽니다(새 창은 팝업으로 막힐 수 있음)
  document.addEventListener("click", async (e) => {
    const a = e.target.closest("a[data-lock]");
    if (!a || Access.unlocked) return;
    e.preventDefault();
    if (await Access.ensure()) location.href = a.href;
  });

  // 프롬프트 도구 탭의 흐름도. 어드민에 등록된 도구는 주소(href)로 찾아 제목·샘플·좋아요를 함께 보여줍니다.
  const TRACKS = [
    {
      id: "resume",
      name: "자기소개서 작성",
      steps: [
        { label: "경험 정리", href: "/spark-map.html", img: "spark", chip: "경험 → 자소서 재료", does: ["흩어진 경험을 AI와 대화하며 정리", "SPARK 구조로 경험 카드 완성", "자소서 항목에 어떤 경험을 쓸지 연결"], title: "SPARK 경험 지도", desc: "내 경험을 정리하고 어느 항목에 쓸지 연결합니다.", next: "[자기소개서 작성하기]를 누르면 정리한 내용이 2단계로 넘어갑니다." },
        { label: "자기소개서 작성", href: "/tools/cover-letter.html", img: "cover", chip: "1차 초안 → 완성본", does: ["항목별 요청문 복사해 내 AI에 보내기", "AI 답변 붙여넣고 방코치 기준으로 다듬기", "기업별 문항 추가와 분석 자료 반영"], title: "자기소개서 작성 도구", desc: "1차 초안을 바탕으로 기본 항목과 기업별 문항을 다듬습니다. 분석 자료도 올려 쓸 수 있습니다." },
      ],
    },
    {
      id: "interview",
      name: "면접 준비",
      steps: [
        { label: "1분 자기소개", href: "/tools/self-intro.html", img: "intro", chip: "4단계로 끝나요", does: ["경험 1~3개 골라 연결 멘트로 잇기", "격식 문체로 고쳐 쓰고 점검", "1분 타이머로 말하기 연습"], title: "1분 자기소개 메이커", desc: "면접의 첫 답변을 먼저 만듭니다." },
        { label: "인성면접", href: "/tools/personality-interview.html", img: "insung", chip: "질문 → 베스트 답변", does: ["영역별 인성 질문 받기", "5WHY로 질문 의도 분석", "베스트 답변 보고 말하기 연습·리포트"], title: "인성면접 연습", desc: "자주 묻는 인성 질문의 답변을 준비합니다." },
        { label: "경험면접", href: "/tools/experience-interview.html", img: "exp", chip: "경험 → 꼬리질문 대비", does: ["5가지 카테고리 경험 질문", "5Whys 의도 분석과 SPARK 답변", "면접관 모드로 꼬리질문 연습"], title: "경험면접 연습", desc: "내 경험을 파고드는 꼬리 질문에 대비합니다." },
        { label: "상황면접", href: "/tools/situational-interview.html", img: "sit", chip: "상황 → 판단 → 행동", does: ["6가지 상황 유형 질문", "3단계 답변 틀로 구조화", "꼬리질문과 30점 평가로 수정"], title: "상황면접 연습", desc: "상황형 질문에 판단과 행동으로 답하는 연습을 합니다." },
        { label: "PT면접", href: "/tools/pt-interview.html", img: "pt", chip: "문제 → 발표 → 해설", does: ["영역별 PT 문제 받기", "실전처럼 풀고 답안 쓰기", "PREP 첨삭과 해설로 점검"], title: "PT면접 연습", desc: "발표 과제를 풀고 해설로 점검합니다." },
        { label: "토론·토의면접", href: "/tools/discussion-interview.html", img: "disc", chip: "AI 지원자 4명과 토의", does: ["토론·토의 3가지 유형", "가상 지원자 4명과 모의 토의", "피드백과 꼬리질문 받기"], title: "토론·토의면접 연습", desc: "AI 가상 지원자 4명과 모의 토의합니다.", hint: "도구 안에서 샘플로 먼저 체험할 수 있습니다." },
        { label: "포트폴리오면접", href: "/tools/portfolio-interview.html", img: "port", chip: "내 포트폴리오에서 질문", does: ["포트폴리오 파일 올리기", "근거 문장과 함께 질문 10개", "베스트 답변과 꼬리질문 사슬"], title: "포트폴리오 면접 연습", desc: "내 포트폴리오를 보며 그 내용에서 나온 질문과 베스트 답변으로 연습합니다.", hint: "IT·디자인·이공계용, 샘플 화면 먼저 보기" },
      ],
    },
  ];
  const flow = document.getElementById("toolFlow");
  let track = "resume";

  const pad = (n) => String(n).padStart(2, "0");

  function step(s, t, i, n) {
    const tool = t && t.tool;
    const gt = gate(s.href);
    const lock = t && t.locked && !gt ? ' data-lock="1"' : "";
    const samples = tool && tool.samples.length
      ? `<p class="fx-samples"><span>샘플</span>${tool.samples
          .map((x) => `<a href="${safeHref(x.href)}" target="_blank" rel="noopener"${lock}>${esc(x.name)}</a>`)
          .join("")}</p>`
      : "";
    const claude = tool && tool.claude && !GATE[s.href]
      ? `<a class="fx-sub" href="${safeHref(tool.claude)}" target="_blank" rel="noopener">Claude로 하기 ↗</a>`
      : "";
    const link = i < n - 1
      ? `<div class="fx-link" aria-hidden="true"><i></i><span>${pad(i + 1)}<b>→</b>${pad(i + 2)}</span><i></i><em>↓</em></div>`
      : "";
    return `<li class="fx-step" data-i="${i}">
      <article class="fx-card">
        <div class="fx-shot"><video class="mshot" data-src="/img/tools/${s.img}.mp4" poster="/img/tools/${s.img}.webp" muted loop playsinline preload="none" aria-label="${esc(s.title)} 실행 화면" width="1200" height="769"></video>${s.chip ? `<span class="fx-chip">${esc(s.chip)}</span>` : ""}</div>
        <div class="fx-body">
          <div class="fx-head"><span class="fx-num">${pad(i + 1)}</span><span class="fx-label">${esc(s.label)}</span>${gt ? LOCK_TAG : t ? Access.lockTag(t.locked) : ""}</div>
          <h3 class="fx-title">${esc(s.title)}</h3>
          <p class="fx-desc">${esc(s.desc)}</p>
          ${s.does ? `<ul class="fx-does">${s.does.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
          ${s.next ? `<p class="fx-next">${esc(s.next)}</p>` : ""}
          ${samples || (s.hint ? `<p class="fx-hint">${esc(s.hint)}</p>` : "")}
          <div class="fx-foot">
            ${gt
              ? `<a class="fx-go" href="${safeHref(gt.example)}" target="_blank" rel="noopener">예시 결과 보기<span aria-hidden="true">→</span></a><a class="fx-sub" href="${safeHref(gt.apply)}">사용 신청</a>`
              : `<a class="fx-go" href="${safeHref(s.href)}" target="_blank" rel="noopener"${lock}>솔루션 시작하기<span aria-hidden="true">→</span></a>${claude}`}
            <span class="fx-like">${t ? Likes.button(t.id, "item", t.likes) : ""}</span>
          </div>
        </div>
      </article>
      ${link}
    </li>`;
  }

  let io;
  function reveal() {
    const els = flow.querySelectorAll(".fx-step:not(.in), .fx-jump:not(.in)");
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    io = io || new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
  }

  function renderDots() {
    const k = TRACKS.find((x) => x.id === track);
    const dots = flow.querySelector(".fx-dots");
    if (!k || !dots) return;
    dots.innerHTML = k.steps.map((st, i) => `<button type="button" data-step="${i}">${pad(i + 1)} ${esc(st.label)}</button>`).join("");
    spy();
  }

  function spy() {
    const panel = flow && flow.querySelector(`[data-panel="${track}"]`);
    const dots = flow && flow.querySelectorAll(".fx-dots button");
    if (!panel || !dots || !dots.length) return;
    const steps = [...panel.querySelectorAll(".fx-step")];
    const line = innerHeight * 0.45;
    let cur = 0;
    steps.forEach((el, i) => { if (el.getBoundingClientRect().top < line) cur = i; });
    dots.forEach((d, i) => {
      d.classList.toggle("cur", i === cur);
      d.classList.toggle("done", i < cur);
      if (i === cur) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current");
    });
    const bar = flow.querySelector(".fx-prog i");
    if (bar) bar.style.width = ((cur + 1) / steps.length) * 100 + "%";
    const box = flow.querySelector(".fx-dots");
    const c = dots[cur];
    if (box && c && box.scrollWidth > box.clientWidth) box.scrollTo({ left: c.offsetLeft - 16, behavior: "smooth" });
  }

  function renderFlow(tools = []) {
    if (!flow) return;
    const byHref = new Map(tools.map((t) => [t.tool.href, t]));
    const known = new Set(TRACKS.flatMap((k) => k.steps.map((s) => s.href)));
    const others = tools.filter((t) => !known.has(t.tool.href));
    const tabs = TRACKS.map(
      (k) => `<button type="button" data-track="${k.id}" aria-pressed="${k.id === track}">${k.name} <small>(${k.steps.length}단계)</small></button>`
    ).join("");
    const panels = TRACKS.map((k) => {
      const jump = k.id === "resume"
        ? `<button type="button" class="fx-jump" data-track="interview">
            <span><small>자기소개서를 마쳤다면</small>면접 준비로 이어가기</span><i aria-hidden="true">→</i>
          </button>`
        : "";
      return `<div class="fx-panel${k.id === track ? "" : " hidden"}" data-panel="${k.id}">
        <ol class="fx-list">${k.steps.map((s, i) => step(s, byHref.get(s.href), i, k.steps.length)).join("")}</ol>${jump}
      </div>`;
    }).join("");
    const rest = others.length
      ? `<h3 class="flow-others">그 밖의 솔루션</h3><div class="ai-tool-grid">${others.map(card).join("")}</div>`
      : "";
    flow.innerHTML = `<div class="fx-bar"><div class="fx-tabs" role="group" aria-label="준비할 것 고르기">${tabs}</div><div class="fx-dots" aria-label="단계 바로가기"></div><div class="fx-prog" aria-hidden="true"><i></i></div></div>${panels}${rest}`;
    renderDots();
    reveal();
  }

  if (flow) {
    let ticking = false;
    addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; spy(); });
    }, { passive: true });
    flow.addEventListener("click", (e) => {
      const d = e.target.closest(".fx-dots button");
      if (!d) return;
      const el = flow.querySelector(`[data-panel="${track}"] .fx-step[data-i="${d.dataset.step}"]`);
      if (!el) return;
      el.classList.add("in");
      el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
    flow.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-track]");
      if (!b) return;
      track = b.dataset.track;
      flow.querySelectorAll(".fx-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.track === track)));
      flow.querySelectorAll("[data-panel]").forEach((x) => x.classList.toggle("hidden", x.dataset.panel !== track));
      if (b.classList.contains("fx-jump")) flow.scrollIntoView({ behavior: "smooth", block: "start" });
      renderDots();
      reveal();
    });
    // 카드 아무 곳이나 눌러도 시작: 물결 반응 후 주 버튼으로 이동
    flow.addEventListener("click", (e) => {
      const card = e.target.closest(".fx-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2;
      const w = document.createElement("span");
      w.className = "ripple";
      w.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      card.appendChild(w);
      setTimeout(() => w.remove(), 550);
      if (e.target.closest("a, button")) return;
      card.querySelector(".fx-go")?.click();
    });
  }

  async function load() {
    const targets = [document.getElementById("homeToolGrid")].filter(Boolean);
    const sections = [document.getElementById("homeTools")].filter(Boolean);
    renderFlow();
    try {
      GRANT = (await (await fetch("/api/grant", { cache: "no-store" })).json()).groups || {};
    } catch (e) {}
    try {
      const res = await fetch("/api/items?type=" + encodeURIComponent("도구"), { cache: "no-store" });
      const data = await res.json();
      const tools = (data.items || []).filter((i) => i.tool);
      sections.forEach((s) => s.classList.toggle("hidden", tools.length === 0));
      targets.forEach((el) => (el.innerHTML = tools.map(card).join("")));
      renderFlow(tools);
    } catch (e) {
      sections.forEach((s) => s.classList.add("hidden"));
    }
  }
  load();
})();
