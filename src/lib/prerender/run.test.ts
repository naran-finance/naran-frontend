import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ABOUT_TRY, ENGINEERING, ENGINEERING_ID, SOURCE_REPO } from "../../content/about.ts";
import { GUIDES } from "../../content/guides.ts";
import { SERIES_COPY } from "../../content/marketSeries.ts";
import { pageLabel } from "../../content/nav.ts";
import { TOOL_LIST, toolPath } from "../tools/list.ts";
import { LISTS, chooseSource, fixtureBody, fixtureFile, prerender, robotsWithSitemap, sitemapXml } from "./run.ts";

const ROOT = path.resolve(import.meta.dirname, "../../..");
/** 실제 index.html을 틀로 쓴다. 본문 자리나 머리 태그의 모양이 바뀌면 여기서 드러난다. */
const TEMPLATE = readFileSync(path.join(ROOT, "index.html"), "utf8");
const ROBOTS = readFileSync(path.join(ROOT, "public/robots.txt"), "utf8");
const SITE = "https://naran.example";

const FORMULA = {
  id: "duration", name: "수정듀레이션", expression: "D* = D ÷ (1 + y)", when: "금리 변화의 영향을 구할 때 써요.", symbols: [{ symbol: "D", meaning: "맥컬레이 듀레이션" }],
  example: { prompt: "D가 4.2이고 y가 5%예요.", steps: ["4.2 ÷ 1.05"], answerText: "4.0" }, pitfalls: ["y를 소수로 넣어요."], basis: [],
};

