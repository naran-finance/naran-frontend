import { test } from "node:test";
import assert from "node:assert/strict";
import { levelPayment, schedule, summarize, type Repay } from "./loan.ts";

const METHODS: Repay[] = ["level", "principal", "bullet"];
const sumOf = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

test("원리금균등: 1억 원을 연 4.5%로 10년", () => {
  assert.equal(levelPayment(100_000_000, 4.5, 120), 1_036_384);
  const rows = schedule(100_000_000, 4.5, 120, "level");
  assert.deepEqual(rows[0], { month: 1, pay: 1_036_384, principal: 661_384, interest: 375_000, balance: 99_338_616 });
  // 마지막 달에 남은 끝수를 맞춘다.
  assert.equal(rows[119].balance, 0);
  assert.ok(Math.abs(rows[119].pay - 1_036_384) < 200);
});

test("원금균등은 원금이 같고 이자가 달마다 준다", () => {
  const rows = schedule(100_000_000, 4.5, 120, "principal");
  assert.equal(rows[0].principal, 833_333);
  assert.equal(rows[0].pay, 1_208_333);
  assert.ok(rows.every((row, index) => index === 0 || row.interest <= rows[index - 1].interest));
  assert.equal(summarize(rows).interest, 22_687_500);
});

test("만기일시는 이자만 내다가 마지막에 원금을 갚는다", () => {
  const rows = schedule(100_000_000, 4.5, 120, "bullet");
  assert.ok(rows.slice(0, 119).every(row => row.pay === 375_000 && row.principal === 0 && row.balance === 100_000_000));
  assert.equal(rows[119].pay, 100_375_000);
  assert.equal(summarize(rows).interest, 45_000_000);
});

test("어느 방식이든 갚은 원금의 합은 빌린 돈과 같고 끝에 남는 돈이 없다", () => {
  for (const [principal, rate, months] of [[100_000_000, 4.5, 120], [33_333_333, 7.77, 37], [1, 5, 600], [1_000_000_000_000, 100, 600], [5_000_000, 0, 7]]) {
    for (const how of METHODS) {
      const rows = schedule(principal, rate, months, how);
      assert.equal(rows.length, months);
      assert.equal(sumOf(rows.map(row => row.principal)), principal, `${how} ${principal} ${rate}% ${months}`);
      assert.equal(rows[rows.length - 1].balance, 0);
      assert.ok(rows.every(row => row.principal >= 0 && row.interest >= 0 && row.balance >= 0 && Number.isFinite(row.pay)));
      assert.equal(summarize(rows).total, principal + summarize(rows).interest);
    }
  }
});

test("이자 합계는 원금균등이 가장 적고 만기일시가 가장 많다", () => {
  const [level, even, bullet] = METHODS.map(how => summarize(schedule(250_000_000, 3.9, 360, how)).interest);
  assert.ok(even < level && level < bullet);
});

test("금리가 0%면 이자가 없고 원금만 나눠 갚는다", () => {
  assert.equal(levelPayment(12_000_000, 0, 12), 1_000_000);
  for (const how of METHODS) assert.equal(summarize(schedule(12_000_000, 0, 12, how)).interest, 0);
  assert.ok(schedule(12_000_000, 0, 12, "level").every(row => row.pay === 1_000_000));
});

test("기간이 한 달이면 세 방식이 같다", () => {
  for (const how of METHODS) {
    assert.deepEqual(schedule(10_000_000, 6, 1, how), [{ month: 1, pay: 10_050_000, principal: 10_000_000, interest: 50_000, balance: 0 }]);
  }
});

test("0원이나 0개월이면 표가 비어 있다", () => {
  assert.deepEqual(schedule(0, 4.5, 120, "level"), []);
  assert.deepEqual(schedule(100_000_000, 4.5, 0, "level"), []);
  assert.deepEqual(summarize([]), { first: 0, last: 0, highest: 0, interest: 0, total: 0 });
});
