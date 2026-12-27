/**
 * 화면 오류 보내기(`POST /client-errors`). 오류 경계가 잡은 것, 잡히지 않은 오류, 처리하지 않은 거절을 보낸다.
 * 누가 겪었는지는 보내지 않는다: 로그인 쿠키를 싣지 않고, 방문자 구분 값도 없다. 그래서 추적 거부와 상관없이 보낸다.
 * 계약: omf-docs/contracts/usage-analytics.md 2절
 */
import { BASE_URL } from "../api/client";
import { createErrorReporter } from "./clientErrorReport";
import { screenPath } from "./usagePath";

const report = createErrorReporter({
  origin: window.location.origin,
  path: () => screenPath(window.location.pathname),
  release: import.meta.env.VITE_RELEASE,
  // 응답은 읽지 않는다(늘 204다). 실패하면 버린다.
  send: body => { void fetch(`${BASE_URL}/client-errors`, { method: "POST", body, keepalive: true, credentials: "omit" }).catch(() => {}); },
});

/** 오류 경계가 잡은 오류. componentStack은 어느 부품에서 났는지 알려 준다. */
export function reportBoundaryError(error: unknown, componentStack?: string | null) {
  report("boundary", error, { extraStack: componentStack });
}

let started = false;

/** 잡히지 않은 오류와 처리하지 않은 거절을 듣는다. 화면을 그리기 전에 한 번 건다. */
export function startClientErrors() {
  if (started) return;
  started = true;
  window.addEventListener("error", event => {
    // 그림이나 스크립트를 불러오지 못한 것은 ErrorEvent가 아니다. 화면 오류로 세지 않는다.
    if (event instanceof ErrorEvent) report("error", event.error, { message: event.message, filename: event.filename });
  });
  window.addEventListener("unhandledrejection", event => { report("unhandledrejection", event.reason); });
}
