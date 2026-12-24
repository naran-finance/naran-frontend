import assert from "node:assert/strict";
import test from "node:test";
import { againstBefore, defaultShare, isLookBackDay, shareCard, shareChoices, weekRange, weeklyPath, type WeeklyReport } from "./weekly.ts";

const report: WeeklyReport = {
  start: "2026-12-14", end: "2026-12-20", latest: true, previousWeek: null, nextWeek: null, studied: true, headline: "",
  days: ["14", "15", "16", "17", "18", "19", "20"].map((day, index) => ({ date: `2026-12-${day}`, studied: index < 4, answered: index })),
  doneDays: 4, goalDays: 5, run: 4, answered: 37, correct: 11, percent: 30, before: null,
  concepts: ["손절", "분산", "채권", "환율"].map(title => ({ slug: title, title })),
  improved: null, weak: null, exams: 0, replays: 0, predictions: 0, todos: [],
};

test("홈의 돌아보기 줄은 월요일과 화요일에만 나온다", () => {
  assert.deepEqual(["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23"].map(isLookBackDay), [false, true, true, false]);
});

test("한 주의 기간은 달이 바뀔 때만 끝 날짜에 달을 적는다", () => {
  assert.equal(weekRange("2026-12-14", "2026-12-20"), "12월 14일부터 20일까지");
  assert.equal(weekRange("2026-12-28", "2027-01-03"), "12월 28일부터 1월 3일까지");
  assert.equal(weeklyPath("2026-12-14"), "/me/weekly?week=2026-12-14");
  assert.equal(weeklyPath(null), "/me/weekly");
});

test("견줄 주가 없으면 아무 말도 하지 않는다", () => {
  assert.equal(againstBefore(4, undefined, "일"), null);
  assert.equal(againstBefore(4, 4, "일"), "한 주 전과 같아요.");
  assert.equal(againstBefore(4, 3, "일"), "한 주 전에는 3일이었어요.");
  assert.equal(againstBefore(4, 1200, "개"), "한 주 전에는 1,200개였어요.");
});

test("공유 그림은 처음에 이름과 문제 수를 빼 두고, 맞힌 수와 비율은 무엇을 골라도 들어가지 않는다", () => {
  assert.deepEqual(defaultShare(report), ["run", "concepts", "days"]);
  const card = shareCard(report, defaultShare(report), "김도란");
  assert.ok(!JSON.stringify(card).includes("김도란") && !JSON.stringify(card).includes("37"));
  assert.deepEqual(card.concepts, ["손절", "분산", "채권", "그 밖에 1개"]);
  const all = JSON.stringify(shareCard(report, shareChoices(report).map(item => item.value), "김도란"));
  assert.ok(all.includes("김도란 님의 한 주") && all.includes("37개"));
  assert.ok(!all.includes("11") && !all.includes("30"));
});

test("한 것이 없는 항목은 고를 수 없다", () => {
  const rest = { ...report, run: 1, concepts: [], answered: 0, doneDays: 1 };
  assert.deepEqual(shareChoices(rest).map(item => item.value), ["days", "name"]);
  assert.equal(shareCard(rest, ["days"], "").figures.length, 0);
});
