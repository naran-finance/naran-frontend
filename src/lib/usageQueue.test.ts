import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FLUSH_MS, MAX_BATCH, MAX_BODY_BYTES, USAGE_EVENTS,
  cleanEvent, createUsageQueue, sendWith, toBodies, trackingRefused,
} from "./usageQueue.ts";

const SID = "k3J9x_AbCdEfGhIjKlMnOp";

/** 시계와 전송을 손으로 움직이는 줄 */
function harness(sid: string | null = SID) {
  const sent: { body: string; leaving: boolean }[] = [];
  const timers: { run: () => void; ms: number; cancelled: boolean }[] = [];
  const queue = createUsageQueue({
    sid: () => sid,
    send: (body, leaving) => { sent.push({ body, leaving }); },
    later: (run, ms) => {
      const timer = { run, ms, cancelled: false };
      timers.push(timer);
      return () => { timer.cancelled = true; };
    },
  });
  const tick = () => timers.filter(timer => !timer.cancelled).forEach(timer => { timer.cancelled = true; timer.run(); });
  return { queue, sent, timers, tick };
}

test("계약 표에 있는 이름과 키만 남는다", () => {
  assert.deepEqual(cleanEvent("daily_done", "/today", { track: "BASIC", correct: 4, answer: "가나다" }),
    { name: "daily_done", path: "/today", props: { track: "BASIC", correct: 4 } });
  assert.deepEqual(cleanEvent("cert_answer", "/academy/cert-lab", { subject: "S1", correct: false }),
    { name: "cert_answer", path: "/academy/cert-lab", props: { subject: "S1", correct: false } });
  assert.deepEqual(cleanEvent("page_view", "/", { ref: undefined }), { name: "page_view", path: "/" });
  assert.equal(cleanEvent("typed_text", "/today", { text: "x" }), null);
  assert.equal(cleanEvent("constructor", "/today"), null);
  assert.deepEqual(Object.keys(USAGE_EVENTS).sort(), [
    "cert_answer", "concept_open", "concept_pass", "cta", "daily_done", "daily_start", "exam_done", "exam_start",
    "lab_done", "lab_start", "login_done", "page_view", "search", "share", "signup_done", "signup_view", "welcome_done",
  ]);
});

test("문장, 메일 주소, 주소의 물음표 뒤 같은 값은 실리지 않는다", () => {
  const dropped = [
    "minsu@example.com", "per?q=삼성전자", "a=b&c=d", "50% 수익", "<b>굵게</b>", "한 줄\n두 줄",
    "이 값은 마흔 자를 넘는 긴 문장이라서 종류를 가리키는 짧은 이름이 아니에요 그래서 버려요", "",
  ];
  for (const value of dropped) {
    assert.deepEqual(cleanEvent("search", "/today", { kind: value }), { name: "search", path: "/today" }, value);
  }
  assert.deepEqual(cleanEvent("cta", "/", { id: { nested: true } as never }), { name: "cta", path: "/" });
  assert.deepEqual(cleanEvent("daily_done", "/today", { correct: Number.NaN }), { name: "daily_done", path: "/today" });
  assert.deepEqual(cleanEvent("signup_view", "/login", { from: " /today " }), { name: "signup_view", path: "/login", props: { from: "/today" } });
});

test("물음표나 샵이 든 주소, 서비스 밖 주소로는 사건을 만들지 않는다", () => {
  assert.equal(cleanEvent("page_view", "/glossary?q=삼성전자"), null);
  assert.equal(cleanEvent("page_view", "/verify-email#token"), null);
  assert.equal(cleanEvent("page_view", "//evil.example"), null);
  assert.equal(cleanEvent("page_view", "today"), null);
  assert.equal(cleanEvent("page_view", null), null);
  assert.equal(cleanEvent("page_view", `/${"a".repeat(120)}`), null);
  assert.deepEqual(cleanEvent("page_view", "/result/:assessmentId"), { name: "page_view", path: "/result/:assessmentId" });
});

test("스무 건이 모이면 바로 보내고 스무 건에서 끊는다", () => {
  const { queue, sent, tick } = harness();
  for (let index = 0; index < MAX_BATCH - 1; index += 1) queue.add("page_view", "/today");
  assert.equal(sent.length, 0);
  queue.add("page_view", "/today");
  assert.equal(sent.length, 1);
  assert.equal(JSON.parse(sent[0].body).events.length, MAX_BATCH);
  assert.equal(queue.size(), 0);

  for (let index = 0; index < 25; index += 1) queue.add("page_view", "/glossary");
  assert.equal(sent.length, 2);
  assert.equal(queue.size(), 5);
  tick();
  assert.equal(sent.length, 3);
  assert.deepEqual(sent.map(item => JSON.parse(item.body).events.length), [20, 20, 5]);
  assert.ok(sent.every(item => !item.leaving));
});

