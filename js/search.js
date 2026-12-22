// 사이트 검색: 도구·프롬프트·블로그·강의 영상·자료를 한 번에 찾습니다. (Ctrl+K 또는 / 로 열기)
(() => {
  const openBtn = document.getElementById("searchOpen");
  if (!openBtn) return;
  const TOOLS = [
    ["SPARK 경험 지도", "경험 정리 자기소개서 항목 연결", "/spark-map.html"],
    ["자기소개서 작성 솔루션", "자소서 초안 기업별 문항", "/tools/cover-letter.html"],
    ["1분 자기소개 메이커", "면접 첫 답변 자기소개", "/tools/self-intro.html"],
    ["인성면접 연습", "인성 질문 합쇼체 꼬리질문", "/tools/personality-interview.html"],
    ["경험면접 연습", "경험 꼬리질문 역량", "/tools/experience-interview.html"],
    ["상황면접 연습", "상황형 질문 판단 행동", "/tools/situational-interview.html"],
    ["PT면접 연습", "발표 과제 PREP 첨삭", "/tools/pt-interview.html"],
    ["토론·토의면접 연습", "토론 토의 가상 지원자", "/tools/discussion-interview.html"],
    ["포트폴리오면접 연습", "포트폴리오 질문 디자인", "/tools/portfolio-interview.html"],
    ["취업 솔루션 사용 가이드", "사용법 안내", "/tools/guide.html"],
    ["2026 하반기 대기업 자소서 문항", "그룹사별 신입·인턴 문항 모음", "/tools/company-questions.html"],
  ];
  const PAGES = [
    ["강사 소개", "방영황 이력 출강 대학 기관 강의 프로그램", "about"],
    ["강의 문의", "강의 문의 출강 일정 견적", "contact"],
    ["취업 솔루션", "프롬프트 모음 기업별 자기소개서", "prompts"],
    ["강의 영상", "영상", "videos"],
    ["자료 공유", "PPT PDF 자료 다운로드", "materials"],
    ["블로그", "취업 트렌드 AI 활용", "blog"],
  ];
  let remote = null; // {blog, videos, materials}
  const esc = (v) => String(v || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const norm = (v) => String(v || "").toLowerCase().replace(/\s+/g, "");

  const dlg = document.createElement("div");
  dlg.className = "search-overlay hidden";
  dlg.innerHTML = `
    <div class="search-box" role="dialog" aria-modal="true" aria-label="사이트 검색">
      <div class="search-field">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" placeholder="솔루션, 프롬프트, 블로그, 영상, 자료 검색" aria-label="검색어" />
        <button type="button" class="search-close" aria-label="검색 닫기">Esc</button>
      </div>
      <div class="search-results" aria-live="polite"></div>
    </div>`;
  document.body.appendChild(dlg);
  const input = dlg.querySelector("input");
  const out = dlg.querySelector(".search-results");

  async function loadRemote() {
    if (remote) return;
    remote = { blog: [], videos: [], materials: [] };
    const get = (u) => fetch(u, { cache: "no-store" }).then((r) => r.json()).catch(() => ({}));
    const [b, v, m] = await Promise.all([
      get("/api/posts"),
      get("/api/items?type=" + encodeURIComponent("영상")),
      get("/api/items?type=" + encodeURIComponent("자료")),
    ]);
    remote.blog = b.posts || [];
    remote.videos = v.items || [];
    remote.materials = m.items || [];
    render();
  }

  function hit(q, ...fields) {
    return norm(fields.join(" ")).includes(q);
  }

  function render() {
    const q = norm(input.value);
    if (!q) {
      out.innerHTML = `<p class="search-hint">자주 찾는 것: <button type="button" data-q="자기소개서">자기소개서</button><button type="button" data-q="면접">면접</button><button type="button" data-q="포트폴리오">포트폴리오</button><button type="button" data-q="강의 문의">강의 문의</button></p>`;
      return;
    }
    const groups = [];
    const add = (label, rows) => rows.length && groups.push([label, rows.slice(0, 6)]);
    add("페이지", PAGES.filter(([t, k]) => hit(q, t, k)).map(([t, k, tab]) => ({ t, d: "", act: `tab:${tab}` })));
    add("무료 취업 솔루션", TOOLS.filter(([t, k]) => hit(q, t, k)).map(([t, k, u]) => ({ t, d: k, act: `url:${u}` })));
    const P = typeof PROMPTS !== "undefined" ? PROMPTS : [];
    add("프롬프트", P.map((p, i) => ({ p, i })).filter(({ p }) => hit(q, p.title, p.category, p.description)).map(({ p, i }) => ({ t: p.title, d: p.category, act: `prompt:${i}` })));
    if (remote) {
      add("블로그", remote.blog.filter((p) => hit(q, p.title, p.summary, p.category)).map((p) => ({ t: p.title, d: p.date, act: `url:/blog/${p.id}` })));
      add("강의 영상", remote.videos.filter((p) => hit(q, p.title, p.description)).map((p) => ({ t: p.title, d: "영상", act: "tab:videos" })));
      add("자료", remote.materials.filter((p) => hit(q, p.title, p.description)).map((p) => ({ t: p.title, d: "자료", act: "tab:materials" })));
    }
    out.innerHTML = groups.length
      ? groups.map(([label, rows]) => `<div class="search-group"><h3>${label}</h3><ul>${rows.map((r) => `<li><button type="button" data-act="${esc(r.act)}"><strong>${esc(r.t)}</strong>${r.d ? `<span>${esc(r.d)}</span>` : ""}</button></li>`).join("")}</ul></div>`).join("")
      : `<p class="search-empty">“${esc(input.value)}”에 맞는 결과가 없어요. 다른 단어로 찾아보세요.</p>`;
  }

  function open() {
    dlg.classList.remove("hidden");
    document.body.classList.add("search-on");
    input.value = "";
    render();
    setTimeout(() => input.focus(), 30);
    loadRemote();
  }
  function close() {
    dlg.classList.add("hidden");
    document.body.classList.remove("search-on");
    openBtn.focus();
  }

  openBtn.addEventListener("click", open);
  input.addEventListener("input", render);
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest(".search-close")) return close();
    const hint = e.target.closest("[data-q]");
    if (hint) { input.value = hint.dataset.q; render(); input.focus(); return; }
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const [kind, val] = [b.dataset.act.slice(0, b.dataset.act.indexOf(":")), b.dataset.act.slice(b.dataset.act.indexOf(":") + 1)];
    close();
    if (kind === "url") location.href = val;
    else if (kind === "tab" && typeof switchTab === "function") switchTab(val);
    else if (kind === "prompt" && typeof openModal === "function") openModal(PROMPTS[Number(val)]);
  });
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
      e.preventDefault();
      dlg.classList.contains("hidden") ? open() : close();
    } else if (e.key === "Escape" && !dlg.classList.contains("hidden")) close();
  });
})();
