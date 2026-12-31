// 관리자 페이지 API: 로그인, 자료·영상 등록(노션에 기록), 최근 목록, 공개/비공개 전환, 도구 사용 승인
const { notion } = require("./_notion");
const { isEnabled, checkPassword, isAdmin, loginCookie, logoutCookie } = require("./_admin-auth");
const crypto = require("crypto");
const { normalize, expiryMs, rtText, forget } = require("./_access");
const { isBlob, parseFiles, serializeFiles } = require("./_tools");
const grant = require("./_grant");

const TYPES = ["자료", "영상"];
const clip = (v, n) => String(v || "").trim().slice(0, n);
const rt = (s) => (s ? [{ type: "text", text: { content: s } }] : []);
const text = (arr = []) => arr.map((t) => t.plain_text).join("");
const statusOf = (published) => (published ? "발행" : "초안");

function paragraphs(body) {
  const blocks = [];
  for (const line of body.split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
    for (let i = 0; i < line.length && blocks.length < 100; i += 1900) {
      blocks.push({ object: "block", type: "paragraph", paragraph: { rich_text: rt(line.slice(i, i + 1900)) } });
    }
  }
  return blocks;
}

function validLink(link) {
  try {
    return new URL(link).protocol === "https:";
  } catch (e) {
    return false;
  }
}

async function publish(b, dbId) {
  const type = TYPES.includes(b.type) ? b.type : null;
  const title = clip(b.title, 120);
  const link = clip(b.link, 1500);
  if (!type || !title) return [400, { error: "유형과 제목을 입력해 주세요." }];
  if (!validLink(link)) return [400, { error: "첨부 파일이나 https 링크가 필요합니다." }];
  const created = await notion("/pages", {
    method: "POST",
    body: JSON.stringify({
      parent: { database_id: dbId },
      properties: {
        이름: { title: rt(title) },
        유형: { select: { name: type } },
        상태: { select: { name: statusOf(b.published !== false) } },
        링크: { url: link },
        설명: { rich_text: rt(clip(b.description, 300)) },
        순서: { number: 0 }, // 새로 올린 것이 목록 맨 앞에 오도록
        ...(b.locked === true ? { 공개범위: { select: { name: "코드 필요" } } } : {}),
      },
      children: paragraphs(clip(b.body, 8000)),
    }),
  });
  return [200, { ok: true, id: created.id }];
}

async function list(dbId) {
  const data = await notion(`/databases/${dbId}/query`, {
    method: "POST",
    body: JSON.stringify({
      page_size: 30,
      filter: { or: TYPES.map((t) => ({ property: "유형", select: { equals: t } })) },
      sorts: [{ timestamp: "created_time", direction: "descending" }],
    }),
  });
  const items = data.results.map((page) => {
    const p = page.properties;
    return {
      id: page.id,
      title: text(Object.values(p).find((v) => v.type === "title")?.title),
      type: p["유형"]?.select?.name || "",
      status: p["상태"]?.select?.name || "",
      createdTime: page.created_time,
    };
  });
  return [200, { items }];
}

async function setStatus(b) {
  const page = await notion(`/pages/${encodeURIComponent(clip(b.id, 60))}`);
  if (!TYPES.includes(page.properties["유형"]?.select?.name)) return [400, { error: "자료와 영상만 바꿀 수 있습니다." }];
  await notion(`/pages/${page.id}`, {
    method: "PATCH",
    body: JSON.stringify({ properties: { 상태: { select: { name: statusOf(b.published === true) } } } }),
  });
  return [200, { ok: true }];
}


// ── 접근 코드 관리 ───────────────────────────────────────────────────
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 헷갈리는 글자(0 O 1 I L) 제외
const randomChunk = (n) => Array.from(crypto.randomBytes(n), (x) => ALPHABET[x % ALPHABET.length]).join("");
const newCode = () => `BANG-${randomChunk(4)}-${randomChunk(4)}`;
const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

function codeRow(page) {
  const p = page.properties;
  const exp = expiryMs(page);
  return {
    id: page.id,
    name: rtText(Object.values(p).find((v) => v.type === "title")?.title),
    code: rtText(p["접근코드"]?.rich_text),
    expires: p["만료일"]?.date?.start?.slice(0, 10) || "",
    expired: exp !== null && exp <= Date.now(),
    active: p["상태"]?.select?.name === "사용",
  };
}

