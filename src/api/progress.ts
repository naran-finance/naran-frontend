import { request, type RequestOptions } from "./client";

/** 진도와 도토리 계약: omf-docs/contracts/progress.md. 점수는 서버가 정하고 화면은 받은 값을 그대로 보여 준다. */
export type GoalFocus = "BASICS" | "CERT" | "LAB" | "NEWS";

export interface ProgressDay {
  date: string;
  points: number;
}

export interface FreshBadge {
  code: string;
  title: string;
  description: string;
  earnedAt: string;
}

export interface ProgressRecent {
  kind: string;
  label: string;
  points: number;
  at: string;
}

export interface ProgressSummary {
  /** 지금까지 얻은 도토리 */
  points: number;
  /** floor는 이 레벨이 시작되는 도토리, next는 다음 레벨이 시작되는 도토리 */
  level: { number: number; title: string; floor: number; next: number };
  today: { points: number };
  /** doneToday가 false여도 어제까지 이어졌으면 current는 그대로다 */
  streak: { current: number; longest: number; doneToday: boolean };
  /** days는 월요일부터 일요일까지 일곱 칸. 아직 오지 않은 날도 0으로 온다 */
  week: { goalDays: number; doneDays: number; met: boolean; days: ProgressDay[] };
  /** chosen이 false면 weeklyDays와 focus는 기본값이다 */
  goal: { weeklyDays: number; focus: GoalFocus; chosen: boolean };
  /** fresh는 아직 봤다고 적지 않은 배지. 얻은 순서대로다 */
  badges: { earned: number; total: number; fresh: FreshBadge[] };
  /** 최근에 적힌 줄. 가장 최근 것이 먼저다 */
  recent: ProgressRecent[];
}

export interface BadgeView {
  code: string;
  title: string;
  description: string;
  earned: boolean;
  earnedAt: string | null;
  progress: { current: number; target: number };
}

/** 과정 계약: omf-docs/contracts/learning-courses.md의 GET /me/courses */
export type CourseKind = "TRACK" | "PATH" | "ROADMAP";

export interface NextConcept {
  slug: string;
  title: string;
  stageTitle: string;
}

export interface MyCourse {
  id: string;
  kind: CourseKind;
  title: string;
  summary: string;
  /** "입문", "기초", "심화". 화면에 그대로 보여 준다 */
  level: string;
  minutes: number;
  order: number;
  stageCount: number;
  conceptCount: number;
  quizCount: number;
  passedCount: number;
  percent: number;
  /** 모두 통과했으면 null */
  nextConcept: NextConcept | null;
  /** 이 과정의 개념에서 확인 문제를 마지막으로 낸 때 */
  lastStudiedAt: string | null;
}

export interface MyCourses {
  /** 공개된 개념 수와 그 가운데 통과한 수. 한 개념이 여러 과정에 들어 있어 과정별 수를 더하면 안 된다 */
  conceptCount: number;
  passedCount: number;
  lastStudiedAt: string | null;
  courses: MyCourse[];
}

export const progressApi = {
  summary: (options?: RequestOptions) => request<ProgressSummary>("/me/progress", options),
  badges: () => request<{ badges: BadgeView[] }>("/me/progress/badges"),
  /** 본 배지를 적어 둔다. 다음 요약의 fresh에서 빠진다. */
  seen: (codes: string[]) => request<void>("/me/progress/badges/seen", { method: "POST", body: JSON.stringify({ codes }) }),
  /** 처음 정하면 서버가 환영 도토리를 준다. 바뀐 요약이 돌아온다. */
  saveGoal: (goal: { weeklyDays: number; focus: GoalFocus }) =>
    request<ProgressSummary>("/me/progress/goal", { method: "PUT", body: JSON.stringify(goal) }),
  /** 도토리를 얻은 날만 날짜순으로 온다. */
  history: (days = 84) => request<{ days: ProgressDay[] }>(`/me/progress/history?days=${days}`),
  courses: () => request<MyCourses>("/me/courses"),
};
