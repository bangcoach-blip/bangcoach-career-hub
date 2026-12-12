// 내 AI로 해보는 도구: 어드민에 등록된 도구(노션 '도구' 유형)를 홈과 프롬프트 도구 탭 위쪽에 보여줍니다.
(() => {
  const esc = (v) =>
    String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const safeHref = (u) => (/^(\/(?!\/)|https:\/\/)/.test(u) ? esc(u) : "#");

  const clean = (v) => String(v || "").replace(/\s*시험지\s*메이커/g, " 연습").trim();

  function card(t) {
    const tool = t.tool;
    const lock = t.locked ? ' data-lock="1"' : "";
    const samples = tool.samples.length
      ? `<p class="ai-tool-samples"><span>샘플 보기</span>${tool.samples
          .map((s) => `<a href="${safeHref(s.href)}" target="_blank" rel="noopener"${lock}>${esc(s.name)}</a>`)
          .join("")}</p>`
      : "";
    const claude = tool.claude
      ? `<a class="ai-tool-btn" href="${safeHref(tool.claude)}" target="_blank" rel="noopener">Claude로 하기 ↗</a>`
      : "";
    return `<article class="ai-tool-card">
      <div class="ai-tool-card-head">
        <span class="ai-tool-cat">${esc(t.subCategory || "AI 도구")}</span>${Access.lockTag(t.locked)}
        <span class="ai-tool-like">${Likes.button(t.id, "item", t.likes)}</span>
      </div>
      <h3 class="ai-tool-title">${esc(clean(t.title))}</h3>
      <p class="ai-tool-desc">${esc(t.description || "")}</p>
      ${samples}
      <div class="ai-tool-actions">
        <a class="ai-tool-btn ai-tool-btn--primary" href="${safeHref(tool.href)}" target="_blank" rel="noopener"${lock}>시작하기 →</a>
        ${claude}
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
        { label: "경험 정리", href: "/spark-map.html", img: "spark", title: "SPARK 경험 지도", desc: "내 경험을 정리하고 어느 항목에 쓸지 연결합니다.", next: "[자기소개서 작성하기]를 누르면 정리한 내용이 2단계로 넘어갑니다." },
        { label: "자기소개서 작성", href: "/tools/cover-letter.html", img: "cover", title: "자기소개서 작성 도구", desc: "1차 초안을 바탕으로 기본 항목과 기업별 문항을 다듬습니다. 분석 자료도 올려 쓸 수 있습니다." },
      ],
    },
    {
      id: "interview",
      name: "면접 준비",
      steps: [
        { label: "1분 자기소개", href: "/tools/self-intro.html", img: "intro", title: "1분 자기소개 메이커", desc: "면접의 첫 답변을 먼저 만듭니다." },
        { label: "인성면접", href: "/tools/personality-interview.html", img: "insung", title: "인성면접 연습", desc: "자주 묻는 인성 질문의 답변을 준비합니다." },
        { label: "경험면접", href: "/tools/experience-interview.html", img: "exp", title: "경험면접 연습", desc: "내 경험을 파고드는 꼬리 질문에 대비합니다." },
        { label: "상황면접", href: "/tools/situational-interview.html", img: "sit", title: "상황면접 연습", desc: "상황형 질문에 판단과 행동으로 답하는 연습을 합니다." },
        { label: "PT면접", href: "/tools/pt-interview.html", img: "pt", title: "PT면접 연습", desc: "발표 과제를 풀고 해설로 점검합니다." },
        { label: "토론·토의면접", href: "/tools/discussion-interview.html", img: "disc", title: "토론·토의면접 연습", desc: "AI 가상 지원자 4명과 모의 토의합니다.", hint: "도구 안에서 샘플로 먼저 체험할 수 있습니다." },
        { label: "포트폴리오면접", href: "/tools/portfolio-interview.html", img: "port", title: "포트폴리오 면접 연습", desc: "내 포트폴리오를 보며 그 내용에서 나온 질문과 베스트 답변으로 연습합니다.", hint: "IT·디자인·이공계용, 샘플 화면 먼저 보기" },
      ],
    },
  ];
  const flow = document.getElementById("toolFlow");
  let track = "resume";

  const pad = (n) => String(n).padStart(2, "0");

  function step(s, t, i, n) {
    const tool = t && t.tool;
    const lock = t && t.locked ? ' data-lock="1"' : "";
    const samples = tool && tool.samples.length
      ? `<p class="fx-samples"><span>샘플</span>${tool.samples
          .map((x) => `<a href="${safeHref(x.href)}" target="_blank" rel="noopener"${lock}>${esc(x.name)}</a>`)
          .join("")}</p>`
      : "";
    const claude = tool && tool.claude
      ? `<a class="fx-sub" href="${safeHref(tool.claude)}" target="_blank" rel="noopener">Claude로 하기 ↗</a>`
      : "";
    const link = i < n - 1
      ? `<div class="fx-link" aria-hidden="true"><i></i><span>${pad(i + 1)}<b>→</b>${pad(i + 2)}</span><i></i><em>↓</em></div>`
      : "";
    return `<li class="fx-step">
      <article class="fx-card">
        <div class="fx-shot"><img src="/img/tools/${s.img}.webp" alt="${esc(s.title)} 화면" width="960" height="615" loading="lazy" /></div>
        <div class="fx-body">
          <div class="fx-head"><span class="fx-num">${pad(i + 1)}</span><span class="fx-label">${esc(s.label)}</span>${t ? Access.lockTag(t.locked) : ""}</div>
          <h3 class="fx-title">${esc(s.title)}</h3>
          <p class="fx-desc">${esc(s.desc)}</p>
          ${s.next ? `<p class="fx-next">${esc(s.next)}</p>` : ""}
          ${samples || (s.hint ? `<p class="fx-hint">${esc(s.hint)}</p>` : "")}
          <div class="fx-foot">
            <a class="fx-go" href="${safeHref(s.href)}" target="_blank" rel="noopener"${lock}>도구 시작하기<span aria-hidden="true">→</span></a>
            ${claude}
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
      ? `<h3 class="flow-others">그 밖의 도구</h3><div class="ai-tool-grid">${others.map(card).join("")}</div>`
      : "";
    flow.innerHTML = `<div class="fx-tabs" role="group" aria-label="준비할 것 고르기">${tabs}</div>${panels}${rest}`;
    reveal();
  }

  if (flow) {
    flow.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-track]");
      if (!b) return;
      track = b.dataset.track;
      flow.querySelectorAll(".fx-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.track === track)));
      flow.querySelectorAll("[data-panel]").forEach((x) => x.classList.toggle("hidden", x.dataset.panel !== track));
      if (b.classList.contains("fx-jump")) flow.querySelector(".fx-tabs").scrollIntoView({ behavior: "smooth", block: "start" });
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
