/** 머리글, 아래 메뉴, 전체 메뉴처럼 서로 떨어진 곳에서 같은 창을 열려고 쓰는 신호. */
const MENU = "naran:open-menu";
const SEARCH = "naran:open-search";

export const openMenu = () => window.dispatchEvent(new Event(MENU));
/** 통합 검색을 연다. 말을 주면 그 말로 찾은 채로 연다. */
export const openSearch = (query = "") => window.dispatchEvent(new CustomEvent(SEARCH, { detail: query }));

export function onOpenMenu(open: () => void): () => void {
  window.addEventListener(MENU, open);
  return () => window.removeEventListener(MENU, open);
}

export function onOpenSearch(open: (query: string) => void): () => void {
  const listen = (event: Event) => open(String((event as CustomEvent).detail ?? ""));
  window.addEventListener(SEARCH, listen);
  return () => window.removeEventListener(SEARCH, listen);
}
