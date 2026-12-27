import { SHARE_IMAGE, SITE_NAME } from "../pageMeta.ts";

/**
 * 정적 HTML을 글자로 조립하는 도구. 응답에 든 글이 태그로 읽히지 않게 이스케이프를 기본으로 한다.
 * html``에 끼워 넣는 값은 모두 이스케이프되고, html``이 만든 조각만 그대로 들어간다.
 */

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ESCAPES[char]);
}

/** 조각에만 붙는 표시. JSON에서 온 값은 이 열쇠를 가질 수 없어서 응답이 조각인 척할 수 없다. */
const MARK = Symbol("markup");

/** 이미 이스케이프를 마친 HTML 조각 */
export interface Markup {
  readonly [MARK]: true;
  readonly html: string;
}

const made = (html: string): Markup => ({ [MARK]: true, html });
const isMarkup = (value: unknown): value is Markup => typeof value === "object" && value !== null && MARK in value;

function render(value: unknown): string {
  if (Array.isArray(value)) return value.map(render).join("");
  if (isMarkup(value)) return value.html;
  if (typeof value === "string") return escapeHtml(value);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  // null, undefined, false와 모양을 모르는 값은 넣지 않는다.
  return "";
}

/** HTML 조각을 만든다. ${} 자리의 글자는 이스케이프되고, 조각과 조각의 배열은 그대로 이어 붙는다. */
export function html(strings: TemplateStringsArray, ...values: unknown[]): Markup {
  let out = strings[0];
  values.forEach((value, index) => {
    out += render(value) + strings[index + 1];
  });
  return made(out);
}

export const EMPTY = made("");

/**
 * 구조화 데이터 블록. HTML 이스케이프와 규칙이 다르다: script 안에서는 &lt;가 풀리지 않으므로
 * 글에 든 "<"를 JSON의 \u003c로 바꿔 "</script>"나 "<!--"가 블록을 끊지 못하게 한다.
 */
export function jsonLd(data: unknown): Markup {
  return made(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`);
}

/** 링크로 걸어도 되는 바깥 주소(http, https)만 돌려준다. */
export function outerLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export interface Head {
  title: string;
  description: string;
  kind: "website" | "article";
  /** 대표 주소(절대 주소). 사이트 주소를 모르면 null */
  canonical: string | null;
  /** 공유 그림의 주소(크기와 설명은 SHARE_IMAGE). 사이트 주소를 모르면 /로 시작하는 경로 */
  image: string | null;
  /** 구조화 데이터(JSON-LD) */
  data: unknown[];
}

const TAG = (names: string) => new RegExp(`<meta\\b[^>]*\\b(?:name|property)="(?:${names})"[^>]*>\\s*`, "gi");
const DATA_BLOCK = /<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi;
/** 화면마다 새로 쓰는 머리 태그 */
const PER_PAGE = [/<title>[\s\S]*?<\/title>\s*/gi, TAG("description|og:[^\"]*|twitter:[^\"]*"), /<link\b[^>]*\brel="canonical"[^>]*>\s*/gi, DATA_BLOCK];
/** 정적 HTML이 따로 없는 화면의 틀에서 새로 쓰는 머리 태그 */
const ADDED = [TAG("og:image[^\"]*|twitter:[^\"]*"), DATA_BLOCK];
const ROOT = /<div id="root">(?:<!--baked-->[\s\S]*?<!--\/baked-->)?<\/div>/;

function lines(tags: (Markup | null)[]): string {
  return tags.filter(tag => tag !== null).map(tag => `    ${tag.html}\n`).join("");
}

const share = (head: Pick<Head, "image" | "title" | "description">, withText: boolean) => [
  head.image ? html`<meta property="og:image" content="${head.image}" />` : null,
  head.image ? html`<meta property="og:image:width" content="${SHARE_IMAGE.width}" />` : null,
  head.image ? html`<meta property="og:image:height" content="${SHARE_IMAGE.height}" />` : null,
  head.image ? html`<meta property="og:image:alt" content="${SHARE_IMAGE.alt}" />` : null,
  html`<meta name="twitter:card" content="${head.image ? "summary_large_image" : "summary"}" />`,
  withText ? html`<meta name="twitter:title" content="${head.title}" />` : null,
  withText ? html`<meta name="twitter:description" content="${head.description}" />` : null,
];

function swap(template: string, drop: RegExp[], tags: string, body: Markup): string | null {
  if (!ROOT.test(template) || !template.includes("</head>")) return null;
  let out = template;
  for (const pattern of drop) out = out.replace(pattern, "");
  // 바꿔 넣는 글에 "$&" 같은 글자가 있어도 그대로 들어가게 함수로 준다.
  out = out.replace(/[ \t]*<\/head>/, () => `${tags}  </head>`);
  return out.replace(ROOT, () => `<div id="root"><!--baked-->${body.html}<!--/baked--></div>`);
}

/**
 * 빌드된 index.html(틀)에 한 화면의 머리 태그와 본문을 넣는다. 이미 넣은 틀에 다시 돌려도 결과가 같다.
 * 틀에서 본문 자리(#root)를 찾지 못하면 null이다.
 */
export function compose(template: string, head: Head, body: Markup): string | null {
  const tags = lines([
    html`<title>${head.title}</title>`,
    html`<meta name="description" content="${head.description}" />`,
    head.canonical ? html`<link rel="canonical" href="${head.canonical}" />` : null,
    html`<meta property="og:type" content="${head.kind}" />`,
    html`<meta property="og:site_name" content="${SITE_NAME}" />`,
    html`<meta property="og:locale" content="ko_KR" />`,
    html`<meta property="og:title" content="${head.title}" />`,
    html`<meta property="og:description" content="${head.description}" />`,
    head.canonical ? html`<meta property="og:url" content="${head.canonical}" />` : null,
    ...share(head, true),
    ...head.data.map(jsonLd),
  ]);
  return swap(template, PER_PAGE, tags, body);
}

/**
 * 정적 HTML이 따로 없는 모든 주소가 함께 받는 틀(dist/index.html). 제목과 설명은 틀의 것을 그대로 두고
 * 공유 그림과 구조화 데이터만 더한다. 어느 주소에서 열릴지 모르므로 대표 주소는 달지 않는다.
 */
export function composeShell(template: string, extra: Pick<Head, "image" | "data">, body: Markup): string | null {
  const tags = lines([...share({ ...extra, title: "", description: "" }, false), ...extra.data.map(jsonLd)]);
  return swap(template, ADDED, tags, body);
}
