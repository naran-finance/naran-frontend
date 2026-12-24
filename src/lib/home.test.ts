import { test } from "node:test";
import assert from "node:assert/strict";
import type { CertPlanToday } from "../api/certPlan";
import type { ReplaySessionSummary, ReviewScheduleSummary, WrongAnswerSummary } from "../api/types";
import { certLeft, dailyState, nextStep, recentLines, replayInProgress, reviewCounts, tomorrowReviews } from "./home.ts";
import type { ContinuePick } from "./progress.ts";

const plan = (over: Partial<CertPlanToday> = {}): CertPlanToday => ({ saved: true, examDate: "2027-01-16", daysLeft: 23, dailyGoal: 20, solvedToday: 8, ...over });

const session = (over: Partial<ReplaySessionSummary> = {}): ReplaySessionSummary => ({
  id: "s1", scenarioId: "sc", scenarioTitle: "2020년 3월 급락", status: "IN_PROGRESS", practice: false, step: 2, totalSteps: 5,
  createdAt: "2026-12-23T10:00:00+09:00", completedAt: null, ...over,
});

const pick = (started = true): ContinuePick => ({
  course: {
    id: "securities-intro", kind: "PATH", title: "증권 입문", summary: "", level: "입문", minutes: 60, order: 1,
    stageCount: 4, conceptCount: 24, quizCount: 24, passedCount: started ? 5 : 0, percent: started ? 21 : 0,
    nextConcept: { slug: "bond-basics", title: "채권이란", stageTitle: "상품의 구조" }, lastStudiedAt: null,
  },
  concept: { slug: "bond-basics", title: "채권이란", stageTitle: "상품의 구조" },
  started,
  moved: false,
});

const due = (over: Partial<ReviewScheduleSummary>): ReviewScheduleSummary => ({
  slug: "stock", target: "CONCEPT", title: "주식", dueAt: "2026-12-25T09:00:00+09:00", dueNow: false, questionCount: 1, incorrectCount: 0, ...over,
});

const miss = (over: Partial<WrongAnswerSummary>): WrongAnswerSummary => ({
  slug: "stock", target: "CONCEPT", title: "주식", questionId: "q1", prompt: "", selectedChoiceId: "a", correctChoiceId: "b",
  selectedRationale: "", correctRationale: "", takeaway: "", lastAttemptedAt: "2026-12-24T09:00:00+09:00",
  dueAt: "2026-12-25T09:00:00+09:00", streak: 0, ...over,
});

test("오늘의 5문제 상태", () => {
  assert.equal(dailyState({ answered: 0, completed: false }), "ready");
  assert.equal(dailyState({ answered: 3, completed: false }), "going");
  assert.equal(dailyState({ answered: 5, completed: true }), "done");
});

test("투운사 오늘 목표까지 남은 문제", () => {
  assert.equal(certLeft(null), null);
  assert.equal(certLeft(plan({ saved: false })), null);
  assert.equal(certLeft(plan()), 12);
  assert.equal(certLeft(plan({ solvedToday: 25 })), 0);
});

test("하던 차트 복기를 찾는다", () => {
  assert.equal(replayInProgress(null), null);
  assert.equal(replayInProgress([session({ status: "COMPLETED" })]), null);
  assert.equal(replayInProgress([session({ id: "done", status: "COMPLETED" }), session({ id: "now" })])?.id, "now");
});

test("차트 판단 연습을 고른 사람에게는 복기를 권한다", () => {
  const going = nextStep({ focus: "LAB", cert: plan(), replay: session(), pick: pick() });
  assert.equal(going.kind, "replay");
  assert.equal(going.to, "/replay/s1");
  assert.equal(going.note, "2020년 3월 급락, 판단 2/5");
  const fresh = nextStep({ focus: "LAB", cert: null, replay: null, pick: pick() });
  assert.equal(fresh.to, "/replay");
  assert.equal(fresh.label, "차트 복기 시작하기");
});

test("투운사 오늘 목표가 남았으면 문제 풀기를 권한다", () => {
  const step = nextStep({ focus: "BASICS", cert: plan(), replay: null, pick: pick() });
  assert.equal(step.kind, "cert");
  assert.equal(step.to, "/academy/cert-lab");
  assert.equal(step.note, "오늘 목표까지 12문제 남았어요.");
});

test("투운사를 골랐지만 계획이 없으면 문제 풀기를, 목표를 채웠으면 개념을 권한다", () => {
  assert.equal(nextStep({ focus: "CERT", cert: null, replay: null, pick: pick() }).kind, "cert");
  assert.equal(nextStep({ focus: "CERT", cert: plan({ saved: false }), replay: null, pick: pick() }).kind, "cert");
  assert.equal(nextStep({ focus: "CERT", cert: plan({ solvedToday: 20 }), replay: null, pick: pick() }).kind, "concept");
});

test("나머지는 이어서 배울 개념을, 남은 개념이 없으면 과정 목록을 권한다", () => {
  const step = nextStep({ focus: "BASICS", cert: null, replay: session(), pick: pick() });
  assert.deepEqual(step, { kind: "concept", label: "이어서 배우기", to: "/learn/bond-basics?course=securities-intro", note: "증권 입문, 채권이란" });
  assert.equal(nextStep({ focus: "BASICS", cert: null, replay: null, pick: pick(false) }).label, "첫 개념 배우기");
  assert.equal(nextStep({ focus: "BASICS", cert: plan({ solvedToday: 20 }), replay: null, pick: null }).to, "/courses");
});