async function queryAll(dbId, filter) {
  const out = [];
  let cursor;
  do {
    const data = await notion(`/databases/${dbId}/query`, {
      method: "POST",
      body: JSON.stringify({ page_size: 100, filter, ...(cursor ? { start_cursor: cursor } : {}) }),
    });
    out.push(...data.results);
    cursor = data.has_more ? data.next_cursor : null;
  } while (cursor);
  return out;
}

async function codeList(dbId) {
  const pages = await queryAll(dbId, { property: "유형", select: { equals: "코드" } });
  const codes = pages.map(codeRow).sort((a, b) => (a.expires || "9999") < (b.expires || "9999") ? 1 : -1);
  return [200, { codes }];
}

async function codeCreate(b, dbId) {
  const name = clip(b.name, 80);
  if (!name) return [400, { error: "기관·기수 이름을 입력해 주세요." }];
  const expires = clip(b.expires, 10);
  if (expires && !validDate(expires)) return [400, { error: "만료일 형식이 올바르지 않습니다." }];
  const code = normalize(b.code) || newCode();
  if (code.length < 6) return [400, { error: "코드는 영문·숫자 6자 이상으로 입력해 주세요." }];
  const dup = await queryAll(dbId, {
    and: [
      { property: "유형", select: { equals: "코드" } },
      { property: "접근코드", rich_text: { equals: code } },
    ],
  });
  if (dup.length) return [400, { error: "이미 있는 코드입니다. 다른 코드를 써 주세요." }];
  const page = await notion("/pages", {
    method: "POST",
    body: JSON.stringify({
      parent: { database_id: dbId },
      properties: {
        이름: { title: rt(name) },
        유형: { select: { name: "코드" } },
        상태: { select: { name: "사용" } },
        접근코드: { rich_text: rt(code) },
        ...(expires ? { 만료일: { date: { start: expires } } } : {}),
      },
    }),
  });
  return [200, { ok: true, code: codeRow(page) }];
}

async function loadCodePage(id) {
  const page = await notion(`/pages/${encodeURIComponent(clip(id, 60))}`);
  if (page.properties["유형"]?.select?.name !== "코드") return null;
  return page;
}

async function codeUpdate(b) {
  const page = await loadCodePage(b.id);
  if (!page) return [400, { error: "코드를 찾을 수 없습니다." }];
  const properties = {};
  if (typeof b.active === "boolean") properties["상태"] = { select: { name: b.active ? "사용" : "중지" } };
  if (b.expires !== undefined) {
    const expires = clip(b.expires, 10);
    if (expires && !validDate(expires)) return [400, { error: "만료일 형식이 올바르지 않습니다." }];
    properties["만료일"] = { date: expires ? { start: expires } : null };
  }
  await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ properties }) });
  forget(page.id);
  return [200, { ok: true }];
}

async function codeDelete(b) {
  const page = await loadCodePage(b.id);
  if (!page) return [400, { error: "코드를 찾을 수 없습니다." }];
  await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ in_trash: true }) });
  forget(page.id);
  return [200, { ok: true }];
}

// 프롬프트·자료 목록과 '코드 필요' 여부
async function lockList(dbId) {
  await grant.ensureSchema();
  const pages = await queryAll(dbId, {
    or: ["프롬프트", "자료", "도구", "기업자소서", "기업면접"].map((t) => ({ property: "유형", select: { equals: t } })),
  });
  const items = pages
    .filter((page) => ["발행", "초안"].includes(page.properties["상태"]?.select?.name))
    .map((page) => {
      const p = page.properties;
      return {
        id: page.id,
        title: text(Object.values(p).find((v) => v.type === "title")?.title),
        type: p["유형"]?.select?.name || "",
        category: p["카테고리"]?.select?.name || "",
        status: p["상태"]?.select?.name || "",
        locked: p["공개범위"]?.select?.name === "코드 필요",
        // 도구는 어드민에서 올린 파일일 때만 잠글 수 있습니다
        lockable: p["유형"]?.select?.name !== "도구" || isBlob(parseFiles(rtText(p["도구파일"]?.rich_text))?.main),
        order: p["순서"]?.number ?? 9999,
      };
    })
    .sort((a, b) => a.type.localeCompare(b.type) || a.order - b.order);
  return [200, { items }];
}

