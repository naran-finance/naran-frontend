function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/** 로그인한 뒤에 돌아가지 않을 화면. 로그인 화면은 되풀이되고, 계정을 되찾는 화면은 이미 끝난 일을 다시 하라고 안내한다. */
const NOT_A_DESTINATION = ["/login", "/oauth", "/forgot-password", "/reset-password", "/verify-email", "/mail-settings"];

/**
 * 로그인 후 복귀할 내부 경로를 검증한다.
 * 단일 `/`로 시작하는 동일 origin 경로만 허용하고, 프로토콜 상대(`//`), 백슬래시, 제어문자, 외부 URL과 로그인 뒤에 갈 곳이 아닌 화면을 차단한다.
 */
export function getSafeRedirectPath(raw: unknown, fallback = "/today"): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }
  if (hasControlChar(raw)) {
    return fallback;
  }
  const pathPart = raw.split(/[?#]/, 1)[0];
  if (pathPart.includes("\\")) {
    return fallback;
  }
  try {
    const base = "http://internal.invalid";
    const parsed = new URL(raw, base);
    if (parsed.origin !== base) return fallback;
    // `/.//host`처럼 정규화한 뒤에 `//`로 시작하게 되는 경로도 막는다.
    if (parsed.pathname.startsWith("//")) return fallback;
    if (NOT_A_DESTINATION.some(path => parsed.pathname === path || parsed.pathname.startsWith(`${path}/`))) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/** 현재 react-router location에서 경로, 쿼리, 해시를 합쳐 안전한 내부 경로로 반환한다. */
export function formatReturnPath(
  location: { pathname: string; search?: string; hash?: string },
  fallback = "/today",
): string {
  return getSafeRedirectPath(`${location.pathname}${location.search ?? ""}${location.hash ?? ""}`, fallback);
}
