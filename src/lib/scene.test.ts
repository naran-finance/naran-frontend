import assert from "node:assert/strict";
import { test } from "node:test";
import type { ScenePoint } from "../api/scenes";
import { closeMoves, evenMoves, exchangeWon, extremes, knownAt, loanCost, movedShare, movesOf, openedLine, readTerms, startTerms } from "./scene.ts";

/** 손으로 지은 주간 값. 실제 기록이 아니다. */
const week = (index: number) => new Date(Date.UTC(2020, 0, 3 + index * 7)).toISOString().slice(0, 10);
const points = (values: number[], seconds: (number | null)[] = []): ScenePoint[] =>
  values.map((value, index) => ({ date: week(index), value, second: seconds[index] ?? null }));
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test("판단마다 새로 옮긴 몫만 세고, 남은 몫은 끝나는 날에 옮긴다", () => {
  const moves = movesOf([{ at: 1, share: 0 }, { at: 3, share: 0.5 }, { at: 5, share: 0.5 }]);
  assert.deepEqual(moves, [{ at: 3, share: 0.5 }]);
  assert.deepEqual(closeMoves(moves, 9), [{ at: 3, share: 0.5 }, { at: 9, share: 0.5 }]);
  const full = movesOf([{ at: 1, share: 0.5 }, { at: 3, share: 1 }]);
  assert.deepEqual(closeMoves(full, 9), full);
});

test("살 때는 비용만큼 더 내고 팔 때는 비용만큼 덜 받는다", () => {
  const values = points([1000, 1200]);
  const moves = [{ at: 0, share: 0.5 }, { at: 1, share: 0.5 }];
  near(exchangeWon(values, moves, { amount: 100, feePct: 1 }, "BUY_FOREIGN"), 110_000 * 1.01);
  near(exchangeWon(values, moves, { amount: 100, feePct: 1 }, "SELL_FOREIGN"), 110_000 * 0.99);
});

test("매주 나눠 옮기면 그동안의 평균 값이 된다", () => {
  const values = points([900, 1000, 1100, 1500]);
  const even = evenMoves(1, 3);
  near(movedShare(even), 1);
  near(exchangeWon(values, even, { amount: 1, feePct: 0 }, "BUY_FOREIGN"), 1200);
  assert.deepEqual(extremes(values, 1, 3), { low: 1, high: 3 });
});

test("고정한 몫은 그날의 금리로, 남은 몫은 변동금리로 이자가 붙는다", () => {
  const values = points([3, 4, 5], [1, 2, 9]);
  const terms = { principal: 36_500, marginPct: 0, feePct: 1 };
  // 첫 주 1%, 둘째 주 2%. 마지막 주의 금리는 아직 이자가 되지 않는다.
  near(loanCost(values, 0, 2, [], terms).total, 7 + 14);
  // 첫 주는 변동 1%, 둘째 주부터 절반을 4%에 고정한다.
  const half = loanCost(values, 0, 2, [{ at: 1, share: 0.5 }], terms);
  near(half.interest, 7 + 21);
  near(half.fee, 182.5);
  near(half.total, 210.5);
});

test("가산금리는 변동과 고정에 똑같이 붙어 둘의 차이를 바꾸지 않는다", () => {
  const values = points([3, 4, 5], [1, 2, 9]);
  const gap = (marginPct: number) => {
    const terms = { principal: 1000, marginPct, feePct: 0 };
    return loanCost(values, 0, 2, [{ at: 0, share: 1 }], terms).total - loanCost(values, 0, 2, [], terms).total;
  };
  near(gap(0), gap(3));
});

test("변동금리가 빠진 주에는 앞 주의 금리를 쓴다", () => {
  const terms = { principal: 36_500, marginPct: 0, feePct: 0 };
  near(loanCost(points([3, 3, 3], [1, null, 5]), 0, 2, [], terms).interest, 14);
});

test("그날 알 수 있던 것에는 그 뒤의 값이 섞이지 않는다", () => {
  const values = Array.from({ length: 70 }, (_, index) => 1000 + index);
  const known = knownAt(points(values), 60);
  assert.deepEqual(knownAt(points([...values.slice(0, 61), 1, 99_999]), 60), known);
  assert.equal(known.high, 1060);
  assert.equal(known.low, 1008);
  assert.equal(known.yearAgo?.value, 1008);
  assert.equal(knownAt(points(values), 10).yearAgo, null);
});

test("여는 도중에는 열린 칸까지만 그린다", () => {
  const line = openedLine(points([10, 20, 40]), 1.5, point => point.value);
  assert.deepEqual(line, [{ x: 0, y: 10 }, { x: 1, y: 20 }, { x: 1.5, y: 30 }]);
  assert.equal(openedLine(points([10, 20, 40]), 2, point => point.value).length, 3);
  assert.deepEqual(openedLine(points([10, 20]), 1, point => point.second), []);
});

test("저장해 둔 숫자가 깨졌거나 범위를 벗어나면 처음 값을 쓴다", () => {
  assert.deepEqual(readTerms(null, "BUY_FOREIGN"), startTerms("BUY_FOREIGN"));
  assert.deepEqual(readTerms("{", "FIX_LOAN"), startTerms("FIX_LOAN"));
  assert.deepEqual(readTerms("null", "FIX_LOAN"), startTerms("FIX_LOAN"));
  assert.deepEqual(readTerms('{"amount":500,"feePct":99}', "BUY_FOREIGN"), { ...startTerms("BUY_FOREIGN"), amount: 500 });
});
