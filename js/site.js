// 홈 / 블로그 / 강의 영상 / 강의안 자료 탭 전환 + 각 탭 콘텐츠 렌더링
// main.js(프롬프트 데이터), tools.js(도구 사용법)는 그대로 두고, 이 파일에서
// 탭 전환과 블로그·영상·자료 3가지 콘텐츠만 추가로 관리합니다.

// ── 콘텐츠 소스: 구글시트 CSV ──────────────────────────────────────────
// 기존 프롬프트 데이터(SHEET_CSV_URL, main.js)와 같은 방식입니다.
// 구글시트에 새 탭을 3개 만들고, 각각 "파일 > 공유 > 웹에 게시 > CSV"로 발행한
// 링크를 아래 세 상수에 넣어주세요. (탭을 나누지 않고 URL을 비워두면
// 해당 영역은 "아직 등록된 내용이 없어요"로 안내됩니다.)
//
// [블로그 탭 열 구성] 1열 제목 | 2열 날짜 | 3열 요약 | 4열 본문(줄바꿈으로 문단 구분)
const BLOG_CSV_URL = "";
//
// [강의 영상 탭 열 구성] 1열 제목 | 2열 유튜브 URL | 3열 설명
const VIDEOS_CSV_URL = "";
//
// [강의안 자료 탭 열 구성] 1열 제목 | 2열 구글드라이브 공유링크 | 3열 설명
const MATERIALS_CSV_URL = "";
//
// [강의 이력 탭 열 구성] 1열 기간(예: 2024~현재) | 2열 기관 | 3열 프로그램/강의명 | 4열 대상
// URL을 비워두면 아래 DEFAULT_LECTURES 목록이 대신 표시됩니다.
const LECTURES_CSV_URL = "";

const DEFAULT_LECTURES = [
  { period: "현재", org: "마이패스 AI연구소", title: "소장 · AI 취업 활용 교육 콘텐츠 연구", audience: "청년 구직자 · 취업지원 담당자" },
  { period: "현재", org: "잡아이디어", title: "이사 · 취업 교육 프로그램 기획", audience: "대학 · 공공기관" },
  { period: "현재", org: "에듀윌 취업", title: "대표 강사 · 자기소개서 · 면접 · 이력서 실전 강의", audience: "취업준비생" },
  { period: "현재", org: "KDT 프로그램 (삼성 · KT · SK · MS · 포스코)", title: "취업 강사 · 자기소개서 · 면접 · 취업 전략", audience: "부트캠프 수료 예정 청년" },
  { period: "현재", org: "한국기술교육대학교(한기대)", title: "청년 · 직업상담사 대상 AI 활용 교육 프로그램 운영", audience: "직업상담사 · 청년" },
  { period: "현재", org: "기업 교육", title: "AI 업무역량 강화 교육", audience: "기업 실무자" },
];

// ── 탭 전환 ──────────────────────────────────────────────────────────
const navTabs = document.querySelectorAll(".nav-tab");
const tabPanels = document.querySelectorAll(".tab-panel");
let dataLoaded = { blog: false, videos: false, materials: false, about: false };

// 탭마다 주소(#about, #contact 등)와 제목을 붙여, 링크로 바로 열 수 있게 합니다.
const TAB_TITLES = {
  home: "",
  about: "소개",
  blog: "블로그",
  videos: "강의 영상",
  materials: "자료 공유",
  prompts: "취업 솔루션",
  contact: "강의 문의",
};
const TAB_FULL_TITLE = {
  about: "방영황(방코치) 소개 · 취업 교육 17년 강의 이력",
  videos: "취업 강의 영상 · 자소서·면접·AI 활용 | 방코치",
  materials: "취업·AI 교육 자료 무료 공유 | 방코치",
  prompts: "AI 취업 솔루션 · 자소서·면접 연습 | 방코치",
  contact: "취업 강의 문의 · 대학·기관 맞춤 출강 | 방코치",
}; // api/_spa.js FULL_TITLE과 같게
const BASE_TITLE = (document.querySelector("title") || {}).dataset?.home || document.title.replace(/^(소개|블로그|강의 영상|자료 공유|취업 솔루션|강의 문의) \| /, ""); // /about 등은 서버가 제목 앞에 탭 이름을 붙여 보냄

