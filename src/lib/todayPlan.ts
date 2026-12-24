import type { CertPlanToday } from "../api/certPlan";
import type { DailySummary } from "../api/daily";
import type { EconEvent } from "../api/econCalendar";
import type { GoalFocus } from "../api/progress";
import type { ReplaySessionSummary } from "../api/types";
import { dayText, eventName, timeLabel, whenOf } from "./econCalendar.ts";
import { CERT_LAB_PATH, CERT_STATUS_PATH, PREDICT_PATH, REPLAY_PATH, REVIEW_PATH, certLeft, dailyState } from "./home.ts";
import { conceptPath, coursePath } from "./learnLinks.ts";
import type { ContinuePick } from "./progress.ts";

/**
 * 회원 홈의 "오늘 할 것". 흩어져 있던 오늘의 5문제, 다시 볼 것, 투운사 목표, 이번 주 일정, 이어서 배우기를
 * 고른 목표에 맞는 차례로 한 줄기에 놓는다. 넷까지 보여 주고, 끝낸 것은 접고, 나머지는 아래에 한 줄씩 둔다.
 */
export type PlanId = "daily" | "review" | "cert" | "learn" | "calendar" | "replay" | "predict" | "read" | "market";

export interface PlanItem {
  id: PlanId;
  /** 무엇에 속한 일인지(이어서 배우기) */
  kind: string;
  title: string;
  note: string;
  to: string;
  action: string;
  /** 곁에 두는 두 번째 길 */
  also?: { to: string; label: string };
  /** 얼마나 했는지 보여 줄 수 있는 일 */
  meter?: { value: number; max: number };
  done?: boolean;
}

export interface TodayPlan {
  /** 지금 할 것. 첫째가 가장 먼저 권하는 일이다. */
  now: PlanItem[];
  done: PlanItem[];
  /** 자리에 들지 못한 것 */
  more: PlanItem[];
}

export const PLAN_MAX = 4;
const MORE_MAX = 3;

const ORDER: Record<GoalFocus, readonly PlanId[]> = {
  BASICS: ["daily", "review", "cert", "learn", "calendar", "read", "replay", "predict"],
  CERT: ["daily", "cert", "review", "learn", "calendar", "replay", "read", "predict"],
  LAB: ["daily", "replay", "review", "cert", "learn", "predict", "calendar", "read"],
  NEWS: ["daily", "read", "calendar", "review", "market", "cert", "learn", "replay"],
};

export interface PlanData {
  focus: GoalFocus;
  daily: DailySummary | null;
  /** reviewCounts의 결과와, 그 가운데 카드로 넘겨 볼 수 있는 용어 수 */
  review: { due: number; wrong: number; terms: number };
  cert: CertPlanToday | null;
  pick: ContinuePick | null;
  replay: ReplaySessionSummary | null;
  /** 이번 주에 남은 일정 */
  events: EconEvent[];
}

const number = (value: number) => value.toLocaleString("ko-KR");

function dailyItem(daily: DailySummary | null): PlanItem {
  const kind = `오늘의 ${daily?.total ?? 5}문제`;
  if (!daily) return { id: "daily", kind, title: "오늘의 문제 풀기", note: "용어, 개념, 투운사 문제에서 골라 드려요.", to: "/today", action: "풀기" };
  const state = dailyState(daily);
  if (state === "done") return { id: "daily", kind, title: `${daily.total}문제 중 ${daily.correct}개를 맞혔어요`, note: "내일 새 문제가 나와요.", to: "/today", action: "결과 보기", done: true };
  return state === "going"
    ? { id: "daily", kind, title: `${daily.total - daily.answered}문제 남았어요`, note: "이어서 풀면 금방 끝나요.", to: "/today", action: "이어서 풀기", meter: { value: daily.answered, max: daily.total } }
    : { id: "daily", kind, title: "3분이면 끝나요", note: "용어, 개념, 투운사 문제에서 골랐어요.", to: "/today", action: "시작하기" };
}

function reviewItem({ due, wrong, terms }: PlanData["review"]): PlanItem | null {
  if (due + wrong === 0) return null;
  return {
    id: "review", kind: "다시 볼 것",
    title: due > 0 ? `복습할 때가 된 것 ${number(due)}개` : `아직 틀린 문제 ${number(wrong)}개`,
    note: due > 0 && wrong > 0 ? `아직 틀린 문제도 ${number(wrong)}개 있어요.` : "잊을 만할 때 다시 보면 오래 남아요.",
    to: REVIEW_PATH, action: "다시 보기", ...(terms > 0 && { also: { to: "/glossary/cards", label: "용어는 카드로 보기" } }),
  };
}

export function certDay(plan: CertPlanToday): string {
  if (plan.daysLeft === null) return "시험일 미정";
  return plan.daysLeft === 0 ? "오늘이 시험일" : `시험까지 ${number(plan.daysLeft)}일`;
}

