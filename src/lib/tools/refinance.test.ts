import { test } from "node:test";
import assert from "node:assert/strict";
import { prepaymentFee, refinance } from "./refinance.ts";

test("중도상환수수료는 3년에서 남은 기간만큼만 낸다", () => {
  // 1억 × 0.7% × 24 ÷ 36 = 466,666.6…
  assert.equal(prepaymentFee(100_000_000, 0.7, 12), 466_666);
  assert.equal(prepaymentFee(100_000_000, 1.2, 0), 1_200_000);
  assert.equal(prepaymentFee(100_000_000, 1.2, 18), 600_000);
});

test("대출받은 지 3년이 지나면 중도상환수수료가 없다", () => {
  assert.equal(prepaymentFee(100_000_000, 1.2, 36), 0);
  assert.equal(prepaymentFee(100_000_000, 1.2, 120), 0);
  assert.equal(prepaymentFee(100_000_000, 0, 0), 0);
});

test("처음 값: 드는 돈을 8개월 만에 되찾는다", () => {
  const result = refinance(100_000_000, 5, 4.2, 120, "level", 0.7, 12, 0);
  assert.equal(result.costs, 466_666);
  assert.equal(result.net[0], -466_666);
  assert.equal(result.breakEven, 8);
  assert.ok(result.net[7] <= 0 && result.net[8] > 0);
  // 쌓인 손익의 끝은 이자 차이에서 드는 돈을 뺀 값이다.
  assert.equal(result.net[120], result.before.interest - result.after.interest - result.costs);
});

test("만기일시는 달마다 같은 이자를 아낀다", () => {
  // 1억 × (5% − 4%) ÷ 12 = 83,333원씩
  const result = refinance(100_000_000, 5, 4, 24, "bullet", 0, 40, 500_000);
  assert.equal(result.fee, 0);
  assert.equal(result.before.first - result.after.first, 83_333);
  // 500,000 ÷ 83,333 = 6.0…, 일곱째 달에 넘는다.
  assert.equal(result.breakEven, 7);
});

test("금리 차이가 작고 기간이 짧으면 되찾지 못한다", () => {
  const result = refinance(100_000_000, 5, 4.9, 6, "level", 1.2, 0, 0);
  assert.equal(result.breakEven, null);
  assert.ok(result.net[6] < 0);
});

test("새 금리가 낮지 않으면 이득이 없다", () => {
  assert.equal(refinance(100_000_000, 4, 5, 120, "level", 0, 40, 0).breakEven, null);
  const same = refinance(100_000_000, 4, 4, 120, "principal", 0, 40, 0);
  assert.equal(same.breakEven, null);
  assert.equal(same.net[120], 0);
});

test("드는 돈이 없으면 첫 달부터 이득이다", () => {
  assert.equal(refinance(100_000_000, 5, 4, 120, "level", 0.7, 36, 0).breakEven, 1);
});

test("금리 0%와 한 달짜리", () => {
  const free = refinance(10_000_000, 3, 0, 12, "level", 0, 0, 0);
  assert.equal(free.after.interest, 0);
  const month = refinance(10_000_000, 6, 3, 1, "level", 0, 36, 0);
  assert.deepEqual(month.net, [0, 25_000]);
});
