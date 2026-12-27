import { test } from "node:test";
import assert from "node:assert/strict";
import { recoveryNeeded, yearsToRecover } from "./loss.ts";

const near = (actual: number, expected: number, slack = 0.005) => assert.ok(Math.abs(actual - expected) <= slack, `${actual} ≠ ${expected}`);

test("잃은 비율보다 더 올라야 원금이다", () => {
  near(recoveryNeeded(30), 42.857, 0.001);
  near(recoveryNeeded(10), 11.111, 0.001);
  assert.equal(recoveryNeeded(20), 25);
  assert.equal(recoveryNeeded(50), 100);
  near(recoveryNeeded(90), 900, 1e-9);
});

test("필요한 수익률만큼 오르면 정확히 원금이 된다", () => {
  for (const loss of [1, 12.5, 30, 66.6, 99]) {
    near(1_000_000 * (1 - loss / 100) * (1 + recoveryNeeded(loss) / 100), 1_000_000, 1e-6);
  }
});

test("잃지 않았으면 0이고, 모두 잃으면 회복할 수 없다", () => {
  assert.equal(recoveryNeeded(0), 0);
  assert.equal(recoveryNeeded(100), Infinity);
  assert.equal(yearsToRecover(0, 5), 0);
  assert.equal(yearsToRecover(100, 5), null);
});

test("해마다 같은 수익률로 회복하는 데 걸리는 해", () => {
  // 절반을 잃고 연 100%면 1년, 연 5%면 14.2년
  near(yearsToRecover(50, 100) ?? 0, 1, 1e-9);
  near(yearsToRecover(50, 5) ?? 0, 14.21);
  near(yearsToRecover(30, 5) ?? 0, 7.31);
});

test("수익률이 0%면 회복하지 못한다", () => {
  assert.equal(yearsToRecover(30, 0), null);
});
