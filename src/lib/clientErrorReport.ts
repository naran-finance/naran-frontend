/**
 * 화면 오류 하나를 서버에 보낼 모양으로 다듬는다. 브라우저에 기대지 않아 단위 테스트로 지킨다.
 * 누가 겪었는지는 싣지 않는다. 주소의 물음표 뒤와 메일 주소처럼 보이는 글자는 여기서 지우고 서버가 한 번 더 지운다.
 * 계약: omf-docs/contracts/usage-analytics.md 2절
 */

export type ErrorKind = "error" | "unhandledrejection" | "boundary";

export const MAX_MESSAGE = 300;
export const MAX_STACK = 2000;
/** 화면을 한 번 여는 동안 보내는 오류 수. 같은 오류가 되풀이돼도 서버를 두드리지 않는다. */
export const MAX_PER_VISIT = 5;

const URL_TAIL = /(https?:\/\/[^\s?#)"']+)[?#][^\s)"']*/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const ANY_URL = /https?:\/\/[^\s)"']+/g;
const EXTENSION = /\b(?:chrome|moz|safari|safari-web|ms-browser)-extension:\/\//;
const RELEASE = /^[A-Za-z0-9._+-]{1,40}$/;
/** 다른 출처의 스크립트가 낸 오류(내용을 알 수 없다)와, 오류가 아닌 브라우저의 알림 */
const NOISE = [/^Script error\.?$/i, /^ResizeObserver loop /];

/** 주소의 물음표나 샵 뒤와 메일 주소를 지운다. */
export function scrub(text: string): string {
  return text.replace(URL_TAIL, "$1").replace(EMAIL, "[email]");
}

interface Described {
  message: string;
  stack: string;
  name: string;
  code: string;
}

const str = (value: unknown) => (typeof value === "string" ? value : "");

function describe(thrown: unknown, fallbackMessage: string): Described {
  if (typeof thrown === "string") return { message: thrown, stack: "", name: "", code: "" };
  if (typeof thrown === "object" && thrown !== null) {
    const error = thrown as { name?: unknown; message?: unknown; stack?: unknown; code?: unknown };
    const name = str(error.name);
    const message = str(error.message) || fallbackMessage;
    // 오류가 아닌 값으로 거절한 것은 안에 무엇이 들었는지 모르므로 내용을 싣지 않는다.
    if (!message) return { message: "Non-error value was thrown", stack: "", name, code: "" };
    return { message: name && !message.startsWith(name) ? `${name}: ${message}` : message, stack: str(error.stack), name, code: str(error.code) };
  }
  return { message: fallbackMessage || (thrown === undefined || thrown === null ? "" : "Non-error value was thrown"), stack: "", name: "", code: "" };
}

/** 우리 화면의 오류가 아닌 것: 확장 프로그램, 다른 출처의 스크립트, 취소한 요청, 끊긴 연결 */
function foreign(found: Described, filename: string, origin: string): boolean {
  if (NOISE.some(pattern => pattern.test(found.message))) return true;
  if (found.name === "AbortError") return true;
  // 연결이 끊겼거나 응답이 늦은 것은 화면의 잘못이 아니다(api/client의 ApiError).
  if (found.name === "ApiError" && (found.code === "NETWORK" || found.code === "TIMEOUT")) return true;
  if (EXTENSION.test(filename) || EXTENSION.test(found.stack)) return true;
  const ours = (url: string) => url === origin || url.startsWith(`${origin}/`);
  if (/^https?:\/\//.test(filename) && !ours(filename)) return true;
  const urls = found.stack.match(ANY_URL) ?? [];
  return urls.length > 0 && !urls.some(ours);
}

export interface ReporterOptions {
  /** 본문 하나를 보낸다. 실패해도 다시 보내지 않는다. */
  send: (body: string) => void;
  /** 지금 화면의 주소(다듬은 것). 모르면 null */
  path: () => string | null;
  /** 우리 화면의 출처(https://호스트). 다른 출처의 스크립트가 낸 오류를 가려낸다. */
  origin: string;
  /** 배포 표시. 영문, 숫자와 . _ + - 로 된 40자까지만 싣는다. */
  release?: string;
  limit?: number;
}

/**
 * 오류를 받아 보낼지 정하고 보내는 함수를 만든다. 보냈으면 true를 돌려준다.
 * 한 화면에서 같은 메시지는 한 번만, 화면을 한 번 여는 동안 limit건까지만 보낸다.
 */
export function createErrorReporter({ send, path, origin, release, limit = MAX_PER_VISIT }: ReporterOptions) {
  const sent = new Set<string>();

  return function report(kind: ErrorKind, thrown: unknown, hint: { message?: string; filename?: string; extraStack?: string | null } = {}): boolean {
    if (sent.size >= limit) return false;
    const found = describe(thrown, hint.message ?? "");
    if (foreign(found, hint.filename ?? "", origin)) return false;
    const message = scrub(found.message).replace(/\s+/g, " ").trim().slice(0, MAX_MESSAGE);
    if (!message) return false;
    const at = path();
    const key = `${at ?? ""}\n${message}`;
    if (sent.has(key)) return false;
    sent.add(key);

    const body: { kind: ErrorKind; message: string; stack?: string; path?: string; release?: string } = { kind, message };
    const stack = scrub([found.stack, hint.extraStack ?? ""].filter(Boolean).join("\n")).slice(0, MAX_STACK);
    if (stack) body.stack = stack;
    if (at) body.path = at;
    if (release && RELEASE.test(release)) body.release = release;
    try {
      send(JSON.stringify(body));
    } catch {
      /* 오류를 알리다가 화면을 또 깨뜨리지 않는다. */
    }
    return true;
  };
}
