import type { FreshBadge, MyCourse, MyCourses, NextConcept, ProgressDay, ProgressSummary } from "../api/progress";
import { addDays, weekdayIndex } from "./day.ts";
import { INTRO_COURSE } from "./learnLinks.ts";

/** 요약을 다시 받았을 때 앞 값과 달라진 것. 점수는 서버가 정하고 여기서는 두 값의 차이만 본다. */
export interface ProgressDelta {
  /** 얻은 도토리. 줄어든 것은 0으로 본다 */
  points: number;
  levelUp: { from: number; to: number; title: string } | null;
  /** 이번에 새로 생긴 배지 */
  badges: FreshBadge[];
  /** 이번 주 목표를 방금 채웠는지 */
  weekGoalMet: boolean;
  /** 연속 학습일이 늘었으면 앞뒤 값 */
  streak: { from: number; to: number } | null;
}

export const NO_CHANGE: ProgressDelta = { points: 0, levelUp: null, badges: [], weekGoalMet: false, streak: null };

/**
 * 앞 요약과 새 요약을 견준다. 앞 값이 없으면(처음 받은 것이면) 달라진 것이 없다고 본다.
 * shown에는 이미 보여 준 배지를 준다. 봤다고 적는 요청이 실패해 서버가 다시 보내도 두 번 축하하지 않는다.
 */
export function diffProgress(before: ProgressSummary | null, after: ProgressSummary, shown?: ReadonlySet<string>): ProgressDelta {
  if (!before) return NO_CHANGE;
  const known = new Set(before.badges.fresh.map(badge => badge.code));
  const sameWeek = before.week.days[0]?.date === after.week.days[0]?.date;
  return {
    points: Math.max(0, after.points - before.points),
    levelUp: after.level.number > before.level.number
      ? { from: before.level.number, to: after.level.number, title: after.level.title }
      : null,
    badges: after.badges.fresh.filter(badge => !known.has(badge.code) && !shown?.has(badge.code)),
    weekGoalMet: after.week.met && !(sameWeek && before.week.met),
    streak: after.streak.current > before.streak.current ? { from: before.streak.current, to: after.streak.current } : null,
  };
}

/** 축하할 만한 연속 학습일. 연속 학습 배지의 기준과 같다. */
export const STREAK_MILESTONES = [3, 7, 30, 100];

/** 이번에 넘어선 고비. 여러 개를 한꺼번에 넘었으면 가장 큰 것. */
export function streakMilestone(streak: ProgressDelta["streak"]): number | null {
  if (!streak) return null;
  const crossed = STREAK_MILESTONES.filter(days => streak.from < days && days <= streak.to);
  return crossed.length > 0 ? crossed[crossed.length - 1] : null;
}

/** 축하 창 하나에 담을 내용. badges는 이 창이 함께 보여 주는 배지로, 창을 닫을 때 봤다고 적는다. */
export type Celebration =
  | { kind: "level"; level: number; title: string; badges: FreshBadge[] }
  | { kind: "streak"; days: number; badges: FreshBadge[] }
  | { kind: "week"; goalDays: number; badges: FreshBadge[] }
  | { kind: "badges"; badges: FreshBadge[] };

/**
 * 달라진 것을 축하 창 차례로 바꾼다. 같은 일을 두 번 알리지 않게, 레벨 배지는 레벨 창에, 연속 학습 배지는 연속 학습 창에,
 * 주간 목표 배지는 주간 목표 창에 넣는다. 남은 배지는 한 창에 모은다.
 */
export function celebrationsOf(delta: ProgressDelta, after: ProgressSummary): Celebration[] {
  let rest = delta.badges;
  const take = (prefix: string) => {
    const mine = rest.filter(badge => badge.code.startsWith(prefix));
    rest = rest.filter(badge => !badge.code.startsWith(prefix));
    return mine;
  };
  const list: Celebration[] = [];
  if (delta.levelUp) list.push({ kind: "level", level: delta.levelUp.to, title: delta.levelUp.title, badges: take("LEVEL_") });
  const days = streakMilestone(delta.streak);
  if (days !== null) list.push({ kind: "streak", days, badges: take("STREAK_") });
  if (delta.weekGoalMet) list.push({ kind: "week", goalDays: after.week.goalDays, badges: take("WEEK_GOAL_") });
  if (rest.length > 0) list.push({ kind: "badges", badges: rest });
  return list;
}

const CELEBRATION_ORDER: Celebration["kind"][] = ["level", "streak", "week", "badges"];

function joinBadges(earlier: FreshBadge[], later: FreshBadge[]): FreshBadge[] {
  const codes = new Set(earlier.map(badge => badge.code));
  return [...earlier, ...later.filter(badge => !codes.has(badge.code))];
}

