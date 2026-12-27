import type { UsageCohort, UsageDevice, UsageFunnel, UsageOverview } from "../api/usage.ts";
import { addDays } from "./day.ts";

/** 운영 화면의 사용 통계 계산. 응답은 omf-docs/contracts/usage-analytics.md 1절 "보기"의 모양이다. */

/** 서버가 받는 기간(일). 다른 값은 400으로 거절한다. */
export const USAGE_SPANS = [7, 14, 30, 90] as const;
export type UsageSpan = (typeof USAGE_SPANS)[number];
export const DEFAULT_SPAN: UsageSpan = 14;

/** 주소에 적힌 기간을 읽는다. 서버가 받지 않는 값이면 기본 기간으로 돌아간다. */
export function usageSpan(raw: string | null | undefined): UsageSpan {
  return USAGE_SPANS.find(span => String(span) === raw) ?? DEFAULT_SPAN;
}

/** 화면 오류 목록의 기간(일). 서버는 1부터 30까지 받고, 30일 동안 다시 나지 않은 오류는 지운다. */
export const ERROR_SPANS = [1, 7, 30] as const;
export type ErrorSpan = (typeof ERROR_SPANS)[number];
export const DEFAULT_ERROR_SPAN: ErrorSpan = 7;

export function errorSpan(raw: string | null | undefined): ErrorSpan {
  return ERROR_SPANS.find(span => String(span) === raw) ?? DEFAULT_ERROR_SPAN;
}

/**
 * 비율을 보여 주는 데 필요한 표본 수. 계약에는 기준이 없어 화면에서 정했다.
 * 이보다 적으면 한두 명에 비율이 크게 흔들려 숫자가 뜻을 갖지 못한다.
 */
export const MIN_SAMPLE = 30;

/** 전체 가운데 얼마인지(1이 전부). 전체가 표본 기준에 못 미치면 null이고, 그때는 비율을 보여 주지 않는다. */
export function share(part: number, whole: number, min = MIN_SAMPLE): number | null {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0 || whole < min) return null;
  return part / whole;
}

/** 46%, 6.8%처럼 적는다. 10% 아래는 소수 한 자리까지다. */
export function percentLabel(value: number): string {
  const percent = value * 100;
  if (percent > 0 && percent < 0.1) return "0.1% 미만";
  return `${percent < 10 ? Math.round(percent * 10) / 10 : Math.round(percent)}%`;
}

/**
 * 세로축 눈금. 0에서 시작해 가장 큰 값을 덮는 반듯한 수까지 같은 간격으로 나눈다.
 * 사람이나 횟수를 세는 축이라 간격은 늘 정수다.
 */
export function axisTicks(max: number, about = 4): number[] {
  if (!(max > 0)) return [0, 1];
  const rough = max / about;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const sizes = unit >= 10 ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10];
  const step = Math.max(1, sizes.map(times => times * unit).find(size => size >= rough) ?? unit * 10);
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
}

/** 가입한 사람 가운데 며칠 뒤 다시 온 사람 */
export interface Returning {
  /** 그날의 집계가 끝난 가입자 수 */
  joined: number;
  back: number;
  rate: number | null;
}

export interface UsageSummary {
  /** 날마다 센 방문자를 더한 값. 같은 사람이 여러 날 오면 날마다 다시 센다. */
  visitors: number;
  /** 하루 평균 방문자. 10명부터는 정수로, 그 아래는 소수 한 자리까지 */
  perDay: number;
  pageViews: number;
  signups: number;
  /** 방문자 가운데 가입한 비율 */
  signupRate: number | null;
  starts: number;
  dones: number;
  /** 오늘의 학습을 시작한 사람 가운데 마친 비율 */
  doneRate: number | null;
  /** 가입 화면을 본 사람 가운데 가입한 비율 */
  signupFromViewRate: number | null;
  nextDay: Returning;
  week: Returning;
}

/**
 * 가입한 날에서 offset일 뒤의 집계가 끝났는지. 그날이 오늘이면 하루가 끝날 때까지 수가 늘 수 있어 끝난 것으로 치지 않는다.
 * 날짜는 YYYY-MM-DD라 글자 순서로 견줘도 된다.
 */
export function settled(cohortDay: string, offset: number, today: string): boolean {
  return addDays(cohortDay, offset) < today;
}

