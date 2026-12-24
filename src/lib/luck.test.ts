import assert from "node:assert/strict";
import { test } from "node:test";
import { CHANCE, hitChances, luckBand, roundsToTell, standing } from "./luck.ts";

test("확률을 모두 더하면 1이고 손으로 센 값과 같다", () => {
  const three = hitChances(3);
  [8 / 27, 12 / 27, 6 / 27, 1 / 27].forEach((expected, hits) => assert.ok(Math.abs(three[hits] - expected) < 1e-12));
  for (const total of [0, 1, 20, 500, 2000]) {
    assert.ok(Math.abs(hitChances(total).reduce((sum, value) => sum + value, 0) - 1) < 1e-9, `${total}번`);
  }
});

test("흔한 범위는 95% 이상을 담고 양쪽 끝을 2.5% 넘게 버리지 않는다", () => {
  for (const total of [1, 2, 3, 5, 10, 20, 50, 100, 300]) {
    const { low, high } = luckBand(total);
    const chances = hitChances(total);
    const sum = (from: number, to: number) => chances.slice(from, to).reduce((all, value) => all + value, 0);
    assert.ok(low <= total * CHANCE && total * CHANCE <= high, `${total}번의 평균이 범위 안에 있다`);
    assert.ok(sum(0, low) <= 0.025 && sum(high + 1, total + 1) <= 0.025);
    // 한 칸만 더 좁혀도 2.5%를 넘게 버린다.
    assert.ok(sum(0, low + 1) > 0.025 && sum(high, total + 1) > 0.025);
  }
  assert.deepEqual(luckBand(20), { low: 3, high: 11 });
});

test("몇 번 안 풀었을 때는 다 맞혀도 우연의 범위 안이다", () => {
  assert.equal(standing(3, luckBand(3)), "within");
  assert.equal(standing(4, luckBand(4)), "above");
  assert.equal(standing(0, luckBand(5)), "within");
  assert.equal(standing(0, luckBand(20)), "below");
  assert.equal(standing(12, luckBand(20)), "above");
  assert.deepEqual(luckBand(0), { low: 0, high: 0 });
  assert.equal(standing(0, luckBand(0)), "within");
});

test("정답률이 우연에 가까울수록 더 많이 풀어야 가려진다", () => {
  assert.equal(roundsToTell(0, 0), null);
  assert.equal(roundsToTell(9, 3), null);
  const half = roundsToTell(10, 5)!;
  const forty = roundsToTell(10, 4)!;
  assert.ok(half > 10 && half < 60, `${half}`);
  assert.ok(forty > 100 && forty > half, `${forty}`);
  assert.equal(roundsToTell(20, 12), 20);
});
