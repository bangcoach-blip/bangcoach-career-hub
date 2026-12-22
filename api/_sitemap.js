// /sitemap.xml: 고정 페이지 + 발행된 블로그 글을 자동으로 담습니다.
// 노션 조회가 실패해도 고정 페이지 목록은 항상 내보냅니다.
const { listPosts, postPath } = require("./_blog");

const SITE = "https://bangcoach-ai-career-site.vercel.app";
const STATIC = [
  ["/", "weekly", "1.0"],
  ["/blog", "weekly", "0.8"],
  ["/about", "monthly", "0.8"],
  ["/prompts", "weekly", "0.8"],
  ["/videos", "weekly", "0.6"],
  ["/materials", "weekly", "0.6"],
  ["/contact", "monthly", "0.7"],
  ["/privacy.html", "yearly", "0.2"],
  ["/terms.html", "yearly", "0.2"],
  ["/spark-map.html", "monthly", "0.8"],
  ["/tools/cover-letter.html", "monthly", "0.8"],
  ["/tools/self-intro.html", "monthly", "0.7"],
  ["/tools/personality-interview.html", "monthly", "0.7"],
  ["/tools/experience-interview.html", "monthly", "0.7"],
  ["/tools/situational-interview.html", "monthly", "0.7"],
  ["/tools/pt-interview.html", "monthly", "0.7"],
  ["/tools/discussion-interview.html", "monthly", "0.7"],
  ["/tools/portfolio-interview.html", "monthly", "0.7"],
  ["/tools/guide.html", "monthly", "0.6"],
  ["/tools/company-questions.html", "weekly", "0.7"],
  ["/apply.html", "monthly", "0.6"],
];

module.exports = async function handler(req, res) {
  const urls = STATIC.map(([p, f, pr]) => `  <url><loc>${SITE}${p}</loc><changefreq>${f}</changefreq><priority>${pr}</priority></url>`);
  try {
    const posts = await listPosts();
    posts.forEach((p) => {
      const mod = (p.edited || p.date || "").slice(0, 10);
      urls.push(`  <url><loc>${SITE}${postPath(p)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ""}<changefreq>monthly</changefreq><priority>0.6</priority></url>`);
    });
  } catch (_) {}
  res.status(200).setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
};
