import { test } from "node:test";
import assert from "node:assert/strict";
import { balanceAfter, monthlyForGoal, payoutAfter } from "./goal.ts";
import { taxKind } from "./rules.ts";

const general = taxKind("general");
const free = taxKind("free");

test("이자가 없으면 목표를 개월 수로 나눠 올린다", () => {
  assert.equal(monthlyForGoal(30_000_000, 0, 0, 36, general), 833_334);
  assert.equal(monthlyForGoal(12_000_000, 0, 0, 12, general), 1_000_000);
  assert.equal(monthlyForGoal(12_000_000, 2_000_000, 0, 10, general), 1_000_000);
});

test("찾은 금액은 목표에 닿고, 1원 적으면 닿지 않는다", () => {
  for (const [goal, start, rate, months, kind] of [
    [30_000_000, 0, 3, 36, general], [100_000_000, 5_000_000, 4.5, 60, general], [10_000_000, 0, 2.75, 1, general],
    [500_000_000, 20_000_000, 6, 240, free], [1_000_000, 0, 100, 12, taxKind("coop5")],
  ] as const) {
    const monthly = monthlyForGoal(goal, start, rate, months, kind);
    assert.ok(payoutAfter(start, monthly, rate, months, kind) >= goal, `${goal} ${rate}% ${months}개월`);
    assert.ok(payoutAfter(start, monthly - 1, rate, months, kind) < goal, `${goal} ${rate}% ${months}개월에서 1원 적게`);
  }
});

test("처음 값: 3,000만 원을 3년에 연 3%로", () => {
  assert.equal(monthlyForGoal(30_000_000, 0, 3, 36, general), 801_056);
  // 수익률을 6%로 올려도 매달 넣을 돈은 3만 원쯤 줄 뿐이다(화면의 오해 풀이에 적은 값).
  const higher = monthlyForGoal(30_000_000, 0, 6, 36, general);
  assert.ok(801_056 - higher > 30_000 && 801_056 - higher < 35_000, String(higher));
});

test("가진 돈만으로 닿으면 더 넣지 않는다", () => {
  assert.equal(monthlyForGoal(10_000_000, 10_000_000, 3, 12, general), 0);
  assert.equal(monthlyForGoal(10_000_000, 9_800_000, 3, 12, general), 0);
  assert.equal(monthlyForGoal(10_000_000, 12_000_000, 0, 12, general), 0);
});

test("한 달이면 그 달에 넣은 돈에 한 달 치 이자만 붙는다", () => {
  assert.equal(Math.round(balanceAfter(0, 1_000_000, 12, 1)), 1_010_000);
  assert.equal(payoutAfter(0, 1_000_000, 12, 1, general), 1_000_000 + 10_000 - 1_540);
});

test("세금을 떼지 않으면 덜 넣어도 된다", () => {
  assert.ok(monthlyForGoal(30_000_000, 0, 3, 36, free) < monthlyForGoal(30_000_000, 0, 3, 36, general));
});

test("아주 큰 목표와 긴 기간", () => {
  const monthly = monthlyForGoal(1_000_000_000_000, 0, 5, 600, general);
  assert.ok(Number.isFinite(monthly) && monthly > 0);
  assert.ok(payoutAfter(0, monthly, 5, 600, general) >= 1_000_000_000_000);
});
