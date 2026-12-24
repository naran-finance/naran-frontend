import assert from "node:assert/strict";
import { test } from "node:test";
import type { FreshBadge, MyCourse, MyCourses, ProgressSummary } from "../api/progress.ts";
import {
  celebrationsOf, diffProgress, heatLevel, heatWeeks, isSolvingPath, levelProgress, mergeCelebrations, pickContinue, streakLine, streakMilestone,
  weekCells, weekDaysLeft, weekOutlook, withThisWeek,
} from "./progress.ts";
import { pickResume } from "./learnLinks.ts";

const badge = (code: string): FreshBadge => ({ code, title: code, description: "", earnedAt: "2026-12-24T14:00:00+09:00" });

const WEEK = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];

function summary(change: Partial<ProgressSummary> = {}): ProgressSummary {
  return {
    points: 240,
    level: { number: 2, title: "씨앗", floor: 100, next: 250 },
    today: { points: 0 },
    streak: { current: 2, longest: 4, doneToday: false },
    week: { goalDays: 5, doneDays: 2, met: false, days: WEEK.map((date, index) => ({ date, points: index < 2 ? 50 : 0 })) },
    goal: { weeklyDays: 5, focus: "BASICS", chosen: true },
    badges: { earned: 1, total: 30, fresh: [] },
    recent: [],
    ...change,
  };
}

test("처음 받은 요약은 달라진 것이 없다고 본다", () => {
  const delta = diffProgress(null, summary({ badges: { earned: 1, total: 30, fresh: [badge("BETA")] } }));
  assert.deepEqual(delta, { points: 0, levelUp: null, badges: [], weekGoalMet: false, streak: null });
  assert.deepEqual(celebrationsOf(delta, summary()), []);
});

test("얻은 도토리는 두 요약의 차이이고 줄어든 것은 0이다", () => {
  assert.equal(diffProgress(summary(), summary({ points: 270 })).points, 30);
  assert.equal(diffProgress(summary(), summary({ points: 200 })).points, 0);
  assert.equal(diffProgress(summary(), summary()).points, 0);
});

test("레벨이 오르면 앞뒤 레벨과 새 이름을 돌려준다", () => {
  const after = summary({ points: 260, level: { number: 3, title: "새싹", floor: 250, next: 450 } });
  assert.deepEqual(diffProgress(summary(), after).levelUp, { from: 2, to: 3, title: "새싹" });
  assert.equal(diffProgress(summary(), summary({ points: 245 })).levelUp, null);
});

test("새 배지는 앞 요약에 없던 것만 꼽고, 이미 보여 준 것은 뺀다", () => {
  const before = summary({ badges: { earned: 1, total: 30, fresh: [badge("BETA")] } });
  const after = summary({ badges: { earned: 3, total: 30, fresh: [badge("BETA"), badge("DAILY_1"), badge("FIRST_ACORN")] } });
  assert.deepEqual(diffProgress(before, after).badges.map(item => item.code), ["DAILY_1", "FIRST_ACORN"]);
  assert.deepEqual(diffProgress(before, after, new Set(["DAILY_1"])).badges.map(item => item.code), ["FIRST_ACORN"]);
});

test("주간 목표는 방금 채웠을 때만 알린다", () => {
  const met = summary({ week: { ...summary().week, doneDays: 5, met: true } });
  assert.equal(diffProgress(summary(), met).weekGoalMet, true);
  assert.equal(diffProgress(met, met).weekGoalMet, false);
  // 지난주에 채운 뒤 새 주가 됐으면 앞 값의 달성은 치지 않는다.
  const lastWeek = summary({ week: { goalDays: 5, doneDays: 5, met: true, days: WEEK.map(date => ({ date: date.replace("-2", "-1"), points: 10 })) } });
  assert.equal(diffProgress(lastWeek, summary()).weekGoalMet, false);
  assert.equal(diffProgress(lastWeek, met).weekGoalMet, true);
});

test("연속 학습일은 늘었을 때만 돌려주고 고비는 3, 7, 30, 100일이다", () => {
  const grown = diffProgress(summary(), summary({ streak: { current: 3, longest: 4, doneToday: true } }));
  assert.deepEqual(grown.streak, { from: 2, to: 3 });
  assert.equal(streakMilestone(grown.streak), 3);
  assert.equal(diffProgress(summary(), summary()).streak, null);
  assert.equal(streakMilestone({ from: 3, to: 4 }), null);
  assert.equal(streakMilestone({ from: 6, to: 7 }), 7);
  assert.equal(streakMilestone({ from: 29, to: 30 }), 30);
  assert.equal(streakMilestone({ from: 99, to: 100 }), 100);
  assert.equal(streakMilestone({ from: 2, to: 8 }), 7);
  assert.equal(streakMilestone(null), null);
});

