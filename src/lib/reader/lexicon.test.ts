import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLexicon, fold, namesOf } from "./lexicon.ts";
import { TERMS } from "./terms.fixture.ts";

const keysOf = (slug: string) => namesOf(TERMS.find(term => term.slug === slug)!).map(name => name.key);

test("용어 이름과 풀어 쓴 이름, 다른 이름을 띄어쓰기 없이 소문자로 모은다", () => {
  assert.deepEqual(keysOf("per"), ["per", "주가수익비율", "p/e", "피이알", "price-to-earningsratio"]);
  assert.deepEqual(keysOf("treasury-yield"), ["국채금리", "국고채금리", "채권수익률", "국채수익률", "10년물", "3년물", "채권금리", "미국채10년물", "treasuryyield"]);
});

test("두 글자 이하의 다른 이름은 따로 적어 둔 것만 받는다", () => {
  // "퍼", "PE", "숏", "콜", "괴리"는 받지 않고 "금리", "연준"은 받는다.
  assert.equal(keysOf("per").includes("퍼"), false);
  assert.equal(keysOf("per").includes("pe"), false);
  assert.equal(keysOf("short-selling").includes("숏"), false);
  assert.equal(keysOf("call-option").includes("콜"), false);
  assert.equal(keysOf("premium-discount").includes("괴리"), false);
  assert.equal(keysOf("base-rate").includes("금리"), true);
  assert.equal(keysOf("fomc").includes("연준"), true);
});

test("소문자 영어 낱말 하나와 넓은 말은 받지 않는다", () => {
  assert.equal(keysOf("short-selling").includes("short"), false);
  assert.equal(keysOf("call-option").includes("call"), false);
  assert.equal(keysOf("ev-ebitda").includes("기업가치"), false);
  assert.equal(keysOf("operating-margin").includes("이익률"), false);
});

test("용어 이름은 두 글자여도 받는다", () => {
  assert.equal(keysOf("compound-interest")[0], "복리");
  assert.equal(keysOf("capital-reduction")[0], "감자");
});

test("영어 이름은 두 낱말이 넘는 풀이름만 받고 괄호 안은 뺀다", () => {
  assert.equal(keysOf("exchange-rate").includes("exchangerate"), true);
  assert.equal(keysOf("futures").includes("futures"), false);
  assert.equal(keysOf("kospi").some(key => key.includes("composite")), false);
});

test("쉼표나 빗금으로 묶어 적은 이름은 하나씩 나눈다", () => {
  assert.equal(keysOf("dividend").includes("현금배당"), true);
  assert.equal(keysOf("dividend").includes("주식배당"), true);
  assert.equal(keysOf("kospi").includes("유가증권시장"), true);
  assert.equal(keysOf("kospi").includes("코스피지수"), true);
  // "EV/EBITDA"와 "원/달러"의 빗금은 나누지 않는다.
  assert.equal(keysOf("ev-ebitda")[0], "ev/ebitda");
  assert.equal(keysOf("exchange-rate").includes("원/달러환율"), true);
});

test("짧은 영어 약어만 대소문자를 가린다", () => {
  const names = namesOf(TERMS.find(term => term.slug === "etf")!);
  assert.equal(names.find(name => name.key === "etf")?.cased, true);
  assert.equal(names.find(name => name.key === "exchange-tradedfund")?.cased, false);
  assert.equal(namesOf({ slug: "x", term: "EBITDA" })[0].cased, false);
});

test("띄어 적힌 자리를 기억한다", () => {
  const names = namesOf(TERMS.find(term => term.slug === "call-option")!);
  assert.deepEqual(names.find(name => name.key === "콜매수")?.breaks, [1]);
  assert.deepEqual(names.find(name => name.key === "콜옵션")?.breaks, []);
});

test("같은 이름을 두 용어가 쓰면 더 믿을 만한 쪽을 고르고, 같으면 버린다", () => {
  const lexicon = buildLexicon(TERMS);
  const all = [...lexicon.byHead.values()].flat();
  assert.equal(all.length, lexicon.size);
  // "코스피200"은 코스피200 용어의 이름이고, 코스피의 다른 이름이 아니다.
  assert.equal(all.find(name => name.key === "코스피200")?.slug, "kospi200");
  assert.equal(all.some(name => name.key === "곱버스"), false);
  assert.equal(new Set(all.map(name => name.key)).size, all.length);
});

test("같은 칸에서는 긴 이름이 앞에 온다", () => {
  const bucket = buildLexicon(TERMS).byHead.get("국채")!;
  assert.ok(bucket.length >= 2);
  const lengths = bucket.map(name => name.key.length);
  assert.deepEqual(lengths, [...lengths].sort((a, b) => b - a));
});

test("소문자로 바꿔도 글자 수가 달라지지 않는다", () => {
  for (const text of ["PER와 ETF", "İstanbul", "ǅ", "ẞ"]) assert.equal(fold(text).length, text.length, text);
});