/** 작은 서버 응답 한 벌. 주소로 쓸 수 없는 이름과 목록에 늘어놓지 않는 과정이 섞여 있다. */
function sample(): Map<string, unknown> {
  return new Map<string, unknown>([
    [LISTS.tree, {
      roots: [
        {
          slug: "basics", title: "기초", summary: "돈의 기본", children: [
            { slug: "interest", title: "이자", summary: "돈을 빌린 값", children: [] },
            { slug: "Bad Slug", title: "주소로 못 쓰는 이름", children: [{ slug: "under-bad", title: "그 아래 개념", children: [] }] },
          ],
        },
        { slug: "etf", title: "ETF", summary: "거래소에서 거래되는 펀드 지분", children: [] },
      ],
    }],
    [LISTS.courses, {
      courses: [
        { id: "track-basics", title: "기초", summary: "처음 배우는 과정", kind: "TRACK", level: "기초", minutes: 30, conceptCount: 2, order: 1 },
        { id: "intro", title: "입문 과정", summary: "한 바퀴 도는 길", kind: "PATH", order: 1 },
        { id: "roadmap-steady", title: "안정형 순서", summary: "성향에 맞춘 순서", kind: "ROADMAP", order: 1 },
        { id: "../etc", title: "이상한 과정", kind: "TRACK", order: 9 },
      ],
    }],
    [LISTS.terms, {
      terms: [
        { slug: "per", term: "PER", definition: "주가를 주당순이익으로 나눈 값.", categoryId: "valuation" },
        { slug: "risky", term: "<b>굵게</b>", definition: "태그가 든 뜻풀이 <i>기울임</i>", categoryId: "none" },
        { slug: "no detail", term: "주소로 못 쓰는 용어", definition: "빈칸이 든 이름" },
      ],
    }],
    [LISTS.categories, { categories: [{ id: "valuation", order: 1, name: "가치 평가", description: "값을 재는 말" }] }],
    [LISTS.cert, { totalQuestions: 3, subjects: [{ name: "금융상품 및 세제", description: "세제와 상품", totalCount: 3 }], notice: "교육용 문제입니다." }],
    [LISTS.notes, {
      reviewed: false, lawStandardNotice: "2026년 기준입니다.",
      subjects: [{ code: "S3", name: "투자운용 및 전략", chapters: [
        { slug: "bond", name: "채권", asks: ["듀레이션을 물어요.", "볼록성도 물어요."], formulaCount: 1 },
        { slug: "Bad Slug", name: "주소로 못 쓰는 단원" },
      ] }],
    }],
    [LISTS.formulas, { reviewed: false, subjects: [{ code: "S3", chapters: [{ slug: "bond", name: "채권", formulas: [FORMULA] }] }] }],
    ["/cert/asset-manager/notes/bond", {
      slug: "bond", name: "채권", asks: ["듀레이션을 물어요."], reviewed: false, lawStandardNotice: "2026년 기준입니다.",
      points: [{ text: "만기가 길수록 듀레이션이 [[길어요]].", basis: [{ title: "소득세법", locator: "제14조", url: "https://www.law.go.kr/" }], change: { from: "2027-01-01", text: "2027년 1월 1일부터 바뀌어요." } }],
      tables: [{ title: "이표채와 할인채", head: ["구분", "듀레이션"], rows: [["할인채", "[[만기와 같다]]"], ["이표채", "만기보다 짧다"]], basis: [] }],
      traps: [{ text: "<b>금리</b>와 가격은 [[반대]]로 움직여요.", basis: [] }], formulas: [FORMULA], previous: null, next: { slug: "macro", name: "거시경제" },
    }],
    ["/learning/courses/track-basics", {
      id: "track-basics", title: "기초", summary: "처음 배우는 과정", level: "기초", minutes: 30,
      stages: [{ title: "첫 단계", goal: "틀을 잡는다", concepts: [{ slug: "basics", title: "기초", summary: "돈의 기본" }, { slug: "interest", title: "이자" }] }],
    }],
    ["/learning/courses/intro", { id: "intro", title: "입문 과정", summary: "한 바퀴 도는 길", stages: [{ title: "", concepts: [{ slug: "etf", title: "ETF" }] }] }],
    ["/learning/concepts/basics", {
      slug: "basics", title: "기초", summary: "돈의 기본", oneLiner: "돈의 값은 시간에 따라 달라진다.", explanation: ["첫 문단입니다.", "둘째 문단입니다."],
      keyPoints: ["기억할 한 가지"], misconception: "흔한 오해입니다.", checklist: ["확인할 것"],
      children: [{ slug: "interest", title: "이자", summary: "돈을 빌린 값" }], relatedSlugs: ["etf", "not-in-tree"], terms: ["per", "not-a-term"],
      breadcrumb: [{ slug: "basics", title: "기초" }],
      courses: [{ courseId: "roadmap-steady", courseTitle: "안정형 순서" }, { courseId: "track-basics", courseTitle: "기초", stageTitle: "첫 단계", prev: null, next: { slug: "interest", title: "이자" } }],
      example: { title: "100만 원을 1년 맡기면", steps: ["이자율이 3%면 3만 원이 붙는다."], note: "지어낸 숫자입니다." },
      sourceName: "한국은행", sourceUrl: "https://www.bok.or.kr/", asOf: "2026-12-24", notice: "교육용 학습 콘텐츠입니다.",
    }],
    ["/learning/concepts/interest", { slug: "interest", title: "이자", summary: "돈을 빌린 값", breadcrumb: [{ slug: "basics", title: "기초" }, { slug: "interest", title: "이자" }] }],
    ["/learning/concepts/etf", {
      slug: "etf", title: "ETF", summary: "거래소에서 거래되는 펀드 지분",
      figure: { type: "BARS", title: "보수에 따라 달라지는 값", unit: "%", labels: ["1년", "10년"], series: [{ name: "낮은 보수", values: [0.1, 1.5] }], caption: "가정한 값", synthetic: true },
    }],
    ["/glossary/terms/per", {
      slug: "per", term: "PER", fullName: "주가수익비율", english: "Price-to-Earnings Ratio", aliases: ["P/E"], definition: "주가를 주당순이익으로 나눈 값.",
      explanation: "이익에 비해 주가가 비싼지 가늠한다.", formula: "PER = 주가 ÷ EPS", related: ["risky", "not-a-term"], conceptSlug: "etf",
      sourceName: "한국거래소", sourceUrl: "https://www.krx.co.kr/",
    }],
    ["/glossary/terms/risky", {
      slug: "risky", term: "<b>굵게</b>", definition: `따옴표 " 와 <script>alert(1)</script> 와 $& 가 든 뜻풀이`,
      explanation: "</script><!-- 주석 --><img src=x onerror=alert(1)>", sourceName: "수상한 출처", sourceUrl: "javascript:alert(1)",
    }],
  ]);
}

const loader = (responses: Map<string, unknown>) => async (apiPath: string) => responses.get(apiPath) ?? null;
const run = (responses: Map<string, unknown>, site: string | null = SITE, template = TEMPLATE) =>
  prerender({ template, load: loader(responses), site, image: "/images/share.png", robots: ROBOTS });
const count = (text: string, part: string) => text.split(part).length - 1;
const fileOf = (output: Awaited<ReturnType<typeof run>>, file: string) => output.files.find(item => item.path === file)?.content ?? "";
/** 화면에 보이는 본문(#root 안) */
const bodyOf = (page: string) => page.slice(page.indexOf("<!--baked-->"), page.indexOf("<!--/baked-->"));

/** 계산기 모음과 계산기 하나하나 */
const TOOL_ROUTES = ["/tools", ...TOOL_LIST.map(tool => toolPath(tool.id))];
/** 응답 없이 만드는 화면. 서버에 닿지 못한 빌드에서도 나온다. */
const FIXED_ROUTES = [
  ...TOOL_ROUTES,
  "/glossary/cards", "/reader", "/guide", ...GUIDES.map(guide => `/guide/${guide.slug}`),
  "/about", "/protocol", "/academy/cert-lab", "/market", "/market/calendar", ...SERIES_COPY.map(series => `/market/${series.id}`), "/terms", "/privacy",
];
const EXPECTED = [
  "/", "/courses", "/learn", "/glossary", "/academy/cert-lab/notes", "/academy/cert-lab/formulas",
  "/courses/track-basics", "/courses/intro",
  "/learn/basics", "/learn/interest", "/learn/etf",
  "/glossary/per", "/glossary/risky", "/academy/cert-lab/notes/bond",
  ...FIXED_ROUTES,
];

