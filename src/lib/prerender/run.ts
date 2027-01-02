import { GUIDES } from "../../content/guides.ts";
import { LEGAL_DRAFT_NOTICE, LEGAL_IS_DRAFT, PRIVACY_POLICY, TERMS_OF_SERVICE } from "../../content/legal.ts";
import { SERIES_COPY } from "../../content/marketSeries.ts";
import { compose, composeShell } from "./html.ts";
import {
  aboutPage, certPage, chapterPage, chapterRows, conceptPage, conceptTree, coursePage, coursesPage, crumbData,
  econCalendarPage, flatConcepts, formulasPage, frame, glossaryPage, guidePage, guidesPage, learnPage, legalPage,
  cardsPage, listedCourses, marketPage, marketSeriesPage, notesPage, plainPage, protocolPage, readerPage, shellMain, siteData, termPage, termRows,
  toolPages,
  type Abs, type KnownNames, type Names, type Page,
} from "./pages.ts";

/**
 * 빌드된 dist에 넣을 정적 HTML과 sitemap을 만든다. 파일을 읽고 쓰는 일은 scripts/prerender.mjs가 하고,
 * 여기서는 응답을 읽는 함수(load)를 받아 "어떤 파일에 무엇을 쓸지"만 정한다.
 * 계산기, 가이드, 소개, 약관처럼 응답 없이 만들 수 있는 화면(fixedPages)은 서버에 닿지 못한 빌드에서도 만든다.
 */

/** 응답을 어디서 읽을지 */
export type Source = { kind: "fixtures"; dir: string } | { kind: "api"; base: string } | { kind: "none" };

type Env = Record<string, string | undefined>;

/**
 * PRERENDER_FIXTURES(응답 JSON이 든 폴더)가 있으면 그것을, 없으면 PRERENDER_API(공개 API 주소)를 쓴다.
 * 둘 다 있으면 네트워크를 타지 않는 폴더 쪽을 쓴다. 둘 다 없으면 이 단계를 건너뛴다.
 */
export function chooseSource(env: Env): Source {
  const dir = env.PRERENDER_FIXTURES?.trim();
  if (dir) return { kind: "fixtures", dir };
  const base = env.PRERENDER_API?.trim().replace(/\/+$/, "");
  if (base && /^https?:\/\//i.test(base)) return { kind: "api", base };
  return { kind: "none" };
}

/** 응답 하나가 든 fixture 파일 이름. 캡처 도구가 쓰는 폴더와 같은 모양이다(guest/GET/<경로>.json). */
export function fixtureFile(apiPath: string): string {
  return `guest/GET/${apiPath.split("/").filter(Boolean).map(encodeURIComponent).join("/")}.json`;
}

/** fixture 파일의 내용. {"__status", "__body"}로 싼 것도 읽고, 실패한 응답이면 null이다. */
export function fixtureBody(text: string): unknown {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed === "object" && parsed !== null && "__status" in parsed) {
    const wrapped = parsed as { __status: unknown; __body?: unknown };
    return typeof wrapped.__status === "number" && wrapped.__status < 400 ? wrapped.__body ?? null : null;
  }
  return parsed;
}

export const LISTS = {
  tree: "/learning/tree",
  courses: "/learning/courses",
  terms: "/glossary/terms",
  categories: "/glossary/categories",
  cert: "/cert/asset-manager/overview",
  notes: "/cert/asset-manager/notes",
  formulas: "/cert/asset-manager/formulas",
} as const;

export interface PrerenderInput {
  /** 빌드된 dist/index.html */
  template: string;
  /** API 경로의 응답을 읽는다. 읽지 못하면 null을 준다(던지지 않는다). 읽을 곳이 없으면 언제나 null을 주는 함수를 넘긴다. */
  load: (apiPath: string) => Promise<unknown>;
  /** 사이트 주소(https://이름). 모르면 null이고 대표 주소와 sitemap을 만들지 않는다. */
  site: string | null;
  /** 공유 그림의 경로(/로 시작). dist에 그 파일이 있을 때만 준다. */
  image: string | null;
  /** 지금의 robots.txt. sitemap 주소를 덧붙여 돌려준다. */
  robots: string | null;
  /** 한 번에 보내는 요청 수 */
  parallel?: number;
}

export interface Skipped {
  what: string;
  why: string;
}

