function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * 로그인 후 복귀할 내부 경로를 검증한다.
 * 단일 `/`로 시작하는 동일 origin 경로만 허용하고, 프로토콜 상대(`//`), 백슬래시, 제어문자, 외부 URL, `/login`과 `/oauth` 재귀 이동을 차단한다.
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
    if (parsed.pathname === "/oauth" || parsed.pathname.startsWith("/oauth/")) return fallback;
    if (parsed.pathname === "/login" || parsed.pathname.startsWith("/login/")) return fallback;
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