test("축하는 레벨, 연속 학습, 주간 목표, 배지 차례이고 같은 일을 두 번 알리지 않는다", () => {
  const after = summary({ week: { ...summary().week, goalDays: 3, doneDays: 3, met: true } });
  const list = celebrationsOf({
    points: 120,
    levelUp: { from: 4, to: 5, title: "새싹" },
    badges: [badge("DAILY_10"), badge("LEVEL_5"), badge("STREAK_7"), badge("WEEK_GOAL_1"), badge("PERFECT_DAY")],
    weekGoalMet: true,
    streak: { from: 6, to: 7 },
  }, after);
  assert.deepEqual(list.map(item => item.kind), ["level", "streak", "week", "badges"]);
  assert.deepEqual(list.map(item => item.badges.map(one => one.code)), [["LEVEL_5"], ["STREAK_7"], ["WEEK_GOAL_1"], ["DAILY_10", "PERFECT_DAY"]]);
  assert.deepEqual(list[2], { kind: "week", goalDays: 3, badges: [badge("WEEK_GOAL_1")] });
});

test("고비가 아닌 연속 학습과 도토리만 얻은 것은 창을 띄우지 않는다", () => {
  const list = celebrationsOf({ points: 30, levelUp: null, badges: [], weekGoalMet: false, streak: { from: 4, to: 5 } }, summary());
  assert.deepEqual(list, []);
  // 연속 학습 배지만 따로 오면 배지 창에 넣는다.
  const lone = celebrationsOf({ points: 0, levelUp: null, badges: [badge("STREAK_3")], weekGoalMet: false, streak: null }, summary());
  assert.deepEqual(lone, [{ kind: "badges", badges: [badge("STREAK_3")] }]);
});

test("기다리는 축하에 같은 종류가 오면 하나로 합치고 차례를 지킨다", () => {
  const first = mergeCelebrations([], [{ kind: "badges", badges: [badge("FIRST_ACORN")] }], false);
  const second = mergeCelebrations(first, [
    { kind: "badges", badges: [badge("DAILY_1"), badge("FIRST_ACORN")] },
    { kind: "streak", days: 3, badges: [badge("STREAK_3")] },
  ], false);
  assert.deepEqual(second.map(item => item.kind), ["streak", "badges"]);
  assert.deepEqual(second[1].badges.map(one => one.code), ["FIRST_ACORN", "DAILY_1"]);
  const levels = mergeCelebrations(
    [{ kind: "level", level: 3, title: "새싹", badges: [] }],
    [{ kind: "level", level: 4, title: "새싹", badges: [badge("LEVEL_5")] }],
    false,
  );
  assert.deepEqual(levels, [{ kind: "level", level: 4, title: "새싹", badges: [badge("LEVEL_5")] }]);
});

test("화면에 떠 있는 축하는 합치지 않고 그 뒤에 줄을 세운다", () => {
  const shown = [{ kind: "badges" as const, badges: [badge("FIRST_ACORN")] }];
  const next = mergeCelebrations(shown, [{ kind: "badges", badges: [badge("DAILY_1")] }, { kind: "level", level: 2, title: "씨앗", badges: [] }], true);
  assert.deepEqual(next.map(item => item.kind), ["badges", "level", "badges"]);
  assert.deepEqual(next[0], shown[0]);
  assert.deepEqual(next[2].badges.map(one => one.code), ["DAILY_1"]);
});

test("문제를 푸는 화면에서는 축하 창을 미룬다", () => {
  assert.equal(isSolvingPath("/academy/cert-lab"), true);
  assert.equal(isSolvingPath("/academy/cert-lab/"), true);
  assert.equal(isSolvingPath("/predict"), true);
  assert.equal(isSolvingPath("/academy"), false);
  assert.equal(isSolvingPath("/academy/cert-lab-guide"), false);
  assert.equal(isSolvingPath("/today"), false);
  assert.equal(isSolvingPath("/"), false);
});

test("연속 학습일 옆의 한마디: 0일, 오늘 하기 전, 첫날, 이어 간 날을 따로 말한다", () => {
  assert.equal(streakLine({ current: 0, longest: 0, doneToday: false }), "한 문제만 풀어도 연속 학습이 시작돼요.");
  assert.equal(streakLine({ current: 0, longest: 6, doneToday: false }), "오늘 풀면 다시 1일부터 이어져요.");
  assert.equal(streakLine({ current: 4, longest: 6, doneToday: false }), "오늘 학습하면 5일째예요.");
  assert.equal(streakLine({ current: 1, longest: 1, doneToday: true }), "오늘 시작했어요. 내일도 하면 2일째예요.");
  assert.equal(streakLine({ current: 1, longest: 6, doneToday: true }), "오늘 다시 시작했어요. 가장 길게는 6일이에요.");
  assert.equal(streakLine({ current: 5, longest: 5, doneToday: true }), "오늘도 이어 갔어요. 지금이 가장 긴 기록이에요.");
  assert.equal(streakLine({ current: 5, longest: 9, doneToday: true }), "오늘도 이어 갔어요. 가장 길게는 9일이에요.");
});