test("응답을 읽을 곳: 폴더가 먼저고, 둘 다 없으면 건너뛴다", () => {
  assert.deepEqual(chooseSource({}), { kind: "none" });
  assert.deepEqual(chooseSource({ PRERENDER_API: "  ", PRERENDER_FIXTURES: "" }), { kind: "none" });
  assert.deepEqual(chooseSource({ PRERENDER_API: "https://naran.example/api/" }), { kind: "api", base: "https://naran.example/api" });
  assert.deepEqual(chooseSource({ PRERENDER_API: "naran.example/api" }), { kind: "none" });
  assert.deepEqual(chooseSource({ PRERENDER_API: "https://naran.example/api", PRERENDER_FIXTURES: "E:/fixtures" }), { kind: "fixtures", dir: "E:/fixtures" });
});

test("fixture 파일 이름과 내용 읽기", () => {
  assert.equal(fixtureFile("/glossary/terms/per"), "guest/GET/glossary/terms/per.json");
  assert.equal(fixtureFile(LISTS.tree), "guest/GET/learning/tree.json");
  assert.deepEqual(fixtureBody(`{"terms":[]}`), { terms: [] });
  assert.deepEqual(fixtureBody(`{"__status":200,"__body":{"terms":[]}}`), { terms: [] });
  assert.equal(fixtureBody(`{"__status":404,"__body":{"code":"NOT_FOUND"}}`), null);
  assert.equal(fixtureBody("JSON이 아닌 글"), null);
});

test("서버에 닿지 못하면 응답 없이 만드는 화면만 만든다", async () => {
  const output = await prerender({ template: TEMPLATE, load: async () => null, site: SITE, image: null, robots: ROBOTS });
  assert.deepEqual(output.routes, ["/", ...FIXED_ROUTES]);
  assert.deepEqual(output.files.map(file => file.path), [
    "index.html", ...FIXED_ROUTES.map(route => `${route.slice(1)}/index.html`), "sitemap.xml", "robots.txt",
  ]);
  assert.deepEqual(output.skipped, []);
  assert.ok(output.stopped);
  assert.equal(count(fileOf(output, "sitemap.xml"), "<loc>"), FIXED_ROUTES.length + 1);
  // 소개, 가이드, 약관, 처리방침은 글이 프런트 코드에 있어 본문까지 들어간다.
  assert.ok(bodyOf(fileOf(output, "about/index.html")).includes("<h1>서비스 소개</h1>"));
  assert.ok(bodyOf(fileOf(output, `guide/${GUIDES[0].slug}/index.html`)).includes(`<h1>${GUIDES[0].title}</h1>`));
  assert.ok(bodyOf(fileOf(output, "terms/index.html")).includes("<h1>이용약관</h1>"));
  assert.ok(bodyOf(fileOf(output, "privacy/index.html")).includes("<h1>개인정보 처리방침</h1>"));
  // 응답으로 만드는 화면은 없다.
  for (const route of ["/courses", "/learn", "/glossary", "/academy/cert-lab/notes", "/academy/cert-lab/formulas"]) assert.ok(!output.routes.includes(route), route);
  // 읽다가 던져도 빌드를 멈추지 않는다.
  const thrown = await prerender({ template: TEMPLATE, load: async () => { throw new Error("연결 실패"); }, site: SITE, image: null, robots: ROBOTS });
  assert.deepEqual(thrown.files, output.files);
  assert.ok(thrown.stopped);
});

test("응답의 모양이 달라 목록이 모두 비면 응답으로 만드는 화면은 만들지 않는다", async () => {
  const output = await run(new Map<string, unknown>([[LISTS.tree, { error: "점검 중" }], [LISTS.courses, []], [LISTS.terms, "글자"]]));
  assert.deepEqual(output.routes, ["/", ...FIXED_ROUTES]);
  assert.ok(output.stopped);
});

test("틀에서 본문 자리를 찾지 못하면 아무 파일도 만들지 않는다", async () => {
  for (const responses of [sample(), new Map<string, unknown>()]) {
    const output = await run(responses, SITE, "<html><body><main></main></body></html>");
    assert.deepEqual(output.files, []);
    assert.deepEqual(output.routes, []);
    assert.ok(output.stopped);
  }
});

