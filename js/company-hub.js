// 기업별 자기소개서 가이드 — 업종 → 기업 → 기업마다 블로그 글처럼 한 페이지(문항별 작성 요령 + 프롬프트)
// 노션 '사이트 콘텐츠' DB에서 유형 '기업자소서'로 발행한 페이지를 불러옵니다.
//   제목 = 기업명, 카테고리 = 업종, 설명 = 한 줄 소개, 소분류 = 기출연도(예: 2027 상)
//   본문: 맨 위 글 = 들어가는 말(인재상 등), 제목2 = 문항(앞에 [2027 상]을 붙이면 문항별 기출연도),
//         그 아래 글 = 작성 요령, 코드 블록 = 프롬프트
(() => {
  const root = document.getElementById("coHub");
  if (!root) return;
  const tab = document.getElementById("tab-prompts");
  const browse = document.getElementById("coBrowse");
  const chipsEl = document.getElementById("coIndustries");
  const gridEl = document.getElementById("coGrid");
  const detailEl = document.getElementById("coDetail");

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ALL = "전체";
  let companies = [];
  let industry = ALL;
  const cache = new Map();

  // 문항 제목 앞의 [2027 상] 같은 표시를 기출연도로 떼어 냅니다
  const YEAR = /^\s*[\[(（]\s*(\d{4}\s*(?:년\s*)?(?:상반기|하반기|상|하)?)\s*[\])）]\s*/;
  function splitYear(t) {
    const text = String(t || "");
    const m = text.match(YEAR);
    return m ? { year: m[1].replace(/\s+/g, " "), title: text.slice(m[0].length) } : { year: "", title: text };
  }

  function empty() {
    chipsEl.hidden = true;
    gridEl.innerHTML = `
      <div class="co-empty">
        <p class="co-empty-title">기업별 가이드를 준비하고 있어요</p>
        <p class="co-empty-desc">업종별로 기업을 하나씩 정리하고 있어요. 기업마다 기출 문항별 작성 요령과 프롬프트를 한 페이지로 올릴 예정이에요.</p>
      </div>`;
  }

  function industries() {
    const seen = [];
    companies.forEach((c) => c.category && !seen.includes(c.category) && seen.push(c.category));
    return seen;
  }

  function renderChips() {
    const list = industries();
    chipsEl.hidden = list.length < 2;
    chipsEl.innerHTML = [ALL, ...list]
      .map((name) => {
        const n = name === ALL ? companies.length : companies.filter((c) => c.category === name).length;
        const on = name === industry;
        return `<button type="button" class="co-chip${on ? " is-on" : ""}" role="tab" aria-selected="${on}" data-ind="${esc(name)}">${esc(name)}<span class="co-chip-n">${n}</span></button>`;
      })
      .join("");
  }

  function renderGrid() {
    const list = industry === ALL ? companies : companies.filter((c) => c.category === industry);
    gridEl.innerHTML = list
      .map(
        (c, i) => `
      <button type="button" class="co-card" data-id="${esc(c.id)}" style="--i:${i}">
        <span class="co-card-top">
          <span class="co-card-ind">${esc(c.category || "기타")}</span>
          ${c.subCategory ? `<span class="co-year">${esc(c.subCategory)} 기출</span>` : ""}
        </span>
        <span class="co-card-name">${esc(c.title)}${typeof Access !== "undefined" ? Access.lockTag(c.locked) : ""}</span>
        ${c.description ? `<span class="co-card-desc">${esc(c.description)}</span>` : ""}
        <span class="co-card-go">작성 가이드 읽기 <span aria-hidden="true">→</span></span>
      </button>`
      )
      .join("");
  }

  async function loadSections(c) {
    if (cache.has(c.id)) return cache.get(c.id);
    const url = `/api/items?id=${encodeURIComponent(c.id)}&sections=1`;
    let res = await fetch(url);
    if (res.status === 403) {
      if (!(await Access.ensure())) return null;
      res = await fetch(url);
    }
    if (!res.ok) throw new Error("load failed");
    const data = await res.json();
    cache.set(c.id, data);
    return data;
  }

  function itemHtml(s, i, c) {
    const { year, title } = splitYear(s.title);
    const y = year || c.subCategory || "";
    return `
      <section class="co-post-q">
        <p class="co-post-qmeta">문항 ${i + 1}${y ? ` · <span class="co-post-year">${esc(y)} 기출</span>` : ""}</p>
        <h2>${esc(title)}</h2>
        ${s.guide || ""}
        ${
          s.prompt
            ? `<div class="co-prompt">
                <div class="co-prompt-bar"><span>문항 ${i + 1} 프롬프트</span><button type="button" class="co-copy" data-i="${i}">복사하기</button></div>
                <pre class="co-prompt-body">${esc(s.prompt)}</pre>
              </div>
              <p class="co-prompt-tip">복사해서 ChatGPT·Claude·Gemini에 붙여 넣고, 대괄호 [ ] 안을 내 경험으로 바꿔 쓰세요.</p>`
            : `<p class="co-wait">이 문항 프롬프트는 준비 중이에요.</p>`
        }
      </section>`;
  }

  async function openCompany(c) {
    if (c.locked && !(await Access.ensure())) return;
    browse.hidden = true;
    tab.classList.add("co-reading");
    detailEl.classList.remove("hidden");
    detailEl.innerHTML = `
      <button type="button" class="back-btn co-back">← 기업 목록으로</button>
      <article class="co-post">
        <p class="co-post-cat">${esc(["기업별 자기소개서", c.category].filter(Boolean).join(" · "))}</p>
        <h1 class="co-post-title">${esc(c.title)} 자기소개서 작성 가이드</h1>
        <p class="co-post-meta">${esc([c.subCategory && `${c.subCategory} 기출`, "방영황(방코치)"].filter(Boolean).join(" · "))}</p>
        ${c.description ? `<p class="co-post-lead">${esc(c.description)}</p>` : ""}
        <div class="co-post-body blog-detail-body"><p class="co-wait">가이드를 불러오는 중...</p></div>
      </article>
      <button type="button" class="back-btn co-back co-back-end">← 다른 기업 보기</button>`;
    detailEl.scrollIntoView({ block: "start" });
    const body = detailEl.querySelector(".co-post-body");
    try {
      const data = await loadSections(c);
      if (!data) return closeCompany();
      const secs = data.sections || [];
      body.innerHTML =
        (data.intro || "") +
        (secs.length ? secs.map((s, i) => itemHtml(s, i, c)).join("") : `<p class="co-wait">문항을 준비하고 있어요.</p>`);
      body.querySelectorAll(".co-copy").forEach((btn) =>
        btn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(secs[Number(btn.dataset.i)].prompt);
            btn.textContent = "복사됨!";
            btn.classList.add("copied");
            if (typeof celebrate === "function") celebrate("copy", btn);
            setTimeout(() => {
              btn.textContent = "복사하기";
              btn.classList.remove("copied");
            }, 1600);
          } catch (e) {
            btn.textContent = "복사 실패";
          }
        })
      );
    } catch (e) {
      body.innerHTML = `<p class="co-wait">가이드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>`;
    }
  }

  function closeCompany(scroll = true) {
    tab.classList.remove("co-reading");
    detailEl.classList.add("hidden");
    detailEl.innerHTML = "";
    browse.hidden = false;
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  chipsEl.addEventListener("click", (e) => {
    const b = e.target.closest(".co-chip");
    if (!b) return;
    industry = b.dataset.ind;
    renderChips();
    renderGrid();
  });
  gridEl.addEventListener("click", (e) => {
    const card = e.target.closest(".co-card");
    const c = card && companies.find((x) => x.id === card.dataset.id);
    if (c) openCompany(c);
  });
  detailEl.addEventListener("click", (e) => {
    if (e.target.closest(".co-back")) closeCompany();
  });
  // 다른 탭으로 갔다 오면 목록으로 돌려 둡니다
  document.addEventListener("site:tab", () => tab.classList.contains("co-reading") && closeCompany(false));

  async function load() {
    try {
      const res = await fetch("/api/items?type=" + encodeURIComponent("기업자소서"), { cache: "no-store" });
      const data = await res.json();
      companies = data.items || [];
    } catch (e) {
      companies = [];
    }
    const countEl = document.getElementById("entryCompanyCount");
    if (countEl) countEl.textContent = companies.length ? `기업 ${companies.length}곳` : "준비 중";
    if (!companies.length) return empty();
    renderChips();
    renderGrid();
  }
  load();
})();
