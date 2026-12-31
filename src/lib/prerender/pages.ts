import { ABOUT_LEAD, ABOUT_NOT, ABOUT_TRY, ENGINEERING, ENGINEERING_AS_OF, ENGINEERING_ID, SOURCE_REPO, STACK } from "../../content/about.ts";
import { CALENDAR_NOTE, KIND_COPY } from "../../content/econCalendar.ts";
import { GUIDES, type Guide } from "../../content/guides.ts";
import type { LegalDocument } from "../../content/legal.ts";
import { SERIES_COPY, type SeriesCopy } from "../../content/marketSeries.ts";
import { pageLabel } from "../../content/nav.ts";
import {
  HOME_TITLE, SITE_DESCRIPTION, SITE_NAME, chapterMeta, closed, conceptMeta, courseMeta, guideMeta, slugOk, staticMeta, termMeta, toolMeta,
  type PageMeta,
} from "../pageMeta.ts";
import { FORMULAS_PATH, NOTES_PATH, notePath, splitKeys, withoutKeys } from "../certNotes.ts";
import { TOOLS, exampleOf } from "../tools/defs.ts";
import { initialValues, shown, valueText } from "../tools/fields.ts";
import { GROUPS, TOOLS_PATH, TOOL_NOTE, nextTools, toolForConcept, toolPath } from "../tools/list.ts";
import { comma } from "../tools/money.ts";
import { RULES_AS_OF } from "../tools/rules.ts";
import type { Ref, ToolDef } from "../tools/types.ts";
import { EMPTY, html, outerLink, type Markup } from "./html.ts";
import { CONCEPT_FIGURES } from "../../content/conceptFigures.ts";
import { describeFigure } from "../figures/index.ts";

/**
 * 정적 HTML에 넣을 화면 내용을 응답에서 만든다. 화면에 나오는 글은 응답과 src/content의 글뿐이고,
 * 개수는 모두 받은 목록을 세어서 적는다.
 */

/** 사이트 주소를 알 때만 절대 주소를 주는 함수. 모르면 undefined를 준다. */
export type Abs = (path: string) => string | undefined;

export interface Crumb {
  name: string;
  path: string;
}

export interface Page {
  path: string;
  meta: PageMeta;
  kind: "website" | "article";
  /** 홈 다음부터 이 화면까지 */
  crumbs: Crumb[];
  main: Markup;
  /** 이 화면의 구조화 데이터(JSON-LD). 지나온 길은 따로 붙인다. */
  data: (abs: Abs) => unknown[];
  /**
   * 앱이 뜬 뒤 이 본문을 언제까지 둘지(src/lib/bakedCover.ts). 본문을 만든 응답의 API 경로면 앱이 그 응답을 받을 때까지,
   * 빈 글자면 앱이 화면 제목을 그릴 때까지 둔다.
   */
  wait: string;
}

type Json = Record<string, unknown>;

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const record = (value: unknown): Json | null => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : null);
const records = (value: unknown): Json[] => (Array.isArray(value) ? value.map(record).filter(item => item !== null) : []);
const count = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null);
const num = (value: number) => value.toLocaleString("ko-KR", { maximumFractionDigits: 2 });

/** 줄바꿈으로 나뉜 글을 문단으로 */
const paragraphs = (value: unknown): Markup[] => text(value).split(/\n+/).map(line => line.trim()).filter(Boolean).map(line => html`<p>${line}</p>`);
const bullets = (items: string[], ordered = false): Markup =>
  items.length === 0 ? EMPTY : ordered ? html`<ol>${items.map(item => html`<li>${item}</li>`)}</ol>` : html`<ul>${items.map(item => html`<li>${item}</li>`)}</ul>`;
const part = (title: string, body: Markup | Markup[]): Markup =>
  (Array.isArray(body) ? body.length === 0 : body.html === "") ? EMPTY : html`<section><h2>${title}</h2>${body}</section>`;

interface LinkRow {
  to: string;
  name: string;
  note?: string;
  extra?: string;
}

/** 이름과 한 줄 설명이 있는 링크 목록 */
const linkList = (rows: LinkRow[], ordered = false): Markup => {
  if (rows.length === 0) return EMPTY;
  const items = rows.map(row => html`<li><a href="${row.to}">${row.name}</a>${row.note ? html` <span>${row.note}</span>` : ""}${row.extra ? html` <small>${row.extra}</small>` : ""}</li>`);
  return ordered ? html`<ol class="pre-links">${items}</ol>` : html`<ul class="pre-links">${items}</ul>`;
};

const organization = (abs: Abs) => ({ "@type": "Organization", name: SITE_NAME, url: abs("/") });

/* ---------- 목록 응답에서 뽑아 두는 것 ---------- */

export interface TreeNode {
  slug: string;
  title: string;
  summary: string;
  children: TreeNode[];
}

/** GET /learning/tree의 개념 나무. 주소로 쓸 수 없는 이름의 개념은 그 아래와 함께 뺀다. */
export function conceptTree(response: unknown): TreeNode[] {
  const walk = (nodes: unknown): TreeNode[] =>
    records(nodes).flatMap(node => {
      const title = text(node.title);
      return slugOk(node.slug) && title ? [{ slug: node.slug, title, summary: text(node.summary), children: walk(node.children) }] : [];
    });
  return walk(record(response)?.roots);
}

/** 나무를 위에서 아래로 한 줄로 편다. 같은 개념은 한 번만 넣는다. */
export function flatConcepts(tree: TreeNode[]): TreeNode[] {
  const seen = new Set<string>();
  const out: TreeNode[] = [];
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (seen.has(node.slug)) continue;
      seen.add(node.slug);
      out.push(node);
      walk(node.children);
    }
  };
  walk(tree);
  return out;
}

export interface CourseRow {
  id: string;
  title: string;
  summary: string;
  kind: string;
  level: string;
  minutes: number | null;
  conceptCount: number | null;
  order: number;
}

