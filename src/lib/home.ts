import type { CertPlanToday } from "../api/certPlan";
import type { DailyTrack } from "../api/daily";
import type { GoalFocus, ProgressRecent } from "../api/progress";
import type { ReplaySessionSummary, ReviewScheduleSummary, WrongAnswerSummary } from "../api/types";
import { addDays, dayOf } from "./day.ts";
import { COURSES_PATH, conceptPath } from "./learnLinks.ts";
import type { ContinuePick } from "./progress.ts";

export const CERT_LAB_PATH = "/academy/cert-lab";
/** 시험일과 하루 목표를 정하는 곳 */
export const CERT_STATUS_PATH = "/academy/cert-lab?tab=status";
export const REPLAY_PATH = "/replay";
export const PREDICT_PATH = "/predict";
export const REVIEW_PATH = "/me?tab=review";

/** 오늘의 5문제를 어디까지 했는지: 아직, 푸는 중, 마침 */
export type DailyState = "ready" | "going" | "done";

export function dailyState(daily: { answered: number; completed: boolean }): DailyState {
  if (daily.completed) return "done";
  return daily.answered > 0 ? "going" : "ready";
}

/** 투운사 오늘 목표까지 남은 문제 수. 계획을 세우지 않았으면 null. */
export function certLeft(cert: CertPlanToday | null): number | null {
  return cert?.saved ? Math.max(0, cert.dailyGoal - cert.solvedToday) : null;
}

export const replayInProgress = (sessions: ReplaySessionSummary[] | null): ReplaySessionSummary | null =>
  sessions?.find(session => session.status === "IN_PROGRESS") ?? null;

export interface NextStep {
  kind: "replay" | "cert" | "concept" | "courses" | "read";
  /** 단추에 적을 말 */
  label: string;
  to: string;
  /** 단추 옆에 무엇인지 알리는 한 줄 */
  note: string;
}

/**
 * 오늘의 5문제를 마친 사람에게 권할 한 가지. 고른 목적을 먼저 따른다.
 * 차트 판단 연습을 고른 사람에게는 하던 복기를, 뉴스 이해하기를 고른 사람에게는 기사 읽기를, 투운사 오늘 목표가 남은 사람에게는 문제 풀기를, 나머지는 이어서 배울 개념을 권한다.
 * track은 방금 푼 오늘의 학습 과목이다. 투운사 과목으로 풀었으면 시험 준비를 고르지 않았어도 투운사 문제를 권한다.
 */
export function nextStep({ focus, cert, replay, pick, track }: {
  focus: GoalFocus;
  cert: CertPlanToday | null;
  replay: ReplaySessionSummary | null;
  pick: ContinuePick | null;
  track?: DailyTrack;
}): NextStep {
  if (focus === "LAB") {
    return replay
      ? { kind: "replay", label: "차트 복기 이어서 하기", to: `${REPLAY_PATH}/${encodeURIComponent(replay.id)}`, note: `${replay.scenarioTitle}, 판단 ${replay.step}/${replay.totalSteps}` }
      : { kind: "replay", label: "차트 복기 시작하기", to: REPLAY_PATH, note: "지난 장면에서 근거를 적고 판단해 봐요." };
  }
  if (focus === "NEWS" && track !== "CERT") {
    return { kind: "read", label: "기사 하나 읽어 보기", to: "/reader", note: "모르는 말을 누르면 그 자리에서 뜻이 열려요." };
  }
  const left = certLeft(cert);
  if (left !== null && left > 0) {
    return { kind: "cert", label: "투운사 문제 풀기", to: CERT_LAB_PATH, note: `오늘 목표까지 ${left}문제 남았어요.` };
  }
  if ((focus === "CERT" || track === "CERT") && left === null) {
    return { kind: "cert", label: "투운사 문제 풀기", to: CERT_LAB_PATH, note: "시험일을 정하면 날마다 풀 문제 수를 알려 드려요." };
  }
  if (pick) {
    return {
      kind: "concept",
      label: pick.started ? "이어서 배우기" : "첫 개념 배우기",
      to: conceptPath(pick.concept.slug, { course: pick.course.id }),
      note: `${pick.course.title}, ${pick.concept.title}`,
    };
  }
  return { kind: "courses", label: "과정 둘러보기", to: COURSES_PATH, note: "공개된 과정을 모두 마쳤어요." };
}

