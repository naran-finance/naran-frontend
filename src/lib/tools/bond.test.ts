import { test } from "node:test";
import assert from "node:assert/strict";
import { bondDuration, bondPrice } from "./bond.ts";

const near = (actual: number, expected: number, slack = 0.5) => assert.ok(Math.abs(actual - expected) <= slack, `${actual} ≠ ${expected}`);

test("시장 금리가 표면금리와 같으면 가격은 액면이다", () => {
  for (const freq of [1, 2, 4]) near(bondPrice(10_000_000, 3, 3, 5, freq), 10_000_000, 1e-3);
});

test("시장 금리가 오르면 가격이 내리고, 내리면 오른다", () => {
  // 표면금리 3%, 5년, 반년마다 이자, 시장 금리 4%: 150,000 × 8.98259 + 10,000,000 × 0.82035
  near(bondPrice(10_000_000, 3, 4, 5, 2), 9_550_871, 1);
  assert.ok(bondPrice(10_000_000, 3, 5, 5, 2) < bondPrice(10_000_000, 3, 4, 5, 2));
  assert.ok(bondPrice(10_000_000, 3, 2, 5, 2) > 10_000_000);
});

test("이자가 없는 채권은 액면을 할인한 값이다", () => {
  near(bondPrice(10_000_000, 0, 5, 1, 1), 10_000_000 / 1.05, 1e-6);
  near(bondPrice(10_000_000, 0, 5, 10, 1), 10_000_000 / 1.05 ** 10, 1e-6);
});

test("시장 금리가 0%면 받을 돈을 그대로 더한 값이다", () => {
  // 이자 15만 원 × 10번 + 액면
  near(bondPrice(10_000_000, 3, 0, 5, 2), 11_500_000, 1e-6);
});

test("듀레이션: 이자가 없으면 만기와 같고, 이자가 있으면 만기보다 짧다", () => {
  near(bondDuration(10_000_000, 0, 4, 5, 1), 5, 1e-9);
  const duration = bondDuration(10_000_000, 3, 4, 5, 2);
  assert.ok(duration > 4.5 && duration < 4.8, String(duration));
  // 만기가 길수록 길다.
  assert.ok(bondDuration(10_000_000, 3, 4, 10, 2) > duration);
});

test("만기가 길수록 같은 금리 변화에 가격이 더 크게 움직인다", () => {
  const drop = (years: number) => 1 - bondPrice(10_000_000, 3, 4, years, 2) / bondPrice(10_000_000, 3, 3, years, 2);
  assert.ok(drop(10) > drop(5) && drop(5) > drop(1));
  // 금리 1%포인트에 가격은 듀레이션쯤의 비율로 움직인다.
  near(drop(5) * 100, bondDuration(10_000_000, 3, 3.5, 5, 2), 0.3);
});

test("아주 긴 만기와 높은 금리에서도 값이 온전하다", () => {
  const price = bondPrice(1_000_000_000_000, 30, 30, 50, 4);
  near(price, 1_000_000_000_000, 1);
  assert.ok(Number.isFinite(bondDuration(1, 0, 0, 50, 4)));
});
