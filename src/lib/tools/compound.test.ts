import { test } from "node:test";
import assert from "node:assert/strict";
import { growWithFee } from "./compound.ts";

test("보수가 없으면 수익률 그대로 불어난다", () => {
  assert.deepEqual(growWithFee(10_000_000, 0, 5, 0, 2), [10_000_000, 10_500_000, 11_025_000]);
});

test("보수는 해마다 불어난 돈 전체에서 뗀다", () => {
  // 1,000만 × 1.05 × 0.99 = 10,395,000
  assert.equal(growWithFee(10_000_000, 0, 5, 1, 1)[1], 10_395_000);
  // 수익률이 0%여도 보수만큼 줄어든다.
  assert.equal(growWithFee(10_000_000, 0, 0, 1, 1)[1], 9_900_000);
});

test("달마다 넣는 돈은 넣은 달부터 불어난다", () => {
  // 수익률과 보수가 0이면 넣은 돈의 합이다.
  assert.deepEqual(growWithFee(0, 100_000, 0, 0, 2), [0, 1_200_000, 2_400_000]);
  const [, year] = growWithFee(0, 100_000, 12, 0, 1);
  assert.ok(year > 1_200_000 && year < 1_344_000, String(year));
});

test("처음 값: 20년 뒤 보수 0.1%와 1%의 차이", () => {
  const cheap = growWithFee(10_000_000, 300_000, 5, 0.1, 20);
  const dear = growWithFee(10_000_000, 300_000, 5, 1, 20);
  assert.equal(cheap.length, 21);
  assert.ok(cheap[20] > dear[20]);
  const gap = cheap[20] - dear[20];
  assert.ok(gap > 15_000_000 && gap < 17_500_000, String(gap));
  // 해가 갈수록 벌어진다.
  assert.ok(cheap[20] - dear[20] > cheap[10] - dear[10]);
});

test("넣는 돈이 없거나 아주 클 때", () => {
  assert.deepEqual(growWithFee(0, 0, 5, 1, 3), [0, 0, 0, 0]);
  const huge = growWithFee(1_000_000_000_000, 1_000_000_000_000, 100, 0, 50);
  assert.ok(huge.every(Number.isFinite));
  assert.ok(huge[50] > huge[49]);
});