test("투운사 과목으로 오늘의 학습을 풀었으면 시험 준비를 고르지 않았어도 투운사 문제를 권한다", () => {
  const noPlan = plan({ saved: false });
  assert.equal(nextStep({ focus: "BASICS", cert: noPlan, replay: null, pick: pick(), track: "CERT" }).kind, "cert");
  assert.equal(nextStep({ focus: "BASICS", cert: noPlan, replay: null, pick: pick(), track: "BASIC" }).kind, "concept");
  assert.equal(nextStep({ focus: "BASICS", cert: plan({ solvedToday: 20 }), replay: null, pick: pick(), track: "CERT" }).kind, "concept");
  assert.equal(nextStep({ focus: "LAB", cert: null, replay: null, pick: pick(), track: "CERT" }).kind, "replay");
});

test("뉴스 이해하기를 고른 사람에게는 기사 읽기를 권한다", () => {
  assert.equal(nextStep({ focus: "NEWS", cert: null, replay: null, pick: pick() }).to, "/reader");
  assert.equal(nextStep({ focus: "NEWS", cert: null, replay: null, pick: pick(), track: "CERT" }).kind, "cert");
});

test("다시 볼 것의 수", () => {
  assert.deepEqual(reviewCounts(null, null), { due: 0, wrong: 0 });
  assert.deepEqual(reviewCounts([due({ dueNow: true }), due({ slug: "bond" })], [miss({}), miss({ questionId: "q2" })]), { due: 1, wrong: 2 });
});

const act = (kind: string, label: string, points: number, at = "2026-12-24T14:10:42+09:00") => ({ kind, label, points, at });

test("최근 활동은 같은 날 잇달아 한 같은 활동을 한 줄로 묶는다", () => {
  const lines = recentLines([
    act("CERT_ANSWER", "투운사 문제 정답", 4),
    act("CERT_ANSWER", "투운사 문제 정답", 4, "2026-12-24T14:10:40+09:00"),
    act("DAILY_COMPLETE", "오늘의 학습 완료", 20),
    act("DAILY_ANSWER", "오늘의 학습 문제 풀이", 10),
    act("DAILY_ANSWER", "오늘의 학습 문제 풀이", 3, "2026-12-23T21:00:00+09:00"),
  ]);
  assert.deepEqual(lines.map(line => [line.label, line.count, line.points]), [
    ["투운사 문제 정답", 2, 8],
    ["오늘의 학습 완료", 1, 20],
    ["오늘의 학습 문제 풀이", 1, 10],
    ["오늘의 학습 문제 풀이", 1, 3],
  ]);
  assert.equal(lines[0].at, "2026-12-24T14:10:42+09:00");
  assert.ok(lines.every(line => !line.more));
});

test("최근 활동이 열 줄에서 끊기면 잘렸을 수 있는 끝 묶음을 뺀다", () => {
  const cut = [
    ...Array.from({ length: 6 }, () => act("CERT_ANSWER", "투운사 문제 정답", 4)),
    act("DAILY_COMPLETE", "오늘의 학습 완료", 20),
    ...Array.from({ length: 3 }, () => act("DAILY_ANSWER", "오늘의 학습 문제 풀이", 10)),
  ];
  assert.deepEqual(recentLines(cut).map(line => [line.label, line.count, line.points]), [["투운사 문제 정답", 6, 24], ["오늘의 학습 완료", 1, 20]]);
  const only = recentLines(Array.from({ length: 10 }, () => act("CERT_ANSWER", "투운사 문제 정답", 4)));
  assert.deepEqual(only.map(line => [line.count, line.points, line.more]), [[10, 40, true]]);
  assert.equal(recentLines([]).length, 0);
  assert.equal(recentLines(Array.from({ length: 9 }, (_, index) => act(`K${index}`, `활동 ${index}`, 1))).length, 5);
});

test("내일 다시 나올 문제는 내일까지 때가 되는 것만, 많아야 둘", () => {
  const today = "2026-12-24";
  assert.equal(tomorrowReviews([], [], today, "BASIC"), 0);
  assert.equal(tomorrowReviews([due({})], [], today, "BASIC"), 1);
  assert.equal(tomorrowReviews([due({ dueAt: "2026-12-27T09:00:00+09:00" })], [], today, "BASIC"), 0);
  assert.equal(tomorrowReviews([due({}), due({ slug: "bond" }), due({ slug: "etf", target: "TERM" })], [], today, "BASIC"), 2);
  // 내일 밤 11시 59분은 내일이고, 모레 0시는 내일이 아니다.
  assert.equal(tomorrowReviews([due({ dueAt: "2026-12-25T23:59:00+09:00" })], [], today, "BASIC"), 1);
  assert.equal(tomorrowReviews([due({ dueAt: "2026-12-26T00:00:00+09:00" })], [], today, "BASIC"), 0);
});

test("내일 다시 나올 문제는 과목을 가리고, 한 묶음의 틀린 문제는 문제 수로 센다", () => {
  const today = "2026-12-24";
  const cert = due({ slug: "cert:am-s1", target: "CERT" });
  assert.equal(tomorrowReviews([cert], [], today, "BASIC"), 0);
  assert.equal(tomorrowReviews([cert], [], today, "CERT"), 1);
  assert.equal(tomorrowReviews([due({ questionCount: 3, incorrectCount: 2 })], [miss({}), miss({ questionId: "q2" })], today, "BASIC"), 2);
  assert.equal(tomorrowReviews([due({})], [miss({ target: "CERT" })], today, "BASIC"), 1);
});
