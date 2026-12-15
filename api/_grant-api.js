// 도구 사용 신청·승인 창구 (api/access.js가 /api/grant 요청을 이 파일로 넘깁니다)
//   GET  /api/grant                → 지금 열린 묶음 { groups: { resume: { until } } } ('누구나 사용' 묶음은 { free: true })
//   GET  /api/grant?g=&c=          → 메일의 [도구 열기] 링크: 코드 확인 후 쿠키를 주고 도구로 이동
//   GET  /api/grant?open=resume|interview → 관리자 로그인 상태면 쿠키를 주고 바로 도구로 이동
//   GET  /api/grant?sweep=1        → 노션에서 '승인'으로 바뀐 신청에 코드 메일 발송(주기 실행용, 여러 번 불려도 안전)
//   POST /api/grant {action:"apply", name, email, org, purpose, group}
//   POST /api/grant {action:"code", code, group?}
const { GROUPS, groupInfo, enabled, apply, sweep, findByCode, cookieFor, readGrants, readModes } = require("./_grant");
const { isAdmin } = require("./_admin-auth");
const ADMIN_DAYS = 30; // 관리자(방코치)는 신청 없이 모든 도구를 씀: 관리자 로그인 상태면 두 묶음 쿠키를 자동 발급

const hits = new Map(); // 같은 주소에서 몰아서 보내는 신청 막기
function tooMany(req, limit) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x";
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60e3);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > limit;
}

const clip = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!enabled()) return res.status(503).json({ error: "신청 기능이 아직 준비되지 않았습니다." });

    if (req.method === "GET") {
      if (req.query.sweep) return res.status(200).json(await sweep(false));
      if (req.query.c) {
        const g = GROUPS[req.query.g] ? req.query.g : null;
        if (tooMany(req, 30)) return res.status(429).send("잠시 후 다시 시도해 주세요.");
        const hit = await findByCode(req.query.c, g);
        if (!hit) {
          res.redirect(302, `/apply.html?g=${g || "resume"}&err=code`);
          return;
        }
        res.setHeader("Set-Cookie", hit.groups.map((g) => cookieFor(hit.page.id, g, hit.until)));
        res.redirect(302, groupInfo(hit.group).start);
        return;
      }
      const grants = readGrants(req);
      if (isAdmin(req)) {
        const until = Date.now() + ADMIN_DAYS * 864e5;
        const set = Object.keys(GROUPS).filter((g) => !grants[g] || grants[g].until - Date.now() < 7 * 864e5);
        if (set.length) res.setHeader("Set-Cookie", set.map((g) => cookieFor("admin", g, until)));
        for (const g of set) grants[g] = { id: "admin", until };
        if (req.query.open && GROUPS[req.query.open]) return res.redirect(302, GROUPS[req.query.open].start);
      }
      sweep(false).catch(() => {}); // 방문이 있을 때마다 승인 대기 메일도 확인
      const groups = {};
      for (const [g, v] of Object.entries(grants)) groups[g] = { until: v.until };
      const modes = await readModes();
      for (const g of Object.keys(GROUPS)) if (modes[g] === "free" && !groups[g]) groups[g] = { until: null, free: true }; // 누구나 사용
      return res.status(200).json({ groups });
    }

    if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    if (b.action === "apply") {
      if (b.website) return res.status(200).json({ ok: true }); // 자동 입력 로봇
      if (tooMany(req, 8)) return res.status(429).json({ error: "신청이 너무 많아요. 잠시 후 다시 시도해 주세요." });
      const group = GROUPS[b.group] ? b.group : null;
      const name = clip(b.name, 30);
      const email = clip(b.email, 120).toLowerCase();
      if (!group) return res.status(400).json({ error: "신청할 도구를 골라 주세요." });
      if (name.length < 2) return res.status(400).json({ error: "이름을 적어 주세요." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: "이메일 주소를 확인해 주세요." });
      if (!b.agree) return res.status(400).json({ error: "개인정보 수집·이용에 동의해 주세요." });
      const r = await apply({ name, email, org: clip(b.org, 60), purpose: clip(b.purpose, 300), group });
      if (r.already === "승인") return res.status(200).json({ ok: true, already: "승인", message: "이미 승인된 신청이 있어요. 받은 메일의 [도구 열기]를 누르거나 코드를 넣어 주세요." });
      if (r.already) return res.status(200).json({ ok: true, already: "대기", message: "이미 신청이 접수돼 있어요. 승인되면 메일로 알려 드릴게요." });
      return res.status(200).json({ ok: true, message: "신청이 접수됐어요. 승인되면 적어 주신 메일로 사용 코드를 보내 드려요." });
    }

    if (b.action === "code") {
      if (tooMany(req, 20)) return res.status(429).json({ error: "잠시 후 다시 시도해 주세요." });
      const hit = await findByCode(b.code, GROUPS[b.group] ? b.group : null);
      if (!hit) {
        await new Promise((r) => setTimeout(r, 800));
        return res.status(401).json({ error: "코드가 맞지 않거나 사용 기간이 끝났어요." });
      }
      res.setHeader("Set-Cookie", hit.groups.map((g) => cookieFor(hit.page.id, g, hit.until)));
      return res.status(200).json({ ok: true, group: hit.group, start: groupInfo(hit.group).start, until: hit.until });
    }

    res.status(400).json({ error: "알 수 없는 요청입니다." });
  } catch (e) {
    console.error("grant", e.message);
    res.status(500).json({ error: "처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." });
  }
};
