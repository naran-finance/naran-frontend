import assert from "node:assert/strict";
import { test } from "node:test";
import { aheadText, futureOf, heightRange, movedText, openedAt, openedPoints, periodText, REVEAL_MS, ruleText, scaled, signedChange, trailing, unscaled, weeksFrom } from "./predictRound.ts";

test("실제 기록은 주로, 예시 시세는 거래일로 센다", () => {
  assert.equal(aheadText(10, "WEEK"), "2주 뒤");
  assert.equal(aheadText(10, "DAY"), "10일 뒤");
});

test("채점 기준과 움직인 크기를 재는 방법에 맞게 적는다", () => {
  assert.equal(ruleText("UP", "PERCENT", 1), "1% 넘게 오름");
  assert.equal(ruleText("FLAT", "POINT", 0.1), "위아래 0.1%p 안");
  assert.equal(movedText(3.214, "PERCENT"), "3.21% 올랐어요");
  assert.equal(movedText(-0.15, "POINT"), "0.15%p 내렸어요");
  assert.equal(movedText(0.004, "PERCENT"), "그대로였어요");
  assert.equal(signedChange(-0.15, "POINT"), "−0.15%p");
  assert.equal(signedChange(-0.001, "PERCENT"), "0.00%");
});

test("바꾼 값은 실제 값으로 되돌아온다", () => {
  assert.equal(scaled(1300, 1000, "PERCENT"), 130);
  assert.ok(Math.abs(unscaled(scaled(1234.5, 1100, "PERCENT"), 1100, "PERCENT") - 1234.5) < 1e-9);
  assert.ok(Math.abs(unscaled(scaled(3.2, 4.1, "POINT"), 4.1, "POINT") - 3.2) < 1e-9);
});

test("뒤 구간은 지금에서 시작하고, 실제 구간이면 끝까지 온다", () => {
  const result = { correct: true, actual: "UP", changePct: 10, code: "USD_KRW", name: "원/달러 환율", from: "2008-09-12", to: "2008-09-19", closes: [1000, 1100], sample: false, recorded: null, reveal: null } as const;
  assert.deepEqual(futureOf({ ...result, closes: [...result.closes] }, "PERCENT").map(Math.round), [100, 110]);
  const reveal = { unit: "원", now: 1, judged: 2, sourceId: "FRB_H10", sourceName: "", sourceUrl: "", points: [900, 1000, 1100, 1200].map(value => ({ date: "", value })) };
  assert.deepEqual(futureOf({ ...result, closes: [...result.closes], reveal }, "PERCENT").map(Math.round), [100, 110, 120]);
});

test("맞힌 날에서 잠깐 멈췄다가 끝까지 연다", () => {
  const { toJudged, hold, toEnd } = REVEAL_MS;
  assert.equal(openedAt(0, 2, 13), 0);
  assert.equal(openedAt(toJudged / 2, 2, 13), 1);
  assert.equal(openedAt(toJudged + hold / 2, 2, 13), 2);
  assert.equal(openedAt(toJudged + hold + toEnd, 2, 13), 13);
  assert.equal(openedAt(1e9, 2, 13), 13);
  // 예시 시세는 맞힌 날이 끝이다.
  assert.equal(openedAt(toJudged, 10, 10), 10);
  let before = 0;
  for (let ms = 0; ms < 4000; ms += 16) {
    const now = openedAt(ms, 3, 13);
    assert.ok(now >= before);
    before = now;
  }
});

test("칸 사이에서는 이은 선 위의 점까지 그리고, 아직 열리지 않은 값은 쓰지 않는다", () => {
  assert.deepEqual(openedPoints([100, 110, 90], 0), [{ x: 0, y: 100 }]);
  assert.deepEqual(openedPoints([100, 110, 90], 0.5), [{ x: 0, y: 100 }, { x: 0.5, y: 105 }]);
  assert.deepEqual(openedPoints([100, 110, 90], 2).length, 3);
  assert.deepEqual(openedPoints([100, 110, 90], 9).length, 3);
  assert.deepEqual(heightRange([100, 110], "PERCENT"), [99, 111]);
  assert.deepEqual(trailing([1, 2, 3, 4], 3), [{ index: 2, y: 2 }, { index: 3, y: 3 }]);
});

test("구간과 사건의 자리", () => {
  assert.equal(periodText("2008-09-12", "2008-12-12"), "2008년 9월부터 석 달");
  assert.equal(weeksFrom("2008-09-12", "2008-09-26"), 2);
  assert.ok(weeksFrom("2008-09-12", "2008-09-01") < 0);
});