/**
 * 기다리는 축하에 새 축하를 더한다. 같은 종류는 하나로 합쳐 창이 줄줄이 뜨지 않게 한다(값은 나중 것, 배지는 모두).
 * headShown이면 맨 앞은 지금 화면에 떠 있는 창이라 건드리지 않는다.
 */
export function mergeCelebrations(queue: Celebration[], incoming: Celebration[], headShown: boolean): Celebration[] {
  const head = headShown ? queue.slice(0, 1) : [];
  const waiting = headShown ? queue.slice(1) : [...queue];
  for (const item of incoming) {
    const at = waiting.findIndex(other => other.kind === item.kind);
    if (at === -1) waiting.push(item);
    else waiting[at] = { ...item, badges: joinBadges(waiting[at].badges, item.badges) };
  }
  waiting.sort((a, b) => CELEBRATION_ORDER.indexOf(a.kind) - CELEBRATION_ORDER.indexOf(b.kind));
  return [...head, ...waiting];
}

/** 문제나 예측 판을 하나씩 풀며 바로 채점받는 화면의 주소. 오늘의 학습은 화면이 직접 미루므로(useCelebrationHold) 여기에 넣지 않는다. */
const SOLVING_PATHS = ["/academy/cert-lab", "/predict"];

/**
 * 문제를 풀고 있는 화면인지. 여기서는 축하 창이 풀이를 끊지 않게 미뤘다가 다른 화면으로 옮기면 띄운다.
 * 얻은 도토리 한 줄은 그대로 뜬다.
 */
export function isSolvingPath(pathname: string): boolean {
  return SOLVING_PATHS.some(path => pathname === path || pathname.startsWith(`${path}/`));
}

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

export interface WeekCell {
  date: string;
  /** 월, 화, … */
  label: string;
  points: number;
  done: boolean;
  today: boolean;
  /** 아직 오지 않은 날 */
  future: boolean;
}

/** 이번 주 일곱 칸. 서버가 월요일부터 일요일까지 보낸 것을 요일과 오늘 표시를 붙여 돌려준다. */
export function weekCells(days: ProgressDay[], today: string): WeekCell[] {
  return days.map(day => ({
    date: day.date,
    label: WEEKDAYS[weekdayIndex(day.date)],
    points: day.points,
    done: day.points > 0,
    today: day.date === today,
    future: day.date > today,
  }));
}

/**
 * 연속 학습일 옆에 적는 한마디. 0일이면 어떻게 시작하는지, 오늘 아직 안 했으면 오늘 하면 며칠째인지,
 * 오늘 했으면 이어 간 것과 가장 긴 기록을 말한다. 첫날에는 "이어 갔다"고 하지 않는다.
 */
export function streakLine({ current, longest, doneToday }: ProgressSummary["streak"]): string {
  if (current === 0) return longest > 0 ? "오늘 풀면 다시 1일부터 이어져요." : "한 문제만 풀어도 연속 학습이 시작돼요.";
  if (!doneToday) return `오늘 학습하면 ${current + 1}일째예요.`;
  if (current === 1) return longest > 1 ? `오늘 다시 시작했어요. 가장 길게는 ${longest}일이에요.` : "오늘 시작했어요. 내일도 하면 2일째예요.";
  return longest > current ? `오늘도 이어 갔어요. 가장 길게는 ${longest}일이에요.` : "오늘도 이어 갔어요. 지금이 가장 긴 기록이에요.";
}

/** 이번 주 목표까지 남은 날. 이미 채웠으면 0. */
export const weekDaysLeft = (week: ProgressSummary["week"]) => Math.max(0, week.goalDays - week.doneDays);

/** 이번 주 목표까지 남은 날과, 아직 쓸 수 있는 요일(오늘 포함) 안에 채울 수 있는지. */
export function weekOutlook(week: ProgressSummary["week"], today: string): { left: number; reachable: boolean } {
  const left = weekDaysLeft(week);
  const open = week.days.filter(day => day.date > today || (day.date === today && day.points === 0)).length;
  return { left, reachable: left <= open };
}

export const HEAT_WEEKS = 12;
/** 칸의 짙기가 바뀌는 도토리 수. 1단계는 하나라도 얻은 날, 2단계와 3단계는 아래 값 이상인 날이다. */
export const HEAT_STEPS = [40, 100] as const;
export type HeatLevel = 0 | 1 | 2 | 3;

export function heatLevel(points: number): HeatLevel {
  if (points >= HEAT_STEPS[1]) return 3;
  if (points >= HEAT_STEPS[0]) return 2;
  return points > 0 ? 1 : 0;
}

