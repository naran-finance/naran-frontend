import { test } from "node:test";
import assert from "node:assert/strict";
import type { UsageOverview } from "../api/usage.ts";
import {
  MIN_SAMPLE, average, axisTicks, cohortRows, deviceShares, errorSpan, funnelSteps, percentLabel, settled, share, summarize, usageSpan,
} from "./usageStats.ts";

function overview(change: Partial<UsageOverview> = {}): UsageOverview {
  return {
    from: "2026-12-18",
    to: "2026-12-24",
    days: [
      { date: "2026-12-18", visitors: 100, members: 30, pageViews: 600, signups: 6, dailyStarts: 50, dailyDones: 40 },
      { date: "2026-12-19", visitors: 120, members: 40, pageViews: 700, signups: 8, dailyStarts: 60, dailyDones: 45 },
      { date: "2026-12-20", visitors: 0, members: 0, pageViews: 0, signups: 0, dailyStarts: 0, dailyDones: 0 },
      { date: "2026-12-21", visitors: 80, members: 20, pageViews: 300, signups: 2, dailyStarts: 30, dailyDones: 20 },
      { date: "2026-12-22", visitors: 90, members: 25, pageViews: 350, signups: 4, dailyStarts: 35, dailyDones: 25 },
      { date: "2026-12-23", visitors: 110, members: 35, pageViews: 500, signups: 10, dailyStarts: 45, dailyDones: 30 },
      { date: "2026-12-24", visitors: 60, members: 15, pageViews: 200, signups: 3, dailyStarts: 20, dailyDones: 10 },
    ],
    funnel: { visitors: 560, dailyStart: 240, dailyDone: 170, signupView: 90, signupDone: 33 },
    retention: [
      { cohort: "2026-12-18", size: 20, day1: 8, day7: null },
      { cohort: "2026-12-19", size: 30, day1: 12, day7: null },
      { cohort: "2026-12-22", size: 10, day1: 4, day7: null },
      { cohort: "2026-12-23", size: 10, day1: 1, day7: null },
      { cohort: "2026-12-24", size: 3, day1: null, day7: null },
    ],
    topPaths: [{ path: "/today", views: 900, visitors: 400 }],
    sources: [{ ref: "search.naver.com", visitors: 70 }],
    devices: [{ device: "MOBILE", visitors: 300 }, { device: "TABLET", visitors: 20 }, { device: "DESKTOP", visitors: 240 }],
    ...change,
  };
}

test("기간은 서버가 받는 값만 고른다", () => {
  assert.equal(usageSpan("7"), 7);
  assert.equal(usageSpan("90"), 90);
  assert.equal(usageSpan("28"), 14);
  assert.equal(usageSpan(null), 14);
  assert.equal(usageSpan("7 or 1=1"), 14);
  assert.equal(errorSpan("1"), 1);
  assert.equal(errorSpan("14"), 7);
  assert.equal(errorSpan(undefined), 7);
});

test("표본이 기준보다 적으면 비율을 내지 않는다", () => {
  assert.equal(share(5, MIN_SAMPLE - 1), null);
  assert.equal(share(15, MIN_SAMPLE), 0.5);
  assert.equal(share(0, 0), null);
  assert.equal(share(3, 0, 0), null);
  assert.equal(share(Number.NaN, 100), null);
  assert.equal(share(1, 4, 1), 0.25);
});

test("비율은 10% 아래에서만 소수 한 자리까지 적는다", () => {
  assert.equal(percentLabel(0.4567), "46%");
  assert.equal(percentLabel(0.0684), "6.8%");
  assert.equal(percentLabel(0.05), "5%");
  assert.equal(percentLabel(0), "0%");
  assert.equal(percentLabel(1), "100%");
  assert.equal(percentLabel(0.0004), "0.1% 미만");
  assert.equal(percentLabel(0.0996), "10%");
});

test("세로축 눈금은 0에서 시작해 가장 큰 값을 덮고 간격이 정수다", () => {
  assert.deepEqual(axisTicks(0), [0, 1]);
  assert.deepEqual(axisTicks(1), [0, 1]);
  assert.deepEqual(axisTicks(3), [0, 1, 2, 3]);
  assert.deepEqual(axisTicks(7), [0, 2, 4, 6, 8]);
  assert.deepEqual(axisTicks(12), [0, 5, 10, 15]);
  assert.deepEqual(axisTicks(90), [0, 25, 50, 75, 100]);
  assert.deepEqual(axisTicks(132), [0, 50, 100, 150]);
  assert.deepEqual(axisTicks(890), [0, 250, 500, 750, 1000]);
  for (const max of [1, 2, 9, 11, 37, 99, 100, 101, 999, 4321, 50000]) {
    const ticks = axisTicks(max);
    assert.equal(ticks[0], 0, `${max}: 0에서 시작`);
    assert.ok(ticks[ticks.length - 1] >= max, `${max}: 가장 큰 값을 덮는다`);
    assert.ok(ticks.every(Number.isInteger), `${max}: 정수 눈금`);
    assert.ok(ticks.length >= 2 && ticks.length <= 6, `${max}: 눈금 수 ${ticks.length}`);
  }
});

