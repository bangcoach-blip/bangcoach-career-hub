// 도구 예시 움직이는 화면: <video class="mshot" data-src="...mp4" poster="...webp" muted loop playsinline>
// 화면에 보일 때만 불러와 재생하고, 벗어나면 멈춥니다. 움직임 줄이기 설정이면 정지 그림만 보여 줍니다.
(function () {
  if (window.__mshot) return; window.__mshot = 1;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = "IntersectionObserver" in window ? new IntersectionObserver((ents) => ents.forEach((en) => {
    const v = en.target;
    if (en.isIntersecting) {
      if (!v.src && v.dataset.src) v.src = v.dataset.src;
      const p = v.play(); if (p && p.catch) p.catch(() => {});
    } else if (!v.paused) v.pause();
  }), { threshold: 0.25 }) : null;
  const seen = new WeakSet();
  function scan() {
    if (calm || !io) return;
    document.querySelectorAll("video.mshot").forEach((v) => { if (!seen.has(v)) { seen.add(v); v.muted = true; io.observe(v); } });
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", scan); scan();
})();
