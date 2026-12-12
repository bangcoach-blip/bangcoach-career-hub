// /rss.xml: 발행된 블로그 글을 RSS 2.0으로 내보냅니다 (구독기·검색 수집용).
const { listPosts } = require("./_blog");

const SITE = "https://bangcoach-ai-career-site.vercel.app";
const esc = (v) =>
  String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc822 = (d) => {
  const t = new Date(d || Date.now());
  return isNaN(t) ? new Date().toUTCString() : t.toUTCString();
};

module.exports = async function handler(req, res) {
  let posts = [];
  try {
    posts = await listPosts();
  } catch (_) {}
  const items = posts
    .slice(0, 50)
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/blog/${p.id}</link>
      <guid isPermaLink="true">${SITE}/blog/${p.id}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>${p.category ? `\n      <category>${esc(p.category)}</category>` : ""}
      <description>${esc(p.summary)}</description>
    </item>`
    )
    .join("\n");
  res.status(200).setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>방영황(방코치) 취업·AI 블로그</title>
    <link>${SITE}/blog</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>현장에서 본 취업 트렌드와 AI 활용 노하우</description>
    <language>ko</language>
    <lastBuildDate>${rfc822(posts[0]?.edited || posts[0]?.date)}</lastBuildDate>
${items}
  </channel>
</rss>
`);
};
