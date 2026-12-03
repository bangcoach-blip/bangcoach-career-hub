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

// C. 히어로 영상: 무음 루프 카드 + "영상 보기"로 본편(소리 있음)을 모달에서 재생합니다.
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
    img.width = 1280;
    img.height = 720;
    frame.appendChild(img);
  } else {
    const loop = document.createElement("video");
    loop.muted = true;
    loop.loop = true;
    loop.autoplay = true;
    loop.playsInline = true;
    loop.preload = "metadata";
    loop.poster = "img/hero-film-poster.webp";
    loop.width = 1280;
    loop.height = 720;
    loop.setAttribute("aria-hidden", "true");
    loop.src = "img/hero-film-loop.mp4";
    frame.appendChild(loop);
    // 화면 밖에서는 멈춰서 배터리를 아낍니다.
    new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? loop.play().catch(() => {}) : loop.pause()));
    }).observe(loop);
  }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "hero-film-play";
  btn.innerHTML = '<span class="hero-film-icon" aria-hidden="true"></span><span>영상 보기</span><small>41초</small>';
  btn.setAttribute("aria-label", "응원 영상 보기 (41초, 소리 있음)");
  frame.appendChild(btn);

  const cap = document.createElement("figcaption");
  cap.textContent = "새벽의 책상에서 첫 출근까지, 취업준비생을 응원하는 이야기";
  fig.append(frame, cap);

  // 모달
  let dlg = null;
  let film = null;
  const open = () => {
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "film-modal";
      dlg.setAttribute("aria-label", "첫 출근 응원 영상");
      dlg.innerHTML =
        '<button type="button" class="film-modal-close" aria-label="영상 닫기">×</button>' +
        '<video controls playsinline preload="auto" poster="img/first-commute-poster.webp" width="1280" height="720" src="img/first-commute.mp4"></video>';
      document.body.appendChild(dlg);
      film = dlg.querySelector("video");
      dlg.querySelector(".film-modal-close").addEventListener("click", () => dlg.close());
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener("close", () => { film.pause(); btn.focus(); });
    }
    film.currentTime = 0;
    dlg.showModal();
    film.play().catch(() => {});
  };
  btn.addEventListener("click", open);
})();
