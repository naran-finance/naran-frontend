import { test } from "node:test";
import assert from "node:assert/strict";
import { deposit, depositInterest } from "./deposit.ts";
import { taxKind } from "./rules.ts";

const general = taxKind("general");

test("단리 예금: 1,000만 원을 연 3%로 1년", () => {
  assert.deepEqual(deposit(10_000_000, 3, 12, "simple", general), { gross: 300_000, tax: 46_200, net: 253_800, payout: 10_253_800 });
});

test("기간이 한 달이거나 여섯 달이면 그만큼만 붙는다", () => {
  assert.equal(depositInterest(10_000_000, 3, 1, "simple"), 25_000);
  assert.equal(depositInterest(10_000_000, 3, 6, "simple"), 150_000);
  // 한 달이면 단리와 월복리가 같다.
  assert.equal(depositInterest(10_000_000, 3, 1, "monthly"), 25_000);
});

test("월복리는 달마다 이자가 원금에 더해진다", () => {
  // 10,000,000 × (1.0025^12 − 1) = 304,159.5…
  assert.equal(depositInterest(10_000_000, 3, 12, "monthly"), 304_159);
  assert.ok(depositInterest(10_000_000, 3, 120, "monthly") > depositInterest(10_000_000, 3, 120, "simple"));
});

test("이자의 원 미만은 버린다", () => {
  // 1,234,567 × 2.9% × 7 ÷ 12 = 20,884.7…
  assert.equal(depositInterest(1_234_567, 2.9, 7, "simple"), 20_884);
});

test("금리가 0%면 이자도 세금도 없다", () => {
  assert.deepEqual(deposit(10_000_000, 0, 12, "simple", general), { gross: 0, tax: 0, net: 0, payout: 10_000_000 });
  assert.deepEqual(deposit(10_000_000, 0, 12, "monthly", general), { gross: 0, tax: 0, net: 0, payout: 10_000_000 });
});

test("0원과 아주 큰 돈", () => {
  assert.equal(depositInterest(0, 3, 12, "simple"), 0);
  assert.deepEqual(deposit(1_000_000_000_000, 3.5, 12, "simple", general), {
    gross: 35_000_000_000, tax: 5_390_000_000, net: 29_610_000_000, payout: 1_029_610_000_000,
  });
  const long = deposit(1_000_000_000_000, 100, 600, "monthly", general);
  assert.ok(Number.isFinite(long.payout) && long.payout > 1_000_000_000_000);
});

test("세금 종류에 따라 받는 이자가 달라진다", () => {
  assert.equal(deposit(10_000_000, 3, 12, "simple", taxKind("free")).net, 300_000);
  assert.equal(deposit(10_000_000, 3, 12, "simple", taxKind("coop")).net, 295_800);
  assert.equal(deposit(10_000_000, 3, 12, "simple", taxKind("coop5")).net, 282_300);
  assert.equal(deposit(10_000_000, 3, 12, "simple", taxKind("coop9")).net, 271_500);
});
