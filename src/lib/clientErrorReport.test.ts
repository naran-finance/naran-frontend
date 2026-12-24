import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_MESSAGE, MAX_PER_VISIT, MAX_STACK, createErrorReporter, scrub } from "./clientErrorReport.ts";

const ORIGIN = "https://naran.example";

function harness(options: { path?: string | null; release?: string; limit?: number } = {}) {
  const sent: Record<string, string>[] = [];
  let path = options.path === undefined ? "/learn/etf-basics" : options.path;
  const report = createErrorReporter({
    origin: ORIGIN,
    path: () => path,
    release: options.release,
    limit: options.limit,
    send: body => { sent.push(JSON.parse(body)); },
  });
  return { report, sent, go: (next: string | null) => { path = next; } };
}

/** 우리 화면의 스크립트에서 난 오류 */
function ownError(message: string, name = "TypeError") {
  const error = new Error(message);
  error.name = name;
  error.stack = `${name}: ${message}\n    at render (${ORIGIN}/assets/index-4f2a.js:12:345)\n    at commit (${ORIGIN}/assets/index-4f2a.js:40:1)`;
  return error;
}

test("오류를 계약의 모양으로 보낸다", () => {
  const { report, sent } = harness({ release: "2026.12.24-1" });
  assert.equal(report("error", ownError("Cannot read properties of undefined (reading 'x')")), true);
  assert.deepEqual(sent, [{
    kind: "error",
    message: "TypeError: Cannot read properties of undefined (reading 'x')",
    stack: `TypeError: Cannot read properties of undefined (reading 'x')\n    at render (${ORIGIN}/assets/index-4f2a.js:12:345)\n    at commit (${ORIGIN}/assets/index-4f2a.js:40:1)`,
    path: "/learn/etf-basics",
    release: "2026.12.24-1",
  }]);
});

test("메시지는 한 줄 300자, 스택은 2,000자에서 자른다", () => {
  const { report, sent } = harness();
  const error = ownError(`첫 줄\n둘째 줄 ${"가".repeat(400)}`);
  error.stack = `${error.stack}\n${"    at deep (https://naran.example/assets/a.js:1:1)\n".repeat(80)}`;
  report("error", error);
  assert.equal(sent[0].message.length, MAX_MESSAGE);
  assert.ok(sent[0].message.startsWith("TypeError: 첫 줄 둘째 줄 가"));
  assert.ok(!sent[0].message.includes("\n"));
  assert.equal(sent[0].stack.length, MAX_STACK);
});

test("주소의 물음표 뒤와 메일 주소는 지우고 보낸다", () => {
  assert.equal(scrub("GET https://naran.example/api/glossary/terms?q=삼성전자 failed"), "GET https://naran.example/api/glossary/terms failed");
  assert.equal(scrub("at load (https://naran.example/reset-password?token=abc.def#x)"), "at load (https://naran.example/reset-password)");
  assert.equal(scrub("minsu.kim+test@example.co.kr 계정을 찾지 못했습니다"), "[email] 계정을 찾지 못했습니다");

  const { report, sent } = harness();
  const error = ownError("Failed to load https://naran.example/api/me?email=minsu@example.com for minsu@example.com");
  error.stack = `Error: x\n    at open (${ORIGIN}/verify-email?token=secret-token-value:1:1)`;
  report("unhandledrejection", error);
  const body = JSON.stringify(sent[0]);
  for (const leaked of ["minsu", "example.com", "secret-token-value", "email="]) assert.ok(!body.includes(leaked), leaked);
  assert.ok(sent[0].message.includes("[email]"));
});

test("한 화면에서 같은 메시지는 한 번만 보내고 다른 화면에서는 다시 보낸다", () => {
  const { report, sent, go } = harness();
  assert.equal(report("error", ownError("boom")), true);
  assert.equal(report("error", ownError("boom")), false);
  assert.equal(report("boundary", ownError("boom")), false);
  assert.equal(report("error", ownError("other")), true);
  go("/today");
  assert.equal(report("error", ownError("boom")), true);
  assert.deepEqual(sent.map(item => item.path), ["/learn/etf-basics", "/learn/etf-basics", "/today"]);
});

test("화면을 한 번 여는 동안 정해 둔 수까지만 보낸다", () => {
  const { report, sent } = harness();
  for (let index = 0; index < 20; index += 1) report("error", ownError(`boom ${index}`));
  assert.equal(sent.length, MAX_PER_VISIT);
  const two = harness({ limit: 2 });
  for (let index = 0; index < 5; index += 1) two.report("error", ownError(`boom ${index}`));
  assert.equal(two.sent.length, 2);
});

