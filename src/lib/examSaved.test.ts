import { test } from "node:test";
import assert from "node:assert/strict";
import { GUEST_PAPER_NOTE, examSavedLine } from "./examSaved.ts";

const state = (over: Partial<Parameters<typeof examSavedLine>[0]> = {}) => ({ persisted: true, alreadySubmitted: false, rewardNote: null, ...over });

test("저장한 성적은 저장했다고 말한다", () => {
  assert.equal(examSavedLine(state(), true, 60), "내 학습 기록에 저장했어요.");
  assert.equal(examSavedLine(state({ rewardNote: undefined }), true, 60), "내 학습 기록에 저장했어요.");
});

test("로그인하기 전에 받은 시험지는 저장했지만 도토리를 적지 않았다고 까닭을 말한다", () => {
  assert.equal(examSavedLine(state({ rewardNote: "GUEST_PAPER" }), true, 60), `내 학습 기록에 저장했어요. ${GUEST_PAPER_NOTE}`);
  assert.equal(examSavedLine(state({ alreadySubmitted: true, rewardNote: "GUEST_PAPER" }), true, 60),
    `이미 제출한 시험이라 처음 낸 답안의 결과를 보여 드려요. ${GUEST_PAPER_NOTE}`);
});

test("모르는 까닭은 지어내지 않는다", () => {
  assert.equal(examSavedLine(state({ rewardNote: "SOMETHING_NEW" }), true, 60), "내 학습 기록에 저장했어요.");
});

test("저장하지 않은 성적은 도토리를 말하지 않는다", () => {
  assert.equal(examSavedLine(state({ persisted: false }), true, 60), "시간이 지난 뒤 제출해 기록에는 저장하지 않았어요.");
  assert.equal(examSavedLine(state({ persisted: false }), false, 60),
    "로그인하지 않아 성적은 저장하지 않았어요. 틀린 문제는 최근 60개까지 이 브라우저의 오답 복습에 남아요.");
});
