// 도구 잠금: 승인받은 사람만 도구 화면을 열 수 있습니다(예시 페이지 /tools/samples/, /samples/ 는 누구나).
// 승인 쿠키(bc_tg_<묶음>)는 /api/grant가 줍니다. 노션에서 '중지'로 바꾸면 1분 안에 막힙니다.
export const config = {
  matcher: [
    "/spark-map",
    "/spark-map.html",
    "/tools/cover-letter",
    "/tools/cover-letter.html",
    "/tools/self-intro",
    "/tools/self-intro.html",
    "/tools/personality-interview",
    "/tools/personality-interview.html",
    "/tools/experience-interview",
    "/tools/experience-interview.html",
    "/tools/situational-interview",
    "/tools/situational-interview.html",
    "/tools/pt-interview",
    "/tools/pt-interview.html",
    "/tools/discussion-interview",
    "/tools/discussion-interview.html",
    "/tools/portfolio-interview",
    "/tools/portfolio-interview.html",
  ],
};

const GROUP_OF = {
  "spark-map": "resume",
  "cover-letter": "resume",
  "self-intro": "interview",
  "personality-interview": "interview",
  "experience-interview": "interview",
  "situational-interview": "interview",
  "pt-interview": "interview",
  "discussion-interview": "interview",
  "portfolio-interview": "interview",
};
const GROUP_NAME = { resume: "경험·자소서", interview: "면접" };

const live = new Map();
const enc = new TextEncoder();
let keyP = null;

async function hmacHex(secret, data) {
  keyP = keyP || crypto.subtle.importKey("raw", enc.encode(`tool:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", await keyP, enc.encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

// 노션 행이 아직 '승인'이고 기간 안인지(1분 캐시)
async function stillOk(id, group) {
  const hit = live.get(id);
  if (hit && Date.now() - hit.at < 60e3) return hit.ok;
  let ok = false;
  try {
    const r = await fetch(`https://api.notion.com/v1/pages/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, "Notion-Version": "2022-06-28" },
    });
    if (r.ok) {
      const p = (await r.json()).properties || {};
      const exp = p["만료일"]?.date?.start;
      ok =
        p["유형"]?.select?.name === "신청" &&
        p["상태"]?.select?.name === "승인" &&
        p["승인도구"]?.select?.name === GROUP_NAME[group] &&
        Boolean(exp) &&
        Date.parse(`${exp.slice(0, 10)}T23:59:59+09:00`) > Date.now();
    } else if (r.status >= 500) {
      ok = Boolean(hit && hit.ok); // 노션이 잠깐 안 될 때는 직전 판단 유지
    }
  } catch (e) {
    ok = Boolean(hit && hit.ok);
  }
  live.set(id, { ok, at: Date.now() });
  return ok;
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const slug = url.pathname.split("/").pop().replace(/\.html$/, "");
  const group = GROUP_OF[slug];
  if (!group) return;
  const secret = process.env.ACCESS_SECRET || process.env.ADMIN_PASSWORD || "";
  if (secret.length < 10 || !process.env.NOTION_TOKEN) return; // 설정 전에는 잠그지 않음

  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)bc_tg_${group}=([^;]+)`));
  if (m) {
    const [id, exp, sig] = m[1].split(".");
    if (id && exp && sig && Number(exp) * 1000 > Date.now() && (await hmacHex(secret, `${group}.${id}.${exp}`)) === sig && (await stillOk(id, group))) {
      return; // 통과
    }
  }
  const to = new URL("/apply.html", url.origin);
  to.searchParams.set("g", group);
  to.searchParams.set("t", slug);
  return Response.redirect(to, 302);
}
