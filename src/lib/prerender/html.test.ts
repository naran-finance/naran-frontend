import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY, compose, composeShell, escapeHtml, html, jsonLd, outerLink, type Head } from "./html.ts";

const TEMPLATE = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="description" content="틀의 설명" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="틀의 제목" />
    <title>틀의 제목</title>
    <script src="/theme-init.js"></script>
    <link rel="stylesheet" href="/assets/index.css">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/index.js"></script>
  </body>
</html>
`;

const head = (over: Partial<Head> = {}): Head => ({
  title: "PER 뜻 | 나란", description: "주가를 주당순이익으로 나눈 값.", kind: "article",
  canonical: "https://naran.example/glossary/per", image: "https://naran.example/images/share.png", data: [{ "@type": "DefinedTerm", name: "PER" }],
  ...over,
});
const count = (text: string, part: string) => text.split(part).length - 1;

test("글자 다섯 가지를 이스케이프한다", () => {
  assert.equal(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;");
  assert.equal(escapeHtml("이미 &amp; 된 글"), "이미 &amp;amp; 된 글");
});

test("html``에 끼워 넣은 글은 태그가 되지 못한다", () => {
  const evil = `<script>alert("x")</script>`;
  assert.equal(html`<p>${evil}</p>`.html, "<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>");
  assert.equal(html`<a href="${`" onclick="alert(1)`}">링크</a>`.html, `<a href="&quot; onclick=&quot;alert(1)">링크</a>`);
});

test("html``이 만든 조각과 그 배열만 그대로 이어 붙인다", () => {
  const items = ["가 & 나", "<다>"].map(item => html`<li>${item}</li>`);
  assert.equal(html`<ul>${items}</ul>`.html, "<ul><li>가 &amp; 나</li><li>&lt;다&gt;</li></ul>");
  assert.equal(html`<p>${["<a>", "<b>"]}</p>`.html, "<p>&lt;a&gt;&lt;b&gt;</p>");
  assert.equal(html`${EMPTY}${3}${null}${undefined}${false}${Number.NaN}`.html, "3");
});

test("응답에서 온 객체는 조각인 척할 수 없다", () => {
  const fromJson = JSON.parse(`{"html":"<img src=x onerror=alert(1)>","markup":true}`);
  assert.equal(html`<p>${fromJson}</p>`.html, "<p></p>");
});

test("구조화 데이터는 <를 \\u003c로 바꿔 블록이 끊기지 않게 한다", () => {
  const data = { name: `</script><script>alert(1)</script>`, note: "<!-- 주석 --> 그리고 & 와 \" 는 그대로" };
  const block = jsonLd(data).html;
  const inside = block.slice(`<script type="application/ld+json">`.length, -"</script>".length);
  assert.ok(block.startsWith(`<script type="application/ld+json">`) && block.endsWith("</script>"));
  assert.ok(!inside.includes("<"), "블록 안에 <가 남아 있다");
  assert.ok(inside.includes("\\u003c/script>") && inside.includes("\\u003c!--"));
  // HTML 이스케이프와 다르다: &lt;로 바꾸면 script 안에서 풀리지 않아 값이 달라진다.
  assert.ok(!inside.includes("&lt;") && !inside.includes("&amp;"));
  assert.deepEqual(JSON.parse(inside), data);
});

test("바깥 링크는 http와 https만 건다", () => {
  assert.equal(outerLink("https://www.krx.co.kr/a?b=1"), "https://www.krx.co.kr/a?b=1");
  assert.equal(outerLink(" http://example.com "), "http://example.com/");
  for (const bad of ["javascript:alert(1)", "data:text/html,<b>", "/glossary", "krx.co.kr", "", null, 3]) assert.equal(outerLink(bad), null);
});

test("틀의 머리 태그를 화면의 것으로 바꾸고 본문을 넣는다", () => {
  const out = compose(TEMPLATE, head(), html`<h1>PER</h1>`);
  assert.ok(out);
  assert.equal(count(out, "<title>"), 1);
  assert.ok(out.includes("<title>PER 뜻 | 나란</title>"));
  assert.equal(count(out, `name="description"`), 1);
  assert.ok(out.includes(`<meta name="description" content="주가를 주당순이익으로 나눈 값." />`));
  assert.ok(!out.includes("틀의 제목") && !out.includes("틀의 설명"));
  assert.ok(out.includes(`<link rel="canonical" href="https://naran.example/glossary/per" />`));
  assert.ok(out.includes(`<meta property="og:url" content="https://naran.example/glossary/per" />`));
  assert.ok(out.includes(`<meta property="og:type" content="article" />`));
  assert.equal(count(out, `property="og:type"`), 1);
  assert.ok(out.includes(`<meta property="og:image" content="https://naran.example/images/share.png" />`));
  assert.ok(out.includes(`<meta property="og:image:width" content="1200" />`) && out.includes(`<meta property="og:image:height" content="630" />`));
  assert.equal(count(out, "og:image:alt"), 1);
  assert.ok(out.includes(`<meta name="twitter:card" content="summary_large_image" />`));
  assert.ok(out.includes(`<script type="application/ld+json">{"@type":"DefinedTerm","name":"PER"}</script>`));
  assert.ok(out.includes(`<div id="root"><!--baked--><h1>PER</h1><!--/baked--></div>`));
  // 틀의 나머지는 그대로다.
  assert.ok(out.includes(`<script src="/theme-init.js"></script>`) && out.includes(`<script type="module" src="/assets/index.js"></script>`));
});

test("사이트 주소와 공유 그림이 없으면 대표 주소와 그림 태그를 넣지 않는다", () => {
  const out = compose(TEMPLATE, head({ canonical: null, image: null, data: [] }), EMPTY);
  assert.ok(out);
  assert.ok(!out.includes("canonical") && !out.includes("og:url") && !out.includes("og:image") && !out.includes("ld+json"));
  assert.ok(out.includes(`<meta name="twitter:card" content="summary" />`));
});

test("제목과 설명에 든 따옴표와 $& 같은 글자가 그대로 들어간다", () => {
  const out = compose(TEMPLATE, head({ title: `"큰따옴표" <b> $& $1 $$`, description: "값이 $' 와 $` 를 담아도" }), html`<p>${"$& 본문 $1"}</p>`);
  assert.ok(out);
  assert.ok(out.includes("<title>&quot;큰따옴표&quot; &lt;b&gt; $&amp; $1 $$</title>"));
  assert.ok(out.includes(`content="값이 $&#39; 와 $\` 를 담아도"`));
  assert.ok(out.includes("<p>$&amp; 본문 $1</p>"));
  assert.equal(count(out, "</head>"), 1);
});