function returning(overview: UsageOverview, offset: 1 | 7): Returning {
  let joined = 0;
  let back = 0;
  for (const cohort of overview.retention) {
    const came = offset === 1 ? cohort.day1 : cohort.day7;
    if (came === null || !settled(cohort.cohort, offset, overview.to)) continue;
    joined += cohort.size;
    back += came;
  }
  return { joined, back, rate: share(back, joined) };
}

/** 하루 평균. 큰 수에 붙은 소수는 읽는 데 방해만 돼서 10부터는 정수로 적는다. */
export function average(total: number, days: number): number {
  if (!(days > 0) || !Number.isFinite(total)) return 0;
  const mean = total / days;
  return mean >= 10 ? Math.round(mean) : Math.round(mean * 10) / 10;
}

/** 화면 맨 위 숫자들. 비율은 표본이 모자라면 null이다. */
export function summarize(overview: UsageOverview): UsageSummary {
  const { funnel, days } = overview;
  return {
    visitors: funnel.visitors,
    perDay: average(funnel.visitors, days.length),
    pageViews: days.reduce((sum, day) => sum + day.pageViews, 0),
    signups: funnel.signupDone,
    signupRate: share(funnel.signupDone, funnel.visitors),
    starts: funnel.dailyStart,
    dones: funnel.dailyDone,
    doneRate: share(funnel.dailyDone, funnel.dailyStart),
    signupFromViewRate: share(funnel.signupDone, funnel.signupView),
    nextDay: returning(overview, 1),
    week: returning(overview, 7),
  };
}

export interface FunnelStep {
  id: "visit" | "start" | "done" | "signupView" | "signup";
  label: string;
  people: number;
  /** 방문자 가운데 비율 */
  ofVisitors: number | null;
}

/** 방문에서 가입까지. 사람 수는 날마다 센 방문자를 더한 값이다. */
export function funnelSteps(funnel: UsageFunnel): FunnelStep[] {
  const steps = [
    ["visit", "방문", funnel.visitors],
    ["start", "첫 문제에 답함", funnel.dailyStart],
    ["done", "5문제를 마침", funnel.dailyDone],
    ["signupView", "가입 화면을 봄", funnel.signupView],
    ["signup", "가입", funnel.signupDone],
  ] as const;
  return steps.map(([id, label, people]) => ({ id, label, people, ofVisitors: share(people, funnel.visitors) }));
}

export const DEVICE_LABELS: Record<UsageDevice, string> = { MOBILE: "휴대전화", TABLET: "태블릿", DESKTOP: "데스크톱" };

export interface DeviceShare {
  device: UsageDevice;
  label: string;
  visitors: number;
  share: number | null;
}

/** 기기 종류별 방문자와 비율. 서버가 주는 순서(휴대전화, 태블릿, 데스크톱)를 그대로 둔다. */
export function deviceShares(devices: UsageOverview["devices"]): DeviceShare[] {
  const total = devices.reduce((sum, row) => sum + row.visitors, 0);
  return devices.map(row => ({ device: row.device, label: DEVICE_LABELS[row.device] ?? row.device, visitors: row.visitors, share: share(row.visitors, total) }));
}

/**
 * 가입한 날로 묶은 회원이 며칠 뒤 다시 왔는지.
 * waiting은 그날이 아직 오지 않은 것, counting은 그날이 오늘이라 수가 더 늘 수 있는 것이다.
 */
export type Returned = { state: "waiting" } | { state: "counting" | "counted"; back: number; rate: number | null };

export interface CohortRow {
  cohort: string;
  size: number;
  day1: Returned;
  day7: Returned;
}

function returned(cohort: UsageCohort, offset: 1 | 7, today: string): Returned {
  const back = offset === 1 ? cohort.day1 : cohort.day7;
  if (back === null) return { state: "waiting" };
  return { state: settled(cohort.cohort, offset, today) ? "counted" : "counting", back, rate: share(back, cohort.size) };
}

/** 재방문 표의 줄. 최근에 가입한 날부터 놓는다. */
export function cohortRows(overview: UsageOverview): CohortRow[] {
  return overview.retention
    .map(cohort => ({ cohort: cohort.cohort, size: cohort.size, day1: returned(cohort, 1, overview.to), day7: returned(cohort, 7, overview.to) }))
    .reverse();
}