test("이번 주 일곱 칸에 요일, 오늘, 아직 오지 않은 날을 붙인다", () => {
  const cells = weekCells(summary().week.days, "2026-12-23");
  assert.deepEqual(cells.map(cell => cell.label), ["월", "화", "수", "목", "금", "토", "일"]);
  assert.deepEqual(cells.map(cell => cell.done), [true, true, false, false, false, false, false]);
  assert.deepEqual(cells.map(cell => cell.today), [false, false, true, false, false, false, false]);
  assert.deepEqual(cells.map(cell => cell.future), [false, false, false, true, true, true, true]);
  assert.equal(weekDaysLeft(summary().week), 3);
  assert.equal(weekDaysLeft({ ...summary().week, doneDays: 6 }), 0);
});

test("남은 요일 안에 주간 목표를 채울 수 있는지 본다", () => {
  const week = summary().week;
  // 월, 화에 했고 목표는 5일. 수요일 아침이면 수~일 다섯 날이 남아 3일을 채울 수 있다.
  assert.deepEqual(weekOutlook(week, "2026-12-23"), { left: 3, reachable: true });
  // 토요일 아침이면 토, 일 이틀뿐이라 3일을 채울 수 없다.
  assert.deepEqual(weekOutlook(week, "2026-12-26"), { left: 3, reachable: false });
  // 오늘 이미 했으면 오늘은 남은 날로 치지 않는다.
  const doneToday = { ...week, doneDays: 3, days: week.days.map(day => (day.date === "2026-12-26" ? { ...day, points: 30 } : day)) };
  assert.deepEqual(weekOutlook(doneToday, "2026-12-26"), { left: 2, reachable: false });
  assert.deepEqual(weekOutlook({ ...week, doneDays: 5, met: true }, "2026-12-27"), { left: 0, reachable: true });
});

test("짙기는 도토리 0, 1 이상, 40 이상, 100 이상으로 나눈다", () => {
  assert.deepEqual([0, 1, 39, 40, 99, 100, 500].map(heatLevel), [0, 1, 1, 2, 2, 3, 3]);
});

test("최근 12주는 월요일부터 묶고 이번 주는 오늘까지만 넣는다", () => {
  const weeks = heatWeeks([
    { date: "2026-10-05", points: 20 },
    { date: "2026-12-21", points: 56 },
    { date: "2026-12-24", points: 236 },
    { date: "2026-09-30", points: 99 },
  ], "2026-12-24");
  assert.equal(weeks.length, 12);
  assert.equal(weeks[0].start, "2026-10-05");
  assert.equal(weeks[11].start, "2026-12-21");
  assert.equal(weeks[0].cells.length, 7);
  assert.equal(weeks[11].cells.length, 4);
  assert.deepEqual(weeks[11].cells.map(cell => cell.level), [2, 0, 0, 3]);
  assert.equal(weeks[11].cells[3].today, true);
  assert.deepEqual([weeks[11].studied, weeks[11].points], [2, 292]);
  assert.deepEqual([weeks[0].studied, weeks[0].points], [1, 20]);
  // 12주보다 앞선 날은 넣지 않는다.
  assert.equal(weeks.reduce((sum, week) => sum + week.points, 0), 312);
});

test("오늘이 월요일이면 이번 주는 한 칸이다", () => {
  const weeks = heatWeeks([], "2026-12-21");
  assert.equal(weeks[11].cells.length, 1);
  assert.equal(weeks[11].start, "2026-12-21");
  assert.equal(weeks[0].start, "2026-10-05");
});

test("다음 레벨까지 남은 도토리", () => {
  assert.deepEqual(levelProgress(summary()), { gained: 140, span: 150, left: 10 });
  assert.deepEqual(levelProgress({ points: 0, level: { number: 1, title: "씨앗", floor: 0, next: 100 } }), { gained: 0, span: 100, left: 100 });
});

function course(id: string, change: Partial<MyCourse> = {}): MyCourse {
  return {
    id, kind: "TRACK", title: id, summary: "", level: "입문", minutes: 20, order: 10, stageCount: 2, conceptCount: 6, quizCount: 12,
    passedCount: 0, percent: 0, nextConcept: { slug: `${id}-first`, title: "첫 개념", stageTitle: "첫 단계" }, lastStudiedAt: null,
    ...change,
  };
}

const mine = (courses: MyCourse[], passedCount = 0): MyCourses => ({ conceptCount: 67, passedCount, lastStudiedAt: null, courses });