async function setLock(b) {
  const page = await notion(`/pages/${encodeURIComponent(clip(b.id, 60))}`);
  const kind = page.properties["유형"]?.select?.name;
  if (!["프롬프트", "자료", "도구", "기업자소서", "기업면접"].includes(kind)) {
    return [400, { error: "프롬프트, 자료, 도구, 기업자소서, 기업면접만 바꿀 수 있습니다." }];
  }
  if (kind === "도구" && b.locked === true && !isBlob(parseFiles(rtText(page.properties["도구파일"]?.rich_text))?.main)) {
    return [400, { error: "사이트 폴더에 있는 도구는 잠글 수 없습니다. 어드민에서 파일을 올려 주세요." }];
  }
  await notion(`/pages/${page.id}`, {
    method: "PATCH",
    body: JSON.stringify({ properties: { 공개범위: { select: { name: b.locked === true ? "코드 필요" : "공개" } } } }),
  });
  return [200, { ok: true }];
}

// ── 도구 관리 ────────────────────────────────────────────────────────
function toolRow(page) {
  const p = page.properties;
  const files = parseFiles(rtText(p["도구파일"]?.rich_text));
  return {
    id: page.id,
    title: rtText(Object.values(p).find((v) => v.type === "title")?.title),
    description: rtText(p["설명"]?.rich_text),
    category: rtText(p["소분류"]?.rich_text),
    claude: p["링크"]?.url || "",
    status: p["상태"]?.select?.name || "",
    locked: p["공개범위"]?.select?.name === "코드 필요",
    order: p["순서"]?.number ?? 9999,
    files: files || { main: "", samples: [] },
    lockable: Boolean(files && isBlob(files.main)),
    createdTime: page.created_time,
  };
}

async function toolList(dbId) {
  const pages = await queryAll(dbId, { property: "유형", select: { equals: "도구" } });
  const tools = pages.map(toolRow).sort((a, b) => a.order - b.order || (a.createdTime < b.createdTime ? 1 : -1));
  return [200, { tools }];
}

function toolProps(b, { requireAll }) {
  const props = {};
  const title = clip(b.title, 80);
  if (requireAll && !title) return { error: "도구 이름을 입력해 주세요." };
  if (b.title !== undefined && title) props["이름"] = { title: rt(title) };
  if (b.description !== undefined) props["설명"] = { rich_text: rt(clip(b.description, 300)) };
  if (b.category !== undefined) props["소분류"] = { rich_text: rt(clip(b.category, 40)) };
  if (b.claude !== undefined) {
    const link = clip(b.claude, 1500);
    if (link && !validLink(link)) return { error: "Claude 링크는 https로 시작해야 합니다." };
    props["링크"] = { url: link || null };
  }
  if (b.files !== undefined) {
    const text = serializeFiles(b.files);
    if (!text) return { error: "안내 페이지 파일이 필요합니다. (샘플은 10개까지)" };
    props["도구파일"] = { rich_text: rt(text) };
  }
  if (typeof b.published === "boolean") props["상태"] = { select: { name: statusOf(b.published) } };
  if (typeof b.locked === "boolean") props["공개범위"] = { select: { name: b.locked ? "코드 필요" : "공개" } };
  return { props };
}

async function toolCreate(b, dbId) {
  const { props, error } = toolProps(b, { requireAll: true });
  if (error) return [400, { error }];
  if (!props["도구파일"]) return [400, { error: "안내 페이지 파일이 필요합니다." }];
  if (props["공개범위"]?.select.name === "코드 필요" && !isBlob(b.files?.main)) return [400, { error: "잠글 수 없는 파일입니다." }];
  const existing = await queryAll(dbId, { property: "유형", select: { equals: "도구" } });
  const order = existing.reduce((m, pg) => Math.max(m, pg.properties["순서"]?.number ?? 0), 0) + 1;
  const created = await notion("/pages", {
    method: "POST",
    body: JSON.stringify({
      parent: { database_id: dbId },
      properties: { ...props, 유형: { select: { name: "도구" } }, 순서: { number: order }, ...(props["상태"] ? {} : { 상태: { select: { name: "발행" } } }) },
    }),
  });
  return [200, { ok: true, id: created.id }];
}