// 탭마다 따로 주소를 씁니다(/about, /prompts …). 블로그는 검색용 글 페이지(/blog)가 따로 있어 #blog를 씁니다.
const PATH_TABS = ["about", "videos", "materials", "prompts", "contact"];
const SITE_URL = "https://bangcoach-ai-career-site.vercel.app";
const TAB_DESC = {
  about: "취업 교육 17년, 68개 대학과 기업·공공기관에서 강의한 방영황(방코치)의 이력·강의 프로그램·출강 기관을 소개해요.",
  videos: "자기소개서·면접·AI 활용 취업 강의 영상을 주제별로 모았어요.",
  materials: "강의에서 사용한 취업·AI 교육 자료(PPT·PDF)를 무료로 내려받을 수 있어요.",
  prompts: "무료로 신청해 30일 동안 쓰는 AI 취업 솔루션 9종과 자기소개서·면접·이력서 프롬프트 모음.",
  contact: "대학·공공기관·기업 맞춤 자기소개서·면접·AI 취업 강의 문의와 출강 가능한 일정을 확인하세요.",
};
const DESC_EL = document.querySelector('meta[name="description"]');
const BASE_DESC = DESC_EL ? DESC_EL.dataset.home || DESC_EL.content : "";
const CANON_EL = document.querySelector('link[rel="canonical"]');
const tabUrl = (t) => (t === "home" ? "/" : PATH_TABS.includes(t) ? `/${t}` : `/#${t}`);
function setTabMeta(t) {
  if (DESC_EL) DESC_EL.content = TAB_DESC[t] || BASE_DESC;
  if (CANON_EL) CANON_EL.href = SITE_URL + "/"; // 탭 주소는 본문이 홈과 같아 대표 주소를 홈으로 둡니다
}