/** 과정 목록에 늘어놓는 종류. 성향에 맞춘 순서(ROADMAP)는 진단한 사람에게 자기 것 하나만 보여 주는 화면이라 만들지 않는다. */
export const LISTED_KINDS: Record<string, string> = { TRACK: "주제별 과정", PATH: "입문 경로" };

/** GET /learning/courses에서 목록에 늘어놓는 과정만. 종류 차례, 그 안에서는 order 차례다. */
export function listedCourses(response: unknown): CourseRow[] {
  const kinds = Object.keys(LISTED_KINDS);
  return records(record(response)?.courses)
    .flatMap(course => {
      const title = text(course.title);
      const kind = text(course.kind);
      if (!slugOk(course.id) || !title || !kinds.includes(kind)) return [];
      return [{
        id: course.id, title, kind, summary: text(course.summary), level: text(course.level),
        minutes: count(course.minutes), conceptCount: count(course.conceptCount), order: count(course.order) ?? 0,
      }];
    })
    .sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || a.order - b.order);
}

export interface TermRow {
  slug: string;
  term: string;
  definition: string;
  categoryId: string;
}

/** GET /glossary/terms의 용어들 */
export function termRows(response: unknown): TermRow[] {
  return records(record(response)?.terms).flatMap(term => {
    const name = text(term.term);
    return slugOk(term.slug) && name ? [{ slug: term.slug, term: name, definition: text(term.definition), categoryId: text(term.categoryId) }] : [];
  });
}

/** 다른 화면으로 링크를 걸 때 이름을 찾는 표 */
export interface Names {
  concepts: Map<string, string>;
  terms: Map<string, string>;
  /** 정적 HTML을 만드는 과정의 id */
  courses: Set<string>;
}

/* ---------- 화면 ---------- */

const HUBS: { path: string; name: string }[] = [
  { path: "/courses", name: "배우기" },
  { path: "/glossary", name: "용어 사전" },
  { path: TOOLS_PATH, name: "계산기" },
  { path: "/academy/cert-lab", name: "투운사 시험" },
  { path: "/protocol", name: "주문 통신 실험" },
  { path: "/guide", name: "ETF 가이드" },
  { path: "/about", name: "서비스 소개" },
];

const fixed = (path: string): PageMeta => staticMeta(path) ?? { title: HOME_TITLE, description: SITE_DESCRIPTION };
const heading = (meta: PageMeta) => meta.title.replace(` | ${SITE_NAME}`, "");

/**
 * 바깥 틀: 머리글의 큰 화면 링크와 아래 안내. 정적 HTML이 따로 없는 주소가 받는 틀에는 baked를 주지 않는다.
 * 약관과 처리방침으로 가는 링크는 스크립트 없이 읽는 쪽(검색 엔진, 간편 로그인 제공자의 홈페이지 확인)도 찾을 수 있게 여기에 둔다.
 */
export function frame(main: Markup, crumbs: Crumb[], baked: string | null, wait = ""): Markup {
  const trail = crumbs.length === 0 ? EMPTY : html`<nav class="pre-crumbs" aria-label="지나온 길"><ol><li><a href="/">홈</a></li>${crumbs.map((crumb, index) =>
    index === crumbs.length - 1 ? html`<li aria-current="page">${crumb.name}</li>` : html`<li><a href="${crumb.path}">${crumb.name}</a></li>`)}</ol></nav>`;
  return html`<div class="pre"${baked ? html` data-baked="${baked}" data-wait="${wait}"` : ""}><header class="pre-top"><div><a class="pre-brand" href="/">${SITE_NAME}</a><nav aria-label="주요 화면">${HUBS.map(hub => html`<a href="${hub.path}">${hub.name}</a>`)}</nav></div></header><main class="pre-main">${trail}${main}</main><footer class="pre-foot"><p>나란은 금융을 배우고 판단을 연습하는 교육 서비스예요. 매매 주문, 종목 추천, 투자 자문을 하지 않아요. 자료마다 출처와 기준일을 함께 적어요. <a href="/terms">이용약관</a> · <a href="/privacy">개인정보 처리방침</a></p><noscript><p>문제 풀이와 진도 저장은 자바스크립트를 켜야 쓸 수 있어요. 글은 이대로 읽을 수 있어요.</p></noscript></footer></div>`;
}

/** 정적 HTML이 없는 주소가 함께 받는 틀의 본문. 홈에서도 이 내용이 먼저 보인다. */
export function shellMain(): Markup {
  const rows = HUBS.map(hub => ({ to: hub.path, name: hub.name, note: fixed(hub.path).description }));
  return html`<h1>${HOME_TITLE}</h1><p class="pre-lead">${SITE_DESCRIPTION}</p>${linkList(rows)}`;
}

export const siteData = (abs: Abs): unknown[] => [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: abs("/"), inLanguage: "ko", description: SITE_DESCRIPTION }];

