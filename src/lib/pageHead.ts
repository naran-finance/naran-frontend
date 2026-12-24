import { cleanPath, indexedPath, siteOrigin, type PageMeta } from "./pageMeta";

/**
 * 문서 머리의 제목, 설명, 대표 주소를 지금 화면에 맞춘다(브라우저 쪽).
 * 값은 빌드할 때 넣는 정적 HTML(scripts/prerender.mjs)과 같은 곳(pageMeta)에서 온다.
 */

/** 대표 주소에 쓰는 사이트 주소. 빌드할 때 SITE_URL을 주지 않았으면 지금 열린 주소를 쓴다. */
const SITE = siteOrigin(import.meta.env.VITE_SITE_URL) ?? window.location.origin;

/**
 * 이 문서가 빌드할 때 만든 정적 HTML이면 그 경로와 거기 적힌 제목, 설명.
 * 앱이 화면을 그리면 정적 본문과 함께 표시도 사라지므로 모듈을 읽을 때 한 번 봐 둔다.
 */
export const baked: { path: string; meta: PageMeta } | null = (() => {
  const path = document.querySelector("[data-baked]")?.getAttribute("data-baked");
  const description = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content;
  return path && description && path === cleanPath(window.location.pathname) ? { path, meta: { title: document.title, description } } : null;
})();

/** 이미 있는 태그의 값만 바꾼다. */
function fill(selector: string, value: string) {
  document.head.querySelector(selector)?.setAttribute("content", value);
}

/** 값이 있으면 태그를 만들거나 고치고, 없으면 지운다. */
function keep(selector: string, make: () => HTMLElement, name: "href" | "content", value: string | null) {
  const found = document.head.querySelector<HTMLElement>(selector);
  if (value === null) {
    found?.remove();
    return;
  }
  const node = found ?? document.head.appendChild(make());
  node.setAttribute(name, value);
}

/** 제목, 설명, 대표 주소를 지금 화면의 것으로 바꾼다. 대표 주소는 정적 HTML과 같이 물음표 뒤를 뗀 경로다. */
export function applyHead(meta: PageMeta, pathname: string) {
  document.title = meta.title;
  fill('meta[name="description"]', meta.description);
  fill('meta[property="og:title"]', meta.title);
  fill('meta[property="og:description"]', meta.description);
  fill('meta[name="twitter:title"]', meta.title);
  fill('meta[name="twitter:description"]', meta.description);

  const path = indexedPath(pathname);
  const url = path === null ? null : SITE + path;
  keep('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", url);
  keep('meta[property="og:url"]', () => {
    const node = document.createElement("meta");
    node.setAttribute("property", "og:url");
    return node;
  }, "content", url);

  // 정적 HTML에 넣어 둔 구조화 데이터는 그 화면의 것이다. 다른 화면으로 옮기면 맞지 않으므로 지운다.
  if (baked && cleanPath(pathname) !== baked.path) {
    document.head.querySelectorAll('script[type="application/ld+json"]').forEach(node => node.remove());
  }
}