test("계산기 화면에는 처음 값으로 계산한 보기와 설명이 글로 들어간다", async () => {
  const offline = await run(new Map<string, unknown>());
  const list = fileOf(offline, "tools/index.html");
  assert.ok(list.includes("<title>금융 계산기 | 나란</title>"));
  assert.ok(list.includes(`<link rel="canonical" href="${SITE}/tools" />`) && list.includes(`"@type":"ItemList"`));
  for (const tool of TOOL_LIST) assert.ok(bodyOf(list).includes(`<a href="${toolPath(tool.id)}">${tool.name}</a>`), tool.id);
  for (const group of ["모으기", "빌리기", "투자", "환전과 물가"]) assert.ok(bodyOf(list).includes(`<h2>${group}</h2>`), group);

  const deposit = fileOf(offline, "tools/deposit-interest/index.html");
  assert.ok(deposit.includes("<title>예금 이자 계산기 | 나란</title>"));
  assert.ok(deposit.includes(`"@type":"WebApplication"`) && deposit.includes(`"@type":"BreadcrumbList"`));
  const body = bodyOf(deposit);
  // 넣는 값, 결과 문장, 계산식, 오해, 기준일과 출처가 화면과 같은 원본에서 나온다.
  assert.ok(body.includes(`<th scope="row">맡기는 돈</th><td>10,000,000원</td>`), "넣는 값");
  assert.ok(body.includes("253,800원"), "세후 이자");
  for (const title of ["처음 값으로 계산한 보기", "계산식", "자주 하는 오해", "계산 방식과 기준", "이어서 쓸 계산기"]) assert.ok(body.includes(`<h2>${title}</h2>`), title);
  assert.ok(body.includes("2026년 12월 25일 기준이에요") && body.includes("소득세법 제14조, 제129조"));
  assert.ok(body.includes("값을 바꿔 다시 계산하려면 자바스크립트를 켜야 해요."));
  // 수익률처럼 가정한 값은 그 까닭을 함께 적는다.
  assert.ok(bodyOf(fileOf(offline, "tools/compound-cost/index.html")).includes(`<p class="pre-sub">가정한 값이에요. `));
  assert.ok(body.includes(`<a href="/tools/savings-interest">적금 이자 계산기</a>`));
  // 서버 목록을 읽지 못했으면 계산기에 적어 둔 이름으로 개념과 용어를 건다.
  assert.ok(body.includes(`<a href="/learn/compounding">복리와 시간</a>`) && body.includes(`<a href="/glossary/compound-interest">복리</a>`));
  // 달마다 표는 앞의 열두 줄만 적는다.
  const loan = bodyOf(fileOf(offline, "tools/loan-repayment/index.html"));
  assert.ok(loan.includes("<h2>달마다 표: 원리금균등</h2>") && loan.includes("처음 12줄만 적었어요. 모두 120줄이에요."));
  // 화면마다 제목 하나, 본문이 든 표시가 하나씩 있다.
  for (const route of TOOL_ROUTES) {
    const page = fileOf(offline, `${route.slice(1)}/index.html`);
    assert.equal(count(page, "<h1>"), 1, route);
    assert.ok(page.includes(`<div class="pre" data-baked="${route}" data-wait="">`), route);
    assert.ok(!page.includes("undefined") && !page.includes("NaN"), route);
  }
});

test("계산기 화면은 서버 목록에 있는 개념과 용어로만 링크를 건다", async () => {
  const responses = sample();
  (responses.get(LISTS.tree) as { roots: unknown[] }).roots.push({ slug: "compounding", title: "복리의 힘", children: [] });
  responses.set("/learning/concepts/compounding", { slug: "compounding", title: "복리의 힘" });
  const output = await run(responses);
  // 개념 화면에는 맞는 계산기로 가는 한 줄이 들어간다. 맞는 계산기가 없는 개념에는 없다.
  assert.ok(bodyOf(fileOf(output, "learn/compounding/index.html")).includes(`<p>계산기: <a href="/tools/compound-cost">보수 차이가 긴 시간 뒤에 만드는 차이를 계산해 보기</a></p>`));
  assert.ok(!bodyOf(fileOf(output, "learn/etf/index.html")).includes(`href="/tools/`));
  const body = bodyOf(fileOf(output, "tools/deposit-interest/index.html"));
  // 목록에 있는 개념은 서버의 이름으로 걸고, 없는 개념과 용어는 걸지 않는다.
  assert.ok(body.includes(`<a href="/learn/compounding">복리의 힘</a>`));
  assert.ok(!body.includes("/learn/cash") && !body.includes("/glossary/compound-interest") && !body.includes("<h2>관련 용어</h2>"));
  // 용어 목록만 읽지 못했으면 용어는 계산기에 적어 둔 이름으로 건다.
  responses.delete(LISTS.terms);
  const noTerms = bodyOf(fileOf(await run(responses), "tools/deposit-interest/index.html"));
  assert.ok(noTerms.includes(`<a href="/glossary/compound-interest">복리</a>`) && !noTerms.includes("/learn/cash"));
});