/** 제목과 한 줄 소개만 있는 화면. 본문이 화면 코드 안에 있어 옮겨 오지 않는 화면에 쓴다. */
export function plainPage(path: string, links: LinkRow[] = []): Page {
  const meta = fixed(path);
  return {
    path, meta, kind: "website", crumbs: [{ name: heading(meta), path }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${linkList(links)}`,
    data: () => [], wait: "",
  };
}

/** 주문 통신 실험. 전문은 주문을 보내야 서버가 만들어 주므로 소개와 만든 방식으로 가는 길만 적는다. */
export function protocolPage(): Page {
  return plainPage("/protocol", [{ to: `/about#${ENGINEERING_ID}`, name: "만든 방식과 확인한 것", note: "세션 엔진을 어떻게 만들고 무엇으로 확인했는지 적었어요." }]);
}

/** 기사 읽기. 붙여 넣은 글을 브라우저에서 다루는 화면이라 소개와 용어 사전으로 가는 길만 적는다. */
export function readerPage(): Page {
  return plainPage("/reader", [{ to: "/glossary", name: heading(fixed("/glossary")), note: fixed("/glossary").description }]);
}

/** 단어 카드. 카드는 앱이 뜬 뒤에 넘길 수 있으므로 소개와 이어 볼 화면만 적는다. */
export function cardsPage(): Page {
  return plainPage("/glossary/cards", ["/glossary", "/reader"].map(path => ({ to: path, name: heading(fixed(path)), note: fixed(path).description })));
}

/** 시장 지표. 값은 날마다 바뀌므로 정적 HTML에는 넣지 않고, 어떤 시리즈가 있는지만 적는다. */
export function marketPage(): Page {
  return plainPage("/market", SERIES_COPY.map(series => ({ to: `/market/${series.id}`, name: series.name, note: series.short })));
}

/** 시리즈 하나. 읽는 법과 이어 볼 곳처럼 바뀌지 않는 글만 넣는다. 지금 값은 앱이 뜬 뒤에 불러온다. */
export function marketSeriesPage(series: SeriesCopy): Page {
  const path = `/market/${series.id}`;
  const links = [...series.concepts, ...series.terms].map(link => ({ to: link.to, name: link.label }));
  return {
    path, meta: fixed(path), kind: "website",
    crumbs: [{ name: heading(fixed("/market")), path: "/market" }, { name: series.name, path }],
    main: html`<h1>${series.name}</h1><p class="pre-lead">${series.short}</p>${part("읽는 법", bullets([...series.read], true))}${part("더 알아보기", linkList(links))}<p class="pre-note">지금 값과 지나온 값은 화면이 열리면 불러와요.</p>`,
    data: () => [], wait: "",
  };
}

/**
 * 경제 일정. 날짜는 서버의 일정 파일에서 오고 해마다 바뀌므로 정적 HTML에는 넣지 않는다.
 * 어떤 발표를 싣는지와 무엇을 발표하고 왜 기다리는지처럼 바뀌지 않는 글만 넣는다.
 */
export function econCalendarPage(): Page {
  const path = "/market/calendar";
  const meta = fixed(path);
  const kinds = KIND_COPY.map(kind => html`<section><h2>${kind.name}</h2><p>${kind.what[0]} ${kind.what[1]}</p><p>${kind.why}</p>${bullets(kind.look, true)}${linkList([...kind.concepts, ...kind.terms].map(link => ({ to: link.to, name: link.label })))}</section>`);
  return {
    path, meta, kind: "website",
    crumbs: [{ name: heading(fixed("/market")), path: "/market" }, { name: heading(meta), path }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${kinds}<p class="pre-note">날짜와 시각은 화면이 열리면 불러와요. ${CALENDAR_NOTE}</p>`,
    data: () => [], wait: "",
  };
}

/**
 * 서비스 소개. 화면과 같은 글(src/content/about.ts)을 쓴다.
 * 자료 상태에 따라 달라지는 "실제 자료와 예시 자료" 같은 구역은 옮겨 오지 않는다. 앱이 뜨면 보인다.
 */
export function aboutPage(): Page {
  const page = plainPage("/about");
  const tries = ABOUT_TRY.map(item => ({ to: item.to, name: pageLabel(item.to), note: item.text }));
  const hubs = HUBS.filter(hub => hub.path !== "/about" && !ABOUT_TRY.some(item => item.to === hub.path)).map(hub => ({ to: hub.path, name: hub.name, note: fixed(hub.path).description }));
  const made = html`<section id="${ENGINEERING_ID}"><h2>만든 방식과 확인한 것</h2><p class="pre-sub">${ENGINEERING_AS_OF} 기준으로 적었어요.</p>${
    ENGINEERING.map(item => html`<h3>${item.title}</h3>${bullets(item.items)}`)}<h3>기술 구성</h3>${bullets(STACK.map(row => `${row.name}: ${row.text}`))
  }<p>화면 코드는 공개 저장소 <a href="${SOURCE_REPO.url}">${SOURCE_REPO.name}</a>에서 볼 수 있어요. 서버와 인프라 코드는 공개하지 않았어요.</p></section>`;
  return {
    ...page,
    main: html`<h1>${heading(page.meta)}</h1><p class="pre-lead">${ABOUT_LEAD}</p>${part("먼저 눌러 볼 것", linkList(tries))}${part("더 둘러보기", linkList(hubs))}${part("하지 않는 일", bullets(ABOUT_NOT))}${made}`,
  };
}

const levelLine = (course: { level: string; minutes: number | null }, concepts: number | null) =>
  [course.level, concepts === null ? "" : `개념 ${num(concepts)}개`, course.minutes === null ? "" : `약 ${num(course.minutes)}분`].filter(Boolean).join(", ");

export function coursesPage(courses: CourseRow[]): Page {
  const meta = fixed("/courses");
  const groups = Object.entries(LISTED_KINDS).map(([kind, label]) =>
    part(label, linkList(courses.filter(course => course.kind === kind).map(course => ({
      to: `/courses/${course.id}`, name: course.title, note: course.summary, extra: levelLine(course, course.conceptCount),
    })))));
  return {
    path: "/courses", meta, kind: "website", crumbs: [{ name: "배우기", path: "/courses" }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${groups}<p><a href="/learn">전체 개념 보기</a></p>`,
    data: () => [], wait: "",
  };
}

/** GET /learning/courses/{id}로 과정 한 화면을 만든다. 모양이 다르면 null이다. */
export function coursePage(id: string, response: unknown): Page | null {
  const course = record(response);
  const meta = courseMeta(course);
  if (!course || !meta || !slugOk(id)) return null;
  const stages = records(course.stages).map(stage => ({
    title: text(stage.title),
    goal: text(stage.goal),
    concepts: records(stage.concepts).filter(concept => slugOk(concept.slug) && text(concept.title)),
  })).filter(stage => stage.concepts.length > 0);
  const total = stages.reduce((sum, stage) => sum + stage.concepts.length, 0);
  const title = text(course.title);
  const summary = text(course.summary);
  const sub = levelLine({ level: text(course.level), minutes: count(course.minutes) }, total);
  const path = `/courses/${id}`;
  return {
    path, meta, kind: "website",
    crumbs: [{ name: "배우기", path: "/courses" }, { name: title, path }],
    main: html`<h1>${title}</h1>${summary ? html`<p class="pre-lead">${summary}</p>` : ""}${sub ? html`<p class="pre-sub">${sub}</p>` : ""}${stages.map(stage =>
      html`<section><h2>${stage.title || "개념"}</h2>${stage.goal ? html`<p>${stage.goal}</p>` : ""}${linkList(stage.concepts.map(concept => ({
        to: `/learn/${text(concept.slug)}`, name: text(concept.title), note: text(concept.summary),
      })), true)}</section>`)}${text(course.notice) ? html`<p class="pre-note">${text(course.notice)}</p>` : ""}`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "Course", name: title, description: summary || meta.description, inLanguage: "ko",
      url: abs(path), provider: organization(abs),
    }],
    wait: "",
  };
}

export function learnPage(tree: TreeNode[]): Page {
  const meta = fixed("/learn");
  const branch = (nodes: TreeNode[]): Markup =>
    nodes.length === 0 ? EMPTY : html`<ul class="pre-links">${nodes.map(node =>
      html`<li><a href="/learn/${node.slug}">${node.title}</a>${node.summary ? html` <span>${node.summary}</span>` : ""}${branch(node.children)}</li>`)}</ul>`;
  return {
    path: "/learn", meta, kind: "website",
    crumbs: [{ name: "배우기", path: "/courses" }, { name: heading(meta), path: "/learn" }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${tree.map(root =>
      html`<section><h2><a href="/learn/${root.slug}">${root.title}</a></h2>${root.summary ? html`<p>${root.summary}</p>` : ""}${branch(root.children)}</section>`)}`,
    data: () => [], wait: "",
  };
}

/** 2026-12-24 → 2026년 12월 24일 */
function dayText(value: unknown): string {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value));
  return found ? `${found[1]}년 ${Number(found[2])}월 ${Number(found[3])}일` : "";
}

function sourceLine(name: unknown, url: unknown, asOf: unknown = null): Markup {
  const label = text(name);
  const link = outerLink(url);
  if (!label && !link) return EMPTY;
  const day = dayText(asOf);
  const source = link ? html`<a href="${link}">${label || link}</a>` : html`${label}`;
  return html`<p class="pre-sub">출처: ${source}${day ? `, ${day}에 확인했어요` : ""}</p>`;
}

/** 개념에 딸린 그림을 글로 옮긴다. 종류마다 응답의 칸이 다르다(omf-backend ConceptExtras). */
function figure(value: unknown): Markup {
  const item = record(value);
  const title = text(item?.title);
  if (!item || !title) return EMPTY;
  const type = text(item.type);
  let body: Markup = EMPTY;
  if (type === "TABLE") {
    body = table(texts(item.columns), Array.isArray(item.rows) ? item.rows.map(texts) : []);
  } else if (type === "STEPS") {
    body = html`<ol>${records(item.items).map(step => html`<li><strong>${text(step.title)}</strong> ${text(step.body)}</li>`)}</ol>`;
  } else if (type === "COMPARE") {
    body = html`${records(item.columns).map(column => html`<h3>${text(column.title)}</h3>${bullets(texts(column.points))}`)}`;
  } else if (type === "BARS" || type === "LINE") {
    const labels = texts(item.labels);
    const series = records(item.series).map(one => ({ name: text(one.name), values: Array.isArray(one.values) ? (one.values as unknown[]) : [] }));
    const unit = text(item.unit);
    body = table(
      [unit ? `단위: ${unit}` : "", ...series.map(one => one.name)],
      labels.map((label, index) => [label, ...series.map(one => { const value = one.values[index]; return typeof value === "number" && Number.isFinite(value) ? num(value) : ""; })]),
    );
  }
  const caption = [text(item.caption), item.synthetic === true ? "예시로 만든 숫자예요." : ""].filter(Boolean).map(closed).join(" ");
  return html`<section><h2>${title}</h2>${body}${caption ? html`<p class="pre-sub">${caption}</p>` : ""}</section>`;
}

/** 개념 그림(프런트의 그림 표)을 글로 옮긴다. 처음 값으로 그린 그림의 결과 문장과 표다. */
function picture(slug: string): Markup {
  const entry = CONCEPT_FIGURES[slug];
  const view = entry ? describeFigure(entry) : null;
  if (!entry || !view) return EMPTY;
  return html`<figure class="pre-fig"><figcaption>그림으로 보기: ${entry.title}</figcaption><p>${entry.point}</p><p>${view.sentence}</p>${
    table(view.table.head, view.table.rows)}${entry.real ? "" : html`<p class="pre-sub">예시로 만든 숫자예요.</p>`}</figure>`;
}

function table(head: string[], rows: string[][]): Markup {
  if (head.length === 0 || rows.length === 0) return EMPTY;
  return html`<div class="table-wrap"><table class="table"><thead><tr>${head.map(cell => html`<th scope="col">${cell}</th>`)}</tr></thead><tbody>${rows.map(row =>
    html`<tr>${row.map((cell, index) => (index === 0 ? html`<th scope="row">${cell}</th>` : html`<td>${cell}</td>`))}</tr>`)}</tbody></table></div>`;
}

/** GET /learning/concepts/{slug}로 개념 한 화면을 만든다. */
export function conceptPage(slug: string, response: unknown, names: Names): Page | null {
  const concept = record(response);
  const meta = conceptMeta(concept);
  if (!concept || !meta || !slugOk(slug)) return null;
  const title = text(concept.title);
  const path = `/learn/${slug}`;
  const lead = text(concept.oneLiner) || text(concept.summary);
  const example = record(concept.example);
  const named = (slugs: unknown, from: Map<string, string>, base: string): LinkRow[] =>
    texts(slugs).filter(one => one !== slug && from.has(one)).map(one => ({ to: `${base}/${one}`, name: from.get(one) ?? one }));
  // 과정에서의 자리. 정적 HTML을 만드는 과정 가운데 응답에서 가장 앞에 오는 것을 쓴다.
  const course = records(concept.courses).find(one => slugOk(one.courseId) && names.courses.has(one.courseId));
  const step = (label: string, value: unknown): Markup => {
    const link = record(value);
    return link && slugOk(link.slug) && text(link.title) ? html`<li>${label}: <a href="/learn/${link.slug}">${text(link.title)}</a></li>` : EMPTY;
  };
  const upper = records(concept.breadcrumb).filter(one => slugOk(one.slug) && one.slug !== slug && text(one.title));
  const explanation = Array.isArray(concept.explanation) ? concept.explanation.flatMap(paragraphs) : paragraphs(concept.explanation);
  // 개념 그림은 화면과 같이 설명 첫 문단 바로 뒤에 둔다. 글로 읽을 수 있게 한 문장과 표로 옮긴다.
  const body = [explanation[0] ?? EMPTY, picture(slug), ...explanation.slice(1)];
  // 이 개념을 숫자로 바꿔 볼 계산기. 화면과 같은 자리(숫자로 보기 다음)에 한 줄로 둔다.
  const tool = toolForConcept(slug);
  return {
    path, meta, kind: "article",
    crumbs: [
      { name: "배우기", path: "/courses" },
      ...upper.map(one => ({ name: text(one.title), path: `/learn/${text(one.slug)}` })),
      { name: title, path },
    ],
    main: html`<h1>${title}</h1>${lead ? html`<p class="pre-lead">${lead}</p>` : ""}${body}${example && text(example.title)
      ? html`<section><h2>숫자로 보기: ${text(example.title)}</h2>${bullets(texts(example.steps), true)}${text(example.note) ? html`<p class="pre-sub">${text(example.note)}</p>` : ""}</section>` : ""}${
      tool ? html`<p>계산기: <a href="${toolPath(tool.id)}">${tool.invite}</a></p>` : ""}${figure(concept.figure)}${part("기억할 점", bullets(texts(concept.keyPoints)))}${part("자주 하는 오해", paragraphs(concept.misconception))}${
      part("실제로 확인할 것", bullets(texts(concept.checklist)))}${part("관련 용어", linkList(named(concept.terms, names.terms, "/glossary")))}${
      part("이 개념 아래의 개념", linkList(records(concept.children).filter(child => slugOk(child.slug) && text(child.title)).map(child => ({
        to: `/learn/${text(child.slug)}`, name: text(child.title), note: text(child.summary),
      }))))}${part("함께 보면 좋은 개념", linkList(named(concept.relatedSlugs, names.concepts, "/learn")))}${course
      ? html`<section><h2>이 개념이 든 과정</h2><ul class="pre-links"><li><a href="/courses/${text(course.courseId)}">${text(course.courseTitle) || "과정 보기"}</a>${
        text(course.stageTitle) ? html` <span>${text(course.stageTitle)} 단계</span>` : ""}</li>${step("앞 개념", course.prev)}${step("다음 개념", course.next)}</ul></section>` : ""}${sourceLine(concept.sourceName, concept.sourceUrl, concept.asOf)}${
      text(concept.notice) ? html`<p class="pre-note">${text(concept.notice)}</p>` : ""}`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "LearningResource", name: title, description: meta.description, inLanguage: "ko",
      learningResourceType: "개념 설명", isAccessibleForFree: true, url: abs(path), provider: organization(abs),
    }],
    wait: "",
  };
}

/** 용어 목록 화면. 분류는 GET /glossary/categories의 차례를 따르고, 분류를 모르는 용어는 끝에 모은다. */
export function glossaryPage(terms: TermRow[], categories: unknown): Page {
  const meta = fixed("/glossary");
  const rows = (items: TermRow[]) => linkList(items.map(term => ({ to: `/glossary/${term.slug}`, name: term.term, note: term.definition })));
  const known = records(record(categories)?.categories)
    .map(category => ({ id: text(category.id), name: text(category.name), description: text(category.description), order: count(category.order) ?? 0 }))
    .filter(category => category.id && category.name)
    .sort((a, b) => a.order - b.order);
  const ids = new Set(known.map(category => category.id));
  const rest = terms.filter(term => !ids.has(term.categoryId));
  return {
    path: "/glossary", meta, kind: "website", crumbs: [{ name: "용어 사전", path: "/glossary" }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p><p class="pre-sub">용어 ${num(terms.length)}개</p>${known.map(category => {
      const items = terms.filter(term => term.categoryId === category.id);
      return items.length === 0 ? EMPTY : html`<section><h2>${category.name}</h2>${category.description ? html`<p>${category.description}</p>` : ""}${rows(items)}</section>`;
    })}${part(known.length > 0 ? "그 밖의 용어" : "용어", rows(rest))}`,
    data: () => [], wait: "",
  };
}

/** GET /glossary/terms/{slug}로 용어 한 화면을 만든다. */
export function termPage(slug: string, response: unknown, names: Names): Page | null {
  const term = record(response);
  const meta = termMeta(term);
  if (!term || !meta || !slugOk(slug)) return null;
  const name = text(term.term);
  const full = text(term.fullName);
  const path = `/glossary/${slug}`;
  const also = [text(term.english), ...texts(term.aliases).filter(alias => alias !== full && alias !== name)].filter(Boolean);
  const related = texts(term.related).filter(one => one !== slug && names.terms.has(one)).map(one => ({ to: `/glossary/${one}`, name: names.terms.get(one) ?? one }));
  const concept = text(term.conceptSlug);
  return {
    path, meta, kind: "article",
    crumbs: [{ name: "용어 사전", path: "/glossary" }, { name, path }],
    main: html`<h1>${name}${full && full !== name ? html` <span>${full}</span>` : ""}</h1>${also.length > 0 ? html`<p class="pre-sub">${also.join(", ")}</p>` : ""}<p class="pre-lead">${
      text(term.definition)}</p>${paragraphs(term.explanation)}${part("계산식", paragraphs(term.formula))}${part("예시", paragraphs(term.example))}${
      part("헷갈리기 쉬운 점", paragraphs(term.caution))}${part("관련 용어", linkList(related))}${slugOk(concept) && names.concepts.has(concept)
      ? html`<section><h2>개념으로 더 배우기</h2><p><a href="/learn/${concept}">${names.concepts.get(concept) ?? concept}</a></p></section>` : ""}${
      sourceLine(term.sourceName, term.sourceUrl)}${text(term.notice) ? html`<p class="pre-note">${text(term.notice)}</p>` : ""}`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "DefinedTerm", name, description: text(term.definition), inLanguage: "ko",
      alternateName: [full, ...also].filter(other => other && other !== name), url: abs(path),
      inDefinedTermSet: { "@type": "DefinedTermSet", name: `${SITE_NAME} ${heading(fixed("/glossary"))}`, url: abs("/glossary") },
    }],
    wait: "",
  };
}