// 모바일은 홈 대신 취업 솔루션을 바로 보여 준다(소개는 짧게 위에 붙임)
const IS_MOBILE = window.matchMedia("(max-width: 640px)");
function switchTab(tabName, { push = true } = {}) {
  if (!(tabName in TAB_TITLES)) tabName = "home";
  if (tabName === "home" && IS_MOBILE.matches) { tabName = "prompts"; push = false; }
  if (push) {
    const url = tabUrl(tabName);
    if (location.pathname + location.hash !== url) history.pushState(null, "", url + location.search);
  }
  document.title = TAB_FULL_TITLE[tabName] || (TAB_TITLES[tabName] ? `${TAB_TITLES[tabName]} | ${BASE_TITLE}` : BASE_TITLE);
  setTabMeta(tabName);
  document.body.dataset.tab = tabName; // 메뉴별 색상(css의 body[data-tab=...])
  navTabs.forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tabName));
  tabPanels.forEach((panel) => panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`));
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.dispatchEvent(new CustomEvent("site:tab", { detail: tabName }));

  if (tabName === "blog" && !dataLoaded.blog) {
    dataLoaded.blog = true;
    loadBlogPosts();
  }
  if (tabName === "videos" && !dataLoaded.videos) {
    dataLoaded.videos = true;
    loadVideos();
  }
  closeVideoDetail();
  if (tabName === "materials") {
    closeLecture();
    materialDetailViewEl?.classList.add("hidden");
    materialListEl?.classList.remove("hidden");
  }
  if (tabName === "materials" && !dataLoaded.materials) {
    dataLoaded.materials = true;
    loadMaterials();
  }
  if (tabName === "about" && !dataLoaded.about) {
    dataLoaded.about = true;
    loadLectures();
  }
}

navTabs.forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.goto));
});

// 주소로 들어오거나 뒤로가기를 누르면 그 탭을 연다
const tabFromHash = () => {
  const h = location.hash.replace("#", "");
  if (h in TAB_TITLES) return h;
  const p = location.pathname.replace(/^\/|\/$/g, "");
  return PATH_TABS.includes(p) ? p : "home";
};
window.addEventListener("popstate", () => switchTab(tabFromHash(), { push: false }));
document.addEventListener("DOMContentLoaded", () => {
  if (tabFromHash() !== "home" || IS_MOBILE.matches) switchTab(tabFromHash(), { push: false });
});

// ── 공통 CSV 로더 ────────────────────────────────────────────────────
async function fetchCsvRows(url) {
  if (!url) return [];
  try {
    const res = await fetch(url, { cache: "no-store" });
    const text = await res.text();
    const parsed = Papa.parse(text, { header: false, skipEmptyLines: true });
    return parsed.data.slice(1); // 헤더 줄 제외
  } catch (e) {
    return [];
  }
}

// ── 블로그 ───────────────────────────────────────────────────────────
let BLOG_POSTS = [];

const blogListViewEl = document.getElementById("blogListView");
const blogDetailViewEl = document.getElementById("blogDetailView");
const blogListEl = document.getElementById("blogList");
const blogBackBtn = document.getElementById("blogBackBtn");
const blogDetailDateEl = document.getElementById("blogDetailDate");
const blogDetailTitleEl = document.getElementById("blogDetailTitle");
const blogDetailBodyEl = document.getElementById("blogDetailBody");

// 노션 DB 연동(/api/posts)이 설정돼 있으면 노션 글을, 아니면 구글시트 CSV를 사용합니다.
async function loadBlogPosts() {
  try {
    const res = await fetch("/api/posts", { cache: "no-store" });
    const data = await res.json();
    if (data.configured) {
      BLOG_POSTS = data.posts.map((p) => ({ ...p, notion: true }));
      renderBlogList();
      return;
    }
  } catch (e) {
    // API가 없는 환경(로컬 정적 서버 등)에서는 CSV 방식으로 대체
  }

  const rows = await fetchCsvRows(BLOG_CSV_URL);
  BLOG_POSTS = rows
    .map((row) => ({
      title: (row[0] || "").trim(),
      date: (row[1] || "").trim(),
      summary: (row[2] || "").trim(),
      body: (row[3] || "").trim(),
    }))
    .filter((p) => p.title)
    .reverse(); // 시트에 아래로 추가할수록 최신 글이 위로 오도록

  renderBlogList();
}

function renderBlogList() {
  blogListEl.innerHTML = "";
  if (BLOG_POSTS.length === 0) {
    blogListEl.innerHTML = '<p class="empty-state">아직 등록된 글이 없어요.</p>';
    return;
  }
  BLOG_POSTS.forEach((post, idx) => {
    const card = document.createElement("button");
    card.className = "blog-card";
    const meta = [post.date, post.category].filter(Boolean).map(escHtml).join(" · ");
    card.innerHTML = `
      <div class="blog-card-text">
        <h3 class="blog-card-title">${escHtml(post.title)}</h3>
        <p class="blog-card-summary">${escHtml(post.summary || "")}</p>
        <span class="blog-card-date">${meta}</span>
        ${post.notion ? `<div class="card-foot">${Likes.chip(post.id, post.likes)}</div>` : ""}
      </div>
      ${post.cover ? `<div class="blog-card-thumb"><img src="${escHtml(post.cover)}" alt="${escHtml(post.title)} 썸네일" loading="lazy" /></div>` : ""}
    `;
    card.addEventListener("click", () => openBlogPost(idx));
    blogListEl.appendChild(card);
  });
}

async function openBlogPost(idx) {
  const post = BLOG_POSTS[idx];
  if (!post) return;
  blogDetailDateEl.textContent = post.date;
  blogDetailTitleEl.textContent = post.title;
  const blogLike = document.getElementById("blogLike");
  if (post.notion) Likes.bind(blogLike, post.id, "post", post.likes);
  else blogLike.classList.add("hidden");
  blogListViewEl.classList.add("hidden");
  blogDetailViewEl.classList.remove("hidden");
  window.scrollTo({ top: 0 });

  if (post.notion) {
    blogDetailBodyEl.innerHTML = '<p class="empty-state">불러오는 중...</p>';
    try {
      const res = await fetch(`/api/posts?id=${encodeURIComponent(post.id)}`);
      const data = await res.json();
      blogDetailBodyEl.innerHTML = data.html || '<p class="empty-state">내용을 불러오지 못했어요.</p>';
    } catch (e) {
      blogDetailBodyEl.innerHTML = '<p class="empty-state">내용을 불러오지 못했어요.</p>';
    }
    return;
  }

  blogDetailBodyEl.innerHTML = post.body
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

blogBackBtn.addEventListener("click", () => {
  blogDetailViewEl.classList.add("hidden");
  blogListViewEl.classList.remove("hidden");
});

// ── 강의 영상 ────────────────────────────────────────────────────────
const videoGridEl = document.getElementById("videoGrid");

function extractYoutubeId(url) {
  const match = (url || "").match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

// 노션 "사이트 콘텐츠" DB(/api/items)가 설정돼 있으면 노션을, 아니면 구글시트 CSV를 사용합니다.
async function fetchNotionItems(type) {
  try {
    const res = await fetch(`/api/items?type=${encodeURIComponent(type)}`, { cache: "no-store" });
    const data = await res.json();
    return data.configured ? data.items : null;
  } catch (e) {
    return null;
  }
}

let VIDEOS = [];

async function loadVideos() {
  const notionItems = await fetchNotionItems("영상");
  let videos;
  if (notionItems) {
    videos = notionItems
      .map((i) => ({
        id: i.id,
        notion: true,
        title: i.title,
        url: i.uploaded ? `${i.link}&kind=video` : i.link,
        // 노션 본문에 올렸거나 관리자 페이지로 올린 영상 파일
        uploaded: i.uploaded || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(i.link),
        description: i.description,
        likes: i.likes || 0,
      }))
      .filter((v) => v.url);
  } else {
    const rows = await fetchCsvRows(VIDEOS_CSV_URL);
    videos = rows
      .map((row) => ({
        title: (row[0] || "").trim(),
        url: (row[1] || "").trim(),
        description: (row[2] || "").trim(),
      }))
      .filter((v) => v.title && v.url);
  }

  VIDEOS = videos;
  videoGridEl.innerHTML = "";
  if (videos.length === 0) {
    videoGridEl.innerHTML = '<p class="empty-state">아직 올린 영상이 없어요. 곧 채울게요.</p>';
    document.querySelectorAll('[data-tab="videos"],[data-goto="videos"]').forEach((b) => (b.hidden = true));
    return;
  }
  videos.forEach((v, idx) => {
    const id = extractYoutubeId(v.url);
    const thumb = id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
    // 노션에 올린 영상 파일: 1초 지점 화면을 썸네일로 사용
    const media = thumb
      ? `<img class="video-thumb" src="${thumb}" alt="${escHtml(v.title || "강의 영상")} 썸네일" loading="lazy" />`
      : v.uploaded
        ? `<video class="video-thumb" src="${v.url}#t=1" preload="metadata" muted playsinline></video>`
        : "";
    const card = document.createElement("button");
    card.type = "button";
    card.className = "video-card";
    card.dataset.video = idx;
    card.innerHTML = `
      ${media ? `<div class="video-thumb-wrap">${media}<span class="video-play">▶</span></div>` : ""}
      <div class="video-card-body">
        <h3 class="video-card-title">${escHtml(v.title)}</h3>
        <p class="video-card-desc">${escHtml(v.description || "")}</p>
        ${v.notion ? `<div class="card-foot">${Likes.chip(v.id, v.likes)}</div>` : ""}
      </div>
    `;
    videoGridEl.appendChild(card);
  });
}

// 영상 상세: 영상을 바로 재생하고, 아래에 노션 본문(설명 글)을 보여줌
const videoDetailViewEl = document.getElementById("videoDetailView");
const videoEmbedEl = document.getElementById("videoEmbed");
const videoDetailBodyEl = document.getElementById("videoDetailBody");
const videoExternalEl = document.getElementById("videoExternal");

function closeVideoDetail() {
  videoEmbedEl.innerHTML = ""; // 목록으로 돌아가면 재생 중인 영상도 멈춤
  videoDetailViewEl.classList.add("hidden");
  videoGridEl.classList.remove("hidden");
}

async function openVideo(idx) {
  const v = VIDEOS[idx];
  if (!v) return;
  const ytId = extractYoutubeId(v.url);
  document.getElementById("videoDetailTitle").textContent = v.title;
  const videoLike = document.getElementById("videoLike");
  if (v.notion) Likes.bind(videoLike, v.id, "item", v.likes);
  else videoLike.classList.add("hidden");
  videoEmbedEl.innerHTML = ytId
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${ytId}?rel=0" title="${escHtml(v.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
    : v.uploaded
      ? `<video src="${v.url}" controls autoplay playsinline preload="metadata"></video>`
      : "";
  videoEmbedEl.classList.toggle("hidden", !ytId && !v.uploaded);
  videoExternalEl.href = v.url;
  videoExternalEl.textContent = ytId ? "유튜브에서 보기 ↗" : "영상 보러 가기 ↗";
  videoExternalEl.classList.toggle("hidden", Boolean(v.uploaded));
  videoGridEl.classList.add("hidden");
  videoDetailViewEl.classList.remove("hidden");
  window.scrollTo({ top: 0 });

  let html = "";
  if (v.notion) {
    videoDetailBodyEl.innerHTML = '<p class="empty-state">불러오는 중...</p>';
    try {
      const res = await fetch(`/api/items?id=${encodeURIComponent(v.id)}&html=1`);
      html = (await res.json()).html || "";
    } catch (e) {
      html = "";
    }
  }
  if (!html.trim() && v.description) html = `<p>${escHtml(v.description)}</p>`;
  videoDetailBodyEl.innerHTML = html;
}

document.addEventListener("click", (e) => {
  const card = e.target.closest("[data-video]");
  if (!card) return;
  if (!card.closest("#tab-videos")) switchTab("videos");
  openVideo(Number(card.dataset.video));
});

document.getElementById("videoBackBtn").addEventListener("click", closeVideoDetail);

// ── 강의 이력 (소개 탭) ──────────────────────────────────────────────
const lectureListEl = document.getElementById("lectureList");

const escHtml = (v) =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// 노션 "프로필" 행이 있으면 소개 상단(이름·한 줄 문구·소개글·배지)을 노션 내용으로 바꿉니다.
async function loadProfile() {
  const items = await fetchNotionItems("프로필");
  const p = items && items[0];
  if (!p) return;
  document.getElementById("aboutName").textContent = p.title;
  if (p.subCategory) document.getElementById("aboutTagline").textContent = p.subCategory;
  if (p.description) document.getElementById("aboutBio").textContent = p.description;
  const badges = (p.audience || "").split(",").map((b) => b.trim()).filter(Boolean);
  if (badges.length) {
    document.getElementById("aboutBadges").innerHTML = badges
      .map((b) => `<span class="about-badge">${escHtml(b)}</span>`)
      .join("");
  }
}

async function loadLectures() {
  loadProfile();
  const notionItems = await fetchNotionItems("강의이력");
  let lectures;
  if (notionItems && notionItems.length > 0) {
    lectures = notionItems.map((i) => ({
      period: i.period,
      org: i.title,
      title: i.description,
      audience: i.audience,
    }));
  } else {
    const rows = await fetchCsvRows(LECTURES_CSV_URL);
    const fromSheet = rows
      .map((row) => ({
        period: (row[0] || "").trim(),
        org: (row[1] || "").trim(),
        title: (row[2] || "").trim(),
        audience: (row[3] || "").trim(),
      }))
      .filter((l) => l.org || l.title);
    lectures = fromSheet.length > 0 ? fromSheet : DEFAULT_LECTURES;
  }

  lectureListEl.innerHTML = "";
  lectures.forEach((l) => {
    const row = document.createElement("div");
    row.className = "lecture-row";
    row.innerHTML = `
      <span class="lecture-period">${escHtml(l.period)}</span>
      <div class="lecture-body">
        <h3 class="lecture-org">${escHtml(l.org)}</h3>
        <p class="lecture-title">${escHtml(l.title)}</p>
        ${l.audience ? `<span class="lecture-audience">${escHtml(l.audience)}</span>` : ""}
      </div>
    `;
    lectureListEl.appendChild(row);
  });
}

// ── 강의안 자료 ──────────────────────────────────────────────────────
const materialListEl = document.getElementById("materialList");

let MATERIALS = [];

async function loadMaterials() {
  const notionItems = await fetchNotionItems("자료");
  let materials;
  if (notionItems) {
    materials = notionItems
      .map((i) => ({ id: i.id, notion: true, locked: Boolean(i.locked), title: i.title, link: i.link, description: i.description }))
      .filter((m) => m.link);
  } else {
    const rows = await fetchCsvRows(MATERIALS_CSV_URL);
    materials = rows
      .map((row) => ({
        title: (row[0] || "").trim(),
        link: (row[1] || "").trim(),
        description: (row[2] || "").trim(),
      }))
      .filter((m) => m.title && m.link);
  }

  MATERIALS = materials;
  materialListEl.innerHTML = "";
  if (materials.length === 0) {
    materialListEl.innerHTML = '<p class="empty-state">아직 등록된 자료가 없어요.</p>';
    return;
  }
  materials.forEach((m, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "material-card";
    card.dataset.material = idx;
    card.innerHTML = `
      <div class="material-card-text">
        <h3 class="material-card-title">${escHtml(m.title)}${Access.lockTag(m.locked)}</h3>
        <p class="material-card-desc">${escHtml(m.description || "")}</p>
      </div>
      <span class="material-card-arrow">${lecturePath(m.link) ? "화면으로 보기" : "자세히 보기"} →</span>
    `;
    materialListEl.appendChild(card);
  });
}

// 자료 상세: 노션 본문(설명 글)을 보여주고, 본문에 올린 파일이나 링크로 내려받기
const materialDetailViewEl = document.getElementById("materialDetailView");
const materialDetailTitleEl = document.getElementById("materialDetailTitle");
const materialDetailBodyEl = document.getElementById("materialDetailBody");
const materialDownloadEl = document.getElementById("materialDownload");

// 링크가 /lectures/이름.html 이면 내려받기 대신 페이지 안에서 바로 보여줌
const lectureEl = document.getElementById("materialLecture");
const lectureFrameEl = document.getElementById("materialLectureFrame");
// 어드민에서 올린 HTML 강의안은 /lecture/<노션 id> 주소로 옵니다
const lecturePath = (link) => (String(link || "").match(/^(?:https?:\/\/[^/]+)?(\/lectures\/[\w-]+\.html|\/lecture\/[0-9a-f-]{32,36})$/i) || [])[1] || "";

function closeLecture() {
  lectureFrameEl.innerHTML = "";
  lectureEl.classList.add("hidden");
  document.getElementById("tab-materials").classList.remove("lecture-open");
}

document.getElementById("materialLectureFull").addEventListener("click", () => {
  const frame = lectureFrameEl.querySelector("iframe");
  if (!frame) return;
  // 아이폰처럼 전체 화면을 지원하지 않으면 새 탭으로 엽니다
  if (frame.requestFullscreen) frame.requestFullscreen().then(() => frame.focus()).catch(() => window.open(frame.src, "_blank", "noopener"));
  else window.open(frame.src, "_blank", "noopener");
});

async function openMaterial(idx) {
  const m = MATERIALS[idx];
  if (!m) return;
  materialDetailTitleEl.textContent = m.title;
  materialListEl.classList.add("hidden");
  materialDetailViewEl.classList.remove("hidden");
  materialDownloadEl.href = m.link;
  materialDownloadEl.classList.add("hidden");
  window.scrollTo({ top: 0 });
  closeLecture();
  const lecture = lecturePath(m.link);
  if (lecture) {
    lectureFrameEl.innerHTML = `<iframe src="${lecture}" title="${escHtml(m.title)}" allow="fullscreen" allowfullscreen></iframe>`;
    lectureEl.classList.remove("hidden");
    document.getElementById("tab-materials").classList.add("lecture-open");
  }

  let html = "";
  if (m.notion) {
    materialDetailBodyEl.innerHTML = '<p class="empty-state">불러오는 중...</p>';
    try {
      const res = await fetch(`/api/items?id=${encodeURIComponent(m.id)}&html=1`);
      if (res.status === 403) {
        closeLecture();
        // 코드가 필요한 자료: 안내와 입력 버튼만 보여주고, 코드를 입력하면 다시 엽니다
        materialDetailBodyEl.innerHTML = `${m.description ? `<p>${escHtml(m.description)}</p>` : ""}
          <div class="lock-panel"><p>이 자료는 강의에서 안내받은 코드가 있어야 볼 수 있어요.</p>
          <button type="button" class="lock-panel-btn">코드 입력하기</button></div>`;
        materialDetailBodyEl.querySelector(".lock-panel-btn").addEventListener("click", async () => {
          if (await Access.ensure()) openMaterial(idx);
        });
        return;
      }
      html = (await res.json()).html || "";
    } catch (e) {
      html = "";
    }
  }
  if (!html.trim() && m.description) html = `<p>${escHtml(m.description)}</p>`;
  materialDetailBodyEl.innerHTML = html;
  // 본문에 올린 파일이 있으면 그 버튼으로 내려받고, 없으면(구글드라이브 링크 등) 아래 버튼을 보여줌
  if (!lecture && !materialDetailBodyEl.querySelector(".file-download")) materialDownloadEl.classList.remove("hidden");
}

document.addEventListener("click", (e) => {
  const card = e.target.closest("[data-material]");
  if (!card) return;
  if (!card.closest("#tab-materials")) switchTab("materials");
  openMaterial(Number(card.dataset.material));
});

document.getElementById("materialBackBtn").addEventListener("click", () => {
  closeLecture();
  materialDetailViewEl.classList.add("hidden");
  materialListEl.classList.remove("hidden");
});

// 모바일 메뉴: 한 줄 메뉴 + ☰ 버튼으로 펼치기
(() => {
  const nav = document.querySelector(".site-nav");
  const btn = document.getElementById("navMenu");
  if (!nav || !btn) return;
  const set = (open) => {
    nav.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  };
  btn.addEventListener("click", () => set(!nav.classList.contains("menu-open")));
  nav.addEventListener("click", (e) => { if (e.target.closest(".nav-tabs button")) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) set(false); });
  addEventListener("resize", () => { if (innerWidth > 860) set(false); });
})();