export interface HeatCell {
  date: string;
  points: number;
  level: HeatLevel;
  today: boolean;
}

export interface HeatWeek {
  /** 그 주의 월요일 */
  start: string;
  /** 월요일부터. 이번 주는 오늘까지만 들어 있다 */
  cells: HeatCell[];
  /** 도토리를 얻은 날 수 */
  studied: number;
  points: number;
}

/** 오늘이 든 주까지 최근 몇 주를 주 단위로 묶는다. 서버는 도토리를 얻은 날만 보내므로 빈 날을 0으로 채운다. */
export function heatWeeks(days: ProgressDay[], today: string, weeks = HEAT_WEEKS): HeatWeek[] {
  const byDate = new Map(days.map(day => [day.date, day.points]));
  const first = addDays(today, -(7 * (weeks - 1) + weekdayIndex(today)));
  return Array.from({ length: weeks }, (_, index) => {
    const start = addDays(first, index * 7);
    const cells: HeatCell[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addDays(start, offset);
      if (date > today) break;
      const points = byDate.get(date) ?? 0;
      cells.push({ date, points, level: heatLevel(points), today: date === today });
    }
    return {
      start,
      cells,
      studied: cells.filter(cell => cell.points > 0).length,
      points: cells.reduce((sum, cell) => sum + cell.points, 0),
    };
  });
}

/**
 * 12주 기록에 요약의 이번 주 값을 덮어쓴다. 기록을 받은 뒤에 얻은 도토리도 요약만 다시 받으면 칸에 바로 보인다.
 * 날짜순으로 돌려준다.
 */
export function withThisWeek(days: ProgressDay[], week: ProgressDay[]): ProgressDay[] {
  const byDate = new Map(days.map(day => [day.date, day.points]));
  for (const day of week) {
    if (day.points > 0) byDate.set(day.date, day.points);
  }
  return [...byDate].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([date, points]) => ({ date, points }));
}

/** 다음 레벨까지의 진도. 서버가 준 floor와 next 사이에서 지금 어디인지. */
export function levelProgress(summary: Pick<ProgressSummary, "points" | "level">): { gained: number; span: number; left: number } {
  const span = Math.max(1, summary.level.next - summary.level.floor);
  const gained = Math.min(span, Math.max(0, summary.points - summary.level.floor));
  return { gained, span, left: Math.max(0, summary.level.next - summary.points) };
}

export interface ContinuePick {
  course: MyCourse;
  concept: NextConcept;
  /** 통과한 개념이 하나라도 있는지. 없으면 "시작하기"로 권한다 */
  started: boolean;
  /** 공부하던 과정을 모두 마쳐 다음 과정을 권하는 것인지 */
  moved: boolean;
}

const isMain = (course: MyCourse) => course.kind === "TRACK" || course.kind === "PATH";
const studiedAt = (course: MyCourse) => (course.lastStudiedAt ? Date.parse(course.lastStudiedAt) : 0);

/**
 * 이어서 배울 과정과 개념을 고른다. 주제별 과정과 입문 경로 가운데 가장 최근에 공부했고 아직 남은 개념이 있는 과정이다.
 * 한 개념이 여러 과정에 들어 있어 공부한 때가 같으면 더 많이 채운 과정, 주제별 과정, 목록 순서의 차례로 고른다.
 * 홈, 과정 목록, 내 학습이 모두 이 함수로 고른다. 성향별 교과서의 개념은 주제별 과정에도 들어 있어 여기서는 견주지 않는다.
 * 기록이 없으면 입문 경로를, 공부하던 과정을 모두 마쳤으면 목록에서 다음 과정을 권한다. 남은 과정이 없으면 null.
 */
export function pickContinue(mine: Pick<MyCourses, "passedCount" | "courses">): ContinuePick | null {
  const main = mine.courses.filter(isMain);
  const open = main.filter(course => course.nextConcept !== null);
  if (open.length === 0) return null;
  const started = mine.passedCount > 0;
  const byOrder = (a: MyCourse, b: MyCourse) => a.order - b.order;

  const studied = open.filter(course => course.lastStudiedAt !== null).sort((a, b) =>
    studiedAt(b) - studiedAt(a)
    || b.percent - a.percent
    || Number(b.kind === "TRACK") - Number(a.kind === "TRACK")
    || byOrder(a, b));
  if (studied.length > 0) return { course: studied[0], concept: studied[0].nextConcept!, started, moved: false };

  const moved = main.some(course => course.lastStudiedAt !== null);
  const course = (!moved && open.find(item => item.id === INTRO_COURSE)) || [...open].sort(byOrder)[0];
  return { course, concept: course.nextConcept!, started, moved };
}
