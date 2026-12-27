import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, flightMs, reach, spring, velocityOf } from "./swipe.ts";

test("손을 떼기 직전의 움직임만 기세로 본다", () => {
  assert.equal(velocityOf([], 100), 0);
  assert.equal(velocityOf([{ x: 0, at: 0 }, { x: 50, at: 50 }], 60), 1);
  // 빠르게 밀었어도 멈춰 있다가 놓으면 기세가 없다.
  assert.equal(velocityOf([{ x: 0, at: 0 }, { x: 50, at: 50 }], 400), 0);
  assert.equal(velocityOf([{ x: 0, at: 0 }, { x: 80, at: 40 }, { x: 80, at: 300 }, { x: 80, at: 340 }], 345), 0);
});

test("충분히 밀거나 세게 튕기면 그쪽으로 넘어가고, 아니면 돌아온다", () => {
  const width = 360;
  assert.equal(decide(reach(width) + 1, 0, width), 1);
  assert.equal(decide(-reach(width) - 1, 0, width), -1);
  assert.equal(decide(60, 0, width), 0);
  assert.equal(decide(30, 0.9, width), 1);
  assert.equal(decide(-30, -0.9, width), -1);
  assert.equal(decide(0, 0, width), 0);
});

test("민 쪽과 반대로 채며 놓으면 어느 쪽으로도 넘기지 않는다", () => {
  assert.equal(decide(150, -0.8, 360), 0);
  assert.equal(decide(-40, 2, 360), 0);
});

test("넓은 화면에서도 넘기는 거리는 정해 둔 만큼을 넘지 않는다", () => {
  assert.equal(reach(2000), 130);
  assert.ok(reach(300) < 130);
});

test("용수철은 기세를 이어받아 제자리에서 멈춘다", () => {
  let state = { x: 90, velocity: 0.6, done: false };
  let farthest = 0;
  let frames = 0;
  while (!state.done && frames < 200) {
    state = spring(state.x, state.velocity, 16);
    farthest = Math.max(farthest, state.x);
    frames += 1;
  }
  assert.ok(farthest > 90, "놓은 뒤에도 기세만큼 더 간다");
  assert.deepEqual(state, { x: 0, velocity: 0, done: true });
  assert.ok(frames * 16 < 900, `${frames * 16}ms`);
});

test("화면이 오래 멈췄다 이어져도 용수철이 튀지 않는다", () => {
  assert.ok(Math.abs(spring(120, 0, 5000).x) <= 120);
});

test("세게 던진 카드가 더 빨리 사라진다", () => {
  assert.ok(flightMs(600, 3) < flightMs(600, 0));
  assert.equal(flightMs(600, 100), 200);
  assert.equal(flightMs(9000, 0), 420);
});
