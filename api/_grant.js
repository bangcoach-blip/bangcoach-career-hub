// 도구 사용 신청·승인
// 흐름: 신청(노션 '신청' 행, 상태 '대기') → 방코치가 노션에서 상태를 '승인'으로 바꿈
//      → 확인 작업(sweep)이 코드·만료일(기본 30일)을 채우고 신청자에게 메일 발송
//      → 신청자가 메일의 링크를 누르거나 코드를 넣으면 그 묶음의 도구가 열림(쿠키)
// 묶음: 경험·자소서(경험 지도 승인 = 자소서 도구도 승인), 면접(면접 도구 전부)
// 노션 또는 어드민 페이지에서 상태를 '중지'로 바꾸면 1분 안에 막힙니다(_page-gate.js가 확인).
// 어드민 페이지에서 묶음별로 '누구나 사용'을 켜면 신청 없이 열립니다(readModes).
const crypto = require("crypto");
const { notion } = require("./_notion");

const SITE = "https://bangcoach-ai-career-site.vercel.app";
const DAYS = 30;
const GROUPS = {
  resume: {
    name: "경험·자소서", label: "경험·자기소개서",
    start: "/spark-map.html",
    tools: [
      { href: "/spark-map.html", title: "SPARK 경험 지도" },
      { href: "/tools/cover-letter.html", title: "자기소개서 작성 솔루션" },
    ],
  },
  interview: {
    name: "면접",
    start: "/tools/self-intro.html",
    tools: [
      { href: "/tools/self-intro.html", title: "1분 자기소개" },
      { href: "/tools/personality-interview.html", title: "인성면접 연습" },
      { href: "/tools/experience-interview.html", title: "경험면접 연습" },
      { href: "/tools/situational-interview.html", title: "상황면접 연습" },
      { href: "/tools/pt-interview.html", title: "PT면접 연습" },
      { href: "/tools/discussion-interview.html", title: "토론·토의면접 연습" },
      { href: "/tools/portfolio-interview.html", title: "포트폴리오면접 연습" },
    ],
  },
};
const groupByName = (n) => Object.keys(GROUPS).find((k) => GROUPS[k].name === n) || null;
// '전체 솔루션' 승인: 모든 묶음을 한 번에 엽니다(어드민의 [전체 승인] 버튼)
const ALL_NAME = "전체 솔루션";
const groupsOf = (n) => (n === ALL_NAME ? Object.keys(GROUPS) : [groupByName(n)].filter(Boolean));
const groupInfo = (g) =>
  g === "all"
    ? { name: ALL_NAME, start: "/tools/guide.html", tools: Object.values(GROUPS).flatMap((x) => x.tools) }
    : GROUPS[g];

const secret = () => process.env.ACCESS_SECRET || process.env.ADMIN_PASSWORD || "";
const enabled = () => secret().length >= 10 && Boolean(process.env.NOTION_TOKEN && process.env.NOTION_CONTENT_DB_ID);
const sign = (payload) => crypto.createHmac("sha256", `tool:${secret()}`).update(payload).digest("hex");
const cookieName = (g) => `bc_tg_${g}`;

const rt = (s) => [{ type: "text", text: { content: String(s).slice(0, 1900) } }];
const rtText = (arr = []) => arr.map((t) => t.plain_text).join("");
const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
const fmtCode = (c) => (c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function newCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0·O·1·I 제외
  const b = crypto.randomBytes(8);
  return Array.from(b, (x) => A[x % A.length]).join("");
}

// 만료일(YYYY-MM-DD)의 한국 시간 23:59:59
function expiryMs(page) {
  const s = page.properties["만료일"]?.date?.start;
  if (!s) return null;
  const t = Date.parse(`${s.slice(0, 10)}T23:59:59+09:00`);
  return Number.isFinite(t) ? t : null;
}
const kstDate = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

// 승인된 신청 행인지
function grantOf(page) {
  if (!page || page.archived || page.in_trash) return null;
  const p = page.properties;
  if (p["유형"]?.select?.name !== "신청" || p["상태"]?.select?.name !== "승인") return null;
  const n = p["승인도구"]?.select?.name;
  const groups = groupsOf(n);
  const exp = expiryMs(page);
  if (!groups.length || !exp || exp <= Date.now()) return null;
  return { group: n === ALL_NAME ? "all" : groups[0], groups, until: exp };
}

