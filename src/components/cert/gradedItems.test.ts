import assert from "node:assert/strict";
import { test } from "node:test";
import type { CertGradedItem, CertOutcome, CertSubjectCode } from "../../api/types";
import { countOutcomes, firstScope, groupBySubject, inScope, mergeWrongNotes, outcomeOf, restoreWrongNotes } from "./gradedItems.ts";

const SUBJECT_NAME: Record<CertSubjectCode, string> = { S1: "금융상품 및 세제", S2: "투자운용 및 전략 2", S3: "직무윤리 및 법규" };

function graded(questionId: string, outcome: CertOutcome, subject: CertSubjectCode = "S1"): CertGradedItem {
  return {
    questionId,
    subject,
    subjectName: SUBJECT_NAME[subject],
    format: "CHOICE",
    topic: "주제",
    lawBasis: "",
    references: [],
    prompt: `${questionId} 문제`,
    selectedChoiceId: outcome === "UNANSWERED" ? null : outcome === "CORRECT" ? "a" : "b",
    selectedChoiceText: outcome === "UNANSWERED" ? null : "보기",
    correctChoiceId: "a",
    correctChoiceText: "정답 보기",
    correct: outcome === "CORRECT",
    outcome,
    explanation: "해설",
    keyTakeaway: "기억할 점",
    simulatorLink: null,
    simulatorLabel: null,
    reviewed: false,
  };
}

const numbered = (items: CertGradedItem[]) => items.map((item, index) => ({ number: index + 1, item }));
const ids = (items: CertGradedItem[]) => items.map(item => item.questionId);

test("답하지 않은 문제는 틀린 문제와 따로 센다", () => {
  const items = numbered([graded("q1", "CORRECT"), graded("q2", "WRONG"), graded("q3", "UNANSWERED"), graded("q4", "UNANSWERED")]);
  assert.deepEqual(countOutcomes(items), { correct: 1, wrong: 1, unanswered: 2 });
});

test("outcome이 없는 옛 결과는 고른 답으로 가린다", () => {
  assert.equal(outcomeOf({ correct: true, selectedChoiceId: "a" }), "CORRECT");
  assert.equal(outcomeOf({ correct: false, selectedChoiceId: "b" }), "WRONG");
  assert.equal(outcomeOf({ correct: false, selectedChoiceId: null }), "UNANSWERED");
  // 서버가 준 값이 있으면 그것을 따른다.
  assert.equal(outcomeOf({ correct: false, selectedChoiceId: null, outcome: "WRONG" }), "WRONG");
});

test("범위로 거르면 틀린 문제와 답하지 않은 문제가 섞이지 않는다", () => {
  const [right, wrong, skipped] = [graded("q1", "CORRECT"), graded("q2", "WRONG"), graded("q3", "UNANSWERED")];
  assert.deepEqual([right, wrong, skipped].map(item => inScope("wrong", item)), [false, true, false]);
  assert.deepEqual([right, wrong, skipped].map(item => inScope("unanswered", item)), [false, false, true]);
  assert.deepEqual([right, wrong, skipped].map(item => inScope("all", item)), [true, true, true]);
});

test("처음에는 틀린 문제, 없으면 답하지 않은 문제, 둘 다 없으면 전체를 보여 준다", () => {
  assert.equal(firstScope({ correct: 4, wrong: 2, unanswered: 94 }), "wrong");
  assert.equal(firstScope({ correct: 6, wrong: 0, unanswered: 94 }), "unanswered");
  assert.equal(firstScope({ correct: 100, wrong: 0, unanswered: 0 }), "all");
});

test("과목마다 묶어도 시험지의 순서와 번호가 그대로다", () => {
  const items = numbered([graded("q1", "WRONG", "S1"), graded("q2", "CORRECT", "S1"), graded("q3", "UNANSWERED", "S2"), graded("q4", "WRONG", "S3"), graded("q5", "WRONG", "S3")]);
  const groups = groupBySubject(items.filter(({ item }) => inScope("wrong", item)));
  assert.deepEqual(groups.map(group => [group.code, group.name, group.items.map(entry => entry.number)]), [
    ["S1", "금융상품 및 세제", [1]],
    ["S3", "직무윤리 및 법규", [4, 5]],
  ]);
  assert.deepEqual(groupBySubject([]), []);
});

test("비회원 오답에는 답을 골라 틀린 문제만 들어간다", () => {
  const merged = mergeWrongNotes([], [graded("q1", "CORRECT"), graded("q2", "WRONG"), graded("q3", "UNANSWERED")], 60);
  assert.deepEqual(ids(merged), ["q2"]);
});

test("답하지 않고 낸 문제는 전에 남은 오답을 지우지도 옮기지도 않는다", () => {
  const before = [graded("q1", "WRONG"), graded("q2", "WRONG"), graded("q3", "WRONG")];
  // 모의고사에서 q1은 비워 두고, q2는 맞히고, q3은 다시 틀렸다.
  const merged = mergeWrongNotes(before, [graded("q1", "UNANSWERED"), graded("q2", "CORRECT"), graded("q3", "WRONG")], 60);
  assert.deepEqual(ids(merged), ["q1", "q3"]);
  assert.equal(merged[0], before[0]);
});

test("한도를 넘으면 오래된 오답부터 버리고, 다시 틀린 문제는 맨 뒤로 간다", () => {
  const before = [graded("q1", "WRONG"), graded("q2", "WRONG"), graded("q3", "WRONG")];
  assert.deepEqual(ids(mergeWrongNotes(before, [graded("q1", "WRONG"), graded("q4", "WRONG")], 3)), ["q3", "q1", "q4"]);
});

test("예전에 남긴 오답에서 답하지 않은 문제는 걸러 내고 없는 칸은 채운다", () => {
  const old: Partial<CertGradedItem> = graded("q1", "WRONG");
  delete old.outcome;
  delete old.reviewed;
  delete old.references;
  const skipped: Partial<CertGradedItem> = graded("q2", "UNANSWERED");
  delete skipped.outcome;
  const restored = restoreWrongNotes([old, skipped, graded("q3", "UNANSWERED"), graded("q4", "WRONG")]);
  assert.deepEqual(ids(restored), ["q1", "q4"]);
  assert.deepEqual([restored[0].outcome, restored[0].reviewed, restored[0].references], ["WRONG", false, []]);
  assert.deepEqual(restoreWrongNotes(null), []);
  assert.deepEqual(restoreWrongNotes("깨진 값"), []);
});
