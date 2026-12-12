// 홈 보강: 대표 영상(노션 '영상' 첫 번째 유튜브) + 대표 강의 카드에서 문의 내용 미리 채우기
(() => {
  // 1) 대표 영상: 썸네일을 먼저 보여주고, 누르면 유튜브 플레이어를 붙입니다(처음 로딩을 가볍게).
  const sec = document.getElementById("homeFeatured");
  const box = document.getElementById("featVideo");
  const ytId = (u) => {
    const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(u || "");
    return m ? m[1] : "";
  };
  const esc = (v) => String(v || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  async function loadFeatured() {
    if (!sec || !box) return;
    try {
      const res = await fetch("/api/items?type=" + encodeURIComponent("영상"), { cache: "no-store" });
      const data = await res.json();
      const items = (data.items || []).filter((i) => ytId(i.link));
      const v = items.find((i) => /대표|추천/.test(`${i.subCategory || ""} ${i.category || ""}`)) || items[0];
      if (!v) return;
      const id = ytId(v.link);
      box.innerHTML = `
        <button type="button" class="feat-player" aria-label="${esc(v.title)} 영상 재생">
          <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360" />
          <span class="feat-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
        </button>
        <div class="feat-text">
          <span class="feat-tag">대표 영상</span>
          <h3>${esc(v.title)}</h3>
          ${v.description ? `<p>${esc(v.description)}</p>` : ""}
          <div class="feat-acts">
            <a class="cta-ghost" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">유튜브에서 보기</a>
            <button type="button" class="link-more" data-feat-more>강의 영상 전체 →</button>
          </div>
        </div>`;
      box.querySelector(".feat-player").addEventListener("click", (e) => {
        e.currentTarget.outerHTML = `<div class="feat-player is-on"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
      });
      box.querySelector("[data-feat-more]").addEventListener("click", () => typeof switchTab === "function" && switchTab("videos"));
      sec.classList.remove("hidden");
    } catch (e) {
      // 불러오지 못하면 이 구간은 숨겨 둡니다
    }
  }
  loadFeatured();

  // 2) 대표 강의 카드 → 문의 폼 내용에 강의 이름을 먼저 적어 둡니다.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-program]");
    if (!b) return;
    const msg = document.querySelector('#inquiryForm textarea[name="message"]');
    if (msg && !msg.value.trim()) msg.value = `[${b.dataset.program}] 강의를 문의드립니다.\n- 대상:\n- 인원:\n- 희망 일정:\n`;
  });
})();
