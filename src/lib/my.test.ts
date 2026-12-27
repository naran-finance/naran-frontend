import { test } from "node:test";
import assert from "node:assert/strict";
import type { MyCourse } from "../api/progress";
import type { QuizAttemptSummary } from "../api/types";
import { appendAttempts, attemptCountLine, groupCourses, myTab, myTabPath, nextAttemptCursor, plainPrompt, reviewLine, sortSchedule, unavailableLine } from "./my.ts";

test("주소의 tab 값을 탭으로 바꾼다", () => {
  assert.equal(myTab(null), "summary");
  assert.equal(myTab("badges"), "badges");
  assert.equal(myTab("courses"), "courses");
  assert.equal(myTab("review"), "review");
  assert.equal(myTab("notes"), "notes");
  assert.equal(myTab("records"), "records");
  assert.equal(myTab("없는탭"), "summary");
});

test("예전 주소의 탭도 맞는 탭으로 받아 준다", () => {
  assert.equal(myTab("wrong"), "review");
  assert.equal(myTab("history"), "records");
});

test("탭의 주소", () => {
  assert.equal(myTabPath("summary"), "/me");
  assert.equal(myTabPath("badges"), "/me?tab=badges");
});

const line = (over: Partial<Parameters<typeof reviewLine>[0]> = {}) => ({
  dueAt: "2026-12-25T05:49:22Z", dueNow: false, questionCount: 1, incorrectCount: 0, ...over,
});

test("다 맞힌 묶음은 틀린 수를 세지 않고 언제 확인하는지만 말한다", () => {
  assert.equal(reviewLine(line()), "다 맞혔어요. 12월 25일에 한 번 더 확인해요.");
  assert.equal(reviewLine(line({ questionCount: 3 })), "다 맞혔어요. 12월 25일에 한 번 더 확인해요.");
  assert.equal(reviewLine(line({ dueNow: true })), "다 맞혔어요. 지금 한 번 더 확인할 때예요.");
});

test("틀린 것이 있는 묶음은 몇 개를 틀렸는지와 다시 풀 날을 말한다", () => {
  assert.equal(reviewLine(line({ questionCount: 8, incorrectCount: 2 })), "8문제 중 2개를 틀렸어요. 12월 25일에 다시 풀어요.");
  assert.equal(reviewLine(line({ questionCount: 1, incorrectCount: 1 })), "지난번에 틀렸어요. 12월 25일에 다시 풀어요.");
  assert.equal(reviewLine(line({ questionCount: 8, incorrectCount: 2, dueNow: true })), "8문제 중 2개를 틀렸어요. 지금 다시 풀 때예요.");
});

test("복습 날짜는 한국 시간으로 적는다", () => {
  // 협정 세계시로 12월 25일 15시 30분은 한국에서 12월 26일 0시 30분이다.
  assert.equal(reviewLine(line({ dueAt: "2026-12-25T15:30:00Z" })), "다 맞혔어요. 12월 26일에 한 번 더 확인해요.");
});

test("복습 일정은 지금 할 것, 틀린 것, 가까운 날짜 순서로 놓는다", () => {
  const sorted = sortSchedule([
    { id: "late", ...line({ dueAt: "2026-12-28T00:00:00Z" }) },
    { id: "soon", ...line({ dueAt: "2026-12-25T00:00:00Z" }) },
    { id: "wrong", ...line({ dueAt: "2026-12-29T00:00:00Z", incorrectCount: 1 }) },
    { id: "now", ...line({ dueAt: "2026-12-24T00:00:00Z", dueNow: true }) },
  ]);
  assert.deepEqual(sorted.map(item => item.id), ["now", "wrong", "soon", "late"]);
});

test("틀린 용어 문제는 가린 글자를 원래 말로 되돌려 보여 준다", () => {
  const rationale = "‘적립식 투자’: 가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법. 가격이 낮을 때는 더 많이 사게 된다.";
  assert.equal(
    plainPrompt("다음 설명에 맞는 용어는 무엇인가요? 가격과 상관없이 정해진 날 정해진 금액을 꾸준히 ○○하는 방법.", rationale),
    "다음 설명에 맞는 용어는 무엇인가요? 가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법.",
  );
});

