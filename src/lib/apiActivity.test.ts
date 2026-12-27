import { test } from "node:test";
import assert from "node:assert/strict";
import { GATEWAY_DOWN, createActivity } from "./apiActivity.ts";

function clocked() {
  let time = 1000;
  const activity = createActivity(() => time);
  return { activity, tick: (ms: number) => { time += ms; } };
}

test("기다리는 요청이 없으면 비어 있다", () => {
  const { activity } = clocked();
  assert.deepEqual(activity.state(), { waitingSince: null, answeredAt: null, unreachable: false });
});

test("가장 먼저 떠난 요청의 시각을 알려 준다", () => {
  const { activity, tick } = clocked();
  const first = activity.begin();
  tick(300);
  const second = activity.begin();
  assert.equal(activity.state().waitingSince, 1000);
  tick(200);
  first("answered");
  assert.deepEqual(activity.state(), { waitingSince: 1300, answeredAt: 1500, unreachable: false });
  second("answered");
  assert.equal(activity.state().waitingSince, null);
});

test("끝났다는 말은 처음 한 번만 센다", () => {
  const { activity, tick } = clocked();
  const finish = activity.begin();
  finish("answered");
  tick(50);
  // 응답을 받은 뒤 본문을 읽다 난 오류가 한 번 더 알려도 바뀌지 않는다.
  finish("unreachable");
  assert.deepEqual(activity.state(), { waitingSince: null, answeredAt: 1000, unreachable: false });
});

test("닿지 못한 뒤에 답을 받으면 다시 닿는 것으로 본다", () => {
  const { activity } = clocked();
  activity.begin()("unreachable");
  assert.equal(activity.state().unreachable, true);
  assert.equal(activity.state().answeredAt, null);
  activity.begin()("answered");
  assert.equal(activity.state().unreachable, false);
  activity.begin()("unreachable");
  assert.equal(activity.state().unreachable, true);
});

test("부른 쪽이 그만둔 요청은 닿지 못한 것으로 세지 않는다", () => {
  const { activity } = clocked();
  activity.begin()("dropped");
  assert.deepEqual(activity.state(), { waitingSince: null, answeredAt: null, unreachable: false });
});

test("요청이 떠나고 끝날 때마다 알린다", () => {
  const { activity } = clocked();
  let calls = 0;
  const stop = activity.subscribe(() => { calls += 1; });
  activity.subscribe(() => { throw new Error("듣는 쪽의 오류"); });
  const finish = activity.begin();
  assert.equal(calls, 1);
  finish("answered");
  finish("answered");
  assert.equal(calls, 2);
  stop();
  activity.begin()("dropped");
  assert.equal(calls, 2);
});

test("서버가 깨어나는 동안 관문이 주는 상태 코드", () => {
  for (const status of [502, 503, 504]) assert.ok(GATEWAY_DOWN.has(status));
  for (const status of [200, 204, 400, 401, 404, 429, 500]) assert.ok(!GATEWAY_DOWN.has(status));
});
