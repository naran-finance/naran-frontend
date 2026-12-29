import assert from "node:assert/strict";
import { test } from "node:test";
import { conceptPrompt, profilePrompt, questionPrompt, termPrompt } from "./aiPrompt.ts";

const QUESTION = {
  prompt: "채권 가격과 금리의 관계로 옳은 것은?",
  choices: [{ id: "a", text: "같은 방향" }, { id: "b", text: "반대 방향" }],
};

test("개념과 용어의 질문에는 읽은 내용이 들어가고, 매매를 권하지 말라고 적는다", () => {
  const concept = conceptPrompt({ title: "채권의 기본", summary: "돈을 빌려주고 이자를 받아요.", keyPoints: ["만기가 있어요.", "금리와 반대로 움직여요."] });
  for (const word of ["채권의 기본", "돈을 빌려주고 이자를 받아요.", "- 만기가 있어요.", "- 금리와 반대로 움직여요."]) assert.ok(concept.includes(word), word);
  const term = termPrompt({ term: "듀레이션", definition: "금리가 바뀔 때 채권 가격이 얼마나 움직이는지 나타내요." });
  assert.ok(term.includes("듀레이션") && term.includes("얼마나 움직이는지"));
  for (const text of [concept, term, profilePrompt("위험중립형")]) assert.ok(text.includes("사거나 팔라고 권하지 말고"));
});

test("문제의 질문에는 보기의 번호와 정답, 해설이 맞게 들어간다", () => {
  const text = questionPrompt(QUESTION, { correctChoiceId: "b", explanation: "금리가 오르면 가격이 내려요." });
  for (const word of ["1) 같은 방향", "2) 반대 방향", "정답: 2번", "해설: 금리가 오르면"]) assert.ok(text.includes(word), word);
  assert.ok(!questionPrompt(QUESTION, { correctChoiceId: "없음", explanation: "" }).includes("정답:"), "정답을 모르면 번호를 지어내지 않는다");
});

test("진단 결과의 질문은 내 결과라고 적지 않는다", () => {
  assert.doesNotMatch(profilePrompt("공격투자형"), /내 |나는|제 |점수|등급/);
});

test("긴 글은 잘라서 넣는다", () => {
  const text = conceptPrompt({ title: "긴 개념", summary: "가".repeat(2000), keyPoints: [] });
  assert.ok(text.length < 1000 && text.includes("…"));
});
