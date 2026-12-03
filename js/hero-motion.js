// 히어로 텍스트 모션: 단어 교체(A) + 숫자 올라가기(B)
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // A. 단어 교체
  const rotator = document.getElementById("heroRotator");
  const words = ["대학", "공공기관", "기업", "청년"];
  if (rotator && !reduce) {
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      rotator.classList.add("is-out");
      setTimeout(() => {
        i = (i + 1) % words.length;
        rotator.textContent = words[i];
        rotator.classList.remove("is-out");
        rotator.classList.add("is-in");
        requestAnimationFrame(() => requestAnimationFrame(() => rotator.classList.remove("is-in")));
      }, 320);
    }, 2600);
  }

  // B. 숫자 올라가기 (처음 화면에 보일 때 한 번)
  const counts = [...document.querySelectorAll(".hero3-stats .count")];
  if (!counts.length || reduce) return;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const run = () => {
    const start = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      counts.forEach((el) => {
        el.textContent = Math.round(Number(el.dataset.to) * ease(t)).toLocaleString("en-US");
      });
      if (t < 1) requestAnimationFrame(tick);
    };
    counts.forEach((el) => (el.textContent = "0"));
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      run();
    }
  });
  io.observe(counts[0]);
})();

// C. 히어로 영상: 전체 폭 무음 루프. 모션 줄이기·데이터 절약이면 정지 이미지.
(() => {
  const fig = document.getElementById("heroFigure");
  if (!fig) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  fig.textContent = "";
  fig.classList.add("has-film");

  const frame = document.createElement("div");
  frame.className = "hero-film-frame";
  if (reduce || saveData) {
    const img = document.createElement("img");
    img.src = "img/hero-film-poster.webp";
    img.alt = "";
    img.width = 1440;
    img.height = 600;
    frame.appendChild(img);
  } else {
    const loop = document.createElement("video");
    loop.muted = true;
    loop.loop = true;
    loop.autoplay = true;
    loop.playsInline = true;
    loop.preload = "metadata";
    loop.poster = "img/hero-film-poster.webp";
    loop.width = 1440;
    loop.height = 600;
    loop.setAttribute("aria-hidden", "true");
    loop.src = "img/hero-film-loop.mp4";
    frame.appendChild(loop);
    // 화면 밖에서는 멈춰서 배터리를 아낍니다.
    new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? loop.play().catch(() => {}) : loop.pause()));
    }).observe(loop);
  }

  fig.append(frame);
})();