test("가린 글자가 없거나 되찾을 수 없으면 받은 글을 그대로 둔다", () => {
  assert.equal(plainPrompt("증권거래세를 매기는 기준이 되는 금액은?", "증권거래세는 판 금액에 붙습니다."), "증권거래세를 매기는 기준이 되는 금액은?");
  const masked = "다음 설명에 맞는 용어는 무엇인가요? 정해진 금액을 꾸준히 ○○하는 방법.";
  assert.equal(plainPrompt(masked, "설명의 꼴이 다릅니다."), masked);
});

const course = (id: string, over: Partial<MyCourse> = {}): MyCourse => ({
  id, kind: "TRACK", title: id, summary: "", level: "기초", minutes: 60, order: 10, stageCount: 3, conceptCount: 10, quizCount: 10,
  passedCount: 0, percent: 0, nextConcept: { slug: "a", title: "가", stageTitle: "나" }, lastStudiedAt: null, ...over,
});

test("과정을 하고 있는 것, 시작 전, 마친 것으로 나누고 로드맵은 따로 뺀다", () => {
  const groups = groupCourses([
    course("fresh-b", { order: 30 }),
    course("going-old", { passedCount: 2, percent: 20, lastStudiedAt: "2026-12-20T00:00:00Z" }),
    course("done", { passedCount: 10, percent: 100, nextConcept: null, lastStudiedAt: "2026-12-01T00:00:00Z" }),
    course("fresh-a", { order: 20 }),
    course("going-new", { passedCount: 5, percent: 50, lastStudiedAt: "2026-12-24T00:00:00Z" }),
    course("roadmap", { kind: "ROADMAP", passedCount: 1 }),
  ]);
  assert.deepEqual(groups.going.map(item => item.id), ["going-new", "going-old"]);
  assert.deepEqual(groups.fresh.map(item => item.id), ["fresh-a", "fresh-b"]);
  assert.deepEqual(groups.done.map(item => item.id), ["done"]);
  assert.deepEqual(groups.roadmaps.map(item => item.id), ["roadmap"]);
});

test("볼 수 없는 문항이 있을 때만 그 수를 알린다", () => {
  assert.equal(unavailableLine(undefined), null);
  assert.equal(unavailableLine(0), null);
  assert.equal(unavailableLine(3), "지금은 볼 수 없는 문항이 3개 있어요. 문항이 내려갔거나 없어져서예요.");
});

const attempt = (id: string): QuizAttemptSummary => ({
  id, slug: "inflation", attemptedAt: "2026-12-25T01:00:00Z", contentVersion: "v1", total: 3, answered: 3, correctCount: 2, scorePercent: 67,
});

test("다음 쪽이 있을 때만 다음에 부를 값을 준다", () => {
  assert.equal(nextAttemptCursor({ hasNext: true, nextCursor: "a20" }), "a20");
  assert.equal(nextAttemptCursor({ hasNext: false, nextCursor: null }), null);
  assert.equal(nextAttemptCursor({ hasNext: true, nextCursor: null }), null);
});

test("이전 백엔드처럼 쪽 정보가 없으면 다음 쪽이 없는 것으로 본다", () => {
  assert.equal(nextAttemptCursor({}), null);
});

test("새로 받은 기록을 뒤에 붙이고 이미 보이는 기록은 다시 붙이지 않는다", () => {
  const shown = [attempt("a3"), attempt("a2")];
  const joined = appendAttempts(shown, [attempt("a2"), attempt("a1")]);
  assert.deepEqual(joined.map(item => item.id), ["a3", "a2", "a1"]);
  assert.deepEqual(shown.map(item => item.id), ["a3", "a2"]);
});

test("기록이 모두 몇 번인지와 보고 있는 수를 알린다", () => {
  assert.equal(attemptCountLine(60, 20), "모두 60번 가운데 최근 20번을 보고 있어요.");
  assert.equal(attemptCountLine(60, 60), "모두 60번이에요.");
  assert.equal(attemptCountLine(1234, 40), "모두 1,234번 가운데 최근 40번을 보고 있어요.");
});

test("전체 수를 모르면 수를 말하지 않는다", () => {
  assert.equal(attemptCountLine(undefined, 20), null);
  assert.equal(attemptCountLine(0, 0), null);
});
