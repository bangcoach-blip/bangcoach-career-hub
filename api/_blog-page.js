// 검색 엔진이 읽을 수 있는 블로그 페이지: /blog (목록), /blog/<글ID> (본문)
// 사이트 안에서는 기존처럼 블로그 탭으로 보고, 이 주소는 검색 노출과 공유용입니다.
const { listPosts, getPost, postPath, idFromParam } = require("./_blog");

const SITE = "https://bangcoach-ai-career-site.vercel.app";
const esc = (s) =>
  String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TOOLS = [
  ["/spark-map.html", "SPARK 경험 지도"],
  ["/tools/cover-letter.html", "자기소개서 작성"],
  ["/tools/self-intro.html", "1분 자기소개"],
  ["/tools/personality-interview.html", "인성면접 연습"],
  ["/tools/experience-interview.html", "경험면접 연습"],
  ["/tools/situational-interview.html", "상황면접 연습"],
  ["/tools/pt-interview.html", "PT면접 연습"],
  ["/tools/discussion-interview.html", "토론·토의면접 연습"],
  ["/tools/portfolio-interview.html", "포트폴리오면접 연습"],
];

function layout({ title, description, path, image, body, jsonld, noindex }) {
  const url = SITE + path;
  const img = image || `${SITE}/img/og-image.png`;
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="방코치">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${esc(img)}">
<link rel="alternate" type="application/rss+xml" title="방코치 블로그" href="${SITE}/rss.xml">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
<style>
body{margin:0;background:#fff;color:#222;font-family:'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;line-height:1.8}
.top{background:#fff;border-bottom:1px solid #e4e4e4}.top div{max-width:760px;margin:0 auto;padding:14px 20px;display:flex;justify-content:space-between;gap:12px}
.top a{color:#111;font-weight:800;text-decoration:none}.top a.b{color:#c41a1f}
main{max-width:760px;margin:0 auto;padding:32px 20px 48px}
h1{font-size:28px;line-height:1.35;margin:0 0 8px;color:#111}.meta{color:#666;font-size:14px;margin:0 0 24px}
article img{max-width:100%;height:auto;border-radius:10px}article a{color:#c41a1f}
.list{list-style:none;padding:0;margin:0;display:grid;gap:14px}.list a{display:block;background:#fff;border:1px solid #e4e4e4;border-radius:14px;padding:18px 20px;text-decoration:none;color:inherit}
.list a:hover{border-color:#c41a1f}.list b{display:block;font-size:18px;color:#111}.list span{color:#666;font-size:14px}
footer{border-top:1px solid #e4e4e4;background:#fff}footer div{max-width:760px;margin:0 auto;padding:24px 20px;font-size:14px}
footer ul{list-style:none;padding:0;margin:8px 0 0;display:flex;flex-wrap:wrap;gap:6px 14px}footer a{color:#c41a1f;text-decoration:none}
</style></head><body>
<header class="top"><div><a href="/">방코치 · 취업 AI 교육</a><a class="b" href="/blog">블로그 전체 글</a></div></header>
<main>${body}</main>
<footer><div><strong>무료 취업 솔루션</strong><ul>${TOOLS.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join("")}<li><a href="/#contact">강의 문의</a></li></ul></div></footer>
</body></html>`;
}

module.exports = async function handler(req, res) {
  const send = (status, html, cache) => {
    res.status(status).setHeader("Content-Type", "text/html; charset=utf-8");
    // 노션 이미지 주소가 1시간 뒤 만료되므로 캐시는 짧게
    res.setHeader("Cache-Control", cache || "s-maxage=600, stale-while-revalidate=1800");
    res.send(html);
  };
  const notFound = () =>
    send(404, layout({ title: "글을 찾을 수 없어요 · 방코치", description: "", path: "/blog",
      noindex: true, body: '<h1>글을 찾을 수 없어요</h1><p><a href="/blog">블로그 전체 글 보기 →</a></p>' }), "no-store");

  try {
    const raw = String(req.query.id || "").trim();
    const id = idFromParam(raw);
    if (!raw) {
      const posts = await listPosts();
      const items = posts.map((p) =>
        `<li><a href="${esc(postPath(p))}"><b>${esc(p.title)}</b><span>${esc([p.date, p.category].filter(Boolean).join(" · "))}</span>${p.summary ? `<p>${esc(p.summary)}</p>` : ""}</a></li>`).join("");
      return send(200, layout({
        title: "취업 준비 블로그 | 자소서·면접·AI 활용 · 방코치",
        description: "취업 강사 방코치가 현장에서 느낀 취업 트렌드와 자기소개서·면접·AI 활용 노하우를 기록해요.",
        path: "/blog",
        jsonld: { "@context": "https://schema.org", "@type": "Blog", name: "방코치 취업 준비 블로그", url: SITE + "/blog",
          author: { "@type": "Person", name: "방영황(방코치)", url: SITE + "/about" },
          blogPost: posts.slice(0, 20).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: SITE + postPath(p), datePublished: p.date || undefined })) },
        body: `<h1>취업 준비 블로그</h1><p class="meta">현장에서 느낀 취업 트렌드와 AI 활용 노하우를 기록해요.</p>${items ? `<ul class="list">${items}</ul>` : "<p>아직 등록된 글이 없어요.</p>"}`,
      }));
    }
    if (!id) return notFound();
    const post = await getPost(id);
    if (!post) return notFound();
    const path = postPath(post);
    if (raw !== path.slice(6) && raw !== decodeURIComponent(path.slice(6))) {
      res.statusCode = 301; // 옛 주소·제목이 바뀐 주소는 지금 주소로
      res.setHeader("Location", path);
      res.setHeader("Cache-Control", "s-maxage=600");
      return res.end();
    }
    const desc = post.summary || `${post.title} · 방코치 취업 준비 블로그`;
    return send(200, layout({
      title: `${post.title} | 방코치 블로그`,
      description: desc,
      path,
      image: post.cover && !/amazonaws\.com/.test(post.cover) ? post.cover : "",
      body: `<article><h1>${esc(post.title)}</h1><p class="meta">${esc([post.date, post.category, "방영황(방코치)"].filter(Boolean).join(" · "))}</p>${post.html}</article><p><a href="/blog">← 블로그 전체 글</a></p>`,
      jsonld: {
        "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: desc,
        datePublished: post.date, dateModified: post.edited, inLanguage: "ko",
        author: { "@type": "Person", name: "방영황", url: SITE + "/" },
        mainEntityOfPage: SITE + path, image: `${SITE}/img/og-image.png`,
        publisher: { "@type": "Person", name: "방영황(방코치)", url: SITE + "/" },
      },
    }));
  } catch (e) {
    if (/Notion (400|404)/.test(String(e.message))) return notFound();
    send(500, layout({ title: "잠시 후 다시 시도해 주세요 · 방코치", description: "", path: "/blog",
      body: '<h1>글을 불러오지 못했어요</h1><p>잠시 후 다시 시도해 주세요. <a href="/">홈으로</a></p>' }), "no-store");
  }
};