test("기록이 없으면 입문 경로를 권한다", () => {
  const pick = pickContinue(mine([
    course("track-securities", { order: 10 }),
    course("track-foundations", { order: 20 }),
    course("securities-intro", { kind: "PATH", order: 60 }),
    course("roadmap-starter", { kind: "ROADMAP", order: 100 }),
  ]));
  assert.equal(pick?.course.id, "securities-intro");
  assert.deepEqual([pick?.started, pick?.moved], [false, false]);
});

test("입문 경로가 없으면 목록에서 가장 앞선 과정을 권한다", () => {
  const pick = pickContinue(mine([course("track-foundations", { order: 20 }), course("track-securities", { order: 10 })]));
  assert.equal(pick?.course.id, "track-securities");
});

test("가장 최근에 공부했고 남은 개념이 있는 과정을 고른다", () => {
  const pick = pickContinue(mine([
    course("track-securities", { order: 10, passedCount: 6, nextConcept: null, lastStudiedAt: "2026-12-24T05:00:00Z" }),
    course("track-foundations", { order: 20, passedCount: 2, lastStudiedAt: "2026-12-23T05:00:00.120Z" }),
    course("track-instruments", { order: 30, passedCount: 1, lastStudiedAt: "2026-12-20T05:00:00Z" }),
    course("roadmap-starter", { kind: "ROADMAP", order: 100, passedCount: 3, lastStudiedAt: "2026-12-24T06:00:00Z" }),
  ], 9));
  assert.equal(pick?.course.id, "track-foundations");
  assert.equal(pick?.concept.slug, "track-foundations-first");
  assert.deepEqual([pick?.started, pick?.moved], [true, false]);
});

test("공부한 때가 같으면 과정 목록과 같이 더 많이 채운 과정, 그다음 주제별 과정을 고른다", () => {
  const at = "2026-12-24T04:53:58.490710Z";
  const same = mine([
    course("track-securities", { order: 10, passedCount: 1, percent: 6, lastStudiedAt: at }),
    course("securities-intro", { kind: "PATH", order: 60, passedCount: 1, percent: 6, lastStudiedAt: at }),
  ], 1);
  assert.equal(pickContinue(same)?.course.id, "track-securities");
  assert.equal(pickResume(same.courses)?.id, "track-securities");
  const more = mine([
    course("track-securities", { order: 10, passedCount: 5, percent: 28, lastStudiedAt: at }),
    course("securities-intro", { kind: "PATH", order: 60, passedCount: 5, percent: 83, lastStudiedAt: at }),
  ], 5);
  assert.equal(pickContinue(more)?.course.id, "securities-intro");
  assert.equal(pickResume(more.courses)?.id, "securities-intro");
});

test("공부하던 과정을 모두 마쳤으면 다음 과정을 권하고, 남은 과정이 없으면 null이다", () => {
  const done = { passedCount: 6, percent: 100, nextConcept: null, lastStudiedAt: "2026-12-24T05:00:00Z" };
  const next = pickContinue(mine([
    course("track-securities", { order: 10, ...done }),
    course("track-instruments", { order: 30 }),
    course("track-foundations", { order: 20 }),
    course("securities-intro", { kind: "PATH", order: 60 }),
  ], 6));
  assert.equal(next?.course.id, "track-foundations");
  assert.deepEqual([next?.started, next?.moved], [true, true]);
  assert.equal(pickContinue(mine([course("track-securities", done), course("roadmap-starter", { kind: "ROADMAP" })], 6)), null);
});

test("문제를 냈지만 아직 통과한 개념이 없으면 시작 전으로 본다", () => {
  const pick = pickContinue(mine([course("track-securities", { lastStudiedAt: "2026-12-24T05:00:00Z" }), course("securities-intro", { kind: "PATH" })]));
  assert.equal(pick?.course.id, "track-securities");
  assert.equal(pick?.started, false);
});

test("12주 기록에 이번 주 요약을 덮어쓴다", () => {
  const days = [{ date: "2026-12-10", points: 30 }, { date: "2026-12-22", points: 20 }];
  const week = [
    { date: "2026-12-21", points: 0 }, { date: "2026-12-22", points: 50 }, { date: "2026-12-23", points: 0 },
    { date: "2026-12-24", points: 13 }, { date: "2026-12-25", points: 0 }, { date: "2026-12-26", points: 0 }, { date: "2026-12-27", points: 0 },
  ];
  assert.deepEqual(withThisWeek(days, week), [
    { date: "2026-12-10", points: 30 }, { date: "2026-12-22", points: 50 }, { date: "2026-12-24", points: 13 },
  ]);
  assert.deepEqual(withThisWeek([], week), [{ date: "2026-12-22", points: 50 }, { date: "2026-12-24", points: 13 }]);
  assert.deepEqual(withThisWeek(days, []), days);
});
