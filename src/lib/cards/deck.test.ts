import assert from "node:assert/strict";
import { test } from "node:test";
import type { WrongAnswerSummary } from "../../api/types";
import { deckValue, hideName, parseDeck, pickedSlugs, reviewTerms, shuffled } from "./deck.ts";

test("주소의 묶음 이름을 읽고 같은 이름으로 다시 적는다", () => {
  for (const value of ["review", "saved", "picked", "all", "level-basic", "level-advanced", "category-valuation"]) {
    const deck = parseDeck(value);
    assert.ok(deck, value);
    assert.equal(deckValue(deck), value);
  }
  for (const value of [null, "", "level-", "level-hard", "category-", "other"]) assert.equal(parseDeck(value), null);
});

test("복습할 용어만 고르고 오늘까지인 것과 나중 것을 나눈다", () => {
  const row = (questionId: string, target: WrongAnswerSummary["target"], dueAt: string) => ({ questionId, target, dueAt }) as WrongAnswerSummary;
  const rows = [
    row("glossary:per", "TERM", "2026-12-24T01:00:00Z"),
    row("cert:am-1", "CERT", "2026-12-24T01:00:00Z"),
    // 한국 시간으로 25일 밤 11시다.
    row("glossary:etf", "TERM", "2026-12-25T14:00:00Z"),
    row("glossary:krx", "TERM", "2026-12-25T15:30:00Z"),
  ];
  assert.deepEqual(reviewTerms(rows, "2026-12-25"), { due: ["per", "etf"], later: ["krx"] });
});

test("다른 화면이 넘긴 값의 모양이 달라도 멈추지 않는다", () => {
  assert.deepEqual(pickedSlugs({ slugs: ["per", 3, "per", "etf"] }), ["per", "etf"]);
  for (const state of [null, undefined, "per", { slugs: "per" }, { from: "/reader" }]) assert.deepEqual(pickedSlugs(state), []);
});

test("섞어도 빠지거나 겹치는 카드가 없다", () => {
  const items = Array.from({ length: 30 }, (_, index) => index);
  assert.deepEqual([...shuffled(items)].sort((a, b) => a - b), items);
  assert.deepEqual(shuffled([1, 2, 3], () => 0), [2, 3, 1]);
  assert.equal(items[0], 0);
});

test("뜻에 답이 적혀 있으면 가린다", () => {
  assert.equal(hideName("주가를 주당순이익으로 나눈 값", ["PER", null]), "주가를 주당순이익으로 나눈 값");
  assert.equal(hideName("기준금리는 금리의 기준", ["금리", "기준금리"]), "○○는 ○○의 기준");
});