test("목록 응답에서 정적 HTML을 만들 주소를 정한다", async () => {
  const output = await run(sample());
  assert.equal(output.stopped, null);
  assert.deepEqual(output.routes, EXPECTED);
  assert.deepEqual(output.skipped, []);
  // 주소로 쓸 수 없는 이름, 그 아래 개념, 성향별 순서(ROADMAP)는 만들지 않는다.
  for (const absent of ["under-bad", "Bad", "roadmap-steady", "etc", "no detail", "no%20detail"]) {
    assert.ok(!output.files.some(file => file.path.includes(absent)), absent);
  }
  const htmlFiles = output.files.filter(file => file.path.endsWith("index.html")).map(file => file.path);
  assert.deepEqual(htmlFiles, EXPECTED.map(route => (route === "/" ? "index.html" : `${route.slice(1)}/index.html`)));
});

test("개념, 과정, 용어가 늘면 주소도 그만큼 늘어난다", async () => {
  const before = await run(sample());
  const more = sample();
  (more.get(LISTS.tree) as { roots: unknown[] }).roots.push({ slug: "tax-accounts", title: "세금과 계좌", children: [{ slug: "isa-account", title: "ISA", children: [] }] });
  more.set("/learning/concepts/tax-accounts", { title: "세금과 계좌" });
  more.set("/learning/concepts/isa-account", { title: "ISA" });
  (more.get(LISTS.courses) as { courses: unknown[] }).courses.push({ id: "track-tax-accounts", title: "세금과 계좌", kind: "TRACK", order: 2 });
  more.set("/learning/courses/track-tax-accounts", { title: "세금과 계좌", stages: [{ title: "큰 그림", concepts: [{ slug: "tax-accounts", title: "세금과 계좌" }] }] });
  (more.get(LISTS.terms) as { terms: unknown[] }).terms.push({ slug: "isa", term: "ISA", definition: "세금 혜택이 있는 계좌." });
  more.set("/glossary/terms/isa", { term: "ISA", definition: "세금 혜택이 있는 계좌." });
  const after = await run(more);
  assert.deepEqual(after.skipped, []);
  assert.deepEqual(after.routes.filter(route => !before.routes.includes(route)).sort(), [
    "/courses/track-tax-accounts", "/glossary/isa", "/learn/isa-account", "/learn/tax-accounts",
  ]);
  assert.ok(fileOf(after, "glossary/index.html").includes("용어 3개"));
  assert.ok(fileOf(before, "glossary/index.html").includes("용어 2개"));
});

test("상세 응답이 없거나 모양이 다른 화면만 건너뛴다", async () => {
  const responses = sample();
  responses.delete("/learning/concepts/etf");
  responses.set("/glossary/terms/per", { slug: "per" });
  responses.delete(LISTS.cert);
  const output = await run(responses);
  assert.deepEqual(output.routes, EXPECTED.filter(route => route !== "/learn/etf" && route !== "/glossary/per"));
  assert.deepEqual(output.skipped, [
    { what: "/academy/cert-lab의 과목", why: "시험 안내 응답 없음" },
    { what: "/learn/etf", why: "응답 없음" },
    { what: "/glossary/per", why: "응답 모양이 다름" },
  ]);
  // 건너뛴 화면으로 가는 링크는 목록에 남는다(앱이 그 주소를 그린다). 시험 화면은 제목과 소개만으로 만든다.
  assert.ok(fileOf(output, "academy/cert-lab/index.html").includes("<h1>투자자산운용사 시험 대비 문제</h1>"));
});

test("목록 하나를 못 읽으면 그 아래만 빼고 만든다", async () => {
  const responses = sample();
  responses.delete(LISTS.terms);
  const output = await run(responses);
  assert.equal(output.stopped, null);
  // 단어 카드의 소개는 용어 목록이 없어도 만든다.
  assert.deepEqual(output.routes.filter(route => route.startsWith("/glossary")), ["/glossary/cards"]);
  assert.ok(output.routes.includes("/learn/etf") && output.routes.includes("/courses/intro"));
  assert.deepEqual(output.skipped, [{ what: "/glossary 아래", why: "용어 목록 응답 없음" }]);
});

test("투운사 핵심 정리와 공식집은 가리는 표시 없이 근거와 함께 들어간다", async () => {
  const output = await run(sample());
  const chapter = fileOf(output, "academy/cert-lab/notes/bond/index.html");
  assert.ok(chapter.includes("<title>채권 핵심 정리 | 나란</title>"));
  const body = bodyOf(chapter);
  assert.ok(body.includes("듀레이션이 <strong>길어요</strong>.") && body.includes("<td>만기와 같다</td>") && !body.includes("[["));
  assert.ok(body.includes(`<a href="https://www.law.go.kr/">소득세법 제14조</a>`) && body.includes("2027년 1월 1일부터 바뀌어요."));
  assert.ok(body.includes("&lt;b&gt;금리&lt;/b&gt;") && body.includes("전문가 검수는 아직 받지 않았어요."));
  assert.ok(body.includes(`<a href="/academy/cert-lab/notes/macro">거시경제</a>`));
  const list = bodyOf(fileOf(output, "academy/cert-lab/notes/index.html"));
  assert.ok(list.includes(`<a href="/academy/cert-lab/notes/bond">채권</a>`) && !list.includes("주소로 못 쓰는 단원"));
  const book = bodyOf(fileOf(output, "academy/cert-lab/formulas/index.html"));
  assert.ok(book.includes("<h3>수정듀레이션</h3>") && book.includes("D* = D ÷ (1 + y)") && book.includes("답 4.0"));

  // 정리를 읽지 못해도 나머지 화면은 그대로 만든다.
  const without = sample();
  without.delete(LISTS.notes);
  without.delete(LISTS.formulas);
  const rest = await run(without);
  assert.deepEqual(rest.routes, EXPECTED.filter(route => !/cert-lab\/(notes|formulas)/.test(route)));
  assert.deepEqual(rest.skipped.map(item => item.what), ["/academy/cert-lab/notes 아래", "/academy/cert-lab/formulas"]);
});