test("다른 출처의 스크립트와 확장 프로그램의 오류는 보내지 않는다", () => {
  const { report, sent } = harness();
  assert.equal(report("error", null, { message: "Script error.", filename: "" }), false);
  assert.equal(report("error", undefined, { message: "Script error" }), false);
  assert.equal(report("error", ownError("x"), { filename: "chrome-extension://abcdefghijklmnop/content.js" }), false);
  assert.equal(report("error", ownError("y"), { filename: "https://s3.tradingview.com/tv.js" }), false);

  const extension = new Error("Extension context invalidated.");
  extension.stack = "Error: Extension context invalidated.\n    at send (moz-extension://1234-5678/inject.js:1:1)";
  assert.equal(report("unhandledrejection", extension), false);

  const widget = new Error("widget failed");
  widget.stack = "Error: widget failed\n    at run (https://s3.tradingview.com/tv.js:1:1)\n    at next (https://s3.tradingview.com/tv.js:2:2)";
  assert.equal(report("error", widget), false);
  assert.equal(sent.length, 0);

  // 우리 스크립트가 섞여 있으면 우리 오류다.
  const mixed = new Error("mixed");
  mixed.stack = `Error: mixed\n    at run (https://s3.tradingview.com/tv.js:1:1)\n    at mount (${ORIGIN}/assets/index-4f2a.js:2:2)`;
  assert.equal(report("error", mixed, { filename: `${ORIGIN}/assets/index-4f2a.js` }), true);
  // 출처가 이름만 비슷한 곳은 우리 것이 아니다.
  assert.equal(report("error", ownError("z"), { filename: "https://naran.example.evil.test/a.js" }), false);
});

test("오류가 아닌 알림, 취소한 요청, 끊긴 연결은 보내지 않는다", () => {
  const { report, sent } = harness();
  assert.equal(report("error", null, { message: "ResizeObserver loop completed with undelivered notifications." }), false);
  assert.equal(report("error", null, { message: "ResizeObserver loop limit exceeded" }), false);
  assert.equal(report("unhandledrejection", ownError("The user aborted a request.", "AbortError")), false);
  const offline = Object.assign(ownError("연결하지 못했어요.", "ApiError"), { code: "NETWORK", status: 0 });
  const slow = Object.assign(ownError("응답이 늦어지고 있어요.", "ApiError"), { code: "TIMEOUT", status: 0 });
  assert.equal(report("unhandledrejection", offline), false);
  assert.equal(report("unhandledrejection", slow), false);
  assert.equal(report("unhandledrejection", undefined), false);
  assert.equal(report("unhandledrejection", null), false);
  assert.equal(report("error", ownError("   ", "")), false);
  assert.equal(sent.length, 0);
  // 서버가 거절했는데 화면이 받아 주지 않은 것은 화면의 잘못이라 보낸다.
  const refused = Object.assign(ownError("요청을 처리하지 못했어요.", "ApiError"), { code: "INVALID_REQUEST", status: 400 });
  assert.equal(report("unhandledrejection", refused), true);
});

test("오류가 아닌 값으로 거절하면 그 값의 내용은 싣지 않는다", () => {
  const { report, sent } = harness();
  assert.equal(report("unhandledrejection", { user: { email: "minsu@example.com", name: "김민수" }, token: "secret" }), true);
  assert.equal(report("unhandledrejection", 42), false);
  assert.equal(report("unhandledrejection", "plain reason"), true);
  assert.deepEqual(sent, [
    { kind: "unhandledrejection", message: "Non-error value was thrown", path: "/learn/etf-basics" },
    { kind: "unhandledrejection", message: "plain reason", path: "/learn/etf-basics" },
  ]);
});

test("오류 객체가 없으면 브라우저가 알려 준 메시지를 쓴다", () => {
  const { report, sent } = harness();
  assert.equal(report("error", null, { message: "Uncaught SyntaxError: Unexpected token", filename: `${ORIGIN}/assets/index-4f2a.js` }), true);
  assert.deepEqual(sent, [{ kind: "error", message: "Uncaught SyntaxError: Unexpected token", path: "/learn/etf-basics" }]);
});

test("오류 경계가 잡은 오류에는 부품 자리를 덧붙인다", () => {
  const { report, sent } = harness();
  report("boundary", ownError("render failed"), { extraStack: `\n    at ConceptView (${ORIGIN}/assets/LearnPage-1a2b.js:1:1)` });
  assert.equal(sent[0].kind, "boundary");
  assert.ok(sent[0].stack.includes("at render ("));
  assert.ok(sent[0].stack.includes("at ConceptView ("));
});

test("화면 주소를 모르거나 배포 표시가 계약의 모양이 아니면 그 칸을 뺀다", () => {
  const { report, sent } = harness({ path: null, release: "release with spaces!" });
  report("error", ownError("boom"));
  assert.deepEqual(Object.keys(sent[0]).sort(), ["kind", "message", "stack"]);
  const long = harness({ release: "r".repeat(41) });
  long.report("error", ownError("boom"));
  assert.equal("release" in long.sent[0], false);
});

test("보내다 실패해도 오류를 밖으로 내지 않고 다시 보내지 않는다", () => {
  let calls = 0;
  const report = createErrorReporter({
    origin: ORIGIN, path: () => "/today",
    send: () => { calls += 1; throw new Error("network"); },
  });
  assert.doesNotThrow(() => report("error", ownError("boom")));
  assert.equal(report("error", ownError("boom")), false);
  assert.equal(calls, 1);
});