/** 다시 볼 것: 복습할 때가 된 묶음(개념, 용어, 투운사 과목) 수와 아직 틀린 채인 문제 수 */
export function reviewCounts(schedule: ReviewScheduleSummary[] | null, wrong: WrongAnswerSummary[] | null): { due: number; wrong: number } {
  return { due: schedule?.filter(item => item.dueNow).length ?? 0, wrong: wrong?.length ?? 0 };
}

export interface RecentLine {
  kind: string;
  label: string;
  /** 잇달아 한 횟수 */
  count: number;
  /** 합친 도토리 */
  points: number;
  /** 가장 최근에 한 때 */
  at: string;
  /** 서버가 준 줄이 여기서 끊겨 실제로는 더 많을 수 있는지 */
  more: boolean;
}

/** 서버가 주는 최근 활동의 줄 수(계약: 최근 열 줄) */
export const RECENT_WINDOW = 10;

/**
 * 최근 활동을 화면에 적을 줄로 바꾼다. 같은 날 잇달아 한 같은 활동은 한 줄로 묶어 횟수와 합친 도토리를 적는다.
 * 서버는 열 줄만 주므로 맨 끝 묶음은 잘렸을 수 있다. 다른 줄이 있으면 그 묶음을 빼고, 그것뿐이면 "이상"으로 적게 표시한다.
 */
export function recentLines(recent: ProgressRecent[], max = 5): RecentLine[] {
  const lines: RecentLine[] = [];
  for (const item of recent) {
    const last = lines[lines.length - 1];
    if (last && last.kind === item.kind && last.label === item.label && dayOf(last.at) === dayOf(item.at)) {
      last.count += 1;
      last.points += item.points;
    } else {
      lines.push({ kind: item.kind, label: item.label, count: 1, points: item.points, at: item.at, more: false });
    }
  }
  if (recent.length >= RECENT_WINDOW) {
    if (lines.length > 1) lines.pop();
    else if (lines.length === 1) lines[0].more = true;
  }
  return lines.slice(0, max);
}

/** 오늘의 학습 한 묶음에 다시 나오는 문제는 많아야 둘이다(백엔드 DailyPicker.MAX_REVIEWS). */
export const DAILY_MAX_REVIEWS = 2;

const inTrack = (target: ReviewScheduleSummary["target"], track: DailyTrack) => (track === "CERT" ? target === "CERT" : target !== "CERT");

/**
 * 내일의 묶음에 다시 나올 문제 수. 서버는 이 수를 주지 않아 묶음을 만드는 규칙대로 센다:
 * 내일이 끝나기 전에 복습할 때가 되는 문제 가운데 같은 과목의 것을, 많아야 둘.
 * 복습 일정은 묶음(개념, 용어) 단위라 묶음마다 적어도 한 문제로 세고, 틀린 문제는 문제 단위로 센다.
 */
export function tomorrowReviews(
  schedule: ReviewScheduleSummary[], wrong: WrongAnswerSummary[], today: string, track: DailyTrack,
): number {
  const tomorrow = addDays(today, 1);
  const soon = (dueAt: string) => dayOf(dueAt) <= tomorrow;
  const groups = schedule.filter(item => inTrack(item.target, track) && soon(item.dueAt)).length;
  const questions = wrong.filter(item => inTrack(item.target, track) && soon(item.dueAt)).length;
  return Math.min(DAILY_MAX_REVIEWS, Math.max(groups, questions));
}