test("화면마다 제목, 설명, 대표 주소가 하나씩 들어간다", async () => {
  const output = await run(sample());
  for (const file of output.files.filter(item => item.path.endsWith("index.html"))) {
    const page = file.content;
    assert.equal(count(page, "<title>"), 1, file.path);
    assert.equal(count(page, `<meta name="description"`), 1, file.path);
    assert.equal(count(page, `property="og:title"`), 1, file.path);
    assert.equal(count(page, `<div id="root">`), 1, file.path);
    assert.equal(count(page, "<h1>"), 1, file.path);
    assert.ok(page.includes(`<meta property="og:image" content="${SITE}/images/share.png" />`), file.path);
    if (file.path === "index.html") continue;
    const route = `/${file.path.replace(/\/index\.html$/, "")}`;
    assert.ok(page.includes(`<link rel="canonical" href="${SITE}${route}" />`), file.path);
    assert.ok(page.includes(`<div class="pre" data-baked="${route}"`), file.path);
    assert.equal(count(page, `rel="canonical"`), 1, file.path);
  }
  const term = fileOf(output, "glossary/per/index.html");
  assert.ok(term.includes("<title>PER(주가수익비율) 뜻 | 나란</title>"));
  assert.ok(term.includes(`"@type":"DefinedTerm"`) && term.includes(`"@type":"BreadcrumbList"`));
  assert.ok(term.includes(`<a href="/learn/etf">ETF</a>`));
  // 사전에 없는 용어로는 링크를 걸지 않는다.
  assert.ok(!term.includes("not-a-term"));
  const concept = fileOf(output, "learn/basics/index.html");
  assert.ok(concept.includes(`"@type":"LearningResource"`));
  assert.ok(concept.includes(`<a href="/glossary/per">PER</a>`) && !concept.includes("not-in-tree") && !concept.includes("not-a-term"));
  // 과정에서의 자리는 정적 HTML을 만드는 과정 것만 적는다.
  assert.ok(concept.includes(`<a href="/courses/track-basics">기초</a>`) && !concept.includes("roadmap-steady"));
  assert.ok(concept.includes("2026년 12월 24일에 확인했어요"));
  assert.ok(fileOf(output, "learn/etf/index.html").includes("<td>1.5</td>"));
  assert.ok(fileOf(output, "courses/track-basics/index.html").includes(`"@type":"Course"`));
  assert.ok(fileOf(output, `guide/${GUIDES[0].slug}/index.html`).includes(`"@type":"Article"`));
});

test("본문을 만든 응답의 경로를 적어 둔다", async () => {
  const output = await run(sample());
  const mark = (file: string) => /<div class="pre"[^>]*>/.exec(fileOf(output, file))?.[0];
  // 앱이 같은 응답을 받을 때까지 정적 본문을 그대로 둔다.
  assert.equal(mark("glossary/per/index.html"), `<div class="pre" data-baked="/glossary/per" data-wait="/glossary/terms/per">`);
  assert.equal(mark("learn/etf/index.html"), `<div class="pre" data-baked="/learn/etf" data-wait="/learning/concepts/etf">`);
  assert.equal(mark("courses/intro/index.html"), `<div class="pre" data-baked="/courses/intro" data-wait="/learning/courses/intro">`);
  assert.equal(mark("glossary/index.html"), `<div class="pre" data-baked="/glossary" data-wait="${LISTS.terms}">`);
  assert.equal(mark("learn/index.html"), `<div class="pre" data-baked="/learn" data-wait="${LISTS.tree}">`);
  assert.equal(mark("courses/index.html"), `<div class="pre" data-baked="/courses" data-wait="${LISTS.courses}">`);
  assert.equal(mark("academy/cert-lab/index.html"), `<div class="pre" data-baked="/academy/cert-lab" data-wait="${LISTS.cert}">`);
  // 응답 없이 만든 화면은 앱이 화면 제목을 그릴 때까지만 둔다.
  assert.equal(mark(`guide/${GUIDES[0].slug}/index.html`), `<div class="pre" data-baked="/guide/${GUIDES[0].slug}" data-wait="">`);
  assert.equal(mark("privacy/index.html"), `<div class="pre" data-baked="/privacy" data-wait="">`);
  assert.equal(mark("about/index.html"), `<div class="pre" data-baked="/about" data-wait="">`);
  assert.equal(mark("market/index.html"), `<div class="pre" data-baked="/market" data-wait="">`);
  assert.equal(mark("tools/index.html"), `<div class="pre" data-baked="/tools" data-wait="">`);
  assert.equal(mark("tools/bond-price/index.html"), `<div class="pre" data-baked="/tools/bond-price" data-wait="">`);
  const noCert = sample();
  noCert.delete(LISTS.cert);
  assert.equal(/<div class="pre"[^>]*>/.exec(fileOf(await run(noCert), "academy/cert-lab/index.html"))?.[0], `<div class="pre" data-baked="/academy/cert-lab" data-wait="">`);
  // 여러 주소가 함께 받는 틀은 어느 화면의 본문도 아니라서 앱이 뜨자마자 바꾼다.
  assert.equal(mark("index.html"), `<div class="pre">`);
});