export function guidesPage(): Page {
  const meta = fixed("/guide");
  return {
    path: "/guide", meta, kind: "website", crumbs: [{ name: heading(meta), path: "/guide" }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${linkList(GUIDES.map(guide => ({
      to: `/guide/${guide.slug}`, name: guide.title, note: guide.lead, extra: `${guide.tag}, ${guide.minutes}분 읽기`,
    })))}`,
    data: () => [], wait: "",
  };
}

export function guidePage(guide: Guide): Page {
  const meta = guideMeta(guide);
  const path = `/guide/${guide.slug}`;
  return {
    path, meta, kind: "article",
    crumbs: [{ name: heading(fixed("/guide")), path: "/guide" }, { name: guide.title, path }],
    main: html`<h1>${guide.title}</h1><p class="pre-lead">${guide.lead}</p>${guide.body.map(block =>
      html`<section>${block.h ? html`<h2>${block.h}</h2>` : ""}<p>${block.p}</p></section>`)}`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "Article", headline: guide.title, description: meta.description, inLanguage: "ko",
      mainEntityOfPage: abs(path), author: organization(abs), publisher: organization(abs),
    }],
    wait: "",
  };
}

/** 이용약관과 개인정보 처리방침. 화면과 같은 원본(src/content/legal.ts)을 쓴다. 초안 안내는 초안일 때만 받는다. */
export function legalPage(doc: LegalDocument, notice: string | null): Page {
  const meta = fixed(doc.path);
  return {
    path: doc.path, meta, kind: "website", crumbs: [{ name: doc.title, path: doc.path }],
    main: html`<h1>${doc.title}</h1>${notice ? html`<p class="pre-note">${notice}</p>` : ""}<p class="pre-lead">${doc.summary}</p>${doc.sections.map(section =>
      html`<section><h2>${section.title}</h2>${section.blocks.map(block => {
        if (block.kind === "list") return bullets(block.items, block.ordered);
        if (block.kind === "table") return html`<p><strong>${block.caption}</strong></p>${table(block.head, block.rows)}`;
        return block.kind === "note" ? html`<p class="pre-sub">${block.text}</p>` : html`<p>${block.text}</p>`;
      })}</section>`)}`,
    data: () => [], wait: "",
  };
}

/** GET /cert/asset-manager/overview로 투운사 시험 화면에 과목과 안내를 더한다. 모양이 다르면 null이다. */
export function certPage(overview: unknown): Page | null {
  const body = record(overview);
  if (!body) return null;
  const page = plainPage("/academy/cert-lab", [
    { to: NOTES_PATH, name: "핵심 정리", note: fixed(NOTES_PATH).description },
    { to: FORMULAS_PATH, name: "공식집", note: fixed(FORMULAS_PATH).description },
  ]);
  const subjects = records(body.subjects).filter(subject => text(subject.name));
  const total = count(body.totalQuestions);
  return {
    ...page,
    main: html`${page.main}${total === null ? "" : html`<p class="pre-sub">문제 ${num(total)}개${text(body.referenceYear) ? `, ${text(body.referenceYear)}` : ""}</p>`}${
      part("과목", subjects.length === 0 ? EMPTY : html`<ul class="pre-links">${subjects.map(subject => {
        const size = count(subject.totalCount);
        const extra = [text(subject.examWeightInfo), size === null ? "" : `문제 ${num(size)}개`].filter(Boolean).join(", ");
        return html`<li><strong>${text(subject.name)}</strong>${text(subject.description) ? html` <span>${text(subject.description)}</span>` : ""}${extra ? html` <small>${extra}</small>` : ""}</li>`;
      })}</ul>`)}${[text(body.lawStandardNotice), text(body.notice)].filter(Boolean).map(line => html`<p class="pre-note">${line}</p>`)}`,
  };
}

/* ---------- 투운사 핵심 정리와 공식집 ---------- */

const CERT: Crumb = { name: "투운사 시험", path: "/academy/cert-lab" };
const NOTES: Crumb = { name: "핵심 정리", path: NOTES_PATH };

/** 근거의 이름과 조문. 조문 글은 앱 화면에서 본다. */
function basisLine(value: unknown): Markup {
  const items = records(value).flatMap(item => (text(item.title) ? [{ name: [text(item.title), text(item.locator)].filter(Boolean).join(" "), url: outerLink(item.url) }] : []));
  if (items.length === 0) return EMPTY;
  return html`<p class="pre-sub">근거: ${items.map((item, index) => html`${index > 0 ? ", " : ""}${item.url ? html`<a href="${item.url}">${item.name}</a>` : item.name}`)}</p>`;
}

/** 외울 말의 [[ ]] 표시를 진한 글자로 */
const keyed = (value: unknown): Markup => html`${splitKeys(text(value)).map(part => (part.key ? html`<strong>${part.text}</strong>` : html`${part.text}`))}`;
const changeLine = (value: unknown): Markup => (text(record(value)?.text) ? html`<p>${text(record(value)?.text)}</p>` : EMPTY);
const noteFoot = (body: Json): Markup =>
  html`<p class="pre-note">직접 정리한 내용이에요. ${body.reviewed === true ? "전문가 검수를 마쳤어요." : "전문가 검수는 아직 받지 않았어요."} ${text(body.lawStandardNotice)}</p>`;

interface ChapterRow { slug: string; name: string; asks: string; formulas: number | null; subject: string }

/** GET /cert/asset-manager/notes의 단원들. 시험 순서다. */
export function chapterRows(response: unknown): ChapterRow[] {
  return records(record(response)?.subjects).flatMap(subject => records(subject.chapters).flatMap(chapter => {
    const name = text(chapter.name);
    return slugOk(chapter.slug) && name
      ? [{ slug: chapter.slug, name, asks: texts(chapter.asks).join(" "), formulas: count(chapter.formulaCount), subject: text(subject.name) }] : [];
  }));
}

export function notesPage(response: unknown): Page | null {
  const body = record(response);
  const rows = chapterRows(response);
  if (!body || rows.length === 0) return null;
  const meta = fixed(NOTES_PATH);
  return {
    path: NOTES_PATH, meta, kind: "website", crumbs: [CERT, NOTES],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${[...new Set(rows.map(row => row.subject))].map(subject =>
      part(subject, linkList(rows.filter(row => row.subject === subject).map(row => ({ to: notePath(row.slug), name: row.name, note: row.asks })), true)))}<p><a href="${FORMULAS_PATH}">공식집 보기</a></p>${noteFoot(body)}`,
    data: () => [], wait: "",
  };
}

const formulaBody = (formula: Json): Markup => {
  const example = record(formula.example);
  return html`<p><strong>${text(formula.expression)}</strong></p><p>${text(formula.when)}</p><ul>${records(formula.symbols).map(item =>
    html`<li>${text(item.symbol)}: ${text(item.meaning)}</li>`)}</ul>${example ? html`<p>${text(example.prompt)}</p>${bullets(texts(example.steps), true)}<p>답 ${text(example.answerText)}</p>` : ""}${
    bullets(texts(formula.pitfalls))}${basisLine(formula.basis)}`;
};

/** GET /cert/asset-manager/notes/{slug}로 단원 한 화면을 만든다. */
export function chapterPage(slug: string, response: unknown): Page | null {
  const chapter = record(response);
  const meta = chapterMeta(chapter);
  if (!chapter || !meta || !slugOk(slug)) return null;
  const name = text(chapter.name);
  const path = notePath(slug);
  const points = (value: unknown): Markup => {
    const items = records(value).filter(item => text(item.text));
    return items.length === 0 ? EMPTY : html`<ol>${items.map(item => html`<li>${keyed(item.text)}${changeLine(item.change)}${basisLine(item.basis)}</li>`)}</ol>`;
  };
  const near = [record(chapter.previous), record(chapter.next)].flatMap(item => (item && slugOk(item.slug) && text(item.name) ? [{ to: notePath(item.slug), name: text(item.name) }] : []));
  return {
    path, meta, kind: "article", crumbs: [CERT, NOTES, { name, path }],
    main: html`<h1>${name}</h1><p class="pre-lead">${texts(chapter.asks).join(" ")}</p>${changeLine(chapter.change)}${part("꼭 외울 것", points(chapter.points))}${records(chapter.tables).map(item =>
      html`<section><h2>${text(item.title)}</h2>${table(texts(item.head), (Array.isArray(item.rows) ? item.rows : []).map(row => texts(row).map(withoutKeys)))}${basisLine(item.basis)}</section>`)}${
      part("자주 나오는 함정", points(chapter.traps))}${records(chapter.formulas).map(formula => html`<section><h2>공식: ${text(formula.name)}</h2>${formulaBody(formula)}</section>`)}${
      part("앞뒤 단원", linkList(near))}${noteFoot(chapter)}`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "LearningResource", name: `${name} 핵심 정리`, description: meta.description, inLanguage: "ko",
      learningResourceType: "시험 정리", isAccessibleForFree: true, url: abs(path), provider: organization(abs),
    }],
    wait: "",
  };
}