// ---------- 노션 칸 준비(처음 한 번) ----------
let schemaReady = null;
async function ensureSchema() {
  if (schemaReady) return schemaReady;
  const dbId = process.env.NOTION_CONTENT_DB_ID;
  const db = await notion(`/databases/${dbId}`);
  const props = db.properties || {};
  const add = {};
  if (!props["이메일"]) add["이메일"] = { email: {} };
  if (!props["승인도구"]) add["승인도구"] = { select: { options: Object.values(GROUPS).map((g) => ({ name: g.name })).concat([{ name: ALL_NAME }]) } };
  if (!props["발송일"]) add["발송일"] = { date: {} };
  if (!props["만료일"]) add["만료일"] = { date: {} };
  if (!props["접근코드"]) add["접근코드"] = { rich_text: {} };
  // '유형'에 아직 없는 선택지로 찾으면 노션이 오류를 내므로, 관리자 화면에서 쓰는 선택지를 미리 만들어 둡니다(기존 선택지는 그대로)
  const typeOpts = props["유형"]?.select?.options || [];
  const missing = ["신청", "코드", "도구", "기업자소서", "기업면접"].filter((n) => !typeOpts.some((o) => o.name === n));
  if (props["유형"]?.type === "select" && missing.length) {
    add["유형"] = { select: { options: typeOpts.map((o) => ({ id: o.id, name: o.name, color: o.color })).concat(missing.map((name) => ({ name }))) } };
  }
  if (Object.keys(add).length) await notion(`/databases/${dbId}`, { method: "PATCH", body: JSON.stringify({ properties: add }) });
  const title = Object.keys(props).find((k) => props[k].type === "title") || "이름";
  schemaReady = { title, hasDesc: props["설명"]?.type === "rich_text" };
  return schemaReady;
}

// ---------- 메일 ----------
async function mail(to, subject, html) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.TOOL_MAIL_FROM || process.env.NOTIFY_FROM || "방코치 <onboarding@resend.dev>",
      to: [to],
      subject,
      html,
    }),
  });
  if (!r.ok) console.error("grant mail", r.status, (await r.text()).slice(0, 200));
  return r.ok;
}

function grantMailHtml(name, group, code, until) {
  const g = groupInfo(group);
  const link = `${SITE}/api/grant?g=${group}&c=${code}`;
  return `<div style="font-family:sans-serif;line-height:1.75;color:#15211a;max-width:520px">
    <h2 style="margin:0 0 10px">${escHtml(name)}님, ${g.label || g.name} 솔루션 사용이 승인됐어요</h2>
    <p>아래 버튼을 누르면 바로 열립니다. ${kstDate(until)}까지 쓸 수 있어요.</p>
    <p><a href="${link}" style="display:inline-block;background:#1b4d38;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700">도구 열기</a></p>
    <p>다른 기기에서는 신청 화면의 [코드 입력]에 이 코드를 넣어 주세요.<br><b style="font-size:20px;letter-spacing:2px">${fmtCode(code)}</b></p>
    <p style="color:#55665b;font-size:14px">열리는 도구: ${g.tools.map((t) => escHtml(t.title)).join(", ")}</p>
    <p style="color:#8a9a8f;font-size:13px">코드는 본인만 써 주세요. 여러 사람이 함께 쓰면 사용이 중지될 수 있어요.</p>
  </div>`;
}