test("함께 쓰는 틀(index.html)에는 대표 주소와 화면 표시가 없다", async () => {
  const shell = fileOf(await run(sample()), "index.html");
  assert.ok(!shell.includes("canonical") && !shell.includes("og:url") && !shell.includes("data-baked"));
  assert.ok(shell.includes(`"@type":"WebSite"`));
  assert.ok(shell.includes(`<div id="root"><!--baked--><div class="pre">`));
  // 틀의 제목과 설명은 index.html에 적힌 그대로다.
  assert.equal(/<title>[^<]*<\/title>/.exec(shell)?.[0], /<title>[^<]*<\/title>/.exec(TEMPLATE)?.[0]);
});

test("홈과 정적 HTML에는 스크립트 없이도 약관과 처리방침으로 가는 링크가 있다", async () => {
  const output = await run(sample());
  for (const file of ["index.html", "glossary/per/index.html", "tools/index.html", "privacy/index.html"]) {
    const page = fileOf(output, file);
    assert.ok(page.includes(`<a href="/terms">이용약관</a>`), file);
    assert.ok(page.includes(`<a href="/privacy">개인정보 처리방침</a>`), file);
  }
  // 서버에 닿지 못한 빌드의 첫 화면에도 있다. 간편 로그인 제공자가 홈페이지에서 처리방침 링크를 찾는다.
  const offline = await run(new Map<string, unknown>());
  for (const file of ["index.html", "about/index.html"]) assert.ok(fileOf(offline, file).includes(`<a href="/privacy">개인정보 처리방침</a>`), file);
});

test("서비스 소개에는 먼저 눌러 볼 화면과 만든 방식이 글로 들어간다", async () => {
  const body = bodyOf(fileOf(await run(new Map<string, unknown>()), "about/index.html"));
  assert.equal(ABOUT_TRY[0].to, "/protocol");
  for (const item of ABOUT_TRY) assert.ok(body.includes(`<a href="${item.to}">${pageLabel(item.to)}</a>`), item.to);
  assert.ok(body.includes(`<section id="${ENGINEERING_ID}">`));
  for (const part of ENGINEERING) assert.ok(body.includes(`<h3>${part.title}</h3>`), part.title);
  // 바깥으로 나가는 링크는 공개 저장소 하나뿐이다. 나머지 저장소는 비공개라 걸지 않는다.
  assert.deepEqual(body.match(/href="https?:[^"]*"/g), [`href="${SOURCE_REPO.url}"`]);
});

test("응답에 든 글은 태그가 되지 못한다", async () => {
  const page = fileOf(await run(sample()), "glossary/risky/index.html");
  const body = bodyOf(page);
  assert.ok(body.includes("<h1>&lt;b&gt;굵게&lt;/b&gt;</h1>"));
  assert.ok(body.includes("&lt;script&gt;alert(1)&lt;/script&gt; 와 $&amp; 가 든 뜻풀이"));
  assert.ok(body.includes("&lt;img src=x onerror=alert(1)&gt;"));
  for (const raw of ["<script", "<img", "<b>", "<!-- 주석", "javascript:"]) assert.ok(!body.includes(raw), raw);
  // 머리의 속성값도 이스케이프된다.
  assert.ok(page.includes(`content="따옴표 &quot; 와 &lt;script&gt;alert(1)&lt;/script&gt; 와 $&amp; 가 든 뜻풀이.`));
  // 구조화 데이터 블록은 자기 닫는 태그 말고는 <를 갖지 않는다.
  const blocks = page.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) ?? [];
  assert.equal(blocks.length, 2);
  for (const block of blocks) {
    const inside = block.slice(`<script type="application/ld+json">`.length, -"</script>".length);
    assert.ok(!inside.includes("<"), inside);
    assert.doesNotThrow(() => JSON.parse(inside));
  }
  assert.ok(blocks[0].includes("\\u003cscript>alert(1)\\u003c/script>"));
  assert.equal(count(page, "</script>"), count(TEMPLATE, "</script>") + blocks.length);
  // 목록 화면에 실린 이름과 뜻풀이도 같다.
  const list = bodyOf(fileOf(await run(sample()), "glossary/index.html"));
  assert.ok(list.includes(`<a href="/glossary/risky">&lt;b&gt;굵게&lt;/b&gt;</a>`) && list.includes("&lt;i&gt;기울임&lt;/i&gt;"));
});

