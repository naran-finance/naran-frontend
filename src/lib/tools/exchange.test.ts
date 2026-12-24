import { test } from "node:test";
import assert from "node:assert/strict";
import { exchange } from "./exchange.ts";

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("우대는 환율이 아니라 수수료를 깎는다", () => {
  // 수수료율 1.75%에 우대 50%면 0.875%만 낸다.
  const half = exchange(1_000_000, 1400, 1.75, 50);
  near(half.feePct, 0.875);
  near(half.buy, 1412.25);
  near(half.sell, 1387.75);
  // 1,000,000 ÷ 1,412.25 = 708.089…
  assert.equal(half.got, 708.08);
  // 1,000,000 × 0.00875 ÷ 1.00875 = 8,674.1
  assert.equal(half.cost, 8_674);
});

test("우대 90%면 수수료의 10%만 낸다", () => {
  const most = exchange(1_000_000, 1400, 1.75, 90);
  near(most.feePct, 0.175);
  near(most.buy, 1402.45);
});

test("우대 100%나 수수료 0%면 매매기준율 그대로다", () => {
  for (const result of [exchange(1_400_000, 1400, 1.75, 100), exchange(1_400_000, 1400, 0, 0)]) {
    assert.equal(result.got, 1000);
    assert.equal(result.cost, 0);
    assert.equal(result.back, 1_400_000);
  }
});

test("우대가 없으면 수수료를 모두 낸다", () => {
  const none = exchange(1_000_000, 1400, 1.75, 0);
  near(none.buy, 1424.5);
  // 1,000,000 × 0.0175 ÷ 1.0175 = 17,199.0
  assert.equal(none.cost, 17_199);
  assert.ok(none.cost > exchange(1_000_000, 1400, 1.75, 50).cost);
});

test("바로 다시 바꾸면 수수료를 두 번 낸다", () => {
  const none = exchange(1_000_000, 1400, 1.75, 0);
  // 0.9825 ÷ 1.0175 = 96.56%
  assert.ok(none.back > 965_000 && none.back < 966_000, String(none.back));
});

test("받는 외화는 소수 둘째 자리 아래를 버린다", () => {
  assert.equal(exchange(1_000, 1400, 0, 0).got, 0.71);
  assert.equal(exchange(1, 1400, 1.75, 0).got, 0);
});

test("아주 큰 돈과 아주 낮은 환율", () => {
  const huge = exchange(1_000_000_000_000, 0.01, 20, 0);
  assert.ok(Number.isFinite(huge.got) && huge.got > 0);
  assert.ok(Number.isFinite(huge.cost) && Number.isFinite(huge.back));
});