async function toolUpdate(b) {
  const page = await notion(`/pages/${encodeURIComponent(clip(b.id, 60))}`);
  if (page.properties["유형"]?.select?.name !== "도구") return [400, { error: "도구를 찾을 수 없습니다." }];
  const { props, error } = toolProps(b, { requireAll: false });
  if (error) return [400, { error }];
  // 파일이 바뀌면 잠금 가능 여부도 다시 확인
  const nextFiles = b.files !== undefined ? parseFiles(JSON.stringify(b.files)) : parseFiles(rtText(page.properties["도구파일"]?.rich_text));
  const nextLocked = typeof b.locked === "boolean" ? b.locked : page.properties["공개범위"]?.select?.name === "코드 필요";
  if (nextLocked && !isBlob(nextFiles?.main)) {
    if (typeof b.locked === "boolean") return [400, { error: "사이트 폴더에 있는 도구는 잠글 수 없습니다. 어드민에서 파일을 올려 주세요." }];
    props["공개범위"] = { select: { name: "공개" } };
  }
  await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ properties: props }) });
  return [200, { ok: true }];
}

async function toolDelete(b) {
  const page = await notion(`/pages/${encodeURIComponent(clip(b.id, 60))}`);
  if (page.properties["유형"]?.select?.name !== "도구") return [400, { error: "도구를 찾을 수 없습니다." }];
  await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ in_trash: true }) });
  return [200, { ok: true }];
}

// ── 도구 사용 승인(신청자 승인·중지, 묶음별 승인제/누구나 사용) ───────────
function applyRow(page) {
  const p = page.properties;
  const g = grant.groupByName(p["승인도구"]?.select?.name);
  const exp = grant.expiryMs(page);
  return {
    id: page.id,
    name: rtText(Object.values(p).find((v) => v.type === "title")?.title),
    email: p["이메일"]?.email || "",
    group: g || "",
    groupName: p["승인도구"]?.select?.name || "",
    note: rtText(p["설명"]?.rich_text),
    status: p["상태"]?.select?.name || "",
    expires: p["만료일"]?.date?.start?.slice(0, 10) || "",
    expired: exp !== null && exp <= Date.now(),
    sent: Boolean(p["발송일"]?.date?.start),
    createdTime: page.created_time,
  };
}

async function grantList(dbId) {
  await grant.ensureSchema();
  const pages = await queryAll(dbId, { property: "유형", select: { equals: "신청" } });
  const rank = { 대기: 0, 승인: 1, 중지: 2 };
  const rows = pages
    .filter((pg) => !pg.archived && !pg.in_trash)
    .map(applyRow)
    .sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || (a.createdTime < b.createdTime ? 1 : -1));
  const modes = await grant.readModes(true);
  const groups = Object.entries(grant.GROUPS).map(([k, g]) => ({ key: k, name: g.name, tools: g.tools.map((t) => t.title), mode: modes[k] }));
  return [200, { rows, groups, days: grant.DAYS, mail: Boolean(process.env.RESEND_API_KEY) }];
}

async function grantDecide(b) {
  const page = await notion(`/pages/${encodeURIComponent(clip(b.id, 60))}`);
  if (page.properties["유형"]?.select?.name !== "신청") return [400, { error: "신청을 찾을 수 없습니다." }];
  const props = {};
  if (b.decision === "approve") {
    const days = Math.min(365, Math.max(1, Number(b.days) || grant.DAYS));
    props["상태"] = { select: { name: "승인" } };
    props["만료일"] = { date: { start: grant.kstDate(Date.now() + days * 864e5) } };
    props["발송일"] = { date: null }; // 승인 메일을 (다시) 보냄
    if (b.all) props["승인도구"] = { select: { name: grant.ALL_NAME } };
  } else if (b.decision === "stop") {
    props["상태"] = { select: { name: "중지" } };
  } else if (b.decision === "resend") {
    if (page.properties["상태"]?.select?.name !== "승인") return [400, { error: "승인된 신청만 메일을 다시 보낼 수 있습니다." }];
    props["발송일"] = { date: null };
  } else return [400, { error: "알 수 없는 처리입니다." }];
  await notion(`/pages/${page.id}`, { method: "PATCH", body: JSON.stringify({ properties: props }) });
  let mailed = null;
  if (b.decision !== "stop") {
    const r = await grant.sweep(true).catch(() => null);
    mailed = Boolean(r && r.sentIds && r.sentIds.includes(page.id)); // 이 행의 메일이 나갔는지
  }
  return [200, { ok: true, mailed }];
}

