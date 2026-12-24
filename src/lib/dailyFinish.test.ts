import { test } from "node:test";
import assert from "node:assert/strict";
import type { ProgressSummary } from "../api/progress";
import { finishLead, streakNote, tomorrowLine, trackLockNote, weekNote } from "./dailyFinish.ts";

test("과목을 바꿀 수 없는 까닭은 과목 이름의 받침에 맞춰 적는다", () => {
  assert.equal(trackLockNote("BASIC"), "오늘은 금융 기초로 시작했어요. 과목은 내일 바꿀 수 있어요.");
  assert.equal(trackLockNote("CERT"), "오늘은 투운사 시험으로 시작했어요. 과목은 내일 바꿀 수 있어요.");
});

test("다 푼 화면의 첫 문장은 맞힌 수에 따라 달라진다", () => {
  assert.equal(finishLead({ total: 5, correct: 5, member: true }), "5문제를 모두 맞혔어요. 잊을 때쯤 같은 문제로 다시 확인해요.");
  assert.equal(finishLead({ total: 5, correct: 3, member: true }), "5문제 중 3개를 맞혔어요. 놓친 2문제는 내일부터 다시 나와요.");
  assert.equal(finishLead({ total: 5, correct: 0, member: true }), "오늘 본 5문제는 모두 새로 배운 내용이에요. 내일부터 다시 나오니 그때 맞히면 돼요.");
});

test("비회원에게는 다시 내 준다고 말하지 않는다", () => {
  assert.equal(finishLead({ total: 5, correct: 5, member: false }), "5문제를 모두 맞혔어요. 내일은 새 문제가 나와요.");
  assert.equal(finishLead({ total: 5, correct: 3, member: false }), "5문제 중 3개를 맞혔어요. 놓친 2문제는 아래에서 해설을 다시 볼 수 있어요.");
  assert.equal(finishLead({ total: 5, correct: 0, member: false }), "오늘 본 5문제는 모두 새로 배운 내용이에요. 아래에서 해설을 다시 볼 수 있어요.");
});

test("몇 개를 맞혔든 할 수 없는 일을 시키지 않는다", () => {
  for (const member of [true, false]) {
    for (let correct = 0; correct <= 5; correct += 1) {
      assert.doesNotMatch(finishLead({ total: 5, correct, member }), /마무리하세요|하세요/);
    }
  }
});

test("내일의 묶음을 한 줄로 알린다", () => {
  assert.equal(tomorrowLine(null, 5), "내일 새 문제가 나와요.");
  assert.equal(tomorrowLine(0, 5), "내일은 새 문제 5개가 나와요.");
  assert.equal(tomorrowLine(2, 5), "내일은 다시 볼 문제 2개와 새 문제 3개가 나와요.");
  assert.equal(tomorrowLine(7, 5), "내일은 다시 볼 문제 5개가 나와요.");
  assert.equal(tomorrowLine(-1, 5), "내일은 새 문제 5개가 나와요.");
});

test("연속 학습 타일의 말", () => {
  assert.equal(streakNote({ current: 4, longest: 9, doneToday: false }), null);
  assert.equal(streakNote({ current: 1, longest: 9, doneToday: true }), "오늘부터 시작이에요.");
  assert.equal(streakNote({ current: 5, longest: 5, doneToday: true }), "오늘로 이어졌어요. 가장 긴 기록이에요.");
  assert.equal(streakNote({ current: 5, longest: 9, doneToday: true }), "오늘로 이어졌어요. 가장 길게는 9일이에요.");
});

const week = (points: number[], goalDays = 5): ProgressSummary["week"] => {
  const days = points.map((value, index) => ({ date: `2026-12-${21 + index}`, points: value }));
  const doneDays = points.filter(value => value > 0).length;
  return { goalDays, doneDays, met: doneDays >= goalDays, days };
};

test("이번 주 목표 타일의 말", () => {
  // 12월 24일은 목요일이다.
  assert.equal(weekNote(week([10, 10, 10, 10, 0, 0, 0]), "2026-12-24"), "1일 더 하면 목표를 채워요.");
  assert.equal(weekNote(week([10, 10, 10, 10, 10, 0, 0]), "2026-12-25"), "이번 주 목표를 채웠어요.");
  // 남은 날(금, 토, 일)로는 다섯 날을 채울 수 없다.
  assert.equal(weekNote(week([0, 0, 0, 10, 0, 0, 0]), "2026-12-24"), "할 수 있는 날만큼 이어 가요.");
});