function certItem(plan: CertPlanToday | null): PlanItem {
  const base = { id: "cert" as const, kind: "투운사 시험", to: CERT_LAB_PATH, action: "문제 풀기" };
  const left = certLeft(plan);
  if (!plan || left === null) {
    return {
      ...base, title: "투운사 문제 풀기",
      note: plan && plan.solvedToday > 0 ? `오늘 ${number(plan.solvedToday)}문제를 풀었어요. 시험일을 정하면 하루 목표를 알려 드려요.` : "시험일을 정하면 날마다 풀 문제 수를 알려 드려요.",
      also: { to: CERT_STATUS_PATH, label: "시험일 정하기" },
    };
  }
  const setDate = plan.examDate === null ? { also: { to: CERT_STATUS_PATH, label: "시험일 정하기" } } : {};
  return left === 0
    ? { ...base, title: `오늘 목표 ${number(plan.dailyGoal)}문제를 채웠어요`, note: certDay(plan), action: "더 풀기", done: true }
    : { ...base, ...setDate, title: `오늘 목표까지 ${number(left)}문제`, note: certDay(plan), meter: { value: plan.solvedToday, max: plan.dailyGoal } };
}

function learnItem(pick: ContinuePick | null): PlanItem | null {
  if (!pick) return null;
  const { course, concept, started } = pick;
  return {
    id: "learn", kind: started ? "이어서 배우기" : "첫 개념 배우기", title: concept.title,
    note: course.passedCount > 0 ? `${course.title}, ${number(course.conceptCount)}개 중 ${number(course.passedCount)}개 통과` : `${course.title}, 개념 ${number(course.conceptCount)}개`,
    to: conceptPath(concept.slug, { course: course.id }), action: started ? "이어서 배우기" : "배우기",
    also: { to: coursePath(course.id), label: "과정 지도 보기" },
  };
}

function calendarItem(events: EconEvent[]): PlanItem | null {
  const [first, ...rest] = events;
  if (!first) return null;
  const when = whenOf(first, "kst");
  return {
    id: "calendar", kind: "이번 주 경제 일정", title: eventName(first),
    note: `${dayText(when.day)} ${timeLabel(when)}${rest.length > 0 ? `, 이번 주에 ${rest.length}개 더 있어요` : ""}`,
    to: `/market/calendar/${first.id}`, action: "무엇인지 보기", also: { to: "/market/calendar", label: "일정 모두 보기" },
  };
}

function replayItem(replay: ReplaySessionSummary | null): PlanItem {
  return replay
    ? { id: "replay", kind: "차트 복기", title: replay.scenarioTitle, note: `판단 ${replay.step}/${replay.totalSteps}까지 했어요.`, to: `${REPLAY_PATH}/${encodeURIComponent(replay.id)}`, action: "이어서 하기", meter: { value: replay.step, max: replay.totalSteps } }
    : { id: "replay", kind: "차트 복기", title: "지난 장면에서 판단해 보기", note: "근거를 적고 정한 뒤 결과와 견줘 봐요.", to: REPLAY_PATH, action: "시작하기" };
}

const PREDICT: PlanItem = { id: "predict", kind: "예측 챌린지", title: "가려진 차트의 다음 방향 맞히기", note: "한 판에 1분쯤 걸려요.", to: PREDICT_PATH, action: "도전하기" };
const READ: PlanItem = { id: "read", kind: "기사 읽기", title: "기사 하나 붙여 넣고 읽기", note: "모르는 말을 누르면 그 자리에서 뜻이 열려요.", to: "/reader", action: "읽기" };
const MARKET: PlanItem = { id: "market", kind: "시장 지표", title: "환율과 금리의 흐름 보기", note: "기사에 나온 숫자가 높은 편인지 견줘 봐요.", to: "/market", action: "보기" };

export function todayPlan(data: PlanData): TodayPlan {
  const items: Record<PlanId, PlanItem | null> = {
    daily: dailyItem(data.daily),
    review: reviewItem(data.review),
    cert: certItem(data.cert),
    learn: learnItem(data.pick),
    calendar: calendarItem(data.events),
    replay: replayItem(data.replay),
    predict: PREDICT,
    read: READ,
    market: MARKET,
  };
  const all = (ORDER[data.focus] ?? ORDER.BASICS).flatMap(id => items[id] ?? []);
  // 투운사를 고르지도 않고 계획도 세우지 않은 사람에게 오늘 할 것으로 권하지 않는다.
  const quiet = (item: PlanItem) => item.id === "cert" && data.focus !== "CERT" && !data.cert?.saved;
  const open = all.filter(item => !item.done && !quiet(item));
  const now = open.slice(0, PLAN_MAX);
  return {
    now,
    done: all.filter(item => item.done),
    more: [...all.filter(quiet), ...open.slice(PLAN_MAX)].slice(0, MORE_MAX),
  };
}
