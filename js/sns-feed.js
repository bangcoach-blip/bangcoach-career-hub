// 홈 "SNS에 올린 글": data/sns-posts.json(노션 승인함 → sns-agent/site_sync.py)을 위로 흐르는 카드 목록으로 보여줍니다.
(() => {
  const section = document.getElementById("homeSnsSection");
  const roll = document.getElementById("homeSnsRoll");
  const track = document.getElementById("homeSns");
  if (!section || !track) return;

  const PROFILE = {
    threads: "https://www.threads.com/@bangcoach.ai",
    instagram: "https://www.instagram.com/bangcoach.ai/",
  };
  const LABEL = { threads: "Threads", instagram: "Instagram" };

  // 공식 로고 글리프
  const LOGO = {
    threads:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.2" y="2.2" width="19.6" height="19.6" rx="5.6" fill="none" stroke="url(#snsIgGrad)" stroke-width="2.2"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="url(#snsIgGrad)" stroke-width="2.2"/><circle cx="17.6" cy="6.4" r="1.4" fill="url(#snsIgGrad)"/></svg>',
  };

  // 인스타 그라디언트 정의 (한 번만)
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.setAttribute("aria-hidden", "true");
  defs.style.position = "absolute";
  defs.innerHTML =
    '<defs><linearGradient id="snsIgGrad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FEDA75"/><stop offset=".3" stop-color="#FA7E1E"/><stop offset=".55" stop-color="#D62976"/><stop offset=".8" stop-color="#962FBF"/><stop offset="1" stop-color="#4F5BD5"/></linearGradient></defs>';
  section.prepend(defs);

  // 프로필 버튼에 로고 넣기
  section.querySelectorAll(".sns-follow-btn[data-logo]").forEach((a) => {
    a.insertAdjacentHTML("afterbegin", LOGO[a.dataset.logo] || "");
  });

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  // 본문 첫 부분만 미리보기로 (해시태그 줄 제외)
  const excerpt = (body) =>
    body
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !/^#\S/.test(l))
      .join(" ");

  const renderCard = (post) => {
    const li = el("li", "sns-item");
    const a = el("a", `sns-card is-${post.platform}`);
    // 스레드는 개별 글 링크가 있으면 그 글로, 인스타는 프로필로
    a.href = post.platform === "threads" && post.link ? post.link : PROFILE[post.platform];
    a.target = "_blank";
    a.rel = "noopener noreferrer";

    if (post.platform === "instagram" && post.cover) {
      const thumb = el("div", "sns-thumb");
      const img = document.createElement("img");
      img.src = post.cover;
      img.alt = "";
      img.loading = "lazy";
      img.width = 360;
      img.height = 450;
      thumb.appendChild(img);
      a.appendChild(thumb);
    }

    const text = el("div", "sns-text");
    const meta = el("div", "sns-meta");
    const brand = el("span", "sns-brand");
    brand.innerHTML = LOGO[post.platform] || "";
    brand.appendChild(el("span", "", LABEL[post.platform] || ""));
    meta.appendChild(brand);
    meta.appendChild(el("time", "sns-date", post.date.replace(/-/g, ".")));
    text.appendChild(meta);
    // 노션 제목 끝의 내부 메모 괄호(예: "(모션 카드)")는 빼고 보여줌
    text.appendChild(el("strong", "sns-title", post.title.replace(/\s*\([^)]*\)\s*$/, "")));
    text.appendChild(el("p", "sns-excerpt", excerpt(post.body || "")));
    text.appendChild(el("span", "sns-go", post.platform === "instagram" ? "인스타에서 보기 →" : "스레드에서 보기 →"));
    a.appendChild(text);

    li.appendChild(a);
    return li;
  };

  const hide = () => (section.hidden = true);

  fetch("data/sns-posts.json", { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((data) => {
      const items = (data.items || []).slice(0, 12);
      if (!items.length) return hide();
      items.forEach((post) => track.appendChild(renderCard(post)));

      // 위로 흐르는 목록: 같은 목록을 한 번 더 붙여 끊김 없이 반복 (복제본은 보조기기·탭 이동에서 제외)
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || items.length < 3) {
        roll.classList.add("is-static");
        return;
      }
      items.forEach((post) => {
        const clone = renderCard(post);
        clone.setAttribute("aria-hidden", "true");
        clone.querySelector("a").tabIndex = -1;
        track.appendChild(clone);
      });
      track.style.setProperty("--sns-duration", `${items.length * 5}s`);
      roll.classList.add("is-rolling");
    })
    .catch(hide);
})();
