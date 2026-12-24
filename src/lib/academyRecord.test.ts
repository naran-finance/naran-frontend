import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, academyKeys, answer, parseProgress, streakBonus, type Progress } from "./academyRecord.ts";

const quiz = (progress: Progress, id: string, correct: boolean, points = 25) => answer(progress, "answeredIds", id, correct, points);

test("처음 고른 답이 맞으면 점수를 받고 연속 정답이 는다", () => {
  const { progress, gained } = quiz(EMPTY, "q1", true);
  assert.equal(gained, 25);
  assert.equal(progress.xp, 25);
  assert.equal(progress.streak, 1);
  assert.deepEqual(progress.answeredIds, { q1: true });
});

test("틀린 뒤 다시 골라 맞히면 맞힌 문제로 남지만 점수는 없다", () => {
  const wrong = quiz(EMPTY, "q1", false);
  assert.equal(wrong.gained, 0);
  assert.deepEqual(wrong.progress.answeredIds, { q1: false });

  const again = quiz(wrong.progress, "q1", true);
  assert.equal(again.gained, 0);
  assert.equal(again.progress.xp, 0);
  assert.deepEqual(again.progress.answeredIds, { q1: true });
});

test("세 문제를 모두 한 번씩 틀리고 다시 맞혀도 0점이다", () => {
  let progress = EMPTY;
  for (const id of ["q1", "q2", "q3"]) {
    progress = quiz(progress, id, false).progress;
    progress = quiz(progress, id, true).progress;
  }
  assert.equal(progress.xp, 0);
  assert.equal(progress.streak, 0);
  assert.deepEqual(progress.answeredIds, { q1: true, q2: true, q3: true });
});

test("연속 정답은 처음 고른 답으로만 센다", () => {
  let progress = quiz(EMPTY, "q1", true).progress;
  progress = quiz(progress, "q2", true).progress;
  assert.equal(progress.streak, 2);

  // 처음 고른 답이 틀리면 끊긴다. 다시 골라 맞혀도 이어지지 않는다.
  progress = quiz(progress, "q3", false).progress;
  assert.equal(progress.streak, 0);
  progress = quiz(progress, "q3", true).progress;
  assert.equal(progress.streak, 0);

  // 이미 푼 문제를 다시 풀어도 그대로다.
  progress = quiz(progress, "q1", true).progress;
  assert.equal(progress.streak, 0);
  progress = quiz(progress, "q4", true).progress;
  assert.equal(progress.streak, 1);
  progress = quiz(progress, "q1", false).progress;
  assert.equal(progress.streak, 1);
});

test("이미 맞힌 문제는 다시 틀려도 맞힌 문제로 남고 점수도 그대로다", () => {
  const first = quiz(EMPTY, "q1", true).progress;
  const again = quiz(first, "q1", false);
  assert.equal(again.gained, 0);
  assert.equal(again.progress.xp, 25);
  assert.deepEqual(again.progress.answeredIds, { q1: true });
});

test("단계별 퀴즈와 투자 사기 가려내기의 기록은 따로 남는다", () => {
  const { progress, gained } = answer(quiz(EMPTY, "same", false).progress, "regAnsweredIds", "same", true, 20);
  assert.equal(gained, 20);
  assert.deepEqual(progress.answeredIds, { same: false });
  assert.deepEqual(progress.regAnsweredIds, { same: true });
});

test("기록을 바꿔도 앞의 기록은 그대로다", () => {
  const before = quiz(EMPTY, "q1", true).progress;
  const snapshot = structuredClone(before);
  quiz(before, "q2", true);
  assert.deepEqual(before, snapshot);
  assert.deepEqual(EMPTY, { xp: 0, streak: 0, answeredIds: {}, regAnsweredIds: {} });
});

test("이어서 맞힌 만큼 더 받는 점수는 15점까지다", () => {
  assert.deepEqual([0, 1, 2, 5, 6, 40].map(streakBonus), [0, 3, 6, 15, 15, 15]);
});

test("저장한 값이 없거나 깨졌으면 빈 기록으로 읽는다", () => {
  assert.equal(parseProgress(null), EMPTY);
  assert.equal(parseProgress("{"), EMPTY);
  assert.equal(parseProgress("null"), EMPTY);
  assert.equal(parseProgress("3"), EMPTY);
  assert.deepEqual(parseProgress('{"xp":-5,"streak":"2","answeredIds":[1],"regAnsweredIds":null}'), EMPTY);
});

test("저장한 값을 그대로 읽고 다시 적으면 같은 글이 된다", () => {
  const saved = '{"xp":75,"streak":2,"answeredIds":{"q1":true,"q2":false},"regAnsweredIds":{"o1":true}}';
  const progress = parseProgress(saved);
  assert.equal(progress.xp, 75);
  assert.equal(progress.answeredIds.q2, false);
  assert.equal(JSON.stringify(progress), saved);
});

test("로그아웃할 때는 단계별 퀴즈의 키만 고른다", () => {
  const keys = [
    "naran.academy.membership.v1", "naran.academy.other", "naran.predict.stats.v1", "naran.daily.guest.v1",
    "naran.cert.am.wrongNotes.v1", "finmate.user", "finmate.watch", "naran.academyx", "x.naran.academy.y",
  ];
  assert.deepEqual(academyKeys(keys), ["naran.academy.membership.v1", "naran.academy.other"]);
});