// 신청 없이 바로 전체 솔루션 승인(이름·이메일만 넣으면 행을 만들고 메일 발송)
async function grantAdd(b) {
  const name = clip(b.name, 30), email = clip(b.email, 120).toLowerCase();
  if (name.length < 2) return [400, { error: "이름을 적어 주세요." }];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return [400, { error: "이메일 주소를 확인해 주세요." }];
  const s = await grant.ensureSchema();
  const days = Math.min(365, Math.max(1, Number(b.days) || grant.DAYS));
  const props = {
    [s.title]: { title: [{ type: "text", text: { content: `${name} · ${grant.ALL_NAME}` } }] },
    유형: { select: { name: "신청" } },
    상태: { select: { name: "승인" } },
    이메일: { email },
    승인도구: { select: { name: grant.ALL_NAME } },
    만료일: { date: { start: grant.kstDate(Date.now() + days * 864e5) } },
  };
  if (s.hasDesc) props["설명"] = { rich_text: [{ type: "text", text: { content: "관리자가 직접 승인" } }] };
  const created = await notion("/pages", { method: "POST", body: JSON.stringify({ parent: { database_id: process.env.NOTION_CONTENT_DB_ID }, properties: props }) });
  const r = await grant.sweep(true).catch(() => null);
  return [200, { ok: true, mailed: Boolean(r && r.sentIds && created && r.sentIds.includes(created.id)) }];
}

async function grantSetMode(b) {
  const modes = await grant.setMode(clip(b.group, 20), b.mode === "free" ? "free" : "approval");
  return [200, { ok: true, modes }];
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    res.status(200).json({
      enabled: isEnabled(),
      loggedIn: isAdmin(req),
      // 값은 내보내지 않고, 업로드 설정이 갖춰졌는지만 알려줍니다
      upload: {
        storeId: Boolean(process.env.BLOB_STORE_ID),
        webhookKey: Boolean(process.env.BLOB_WEBHOOK_PUBLIC_KEY),
        oidc: Boolean(req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN),
      },
    });
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method not allowed" });
    return;
  }
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    if (b.action === "login") {
      if (!checkPassword(b.password)) {
        await new Promise((r) => setTimeout(r, 800)); // 비밀번호 대입을 늦춤
        res.status(401).json({ error: "비밀번호가 맞지 않습니다." });
        return;
      }
      res.setHeader("Set-Cookie", loginCookie());
      res.status(200).json({ ok: true });
      return;
    }
    if (b.action === "logout") {
      res.setHeader("Set-Cookie", logoutCookie());
      res.status(200).json({ ok: true });
      return;
    }
    if (!isAdmin(req)) {
      res.status(401).json({ error: "로그인이 필요합니다." });
      return;
    }
    const dbId = process.env.NOTION_CONTENT_DB_ID;
    let result = [400, { error: "알 수 없는 요청입니다." }];
    if (b.action === "publish") result = await publish(b, dbId);
    if (b.action === "list") result = await list(dbId);
    if (b.action === "setStatus") result = await setStatus(b);
    if (b.action === "codeList") result = await codeList(dbId);
    if (b.action === "codeCreate") result = await codeCreate(b, dbId);
    if (b.action === "codeUpdate") result = await codeUpdate(b);
    if (b.action === "codeDelete") result = await codeDelete(b);
    if (b.action === "lockList") result = await lockList(dbId);
    if (b.action === "setLock") result = await setLock(b);
    if (b.action === "toolList") result = await toolList(dbId);
    if (b.action === "toolCreate") result = await toolCreate(b, dbId);
    if (b.action === "toolUpdate") result = await toolUpdate(b);
    if (b.action === "toolDelete") result = await toolDelete(b);
    if (b.action === "grantList") result = await grantList(dbId);
    if (b.action === "grantDecide") result = await grantDecide(b);
    if (b.action === "grantAdd") result = await grantAdd(b);
    if (b.action === "grantSetMode") result = await grantSetMode(b);
    res.status(result[0]).json(result[1]);
  } catch (e) {
    console.error("admin", e.message);
    // 관리자에게만 보이는 화면이므로 원인을 함께 보여 줍니다
    res.status(500).json({ error: `처리 중 오류가 발생했습니다. (${String(e.message || "").slice(0, 200)})` });
  }
};
