import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FINANCIAL_INCOME_LIMIT, INTEREST_TAXES, RULES_AS_OF, SOURCES, overLimitNote, taxKind, taxLines, taxPercent, withhold, withholdForeign,
} from "./rules.ts";

test("일반과세는 소득세 14%와 지방소득세 1.4%를 뗀다", () => {
  const general = taxKind("general");
  assert.equal(taxPercent(general), 15.4);
  assert.deepEqual(withhold(300_000, general), { income: 42_000, local: 4_200, rural: 0, total: 46_200 });
  // 배당금 10만 원이면 84,600원이 들어온다.
  assert.equal(100_000 - withhold(100_000, general).total, 84_600);
});

test("세금은 세금마다 10원 미만을 버린다", () => {
  // 97,500원 × 14% = 13,650원, 그 10%는 1,365원이라 1,360원이 된다.
  assert.deepEqual(withhold(97_500, taxKind("general")), { income: 13_650, local: 1_360, rural: 0, total: 15_010 });
  // 12,345원 × 14% = 1,728.3원 → 1,720원, 그 10%는 172원 → 170원
  assert.deepEqual(withhold(12_345, taxKind("general")), { income: 1_720, local: 170, rural: 0, total: 1_890 });
  // 이자가 아주 적으면 세금이 10원도 안 돼 떼지 않는다.
  assert.equal(withhold(50, taxKind("general")).total, 0);
});

test("비과세와 조합 예탁금의 세율", () => {
  assert.equal(taxPercent(taxKind("free")), 0);
  assert.equal(withhold(1_000_000, taxKind("free")).total, 0);
  // 조합 예탁금: 소득세를 깎아 준 만큼(14%와의 차이)의 10%가 농어촌특별세이고 지방소득세는 없다.
  assert.equal(taxPercent(taxKind("coop")), 1.4);
  assert.deepEqual(withhold(1_000_000, taxKind("coop")), { income: 0, local: 0, rural: 14_000, total: 14_000 });
  assert.equal(taxPercent(taxKind("coop5")), 5.9);
  assert.deepEqual(withhold(1_000_000, taxKind("coop5")), { income: 50_000, local: 0, rural: 9_000, total: 59_000 });
  assert.equal(taxPercent(taxKind("coop9")), 9.5);
  assert.deepEqual(withhold(1_000_000, taxKind("coop9")), { income: 90_000, local: 0, rural: 5_000, total: 95_000 });
});

test("0원과 음수와 아주 큰 이자", () => {
  assert.equal(withhold(0, taxKind("general")).total, 0);
  assert.equal(withhold(-500, taxKind("general")).total, 0);
  assert.deepEqual(withhold(35_000_000_000, taxKind("general")), { income: 4_900_000_000, local: 490_000_000, rural: 0, total: 5_390_000_000 });
});

test("모르는 이름은 일반과세로 본다", () => {
  assert.equal(taxKind("없는 것").id, "general");
});

test("외국에서 먼저 뗀 세금만큼은 국내에서 다시 떼지 않는다", () => {
  // 외국에서 15%를 뗐으면 국내 14%보다 많아 더 떼지 않는다.
  assert.deepEqual(withholdForeign(100_000, 0.15), { foreign: 15_000, income: 0, local: 0, rural: 0, total: 15_000 });
  // 외국에서 10%만 뗐으면 모자란 4%와 그 10%를 국내에서 더 뗀다.
  assert.deepEqual(withholdForeign(100_000, 0.1), { foreign: 10_000, income: 4_000, local: 400, rural: 0, total: 14_400 });
  // 외국에서 떼지 않았으면 국내 세율 그대로다.
  assert.equal(withholdForeign(100_000, 0).total, 15_400);
});

test("세금을 풀어 쓴 줄", () => {
  assert.deepEqual(taxLines(300_000, taxKind("general")), [
    "소득세 = 이자 300,000원 × 14% = 42,000원 (10원 미만 버림)",
    "지방소득세 = 소득세 42,000원 × 10% = 4,200원 (10원 미만 버림)",
    "세금 합계 = 46,200원",
  ]);
  assert.deepEqual(taxLines(300_000, taxKind("free")), ["비과세라서 이자에서 떼는 세금이 없어요."]);
  assert.deepEqual(taxLines(1_000_000, taxKind("coop5")), [
    "소득세 = 이자 1,000,000원 × 5% = 50,000원 (10원 미만 버림)",
    "농어촌특별세 = 이자 1,000,000원 × 0.9% = 9,000원 (10원 미만 버림)",
    "세금 합계 = 59,000원",
  ]);
});

test("종합과세 기준을 넘을 때만 알린다", () => {
  assert.deepEqual(overLimitNote(FINANCIAL_INCOME_LIMIT, "이자"), []);
  const [note] = overLimitNote(FINANCIAL_INCOME_LIMIT + 1, "배당금");
  assert.match(note, /^배당금이 2,000만 원이에요\. .*2,000만 원을 넘으면/);
  assert.match(overLimitNote(30_000_000, "이자")[0], /^이자가 3,000만 원이에요/);
});

test("세율마다 설명이 있고 출처는 법령과 공공기관 주소다", () => {
  assert.match(RULES_AS_OF, /^\d{4}-\d{2}-\d{2}$/);
  for (const kind of INTEREST_TAXES) assert.ok(kind.note.length > 20, kind.id);
  assert.equal(new Set(INTEREST_TAXES.map(kind => kind.id)).size, INTEREST_TAXES.length);
  for (const source of Object.values(SOURCES)) assert.match(source.url, /^https:\/\/www\.(law\.go\.kr|bok\.or\.kr)\//, source.name);
});
