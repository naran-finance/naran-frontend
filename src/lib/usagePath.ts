/**
 * 사용 통계에 싣는 주소와 종류 이름을 만든다(omf-docs/contracts/usage-analytics.md).
 * 주소는 경로만 남긴다. 물음표와 샵 뒤, 사람마다 다른 번호, 사람이 쳐 넣었을 수 있는 글자는 여기서 떨어진다.
 */

const MAX_PATH = 120;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 사람마다 다른 번호가 드는 화면. 번호 대신 틀을 보낸다. */
const TEMPLATES: [RegExp, string][] = [
  [/^\/replay\/[^/]+$/, "/replay/:sessionId"],
  [/^\/result\/[^/]+$/, "/result/:assessmentId"],
  [/^\/explore\/[^/]+$/, "/explore/:assessmentId"],
  [/^\/product\/[^/]+$/, "/product/:productId"],
  [/^\/community\/[^/]+$/, "/community/:postId"],
];

/**
 * 주소 한 칸을 그대로 보내도 되는지. 용어, 개념, 상품 코드처럼 짧은 영문 이름만 남긴다.
 * 메일 주소, 한글, 긴 숫자, 길게 이어진 임의 글자는 이름이 아니라고 보고 버린다.
 */
function plainSegment(segment: string): boolean {
  if (segment.length > 60 || !/^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/.test(segment) || UUID.test(segment)) return false;
  return segment.split(/[-_]/).every(word =>
    word.length <= 24 && !/^\d{9,}$/.test(word) && !(word.length >= 16 && /\d/.test(word) && /[A-Za-z]/.test(word)));
}

/** 다듬은 화면 주소. 서비스 안의 경로가 아니면 null이다. 화면 오류에는 운영 화면도 이 주소로 적는다. */
export function screenPath(raw: string): string | null {
  const cut = raw.split(/[?#]/, 1)[0];
  if (!cut.startsWith("/") || cut.startsWith("//")) return null;
  const segments = cut.split("/").filter(Boolean);
  const path = `/${segments.join("/")}`;
  const template = TEMPLATES.find(([pattern]) => pattern.test(path))?.[1];
  return (template ?? `/${segments.map(segment => (plainSegment(segment) ? segment : ":id")).join("/")}`).slice(0, MAX_PATH);
}

/** 사용 통계에 실을 화면 주소. 운영 화면에서 한 일은 서비스 사용이 아니라서 보내지 않는다(null). */
export function usagePath(raw: string): string | null {
  const path = screenPath(raw);
  return path === null || path === "/admin" || path.startsWith("/admin/") ? null : path;
}

/**
 * 들어온 곳의 호스트 이름. 검색어가 든 주소가 통째로 와도 호스트만 남긴다.
 * 우리 서비스 안에서 옮겨 온 것이면 적지 않는다.
 */
export function refHost(referrer: string, ownHost: string): string | undefined {
  const bare = (host: string) => host.toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
  let host: string;
  try {
    const url = new URL(referrer);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    host = bare(url.hostname);
  } catch {
    return undefined;
  }
  if (!/^[a-z0-9.-]{1,40}$/.test(host) || host === bare(ownHost)) return undefined;
  return host;
}

/** 검색에서 고른 결과의 종류. 정해 둔 이름만 돌려주고 검색어는 읽지 않는다. */
export function searchKind(href: string | null | undefined): "term" | "concept" | "fund" | "guide" | "more" | "page" {
  const raw = href ?? "";
  const path = raw.split(/[?#]/, 1)[0];
  if (path === "/glossary/cards") return "page";
  if (/^\/glossary\/[^/]+$/.test(path)) return "term";
  if (/^\/learn\/[^/]+$/.test(path) || /^\/learn\?concept=/.test(raw)) return "concept";
  if (/^\/funds\/[^/]+$/.test(path)) return "fund";
  if (/^\/guide\/[^/]+$/.test(path)) return "guide";
  if (/^\/(glossary|funds)\?q=/.test(raw)) return "more";
  return "page";
}

/** 공유한 것의 종류. 주소의 첫 칸(today, community 등)이다. */
export function shareKind(path: string): string {
  const first = usagePath(path)?.split("/")[1];
  return first && !first.startsWith(":") ? first : "home";
}