test("덜 모였어도 몇 초 뒤에 한 번 보낸다", () => {
  const { queue, sent, timers, tick } = harness();
  queue.add("page_view", "/");
  queue.add("cta", "/", { id: "hero-signup" });
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, FLUSH_MS);
  assert.equal(sent.length, 0);
  tick();
  assert.deepEqual(JSON.parse(sent[0].body), {
    sid: SID,
    events: [{ name: "page_view", path: "/" }, { name: "cta", path: "/", props: { id: "hero-signup" } }],
  });
  queue.add("page_view", "/today");
  assert.equal(timers.length, 2);
});

test("화면을 떠날 때 남은 것을 보내고 기다리던 약속은 취소한다", () => {
  const { queue, sent, timers } = harness();
  queue.add("page_view", "/today");
  queue.flush(true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].leaving, true);
  assert.equal(timers[0].cancelled, true);
  queue.flush(true);
  assert.equal(sent.length, 1);
});

test("추적 거부면 쌓지도 보내지도 않는다", () => {
  const { queue, sent, timers } = harness(null);
  for (let index = 0; index < 50; index += 1) queue.add("page_view", "/today");
  queue.flush();
  queue.flush(true);
  assert.equal(queue.size(), 0);
  assert.equal(sent.length, 0);
  assert.equal(timers.length, 0);
});

test("보내다 실패해도 다시 쌓지 않고 화면으로 오류가 나가지 않는다", () => {
  let calls = 0;
  const queue = createUsageQueue({
    sid: () => SID,
    send: () => { calls += 1; throw new Error("network"); },
    later: () => () => {},
  });
  queue.add("page_view", "/today");
  assert.doesNotThrow(() => queue.flush());
  assert.equal(calls, 1);
  assert.equal(queue.size(), 0);
  queue.flush();
  assert.equal(calls, 1);
});

test("방문자 구분 값이 계약의 모양이 아니면 보내지 않는다", () => {
  for (const bad of ["short", "has space in the middle!!", "x".repeat(41), "한글로된방문자구분값이라안돼요"]) {
    const { queue, sent } = harness(bad);
    queue.add("page_view", "/today");
    queue.flush();
    assert.equal(sent.length, 0, bad);
  }
});

test("본문 하나는 4KB를 넘지 않는다", () => {
  const path = `/${"a".repeat(119)}`;
  const events = Array.from({ length: 60 }, () => ({
    name: "signup_view", path, props: { from: "가".repeat(40) },
  }));
  const bodies = toBodies(SID, events);
  assert.ok(bodies.length > 3);
  let total = 0;
  for (const body of bodies) {
    assert.ok(new TextEncoder().encode(body).length <= MAX_BODY_BYTES);
    const parsed = JSON.parse(body);
    assert.ok(parsed.events.length <= MAX_BATCH);
    total += parsed.events.length;
  }
  assert.equal(total, 60);
});

test("본문에는 방문자 구분 값과 사건만 들어 있다", () => {
  const { queue, sent } = harness();
  queue.add("login_done", "/login", { method: "email", email: "minsu@example.com", password: "hunter2" });
  queue.flush();
  const parsed = JSON.parse(sent[0].body);
  assert.deepEqual(Object.keys(parsed).sort(), ["events", "sid"]);
  assert.deepEqual(parsed.events, [{ name: "login_done", path: "/login", props: { method: "email" } }]);
  assert.ok(!sent[0].body.includes("minsu"));
  assert.ok(!sent[0].body.includes("hunter2"));
});

test("추적 거부 신호를 알아본다", () => {
  assert.equal(trackingRefused({ globalPrivacyControl: true }), true);
  assert.equal(trackingRefused({ doNotTrack: "1" }), true);
  assert.equal(trackingRefused({ doNotTrack: "yes" }), true);
  assert.equal(trackingRefused({ msDoNotTrack: "1" }), true);
  assert.equal(trackingRefused({}, { doNotTrack: "1" }), true);
  assert.equal(trackingRefused({}), false);
  assert.equal(trackingRefused({ globalPrivacyControl: false, doNotTrack: "0" }), false);
  assert.equal(trackingRefused({ doNotTrack: "unspecified" }, { doNotTrack: null }), false);
});

test("떠날 때는 sendBeacon을 쓰고 안 되면 fetch로 보낸다", () => {
  const log: string[] = [];
  const post = (body: string) => { log.push(`post ${body}`); };

  sendWith(body => { log.push(`beacon ${body}`); return true; }, post)("a", true);
  sendWith(body => { log.push(`beacon ${body}`); return false; }, post)("b", true);
  sendWith(() => { throw new Error("blocked"); }, post)("c", true);
  sendWith(null, post)("d", true);
  sendWith(body => { log.push(`beacon ${body}`); return true; }, post)("e", false);

  assert.deepEqual(log, ["beacon a", "beacon b", "post b", "post c", "post d", "post e"]);
});