// ---------- 신청 ----------
async function apply({ name, email, org, purpose, group }) {
  const s = await ensureSchema();
  const dbId = process.env.NOTION_CONTENT_DB_ID;
  const gname = GROUPS[group].name;
  // 같은 이메일·같은 묶음으로 대기 중이거나 승인된 신청이 있으면 새로 만들지 않습니다
  const dup = await notion(`/databases/${dbId}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 5,
      filter: {
        and: [
          { property: "유형", select: { equals: "신청" } },
          { property: "이메일", email: { equals: email } },
        ],
      },
    }),
  });
  const live = dup.results.filter((p) => groupsOf(p.properties["승인도구"]?.select?.name).includes(group)).find((p) => ["대기", "승인"].includes(p.properties["상태"]?.select?.name) && !(expiryMs(p) && expiryMs(p) <= Date.now()));
  if (live) return { already: live.properties["상태"]?.select?.name };
  const props = {
    [s.title]: { title: rt(`${name}${org ? ` (${org})` : ""} · ${gname}`) },
    유형: { select: { name: "신청" } },
    상태: { select: { name: "대기" } },
    이메일: { email },
    승인도구: { select: { name: gname } },
  };
  if (s.hasDesc) props["설명"] = { rich_text: rt([org && `소속: ${org}`, purpose && `목적: ${purpose}`].filter(Boolean).join("\n")) };
  const page = await notion("/pages", { method: "POST", body: JSON.stringify({ parent: { database_id: dbId }, properties: props }) });
  const to = process.env.NOTIFY_EMAIL;
  if (to)
    mail(
      to,
      `[도구 신청] ${gname} · ${name}`,
      `<div style="font-family:sans-serif;line-height:1.7"><p><b>${escHtml(name)}</b>${org ? ` (${escHtml(org)})` : ""} 님이 <b>${gname}</b> 도구 사용을 신청했어요.</p>
       <p>이메일: ${escHtml(email)}${purpose ? `<br>목적: ${escHtml(purpose)}` : ""}</p>
       <p>노션에서 상태를 <b>승인</b>으로 바꾸면 ${DAYS}일 사용 코드가 자동으로 메일로 나갑니다.</p>
       <p><a href="${page.url}">노션에서 신청 보기</a></p></div>`
    ).catch(() => {});
  return { created: true };
}

// ---------- 승인 처리(대기 → 승인으로 바뀐 행에 코드 메일 발송) ----------
let lastSweep = 0;
async function sweep(force) {
  if (!force && Date.now() - lastSweep < 30e3) return { skipped: true };
  lastSweep = Date.now();
  await ensureSchema();
  const dbId = process.env.NOTION_CONTENT_DB_ID;
  const data = await notion(`/databases/${dbId}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 50,
      sorts: [{ timestamp: "last_edited_time", direction: "descending" }], // 방금 승인한 행부터(메일 실패 행이 쌓여도 새 승인을 놓치지 않게)
      filter: {
        and: [
          { property: "유형", select: { equals: "신청" } },
          { property: "상태", select: { equals: "승인" } },
          { property: "발송일", date: { is_empty: true } },
        ],
      },
    }),
  });
  let sent = 0;
  const sentIds = [];
  for (const page of data.results) {
   try {
    const p = page.properties;
    const gn = p["승인도구"]?.select?.name;
    const group = gn === ALL_NAME ? "all" : groupByName(gn);
    const email = p["이메일"]?.email;
    if (!group || !email) continue;
    const oldCode = normCode(rtText(p["접근코드"]?.rich_text)), oldUntil = expiryMs(page);
    const code = oldCode || newCode();
    const until = oldUntil || Date.parse(`${kstDate(Date.now() + DAYS * 864e5)}T23:59:59+09:00`);
    const titleKey = Object.keys(p).find((k) => p[k].type === "title");
    const name = rtText(p[titleKey]?.title).split(/[ (·]/)[0] || "신청자";
    // 코드·만료일이 이미 있으면 다시 쓰지 않음(메일 실패 행이 매번 '최근 수정'으로 올라오지 않게)
    if (!oldCode || !oldUntil) {
      await notion(`/pages/${page.id}`, {
        method: "PATCH",
        body: JSON.stringify({ properties: { 접근코드: { rich_text: rt(code) }, 만료일: { date: { start: kstDate(until) } } } }),
      });
    }
    if (await mail(email, `[방코치] ${groupInfo(group).name} 사용이 승인됐어요`, grantMailHtml(name, group, code, until))) {
      await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ properties: { 발송일: { date: { start: new Date().toISOString() } } } }) });
      sent++;
      sentIds.push(page.id);
    }
   } catch (e) {
    console.error("grant sweep row", page.id, e.message); // 한 행 오류로 나머지가 멈추지 않게
   }
  }
  return { checked: data.results.length, sent, sentIds };
}

