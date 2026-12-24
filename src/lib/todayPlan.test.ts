import { test } from "node:test";
import assert from "node:assert/strict";
import type { CertPlanToday } from "../api/certPlan";
import type { DailySummary } from "../api/daily";
import type { EconEvent } from "../api/econCalendar";
import type { ReplaySessionSummary } from "../api/types";
import { FOCUS_OPTIONS } from "./goal.ts";
import type { ContinuePick } from "./progress.ts";
import { PLAN_MAX, todayPlan, type PlanData, type PlanItem } from "./todayPlan.ts";

const daily = (over: Partial<DailySummary> = {}) => ({ date: "2026-12-25", track: "BASIC", total: 5, answered: 0, correct: 0, completed: false, ...over }) as DailySummary;
const plan = (over: Partial<CertPlanToday> = {}): CertPlanToday => ({ saved: true, examDate: "2027-01-16", daysLeft: 22, dailyGoal: 20, solvedToday: 8, ...over });
const pick = {
  course: { id: "securities-intro", title: "증권 입문", conceptCount: 24, passedCount: 5 },
  concept: { slug: "bond-basics", title: "채권이란", stageTitle: "상품의 구조" }, started: true, moved: false,
} as ContinuePick;
const replay = { id: "s 1", scenarioTitle: "2020년 3월 급락", status: "IN_PROGRESS", step: 2, totalSteps: 5 } as ReplaySessionSummary;
const event = { id: "us-cpi", title: "미국 소비자물가지수", label: "11월분", kstDate: "2026-12-25", kstTime: "22:30", localDateOnly: false } as EconEvent;

const data = (over: Partial<PlanData> = {}): PlanData =>
  ({ focus: "BASICS", daily: daily(), review: { due: 3, wrong: 2, terms: 1 }, cert: plan({ saved: false, solvedToday: 0 }), pick, replay: null, events: [event], ...over });
const ids = (items: PlanItem[]) => items.map(item => item.id);

test("목표마다 넷까지, 오늘의 문제가 맨 앞에 선다", () => {
  for (const { value } of FOCUS_OPTIONS) {
    const { now, more } = todayPlan(data({ focus: value }));
    assert.equal(now.length, PLAN_MAX, value);
    assert.equal(now[0].id, "daily", value);
    assert.equal(ids([...now, ...more]).length, new Set(ids([...now, ...more])).size, value);
  }
});

test("고른 목표가 두 번째 자리를 정한다", () => {
  assert.deepEqual(ids(todayPlan(data()).now), ["daily", "review", "learn", "calendar"]);
  assert.deepEqual(ids(todayPlan(data({ focus: "CERT" })).now), ["daily", "cert", "review", "learn"]);
  assert.deepEqual(ids(todayPlan(data({ focus: "LAB", replay })).now), ["daily", "replay", "review", "learn"]);
  assert.deepEqual(ids(todayPlan(data({ focus: "NEWS" })).now), ["daily", "read", "calendar", "review"]);
});

test("끝낸 것은 접고 다음 것이 자리를 채운다", () => {
  const { now, done } = todayPlan(data({ focus: "CERT", daily: daily({ answered: 5, correct: 4, completed: true }), cert: plan({ solvedToday: 25 }) }));
  assert.deepEqual(ids(done), ["daily", "cert"]);
  assert.equal(done[0].title, "5문제 중 4개를 맞혔어요");
  assert.deepEqual(ids(now), ["review", "learn", "calendar", "replay"]);
});

test("투운사 계획이 없는 사람에게는 아래 한 줄로만 보인다", () => {
  const without = todayPlan(data());
  assert.ok(!ids(without.now).includes("cert"));
  assert.equal(without.more[0].id, "cert");
  const saved = todayPlan(data({ cert: plan() }));
  assert.deepEqual(ids(saved.now), ["daily", "review", "cert", "learn"]);
  assert.deepEqual(saved.now[2].meter, { value: 8, max: 20 });
  assert.equal(saved.now[2].title, "오늘 목표까지 12문제");
});

test("할 것이 없는 줄은 자리를 차지하지 않는다", () => {
  const { now } = todayPlan(data({ review: { due: 0, wrong: 0, terms: 0 }, events: [], pick: null }));
  assert.deepEqual(ids(now), ["daily", "read", "replay", "predict"]);
});

test("받지 못한 자료가 있어도 오늘의 문제는 남는다", () => {
  const { now } = todayPlan(data({ daily: null, cert: null }));
  assert.equal(now[0].to, "/today");
  assert.equal(now[0].done, undefined);
});

test("줄에 적는 말", () => {
  const { now } = todayPlan(data({ daily: daily({ answered: 2 }), events: [event, { ...event, id: "b" }] }));
  assert.equal(now[0].title, "3문제 남았어요");
  assert.equal(now[1].title, "복습할 때가 된 것 3개");
  assert.equal(now[1].also?.to, "/glossary/cards");
  assert.equal(now[1].note, "아직 틀린 문제도 2개 있어요.");
  assert.equal(now[3].title, "미국 소비자물가지수 11월분");
  assert.match(now[3].note, /이번 주에 1개 더 있어요$/);
  assert.equal(todayPlan(data({ focus: "LAB", replay })).now[1].to, "/replay/s%201");
  assert.equal(todayPlan(data({ review: { due: 0, wrong: 2, terms: 0 } })).now[1].title, "아직 틀린 문제 2개");
  assert.equal(todayPlan(data({ review: { due: 1, wrong: 0, terms: 0 } })).now[1].also, undefined);
});
