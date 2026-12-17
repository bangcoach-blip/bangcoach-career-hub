// 도구 화면 잠금: /spark-map.html, /tools/<도구>.html 요청을 api/access.js가 이 파일로 넘깁니다(vercel.json rewrites).
// 실제 화면 파일은 _locked/ 에 있고(주소로 직접 열면 vercel.json redirects가 신청 화면으로 돌려보냄),
// 승인 쿠키 + 노션 '승인'·기간 확인을 통과한 사람에게만 파일 내용을 보내 줍니다.
const fs = require("fs");
const path = require("path");
const { notion } = require("./_notion");
const { enabled, readGrants, grantOf, readModes } = require("./_grant");

const PAGES = {
  "spark-map": ["resume", "spark-map.html"],
  "cover-letter": ["resume", "tools/cover-letter.html"],
  "self-intro": ["interview", "tools/self-intro.html"],
  "personality-interview": ["interview", "tools/personality-interview.html"],
  "experience-interview": ["interview", "tools/experience-interview.html"],
  "situational-interview": ["interview", "tools/situational-interview.html"],
  "pt-interview": ["interview", "tools/pt-interview.html"],
  "discussion-interview": ["interview", "tools/discussion-interview.html"],
  "portfolio-interview": ["interview", "tools/portfolio-interview.html"],
};

const live = new Map(); // 노션 확인 1분 캐시
async function stillOk(id, group) {
  const key = `${id}:${group}`;
  const hit = live.get(key);
  if (hit && Date.now() - hit.at < 60e3) return hit.ok;
  let ok = false;
  try {
    const g = grantOf(await notion(`/pages/${encodeURIComponent(id)}`));
    ok = Boolean(g && g.groups.includes(group));
  } catch (e) {
    ok = Boolean(hit && hit.ok); // 노션이 잠깐 안 될 때는 직전 판단 유지
  }
  live.set(key, { ok, at: Date.now() });
  return ok;
}

const cache = new Map();
function readPage(file) {
  if (!cache.has(file)) cache.set(file, fs.readFileSync(path.join(process.cwd(), "_locked", file), "utf8"));
  return cache.get(file);
}

// 승인 전에는 신청 화면을 이 주소 그대로(200) 보여 줍니다. 검색엔진이 302 이동 대신
// 솔루션별 제목·설명·대표 주소·구조화 데이터(잠긴 파일 머리글에서 가져옴)를 읽게 하려는 것입니다.
const landing = new Map();
function landingPage(group, slug, file) {
  const key = `${group}:${slug}`;
  if (landing.has(key)) return landing.get(key);
  const apply = fs.readFileSync(path.join(process.cwd(), "apply.html"), "utf8");
  const head = (readPage(file).split("</head>")[0]) || "";
  const pick = (re) => (head.match(re) || [])[0] || "";
  const title = pick(/<title>[^<]*<\/title>/);
  const desc = pick(/<meta name="description"[^>]*>/);
  const extra = [
    pick(/<link rel="canonical"[^>]*>/),
    ...(head.match(/<meta property="og:[^>]*>/g) || []),
    ...(head.match(/<meta name="twitter:[^>]*>/g) || []),
    pick(/<script type="application\/ld\+json">[\s\S]*?<\/script>/),
  ].filter(Boolean).join("\n");
  let html = apply;
  if (title) html = html.replace(/<title>[^<]*<\/title>/, title);
  if (desc) html = html.replace(/<meta name="description"[^>]*>/, desc);
  html = html.replace("</head>", `${extra}\n<script>window.__APPLY = ${JSON.stringify(`g=${group}&t=${slug}`)};</script>\n</head>`);
  landing.set(key, html);
  return html;
}

module.exports = async function pageGate(req, res) {
  const slug = String(req.query.t || "");
  const page = PAGES[slug];
  if (!page) return res.status(404).send("Not found");
  const [group, file] = page;
  res.setHeader("Cache-Control", "private, no-store");
  let pass = !enabled(); // 설정 전에는 잠그지 않음
  if (!pass) pass = (await readModes())[group] === "free"; // 어드민에서 '누구나 사용'으로 둔 묶음
  if (!pass) {
    const mine = readGrants(req)[group];
    pass = Boolean(mine && (mine.id === "admin" || (await stillOk(mine.id, group)))); // admin 쿠키는 관리자 로그인으로만 발급
  }
  if (!pass) {
    try {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(200).send(landingPage(group, slug, file));
    } catch (e) {
      console.error("landing", e.message);
      res.setHeader("Location", `/apply.html?g=${group}&t=${slug}`);
      return res.status(302).end();
    }
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex");
  return res.status(200).send(readPage(file));
};