test("가입 뒤 며칠째의 집계는 그날이 지나야 끝난 것으로 친다", () => {
  assert.equal(settled("2026-12-22", 1, "2026-12-24"), true);
  assert.equal(settled("2026-12-23", 1, "2026-12-24"), false);
  assert.equal(settled("2026-12-17", 7, "2026-12-24"), false);
  assert.equal(settled("2026-12-16", 7, "2026-12-24"), true);
  assert.equal(settled("2026-12-31", 1, "2027-01-02"), true);
});

test("맨 위 숫자는 깔때기 합계와 날짜별 값에서 나온다", () => {
  const sum = summarize(overview());
  assert.equal(sum.visitors, 560);
  assert.equal(sum.perDay, 80);
  assert.equal(sum.pageViews, 2650);
  assert.equal(sum.signups, 33);
  assert.equal(sum.signupRate, 33 / 560);
  assert.equal(sum.doneRate, 170 / 240);
  assert.equal(sum.signupFromViewRate, 33 / 90);
});

test("다음 날 재방문율에는 오늘 치와 아직 오지 않은 날을 넣지 않는다", () => {
  const sum = summarize(overview());
  // 12월 23일에 가입한 사람의 다음 날은 오늘(24일)이라 아직 세는 중이다.
  assert.deepEqual(sum.nextDay, { joined: 60, back: 24, rate: 0.4 });
  assert.deepEqual(sum.week, { joined: 0, back: 0, rate: null });
});

test("표본이 적은 기간에는 비율이 모두 비어 있다", () => {
  const few = summarize(overview({
    funnel: { visitors: 12, dailyStart: 5, dailyDone: 4, signupView: 3, signupDone: 1 },
    retention: [{ cohort: "2026-12-20", size: 4, day1: 2, day7: null }],
  }));
  assert.equal(few.signupRate, null);
  assert.equal(few.doneRate, null);
  assert.equal(few.signupFromViewRate, null);
  assert.deepEqual(few.nextDay, { joined: 4, back: 2, rate: null });
  assert.equal(few.signups, 1);
});

test("하루 평균은 10부터 정수로, 그 아래는 소수 한 자리까지 적는다", () => {
  assert.equal(average(2454, 14), 175);
  assert.equal(average(139, 14), 9.9);
  assert.equal(average(140, 14), 10);
  assert.equal(average(12, 7), 1.7);
  assert.equal(average(0, 7), 0);
  assert.equal(average(5, 0), 0);
  assert.equal(average(Number.NaN, 7), 0);
});

test("날짜가 하나도 없어도 하루 평균을 0으로 낸다", () => {
  const empty = summarize(overview({ days: [], funnel: { visitors: 0, dailyStart: 0, dailyDone: 0, signupView: 0, signupDone: 0 }, retention: [] }));
  assert.equal(empty.perDay, 0);
  assert.equal(empty.pageViews, 0);
  assert.equal(empty.signupRate, null);
});

test("깔때기는 방문에서 가입까지 다섯 줄이고 비율은 방문자 대비다", () => {
  const steps = funnelSteps(overview().funnel);
  assert.deepEqual(steps.map(step => step.id), ["visit", "start", "done", "signupView", "signup"]);
  assert.deepEqual(steps.map(step => step.people), [560, 240, 170, 90, 33]);
  assert.equal(steps[0].ofVisitors, 1);
  assert.equal(steps[2].ofVisitors, 170 / 560);
  assert.ok(funnelSteps({ visitors: 10, dailyStart: 4, dailyDone: 2, signupView: 1, signupDone: 0 }).every(step => step.ofVisitors === null));
});

test("기기 비율은 세 종류의 합을 전체로 본다", () => {
  const rows = deviceShares(overview().devices);
  assert.deepEqual(rows.map(row => row.label), ["휴대전화", "태블릿", "데스크톱"]);
  assert.equal(rows[0].share, 300 / 560);
  assert.equal(rows[1].share, 20 / 560);
  assert.ok(deviceShares([{ device: "MOBILE", visitors: 3 }, { device: "TABLET", visitors: 0 }, { device: "DESKTOP", visitors: 2 }]).every(row => row.share === null));
});

test("재방문 표는 최근에 가입한 날부터 놓고 줄마다 상태를 가른다", () => {
  const rows = cohortRows(overview());
  assert.deepEqual(rows.map(row => row.cohort), ["2026-12-24", "2026-12-23", "2026-12-22", "2026-12-19", "2026-12-18"]);
  assert.deepEqual(rows[0].day1, { state: "waiting" });
  assert.deepEqual(rows[1].day1, { state: "counting", back: 1, rate: null });
  assert.deepEqual(rows[2].day1, { state: "counted", back: 4, rate: null });
  assert.deepEqual(rows[3].day1, { state: "counted", back: 12, rate: 0.4 });
  assert.deepEqual(rows[4].day7, { state: "waiting" });
});
