import { test } from "node:test";
import assert from "node:assert/strict";
import { realRate } from "./real.ts";

const near = (actual: number, expected: number, slack = 0.0005) => assert.ok(Math.abs(actual - expected) <= slack, `${actual} ≠ ${expected}`);

test("세금을 먼저 떼고 물가로 나눈다", () => {
  // 3% × (1 − 15.4%) = 2.538%, (1.02538 ÷ 1.02) − 1 = 0.5275%
  const { net, real } = realRate(3, 2, 15.4);
  near(net, 2.538);
  near(real, 0.5275);
});

test("세금이 없으면 수익률 그대로에서 물가를 뺀다", () => {
  const { net, real } = realRate(3, 2, 0);
  assert.equal(net, 3);
  // 그냥 뺀 1%보다 조금 작다.
  near(real, 0.9804);
  assert.ok(real < 1);
});

test("물가가 0%면 세금을 뗀 수익률이 실제 수익률이다", () => {
  const { net, real } = realRate(5, 0, 15.4);
  near(real, net, 1e-9);
});

test("수익률이 물가보다 낮으면 실제 수익률은 음수다", () => {
  assert.ok(realRate(2, 3, 15.4).real < 0);
  near(realRate(0, 2, 15.4).real, -1.9608);
});

test("수익률과 물가가 같아도 세금을 떼면 값어치가 준다", () => {
  near(realRate(2, 2, 0).real, 0, 1e-9);
  assert.ok(realRate(2, 2, 15.4).real < 0);
});
