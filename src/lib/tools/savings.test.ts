import { test } from "node:test";
import assert from "node:assert/strict";
import { deposit } from "./deposit.ts";
import { taxKind, withhold } from "./rules.ts";
import { interestOfDeposit, savingsInterest } from "./savings.ts";

test("단리 적금: 매달 30만 원을 연 5%로 1년", () => {
  // 30만 × 5% ÷ 12 × (12 × 13 ÷ 2) = 97,500원
  const gross = savingsInterest(300_000, 5, 12, "simple");
  assert.equal(gross, 97_500);
  assert.equal(gross - withhold(gross, taxKind("general")).total, 82_490);
});

test("적금 이자는 넣은 돈 전체에 금리를 곱한 값의 절반쯤이다", () => {
  const gross = savingsInterest(300_000, 5, 12, "simple");
  const whole = deposit(3_600_000, 5, 12, "simple", taxKind("free")).gross;
  assert.equal(whole, 180_000);
  // (개월 수 + 1) ÷ (개월 수 × 2) = 13 ÷ 24
  assert.equal(gross / whole, 13 / 24);
});

test("넣은 차례마다 이자가 붙는 달이 다르다", () => {
  assert.equal(interestOfDeposit(300_000, 5, 12, 1, "simple"), 15_000);
  assert.equal(interestOfDeposit(300_000, 5, 12, 12, "simple"), 1_250);
  assert.equal(interestOfDeposit(300_000, 5, 12, 13, "simple"), 0);
  const each = Array.from({ length: 12 }, (_, index) => interestOfDeposit(300_000, 5, 12, index + 1, "simple"));
  assert.equal(each.reduce((sum, value) => sum + value, 0), 97_500);
});

test("월복리 적금은 단리보다 조금 많다", () => {
  assert.equal(savingsInterest(300_000, 5, 12, "monthly"), 99_005);
  const each = Array.from({ length: 12 }, (_, index) => interestOfDeposit(300_000, 5, 12, index + 1, "monthly"));
  assert.equal(Math.floor(each.reduce((sum, value) => sum + value, 0)), 99_005);
});

test("한 달만 넣으면 한 달 치 이자다", () => {
  assert.equal(savingsInterest(300_000, 5, 1, "simple"), 1_250);
  assert.equal(savingsInterest(300_000, 5, 1, "monthly"), 1_250);
});

test("금리 0%, 0원, 아주 큰 값", () => {
  assert.equal(savingsInterest(300_000, 0, 12, "simple"), 0);
  assert.equal(savingsInterest(300_000, 0, 12, "monthly"), 0);
  assert.equal(savingsInterest(0, 5, 12, "simple"), 0);
  // 1조 원씩 50년: 1조 × 5% ÷ 12 × (600 × 601 ÷ 2). 이만큼 크면 소수 계산의 끝자리가 1원쯤 흔들릴 수 있다.
  assert.ok(Math.abs(savingsInterest(1_000_000_000_000, 5, 600, "simple") - 751_250_000_000_000) <= 1);
  assert.ok(Number.isFinite(savingsInterest(1_000_000_000_000, 100, 600, "monthly")));
});

test("이자의 원 미만은 버린다", () => {
  // 123,456 × 3.3% ÷ 12 × 6 = 2,037.02…
  assert.equal(savingsInterest(123_456, 3.3, 3, "simple"), 2_037);
});