/** GET /cert/asset-manager/formulas로 공식집을 만든다. */
export function formulasPage(response: unknown): Page | null {
  const body = record(response);
  const chapters = records(body?.subjects).flatMap(subject => records(subject.chapters)).filter(chapter => records(chapter.formulas).length > 0);
  if (!body || chapters.length === 0) return null;
  const meta = fixed(FORMULAS_PATH);
  return {
    path: FORMULAS_PATH, meta, kind: "article", crumbs: [CERT, { name: "공식집", path: FORMULAS_PATH }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p>${chapters.map(chapter =>
      html`<section><h2>${text(chapter.name)}</h2>${records(chapter.formulas).map(formula => html`<h3>${text(formula.name)}</h3>${formulaBody(formula)}`)}</section>`)}${noteFoot(body)}`,
    data: () => [], wait: "",
  };
}

/* ---------- 계산기: 응답 없이 만든다 ---------- */

/** 계산기 모음. 묶음과 차례는 화면과 같다. */
export function toolsPage(): Page {
  const meta = fixed(TOOLS_PATH);
  return {
    path: TOOLS_PATH, meta, kind: "website", crumbs: [{ name: heading(meta), path: TOOLS_PATH }],
    main: html`<h1>${heading(meta)}</h1><p class="pre-lead">${meta.description}</p><p class="pre-sub">계산기 ${num(TOOLS.length)}개</p>${GROUPS.map(group =>
      html`<section><h2>${group.name}</h2><p>${group.lead}</p>${linkList(TOOLS.filter(tool => tool.group === group.id).map(tool => ({
        to: toolPath(tool.id), name: tool.name, note: tool.short,
      })))}</section>`)}`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "ItemList", name: heading(meta), numberOfItems: TOOLS.length,
      itemListElement: TOOLS.map((tool, index) => ({ "@type": "ListItem", position: index + 1, name: tool.name, url: abs(toolPath(tool.id)) })),
    }],
    wait: "",
  };
}

/** 표에 넣는 달마다 줄 수. 나머지는 앱 화면에서 본다. */
const TABLE_ROWS = 12;

/** 서버 목록에서 읽은 개념과 용어의 이름. 읽지 못한 쪽은 null이다. */
export interface KnownNames {
  concepts: Map<string, string> | null;
  terms: Map<string, string> | null;
}

const UNKNOWN: KnownNames = { concepts: null, terms: null };

/**
 * 계산기 하나. 숫자를 넣는 칸은 앱이 그리므로, 여기에는 처음 값으로 계산한 보기와 설명을 글과 표로 적는다.
 * 서버 목록을 읽었으면 거기 있는 개념과 용어만 그 이름으로 걸고, 읽지 못했으면 계산기에 적어 둔 이름으로 건다.
 */
export function toolPage(tool: ToolDef, known: KnownNames = UNKNOWN): Page {
  const meta = toolMeta(tool);
  const path = toolPath(tool.id);
  const values = initialValues(tool.fields);
  const result = exampleOf(tool);
  const { figure: chart, tables = [], cautions = [] } = result;
  const inputs = tool.fields.filter(field => shown(field, values)).map(field => [field.label, valueText(field, values[field.id])]);
  const assumed = tool.fields.flatMap(field => (field.kind === "number" && field.assumed && shown(field, values) ? [`${field.label}: ${field.assumed}`] : []));
  const refs = (list: Ref[], from: Map<string, string> | null, base: string): LinkRow[] =>
    list.filter(ref => !from || from.has(ref.slug)).map(ref => ({ to: `${base}/${ref.slug}`, name: from?.get(ref.slug) ?? ref.title }));
  const monthly = tables[0];
  return {
    path, meta, kind: "website",
    crumbs: [{ name: heading(fixed(TOOLS_PATH)), path: TOOLS_PATH }, { name: tool.name, path }],
    main: html`<h1>${tool.name}</h1><p class="pre-lead">${tool.lead}</p><section><h2>처음 값으로 계산한 보기</h2>${table(["넣는 값", "보기"], inputs)}<p>${
      result.sentence}</p>${table(["결과", "값"], result.stats.map(stat => [stat.label, stat.note ? `${stat.value} (${stat.note})` : stat.value]))}${
      cautions.map(line => html`<p>${line}</p>`)}${assumed.length > 0 ? html`<p class="pre-sub">가정한 값이에요. ${assumed.map(closed).join(" ")}</p>` : ""}<noscript><p class="pre-sub">값을 바꿔 다시 계산하려면 자바스크립트를 켜야 해요.</p></noscript></section><section><h2>${
      chart.title}</h2>${table(
      [`단위: ${chart.unit}`, ...chart.series.map(one => one.name)],
      chart.labels.map((label, index) => [label, ...chart.series.map(one => { const value = one.values[index]; return Number.isFinite(value) ? comma(value, chart.money ? 0 : 2) : ""; })]),
    )}<p class="pre-sub">${chart.caption}</p></section>${part("계산식", bullets(result.steps, true))}${monthly
      ? html`<section><h2>달마다 표: ${monthly.title}</h2>${table(monthly.columns, monthly.rows.slice(0, TABLE_ROWS))}${
        monthly.rows.length > TABLE_ROWS ? html`<p class="pre-sub">처음 ${num(TABLE_ROWS)}줄만 적었어요. 모두 ${num(monthly.rows.length)}줄이에요.</p>` : ""}</section>` : ""}${
      part("자주 하는 오해", tool.myths.map(item => html`<h3>${item.myth}</h3><p>${item.fact}</p>`))}${part("계산 방식과 기준", html`${bullets(tool.method)}<p class="pre-sub">${
        dayText(RULES_AS_OF)} 기준이에요. 세율과 제도가 바뀌면 결과도 달라져요.</p>${tool.sources.length > 0 ? html`<ul class="pre-links">${tool.sources.map(source => {
        const link = outerLink(source.url);
        return html`<li>${link ? html`<a href="${link}">${source.name}</a>` : source.name}</li>`;
      })}</ul>` : ""}`)}${part("관련 개념", linkList(refs(tool.concepts, known.concepts, "/learn")))}${
      part("관련 용어", linkList(refs(tool.terms, known.terms, "/glossary")))}${
      part("이어서 쓸 계산기", linkList(nextTools(tool).map(next => ({ to: toolPath(next.id), name: next.name, note: next.short }))))}<p class="pre-note">${TOOL_NOTE}</p>`,
    data: abs => [{
      "@context": "https://schema.org", "@type": "WebApplication", name: tool.name, description: meta.description, inLanguage: "ko",
      applicationCategory: "FinanceApplication", operatingSystem: "Any", isAccessibleForFree: true, url: abs(path), provider: organization(abs),
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
    }],
    wait: "",
  };
}

/** 응답 없이 만드는 계산기 화면 전부. 서버에 닿지 못한 빌드에서도 만든다. */
export function toolPages(known: KnownNames = UNKNOWN): Page[] {
  return [toolsPage(), ...TOOLS.map(tool => toolPage(tool, known))];
}

/** 지나온 길의 구조화 데이터. 절대 주소가 있어야 뜻이 있으므로 사이트 주소를 모르면 만들지 않는다. */
export function crumbData(page: Page, abs: Abs): unknown[] {
  if (abs("/") === undefined || page.crumbs.length === 0) return [];
  return [{
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [{ name: "홈", path: "/" }, ...page.crumbs].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: abs(crumb.path) })),
  }];
}
