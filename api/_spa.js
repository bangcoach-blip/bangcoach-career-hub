// 탭 주소(/about, /videos, /materials, /prompts, /contact)를 index.html로 보내되,
// 검색엔진이 JS를 돌리지 않아도 주소별 제목·설명·대표 주소(canonical)를 읽도록 서버에서 바꿔 보냅니다.
// 함수 개수 제한(12개) 때문에 api/access.js?mode=spa 로 처리합니다.
const fs = require("fs");
const path = require("path");

const SITE = "https://bangcoach-ai-career-site.vercel.app";
const TABS = {
  about: ["소개", "취업 교육 17년, 68개 대학과 기업·공공기관에서 강의한 방영황(방코치)의 이력·강의 프로그램·출강 기관을 소개해요."],
  videos: ["강의 영상", "자기소개서·면접·AI 활용 취업 강의 영상을 주제별로 모았어요."],
  materials: ["자료 공유", "강의에서 사용한 취업·AI 교육 자료(PPT·PDF)를 무료로 내려받을 수 있어요."],
  prompts: ["취업 솔루션", "무료로 신청해 30일 동안 쓰는 AI 취업 솔루션 9종과 자기소개서·면접·이력서 프롬프트 모음."],
  contact: ["강의 문의", "대학·공공기관·기업 맞춤 자기소개서·면접·AI 취업 강의 문의와 출강 가능한 일정을 확인하세요."],
};
// 탭별 검색 제목(홈 제목과 겹치지 않게 따로 짓습니다). js/site.js의 TAB_FULL_TITLE과 같게 유지
const FULL_TITLE = {
  about: "방영황(방코치) 소개 · 취업 교육 17년 강의 이력",
  videos: "취업 강의 영상 · 자소서·면접·AI 활용 | 방코치",
  materials: "취업·AI 교육 자료 무료 공유 | 방코치",
  prompts: "AI 취업 솔루션 · 자소서·면접 연습 | 방코치",
  contact: "취업 강의 문의 · 대학·기관 맞춤 출강 | 방코치",
};
let BASE = null;
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

module.exports = function spa(req, res) {
  const t = String((req.query && req.query.t) || "");
  if (!TABS[t]) {
    res.statusCode = 302;
    res.setHeader("Location", "/");
    return res.end();
  }
  try {
    if (!BASE) BASE = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf8");
  } catch (e) {
    console.error("spa read", e.message);
    res.statusCode = 302;
    res.setHeader("Location", `/#${t}`); // 파일을 못 읽으면 예전처럼 화면 안에서 탭으로 이동
    return res.end();
  }
  const [name, desc] = TABS[t];
  const baseTitle = (BASE.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const title = FULL_TITLE[t] || `${name} | ${baseTitle}`;
  const url = `${SITE}/${t}`;
  const html = BASE
    .replace(/<title>[^<]*<\/title>/, `<title data-home="${attr(baseTitle)}">${attr(title)}</title>`)
    .replace(/<meta name="description" content="([^"]*)"/, (m, home) => `<meta name="description" data-home="${home}" content="${attr(desc)}"`) // 홈 설명은 data-home에 보관(탭 이동 시 site.js가 사용)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${attr(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${attr(desc)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${SITE}/$2`); // 본문이 홈과 같으므로 대표 주소는 홈(중복 콘텐츠 판정 방지)
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
  res.end(html);
};