export interface PrerenderOutput {
  /** dist 아래 경로와 내용 */
  files: { path: string; content: string }[];
  /** 정적 HTML을 만든 주소 */
  routes: string[];
  skipped: Skipped[];
  /**
   * 응답으로 만드는 화면(개념, 과정, 용어와 그 목록, 투운사 정리)을 만들지 못한 까닭.
   * 이때 files에는 함께 쓰는 틀과 응답 없이 만드는 화면(fixedPages)만 든다. 틀을 읽지 못했으면 그것도 없다.
   */
  stopped: string | null;
}

/** 차례를 지키며 여러 개를 나눠 읽는다. */
async function readAll(paths: string[], parallel: number, load: PrerenderInput["load"]): Promise<unknown[]> {
  const out: unknown[] = new Array(paths.length).fill(null);
  let next = 0;
  const worker = async () => {
    for (let index = next++; index < paths.length; index = next++) {
      try {
        out[index] = (await load(paths[index])) ?? null;
      } catch {
        out[index] = null;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(parallel, paths.length)) }, worker));
  return out;
}

export function sitemapXml(site: string, routes: string[]): string {
  const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  const urls = routes.map(route => `  <url><loc>${escape(site + route)}</loc></url>\n`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`;
}

/** robots.txt에 sitemap 주소를 한 줄만 남긴다. 앞서 적힌 Sitemap 줄은 바꿔 쓴다. */
export function robotsWithSitemap(robots: string, site: string): string {
  const kept = robots.split(/\r?\n/).filter(line => !/^\s*sitemap\s*:/i.test(line)).join("\n").trimEnd();
  return `${kept}\n\nSitemap: ${site}/sitemap.xml\n`;
}

const fileOf = (route: string) => (route === "/" ? "index.html" : `${route.slice(1)}/index.html`);

/**
 * 응답 없이 만드는 화면. 글이 프런트 코드(src/content와 계산기 정의)에 있어 서버에 닿지 못한 빌드에서도 만든다.
 * 투운사 시험 화면은 안내 응답을 읽었으면 그것으로 만든 화면(cert)을 그 자리에 둔다.
 */
function fixedPages(known?: KnownNames, cert: Page = plainPage("/academy/cert-lab")): Page[] {
  const draftNotice = LEGAL_IS_DRAFT ? LEGAL_DRAFT_NOTICE : null;
  return [
    ...toolPages(known),
    cardsPage(), readerPage(), guidesPage(), ...GUIDES.map(guidePage), aboutPage(), protocolPage(), cert,
    marketPage(), econCalendarPage(), ...SERIES_COPY.map(marketSeriesPage),
    legalPage(TERMS_OF_SERVICE, draftNotice), legalPage(PRIVACY_POLICY, draftNotice),
  ];
}

export async function prerender(input: PrerenderInput): Promise<PrerenderOutput> {
  const { template, load, site, robots } = input;
  const parallel = input.parallel ?? 6;
  const skipped: Skipped[] = [];

  const abs: Abs = path => (site ? site + path : undefined);
  const image = input.image ? (site ?? "") + input.image : null;
  /** 틀과 화면들을 파일로 옮긴다. stopped는 응답으로 만드는 화면을 만들지 못한 까닭이다. */
  const write = (pages: Page[], stopped: string | null): PrerenderOutput => {
    const shell = composeShell(template, { image, data: siteData(abs) }, frame(shellMain(), [], null));
    if (shell === null) return { files: [], routes: [], skipped, stopped: "index.html에서 본문 자리(<div id=\"root\"></div>)를 찾지 못했어요" };
    const files = [{ path: "index.html", content: shell }];
    const routes = ["/"];
    for (const page of pages) {
      const content = compose(template, {
        title: page.meta.title, description: page.meta.description, kind: page.kind,
        canonical: abs(page.path) ?? null, image, data: [...page.data(abs), ...crumbData(page, abs)],
      }, frame(page.main, page.crumbs, page.path, page.wait));
      if (content === null) continue;
      files.push({ path: fileOf(page.path), content });
      routes.push(page.path);
    }
    if (site) {
      files.push({ path: "sitemap.xml", content: sitemapXml(site, routes) });
      if (robots !== null) files.push({ path: "robots.txt", content: robotsWithSitemap(robots, site) });
    }
    return { files, routes, skipped, stopped };
  };

  const [treeBody, coursesBody, termsBody, categoriesBody, certBody, notesBody, formulasBody] = await readAll(Object.values(LISTS), parallel, load);
  const tree = conceptTree(treeBody);
  const concepts = flatConcepts(tree);
  const courses = listedCourses(coursesBody);
  const terms = termRows(termsBody);
  // 서버에 닿지 못했거나 응답의 모양이 바뀐 것이다. 반쯤 빈 화면을 내보내느니 응답으로 만드는 화면은 이번 빌드에서 만들지 않는다.
  // 응답이 필요 없는 화면은 그대로 만든다.
  if (concepts.length === 0 && courses.length === 0 && terms.length === 0) return write(fixedPages(), "개념, 과정, 용어 목록을 하나도 읽지 못했어요");
  const missing = (body: unknown) => (body === null ? "목록 응답 없음" : "목록이 비어 있음");
  if (concepts.length === 0) skipped.push({ what: "/learn 아래", why: `개념 ${missing(treeBody)}` });
  if (courses.length === 0) skipped.push({ what: "/courses 아래", why: `과정 ${missing(coursesBody)}` });
  if (terms.length === 0) skipped.push({ what: "/glossary 아래", why: `용어 ${missing(termsBody)}` });
  if (certBody === null) skipped.push({ what: "/academy/cert-lab의 과목", why: "시험 안내 응답 없음" });

  const chapters = chapterRows(notesBody);
  if (chapters.length === 0) skipped.push({ what: "/academy/cert-lab/notes 아래", why: `핵심 정리 ${missing(notesBody)}` });
  const formulas = formulasPage(formulasBody);
  if (!formulas) skipped.push({ what: "/academy/cert-lab/formulas", why: `공식집 ${missing(formulasBody)}` });

  const names: Names = {
    concepts: new Map(concepts.map(concept => [concept.slug, concept.title])),
    terms: new Map(terms.map(term => [term.slug, term.term])),
    courses: new Set(courses.map(course => course.id)),
  };

  // 응답으로 만든 화면에는 그 응답의 경로를 적어 둔다. 앱이 같은 응답을 받을 때까지 정적 본문을 그대로 두는 데 쓴다.
  const from = (page: Page, api: string): Page => ({ ...page, wait: api });
  const wanted = [
    ...courses.map(course => ({ api: `/learning/courses/${course.id}`, route: `/courses/${course.id}`, build: (body: unknown) => coursePage(course.id, body) })),
    ...concepts.map(concept => ({ api: `/learning/concepts/${concept.slug}`, route: `/learn/${concept.slug}`, build: (body: unknown) => conceptPage(concept.slug, body, names) })),
    ...terms.map(term => ({ api: `/glossary/terms/${term.slug}`, route: `/glossary/${term.slug}`, build: (body: unknown) => termPage(term.slug, body, names) })),
    ...chapters.map(chapter => ({ api: `/cert/asset-manager/notes/${chapter.slug}`, route: `/academy/cert-lab/notes/${chapter.slug}`, build: (body: unknown) => chapterPage(chapter.slug, body) })),
  ];
  const bodies = await readAll(wanted.map(item => item.api), parallel, load);

  const pages: Page[] = [];
  if (courses.length > 0) pages.push(from(coursesPage(courses), LISTS.courses));
  if (concepts.length > 0) pages.push(from(learnPage(tree), LISTS.tree));
  if (terms.length > 0) pages.push(from(glossaryPage(terms, categoriesBody), LISTS.terms));
  const notes = notesPage(notesBody);
  if (notes) pages.push(from(notes, LISTS.notes));
  if (formulas) pages.push(from(formulas, LISTS.formulas));
  wanted.forEach((item, index) => {
    if (bodies[index] === null) {
      skipped.push({ what: item.route, why: "응답 없음" });
      return;
    }
    const page = item.build(bodies[index]);
    if (page) pages.push(from(page, item.api));
    else skipped.push({ what: item.route, why: "응답 모양이 다름" });
  });
  const cert = certPage(certBody);
  // 계산기는 읽어 온 목록에 있는 개념과 용어로만 링크를 건다. 목록 하나를 읽지 못했으면 그쪽은 계산기에 적어 둔 이름으로 건다.
  const known = { concepts: concepts.length > 0 ? names.concepts : null, terms: terms.length > 0 ? names.terms : null };
  pages.push(...fixedPages(known, cert ? from(cert, LISTS.cert) : undefined));
  return write(pages, null);
}
