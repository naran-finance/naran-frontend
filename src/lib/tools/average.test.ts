import { test } from "node:test";
import assert from "node:assert/strict";
import { averagePrice, averageTool } from "./average.ts";
import { compute } from "./defs.ts";
import { initialValues, problems } from "./fields.ts";

test("평균 단가는 수량으로 무게를 둔다", () => {
  assert.deepEqual(averagePrice([{ price: 70_000, count: 10 }, { price: 60_000, count: 10 }]), { count: 20, cost: 1_300_000, average: 65_000 });
  // 화면의 오해 풀이에 적은 값: 70,000원에 10주, 60,000원에 30주면 62,500원이다.
  assert.equal(averagePrice([{ price: 70_000, count: 10 }, { price: 60_000, count: 30 }]).average, 62_500);
});

test("한 번만 샀으면 그 가격이고, 산 것이 없으면 0이다", () => {
  assert.equal(averagePrice([{ price: 12_345, count: 7 }]).average, 12_345);
  assert.deepEqual(averagePrice([]), { count: 0, cost: 0, average: 0 });
});

test("처음 값의 결과: 손실이면 본전까지 필요한 수익률을 보여 준다", () => {
  const outcome = compute(averageTool, initialValues(averageTool.fields));
  assert.ok(outcome);
  assert.match(outcome.sentence, /평균 65,000원/);
  assert.match(outcome.sentence, /60,000원 손실/);
  assert.deepEqual(outcome.stats.map(stat => stat.label), ["평균 단가", "산 금액 합계", "평가 손익", "본전까지 필요한 수익률"]);
  assert.deepEqual(outcome.figure.series[1].values, [70_000, 65_000]);
});

test("이익이면 본전 칸이 없고, 같으면 손익이 없다고 말한다", () => {
  const gain = compute(averageTool, { lots: "70000x10-60000x10", now: 80_000 });
  assert.ok(gain);
  assert.match(gain.sentence, /300,000원 이익/);
  assert.equal(gain.stats.length, 3);
  const even = compute(averageTool, { lots: "70000x10-60000x10", now: 65_000 });
  assert.match(even?.sentence ?? "", /손익이 없어요/);
});

test("빈 줄은 빼고 셈하고, 반만 채운 줄은 고치라고 알려 준다", () => {
  const outcome = compute(averageTool, { lots: "70000x10-x-60000x10", now: 62_000 });
  assert.ok(outcome);
  assert.equal(outcome.figure.labels.length, 2);
  assert.match(problems(averageTool.fields, { lots: "70000x10-60000x", now: 62_000 }).lots, /2번째 줄에 가격과 수량을 모두/);
  assert.match(problems(averageTool.fields, { lots: "x", now: 62_000 }).lots, /한 줄 이상/);
  assert.equal(compute(averageTool, { lots: "x", now: 62_000 }), null);
});

test("열 줄을 가장 큰 값으로 채워도 결과가 온전하다", () => {
  const lots = Array.from({ length: 10 }, () => "1000000000x1000000000").join("-");
  const outcome = compute(averageTool, { lots, now: 1_000_000_000 });
  assert.ok(outcome);
  const text = JSON.stringify(outcome);
  for (const bad of ["NaN", "Infinity", "undefined", "null"]) assert.ok(!text.includes(bad), bad);
});
