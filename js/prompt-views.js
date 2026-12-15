// 프롬프트 도구 탭: 처음 화면(단계 도구 + 입구 버튼) ↔ 프롬프트 모음 / 기업별 자기소개서 가이드
(() => {
  const tab = document.getElementById("tab-prompts");
  if (!tab) return;
  const VIEWS = ["prompts", "companies"];

  function show(view) {
    VIEWS.forEach((v) => tab.classList.toggle(`view-${v}`, v === view));
    tab.classList.remove("co-reading");
    const detail = document.getElementById("coDetail");
    if (detail && !detail.classList.contains("hidden")) detail.querySelector(".co-back")?.click();
    const anchor = tab.querySelector(view ? ".pt-back" : ".pt-entries");
    requestAnimationFrame(() => anchor.scrollIntoView({ block: "start" }));
  }

  tab.addEventListener("click", (e) => {
    const go = e.target.closest(".pt-entry");
    if (go) return show(go.dataset.go);
    if (e.target.closest("#ptBack")) show(null);
  });
  // 아래 사이트 안내 등에서 바로 기업 가이드로 들어가는 링크
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-open-view]");
    if (!a) return;
    // 다른 탭(/about 등)에서 누르면 /#prompts로 새로 불러와 보기가 사라지므로, 페이지 안에서 탭만 바꾼다
    if (typeof window.switchTab === "function") { e.preventDefault(); window.switchTab("prompts"); }
    setTimeout(() => show(a.dataset.openView), 50);
  });
  // 위 메뉴에서 '프롬프트 도구'를 다시 누르면 처음 화면으로
  document.addEventListener("site:tab", (e) => {
    if (e.detail === "prompts" && VIEWS.some((v) => tab.classList.contains(`view-${v}`))) {
      VIEWS.forEach((v) => tab.classList.remove(`view-${v}`));
    }
  });
})();
