// 방문자 코드 입력: 맞는 코드면 만료일까지 유효한 쿠키를 주고, 현재 열림 상태를 알려 줍니다.
const { isEnabled, findCode, cookieFor, clearCookie, getAccess } = require("./_access");
const grantApi = require("./_grant-api");
const spa = require("./_spa");
const pageGate = require("./_page-gate"); // 도구 화면 잠금(/spark-map.html, /tools/<도구>.html) // /api/grant (vercel.json 경로 변경) — 함수 개수 제한(12개) 때문에 여기서 함께 처리

module.exports = async function handler(req, res) {
  if (req.query && req.query.mode === "grant") return grantApi(req, res);
  if (req.query && req.query.mode === "page") return pageGate(req, res);
  if (req.query && req.query.mode === "spa") return spa(req, res); // 탭 주소별 제목·canonical
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const access = await getAccess(req);
      res.status(200).json({ enabled: isEnabled(), unlocked: Boolean(access), expires: access ? access.until : null });
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "method not allowed" });
      return;
    }
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    if (b.action === "logout") {
      res.setHeader("Set-Cookie", clearCookie());
      res.status(200).json({ ok: true });
      return;
    }
    if (!isEnabled()) {
      res.status(503).json({ error: "코드 기능이 아직 준비되지 않았습니다." });
      return;
    }
    const page = await findCode(b.code);
    if (!page) {
      await new Promise((r) => setTimeout(r, 800)); // 코드 대입을 늦춤
      res.status(401).json({ error: "코드가 맞지 않거나 사용 기간이 끝났습니다." });
      return;
    }
    const { cookie, until } = cookieFor(page);
    res.setHeader("Set-Cookie", cookie);
    res.status(200).json({ ok: true, unlocked: true, expires: until });
  } catch (e) {
    console.error("access", e.message);
    res.status(500).json({ error: "확인 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." });
  }
};
