// 블로그 글 목록·본문 공통 조회 (검색용 블로그 페이지와 사이트맵이 함께 씁니다)
const { notion, renderBlocks, listChildren, pageMeta } = require("./_notion");

const BLOG = "블로그";
const norm = (v) => String(v || "").replace(/-/g, "").toLowerCase();
const configured = () => Boolean(process.env.NOTION_TOKEN && process.env.NOTION_CONTENT_DB_ID);

async function listPosts() {
  if (!configured()) return [];
  const dbId = process.env.NOTION_CONTENT_DB_ID;
  const posts = [];
  let cursor;
  do {
    const data = await notion(`/databases/${dbId}/query`, {
      method: "POST",
      body: JSON.stringify({
        page_size: 100,
        filter: {
          and: [
            { property: "유형", select: { equals: BLOG } },
            { property: "상태", select: { equals: "발행" } },
          ],
        },
        ...(cursor ? { start_cursor: cursor } : {}),
      }),
    });
    posts.push(...data.results.map((p) => ({ ...pageMeta(p), edited: p.last_edited_time })));
    cursor = data.has_more ? data.next_cursor : null;
  } while (cursor);
  return posts.filter((p) => p.title).sort((a, b) => (a.date < b.date ? 1 : -1));
}

// 이 사이트의 발행된 블로그 글이 아니면 null
async function getPost(id) {
  if (!configured()) return null;
  const page = await notion(`/pages/${encodeURIComponent(id)}`);
  const isBlog =
    norm(page.parent?.database_id) === norm(process.env.NOTION_CONTENT_DB_ID) &&
    page.properties["유형"]?.select?.name === BLOG;
  const status = page.properties["상태"]?.select?.name || "";
  if (!isBlog || status !== "발행") return null;
  const html = await renderBlocks(await listChildren(page.id));
  return { ...pageMeta(page), edited: page.last_edited_time, html };
}

// 검색용 글 주소: /blog/<제목-글자>-<노션ID>. 제목이 바뀌어도 ID로 찾고, 옛 주소(/blog/<ID>)는 새 주소로 옮겨 줍니다.
function postSlug(title) {
  return String(title || "").replace(/[^0-9A-Za-z가-힣\s-]/g, " ").trim().split(/[\s-]+/).filter(Boolean).slice(0, 8).join("-").slice(0, 60);
}
function postPath(p) {
  const s = postSlug(p.title);
  return `/blog/${s ? encodeURIComponent(s) + "-" : ""}${p.id}`;
}
const ID_RE = /([0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})$/i;
function idFromParam(v) {
  const m = String(v || "").trim().match(ID_RE);
  return m ? m[1] : "";
}

module.exports = { listPosts, getPost, postPath, idFromParam };