// ---------- 코드 확인·쿠키 ----------
async function findByCode(code, group) {
  const c = normCode(code);
  if (c.length < 6) return null;
  const data = await notion(`/databases/${process.env.NOTION_CONTENT_DB_ID}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 5,
      filter: {
        and: [
          { property: "유형", select: { equals: "신청" } },
          { property: "접근코드", rich_text: { equals: c } },
        ],
      },
    }),
  });
  for (const page of data.results) {
    const g = grantOf(page);
    if (g && (!group || g.groups.includes(group))) return { page, ...g };
  }
  return null;
}

function cookieFor(id, group, until) {
  const exp = Math.floor(until / 1000);
  const payload = `${group}.${id}.${exp}`;
  const maxAge = Math.max(1, exp - Math.floor(Date.now() / 1000));
  return `${cookieName(group)}=${id}.${exp}.${sign(payload)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function readGrants(req) {
  const out = {};
  const ck = req.headers.cookie || "";
  for (const g of Object.keys(GROUPS)) {
    const m = ck.match(new RegExp(`(?:^|;\\s*)${cookieName(g)}=([^;]+)`));
    if (!m) continue;
    const [id, exp, sig] = m[1].split(".");
    if (!id || !exp || !sig || Number(exp) * 1000 <= Date.now()) continue;
    const want = sign(`${g}.${id}.${exp}`);
    if (want.length === sig.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig))) out[g] = { id, until: Number(exp) * 1000 };
  }
  return out;
}

// ---------- 도구 사용 방식(묶음별: 승인제 'approval' / 누구나 사용 'free') ----------
// 노션 콘텐츠 DB의 유형 '설정' 행('도구 사용 방식') 설명 칸에 {"resume":"approval","interview":"free"} 형태로 저장합니다.
// 어드민 페이지 버튼으로 바꾸며, 30초 안에 사이트 전체에 반영됩니다.
const MODE_TITLE = "도구 사용 방식";
let modeCache = { at: 0, modes: null, id: null };
async function modeRow() {
  const s = await ensureSchema();
  const data = await notion(`/databases/${process.env.NOTION_CONTENT_DB_ID}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 1,
      filter: { and: [{ property: "유형", select: { equals: "설정" } }, { property: s.title, title: { equals: MODE_TITLE } }] },
    }),
  });
  return data.results[0] || null;
}
function parseModes(page) {
  const out = {};
  let raw = {};
  try { raw = JSON.parse(rtText(page && page.properties["설명"]?.rich_text) || "{}"); } catch (e) {}
  for (const g of Object.keys(GROUPS)) out[g] = raw[g] === "free" ? "free" : "approval";
  return out;
}
async function readModes(force) {
  if (!enabled()) return parseModes(null);
  if (!force && modeCache.modes && Date.now() - modeCache.at < 30e3) return modeCache.modes;
  try {
    const page = await modeRow();
    modeCache = { at: Date.now(), modes: parseModes(page), id: page ? page.id : null };
  } catch (e) {
    if (!modeCache.modes) return parseModes(null); // 노션이 안 될 때는 직전 값(없으면 승인제)
    modeCache.at = Date.now();
  }
  return modeCache.modes;
}
async function setMode(group, mode) {
  if (!GROUPS[group] || !["approval", "free"].includes(mode)) throw new Error("bad mode");
  const s = await ensureSchema();
  const page = await modeRow();
  const modes = Object.assign(parseModes(page), { [group]: mode });
  const desc = { 설명: { rich_text: rt(JSON.stringify(modes)) } };
  if (page) await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ properties: desc }) });
  else
    await notion("/pages", {
      method: "POST",
      body: JSON.stringify({
        parent: { database_id: process.env.NOTION_CONTENT_DB_ID },
        properties: { [s.title]: { title: rt(MODE_TITLE) }, 유형: { select: { name: "설정" } }, 상태: { select: { name: "초안" } }, ...desc },
      }),
    });
  modeCache = { at: Date.now(), modes, id: page ? page.id : null };
  return modes;
}

module.exports = { ALL_NAME, groupInfo, newCode, GROUPS, DAYS, enabled, apply, sweep, findByCode, cookieFor, readGrants, grantOf, normCode, readModes, setMode, ensureSchema, groupByName, expiryMs, kstDate };