test("이미 넣은 틀에 다시 돌려도 결과가 같다", () => {
  const once = compose(TEMPLATE, head(), html`<h1>PER</h1>`);
  assert.ok(once);
  assert.equal(compose(once, head(), html`<h1>PER</h1>`), once);
  // 다른 화면의 것으로 바꿔도 앞 화면의 흔적이 남지 않는다.
  const next = compose(once, head({ title: "PBR 뜻 | 나란", canonical: "https://naran.example/glossary/pbr", data: [] }), html`<h1>PBR</h1>`);
  assert.ok(next);
  assert.ok(!next.includes("PER") && !next.includes("ld+json"));
  assert.equal(count(next, "canonical"), 1);
});

test("본문 자리가 없는 틀이면 만들지 않는다", () => {
  assert.equal(compose(TEMPLATE.replace(`<div id="root"></div>`, `<div id="app"></div>`), head(), EMPTY), null);
  assert.equal(composeShell("<html><body></body></html>", { image: null, data: [] }, EMPTY), null);
});

test("함께 쓰는 틀은 제목과 설명을 그대로 두고 대표 주소를 달지 않는다", () => {
  const out = composeShell(TEMPLATE, { image: "https://naran.example/images/share.png", data: [{ "@type": "WebSite" }] }, html`<h1>나란</h1>`);
  assert.ok(out);
  assert.ok(out.includes("<title>틀의 제목</title>") && out.includes(`content="틀의 설명"`));
  assert.ok(!out.includes("canonical") && !out.includes("og:url"));
  assert.equal(count(out, `property="og:image"`), 1);
  assert.equal(count(out, "og:image:"), 3);
  assert.equal(count(out, "twitter:card"), 1);
  assert.equal(count(out, "ld+json"), 1);
  assert.ok(out.includes(`<div id="root"><!--baked--><h1>나란</h1><!--/baked--></div>`));
  assert.equal(composeShell(out, { image: "https://naran.example/images/share.png", data: [{ "@type": "WebSite" }] }, html`<h1>나란</h1>`), out);
});
