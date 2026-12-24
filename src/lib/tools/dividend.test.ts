import { test } from "node:test";
import assert from "node:assert/strict";
import { compute } from "./defs.ts";
import { dividendTool } from "./dividend.ts";
import { withholdForeign } from "./rules.ts";

const run = (values: Record<string, number | string>) => {
  const outcome = compute(dividendTool, { where: "domestic", amount: 1_000_000, foreign: 15, ...values });
  assert.ok(outcome);
  return outcome;
};

test("국내 배당은 15.4%를 떼고 받는다", () => {
  const outcome = run({});
  assert.equal(outcome.stats[0].value, "846,000원");
  assert.equal(outcome.stats[1].value, "154,000원");
  assert.deepEqual(outcome.figure.series[0].values, [1_000_000, 140_000, 14_000, 846_000]);
});

test("현지에서 14% 이상 뗐으면 국내에서 더 떼지 않는다", () => {
  assert.deepEqual(withholdForeign(1_000_000, 0.15), { foreign: 150_000, income: 0, local: 0, rural: 0, total: 150_000 });
  const outcome = run({ where: "foreign" });
  assert.equal(outcome.stats[0].value, "850,000원");
  assert.match(outcome.sentence, /국내에서 더 떼는 세금은 없어요/);
});

test("현지 세율이 14%보다 낮으면 차이와 지방소득세를 국내에서 뗀다", () => {
  // 현지 10%: 국내 소득세 4%(40,000원)와 지방소득세 4,000원
  assert.deepEqual(withholdForeign(1_000_000, 0.1), { foreign: 100_000, income: 40_000, local: 4_000, rural: 0, total: 144_000 });
  const outcome = run({ where: "foreign", foreign: 10 });
  assert.equal(outcome.stats[0].value, "856,000원");
  // 현지에서 떼지 않으면 국내 주식과 같다.
  assert.equal(run({ where: "foreign", foreign: 0 }).stats[0].value, "846,000원");
});

test("세금은 10원 미만을 버린다", () => {
  // 12,345원: 소득세 1,728.3 → 1,720원, 지방소득세 172 → 170원
  const outcome = run({ amount: 12_345 });
  assert.deepEqual(outcome.figure.series[0].values, [12_345, 1_720, 170, 10_455]);
});

test("아주 작은 배당금에는 세금이 붙지 않는다", () => {
  assert.equal(run({ amount: 50 }).stats[0].value, "50원");
  assert.equal(run({ amount: 1 }).stats[1].value, "0원");
});

test("한 해 2,000만 원을 넘으면 종합과세를 알린다", () => {
  assert.deepEqual(run({ amount: 20_000_000 }).cautions, []);
  const over = run({ amount: 20_000_001 });
  assert.equal(over.cautions?.length, 1);
  assert.match(over.cautions?.[0] ?? "", /금융소득종합과세/);
});

test("해외 주식을 고르지 않으면 현지 세율 칸의 값은 보지 않는다", () => {
  const outcome = compute(dividendTool, { where: "domestic", amount: 1_000_000, foreign: 999 });
  assert.equal(outcome?.stats[0].value, "846,000원");
  assert.equal(compute(dividendTool, { where: "foreign", amount: 1_000_000, foreign: 999 }), null);
});
