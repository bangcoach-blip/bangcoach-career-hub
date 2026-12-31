const { notion, listChildren, renderBlocks } = require("./_notion");
const { getAccess } = require("./_access");
const { parseFiles, hrefs, isBlob } = require("./_tools");

const text = (arr = []) => arr.map((t) => t.plain_text).join("");

// '공개범위'가 '코드 필요'인 프롬프트·자료는 코드를 입력한 방문자에게만 본문과 파일을 줍니다.
const LOCKABLE = ["프롬프트", "자료", "도구", "기업자소서", "기업면접"];
const isLocked = (p) => LOCKABLE.includes(p["유형"]?.select?.name) && p["공개범위"]?.select?.name === "코드 필요";

module.exports = async function handler(req, res) {
  const dbId = process.env.NOTION_CONTENT_DB_ID;
  if (!process.env.NOTION_TOKEN || !dbId) {
    res.status(200).json({ configured: false, items: [] });
    return;
  }
  try {
    // 본문(?id)은 노션 수정이 바로 보이도록 캐시하지 않고, 목록만 1분 캐시
    res.setHeader("Cache-Control", req.query.id ? "no-store" : "s-maxage=60");

    if (req.query.id) {
      const page = await notion(`/pages/${encodeURIComponent(req.query.id)}`);
      if ((page.properties["상태"]?.select?.name || null) !== "발행") {
        res.status(404).json({ error: "not found" });
        return;
      }
      if (isLocked(page.properties) && !(await getAccess(req))) {
        res.status(403).json({ locked: true, error: "코드가 필요한 자료입니다." });
        return;
      }
      const blocks = await listChildren(page.id);
      // 기업자소서: 제목(1~3) 블록 = 문항, 그 아래 글 = 작성 가이드, 코드 블록 = 프롬프트
      if (req.query.sections) {
        const intro = [];
        const groups = [];
        let cur = null;
        for (const b of blocks) {
          if (/^heading_[123]$/.test(b.type)) {
            cur = { title: text(b[b.type]?.rich_text), guide: [], prompt: [] };
            groups.push(cur);
            if (b.has_children) cur.guide.push(...(await listChildren(b.id)));
          } else if (!cur) intro.push(b);
          else if (b.type === "code") cur.prompt.push(text(b.code?.rich_text));
          else cur.guide.push(b);
        }
        const sections = [];
        for (const g of groups) {
          // 토글 제목 안에 넣은 코드 블록도 프롬프트로 꺼냅니다
          const prompt = [...g.prompt, ...g.guide.filter((b) => b.type === "code").map((b) => text(b.code?.rich_text))];
          sections.push({ title: g.title, guide: await renderBlocks(g.guide.filter((b) => b.type !== "code")), prompt: prompt.join("\n\n").trim() });
        }
        res.status(200).json({ intro: await renderBlocks(intro), sections });
        return;
      }
      const body = blocks
        .map((b) => text(b[b.type]?.rich_text))
        .join("\n")
        .trim();
      const html = req.query.html ? await renderBlocks(blocks) : undefined;
      res.status(200).json({ body, html });
      return;
    }

    const type = req.query.type;
    const items = [];
    let cursor;
    do {
      const data = await notion(`/databases/${dbId}/query`, {
        method: "POST",
        body: JSON.stringify({ page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }),
      });
      for (const page of data.results) {
        const p = page.properties;
        const published = (p["상태"]?.select?.name || null) === "발행";
        if (!published) continue;
        if (type && p["유형"]?.select?.name !== type) continue;
        const title = text(Object.values(p).find((v) => v.type === "title")?.title);
        if (!title) continue;
        const itemType = p["유형"]?.select?.name || "";
        let link = p["링크"]?.url || "";
        // 자료·영상: 링크 칸이 비어 있으면 페이지 본문에 올린 파일로 연결
        let uploaded = false;
        if ((itemType === "자료" || itemType === "영상") && (!link || link.replace(/\/$/, "") === "https://drive.google.com")) {
          link = `/api/file?id=${page.id}`;
          uploaded = true;
        }
        let locked = isLocked(p);
        let tool;
        if (itemType === "도구") {
          // 도구: 파일 주소는 숨기고 /tool/... 주소만 내보냅니다. 사이트 폴더 파일은 잠글 수 없습니다.
          const files = parseFiles(text(p["도구파일"]?.rich_text));
          if (!files) continue;
          const h = hrefs(page.id, files);
          locked = locked && h.lockable;
          tool = { href: h.main, samples: h.samples, claude: link };
          link = "";
        }
        // 잠긴 자료는 실제 파일·링크 주소를 목록에 내보내지 않고, 코드를 확인하는 /api/file로만 연결합니다
        if (locked && itemType === "자료") {
          link = `/api/file?id=${page.id}`;
          uploaded = true;
        }
        // HTML 강의안(어드민에서 올린 .html 자료): 파일 주소는 숨기고 사이트 안에서 화면으로 보여 주는 /lecture/<id>로 연결
        const raw = p["링크"]?.url || "";
        if (itemType === "자료" && isBlob(raw) && /\.html?$/i.test(raw.split("?")[0])) {
          link = `/lecture/${page.id}`;
          uploaded = false;
        }
        items.push({
          id: page.id,
          locked,
          ...(tool ? { tool } : {}),
          subCategory: text(p["소분류"]?.rich_text),
          period: text(p["기간"]?.rich_text),
          audience: text(p["대상"]?.rich_text),
          duration: text(p["시간"]?.rich_text),
          curriculum: text(p["커리큘럼"]?.rich_text),
          effect: text(p["기대효과"]?.rich_text),
          mode: text(p["진행방식"]?.rich_text),
          title,
          type: itemType,
          link,
          uploaded,
          description: text(p["설명"]?.rich_text),
          category: p["카테고리"]?.select?.name || "",
          order: p["순서"]?.number ?? 9999,
          date: p["일정일"]?.date?.start || "",
          likes: Math.max(0, Number(p["좋아요"]?.number) || 0),
          createdTime: page.created_time,
        });
      }
      cursor = data.has_more ? data.next_cursor : null;
    } while (cursor);

    items.sort((a, b) => a.order - b.order || (a.createdTime < b.createdTime ? 1 : -1));
    res.status(200).json({ configured: true, items });
  } catch (e) {
    console.error("items", e);
    res.status(500).json({ error: "자료를 불러오지 못했습니다." });
  }
};