test("시장 시리즈 화면은 읽는 법만 담고 값은 담지 않는다", async () => {
  const output = await run(sample());
  const page = bodyOf(fileOf(output, "market/USD_KRW/index.html"));
  assert.ok(page.includes("<h1>원/달러 환율</h1>"));
  assert.ok(page.includes("읽는 법") && page.includes(`href="/learn/exchange-rates"`));
  assert.ok(page.includes("지금 값과 지나온 값은 화면이 열리면 불러와요."));
  assert.ok(bodyOf(fileOf(output, "market/index.html")).includes(`href="/market/US_CPI_YOY"`));
});

test("경제 일정 화면은 무엇을 발표하는지만 담고 날짜는 담지 않는다", async () => {
  const output = await run(sample());
  const file = fileOf(output, "market/calendar/index.html");
  const page = bodyOf(file);
  assert.ok(file.includes("<title>경제 일정 | 나란</title>"));
  assert.ok(page.includes("<h1>경제 일정</h1>"));
  assert.ok(page.includes("<h2>미국 연준 회의(FOMC)</h2>") && page.includes("<h2>한국은행 통화정책방향 결정회의</h2>"));
  assert.ok(page.includes(`href="/learn/base-rate-policy"`) && page.includes(`href="/glossary/fomc"`));
  assert.ok(page.includes("날짜와 시각은 화면이 열리면 불러와요."));
  // 해마다 바뀌는 날짜와 예상치는 정적 HTML에 넣지 않는다.
  assert.equal(/20\d\d-\d\d-\d\d|20\d\d년 \d+월 \d+일/.test(page), false);
  assert.ok(output.files.find(item => item.path === "sitemap.xml")?.content.includes("/market/calendar</loc>"));
});

test("사이트 주소를 모르면 대표 주소와 sitemap을 만들지 않고 공유 그림은 경로로 둔다", async () => {
  const output = await run(sample(), null);
  assert.deepEqual(output.routes, EXPECTED);
  assert.ok(!output.files.some(file => file.path === "sitemap.xml" || file.path === "robots.txt"));
  for (const file of output.files) {
    assert.ok(!file.content.includes("canonical") && !file.content.includes("og:url"), file.path);
    assert.ok(file.content.includes(`<meta property="og:image" content="/images/share.png" />`), file.path);
    assert.ok(!file.content.includes("BreadcrumbList"), file.path);
  }
});

test("sitemap에는 만든 주소가 모두 들어가고 robots.txt에 그 주소가 한 줄 붙는다", async () => {
  const output = await run(sample());
  const sitemap = fileOf(output, "sitemap.xml");
  assert.equal(count(sitemap, "<loc>"), EXPECTED.length);
  for (const route of EXPECTED) assert.ok(sitemap.includes(`<loc>${SITE}${route}</loc>`), route);
  assert.equal(sitemapXml(SITE, ["/a?b=1&c=2"]).includes("<loc>https://naran.example/a?b=1&amp;c=2</loc>"), true);
  const robots = fileOf(output, "robots.txt");
  assert.ok(robots.endsWith(`\nSitemap: ${SITE}/sitemap.xml\n`));
  assert.ok(robots.includes("Disallow: /admin"));
  const again = robotsWithSitemap(robots, "https://other.example");
  assert.equal(count(again.toLowerCase(), "sitemap:"), 1);
  assert.ok(again.endsWith("\nSitemap: https://other.example/sitemap.xml\n"));
});

test("만든 틀을 다시 틀로 써도 결과가 같다", async () => {
  const first = await run(sample());
  const second = await run(sample(), SITE, fileOf(first, "index.html"));
  assert.deepEqual(second.files, first.files);
});

test("robots.txt는 계정 화면을 막고, 정적 HTML을 만든 주소는 막지 않는다", async () => {
  const blocked = ROBOTS.split(/\r?\n/).map(line => /^Disallow:\s*(\S+)/i.exec(line)?.[1]).filter(rule => rule !== undefined);
  const isBlocked = (route: string) => blocked.some(rule => route.startsWith(rule));
  for (const route of ["/admin", "/admin/cert", "/me", "/settings", "/notifications", "/login", "/forgot-password", "/courses/mine", "/api/learning/tree", "/history"]) {
    assert.ok(isBlocked(route), route);
  }
  const output = await run(sample());
  for (const route of output.routes) assert.ok(!isBlocked(route), route);
});
