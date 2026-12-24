import assert from "node:assert/strict";
import { test } from "node:test";
import { badgeLook, groupBadges } from "./badges.ts";

/** 서버가 지금 주는 배지 서른 개(omf-docs/contracts/progress.md). */
const CODES = [
  "FIRST_ACORN", "DAILY_1", "DAILY_10", "DAILY_30", "DAILY_100", "PERFECT_DAY", "STREAK_3", "STREAK_7", "STREAK_30", "STREAK_100",
  "WEEK_GOAL_1", "WEEK_GOAL_4", "WEEK_GOAL_12", "CONCEPT_1", "CONCEPT_10", "CONCEPT_30", "CONCEPT_60", "CERT_50", "CERT_200", "CERT_500",
  "EXAM_1", "EXAM_PASS", "REPLAY_1", "REPLAY_5", "PREDICT_20", "PREDICT_100", "LEVEL_5", "LEVEL_10", "LEVEL_20", "BETA",
];

test("서버가 주는 배지는 모두 묶음과 조건 문장이 있다", () => {
  for (const code of CODES) {
    const look = badgeLook(code);
    assert.notEqual(look.group, "etc", code);
    assert.match(look.condition ?? "", /받아요\.$/, code);
  }
});

test("조건 문장은 기준 수와 조사를 맞춘다", () => {
  assert.equal(badgeLook("DAILY_1").condition, "오늘의 학습을 처음 마치면 받아요.");
  assert.equal(badgeLook("DAILY_30").condition, "오늘의 학습을 30번 마치면 받아요.");
  assert.equal(badgeLook("STREAK_7").condition, "7일을 이어서 학습하면 받아요.");
  assert.equal(badgeLook("WEEK_GOAL_12").condition, "한 주 목표를 12번 채우면 받아요.");
  assert.equal(badgeLook("CERT_200").condition, "투운사 문제를 200개 맞히면 받아요.");
  assert.equal(badgeLook("EXAM_1").condition, "투운사 모의고사를 처음 내면 받아요.");
  assert.equal(badgeLook("EXAM_PASS").group, "cert");
  assert.equal(badgeLook("LEVEL_5").condition, "레벨 5가 되면 받아요.");
  assert.equal(badgeLook("LEVEL_10").condition, "레벨 10이 되면 받아요.");
});

test("모르는 배지는 그 밖의 배지에 넣고 조건을 지어내지 않는다", () => {
  assert.deepEqual(badgeLook("SOMETHING_NEW_3"), { group: "etc", icon: "award", tone: "slate", condition: null });
  assert.equal(badgeLook("").group, "etc");
});

test("묶음 순서대로 나누고 빈 묶음은 뺀다", () => {
  const groups = groupBadges(CODES.map(code => ({ code })));
  assert.deepEqual(groups.map(group => [group.title, group.badges.length]), [
    ["오늘의 학습", 5], ["꾸준히", 7], ["개념", 4], ["투운사", 5], ["실험실", 4], ["레벨과 기념", 5],
  ]);
  assert.deepEqual(groupBadges([{ code: "BETA" }, { code: "NEW_ONE" }]).map(group => group.id), ["mark", "etc"]);
});
