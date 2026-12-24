import type { DailyTrack } from "../api/daily";
import type { ProgressSummary } from "../api/progress";
import { withJosa } from "./josa.ts";
import { weekOutlook } from "./progress.ts";

export const TRACK_LABEL: Record<DailyTrack, string> = { BASIC: "금융 기초", CERT: "투운사 시험" };

/** 한 문제라도 풀면 그날은 과목을 바꿀 수 없다. 꺼진 단추 옆에 그 까닭을 적는다. */
export function trackLockNote(track: DailyTrack): string {
  return `오늘은 ${withJosa(TRACK_LABEL[track], "으로/로")} 시작했어요. 과목은 내일 바꿀 수 있어요.`;
}

/**
 * 다 푼 화면의 첫 문장. 몇 개를 맞혔든 깎아내리지 않고, 할 수 없는 일을 시키지 않는다.
 * 틀린 문제를 날짜에 맞춰 다시 내는 것은 회원뿐이라 비회원에게는 그렇게 말하지 않는다.
 */
export function finishLead({ total, correct, member }: { total: number; correct: number; member: boolean }): string {
  const missed = total - correct;
  if (missed === 0) {
    return member ? `${total}문제를 모두 맞혔어요. 잊을 때쯤 같은 문제로 다시 확인해요.` : `${total}문제를 모두 맞혔어요. 내일은 새 문제가 나와요.`;
  }
  const again = member ? "내일부터 다시 나오니 그때 맞히면 돼요." : "아래에서 해설을 다시 볼 수 있어요.";
  if (correct === 0) return `오늘 본 ${total}문제는 모두 새로 배운 내용이에요. ${again}`;
  return member
    ? `${total}문제 중 ${correct}개를 맞혔어요. 놓친 ${missed}문제는 내일부터 다시 나와요.`
    : `${total}문제 중 ${correct}개를 맞혔어요. 놓친 ${missed}문제는 ${again}`;
}

/** 내일의 묶음을 알리는 한 줄. reviews는 다시 나올 문제 수이고, 아직 모르면 null이다. */
export function tomorrowLine(reviews: number | null, total: number): string {
  if (reviews === null) return "내일 새 문제가 나와요.";
  const again = Math.min(Math.max(0, reviews), total);
  if (again === 0) return `내일은 새 문제 ${total}개가 나와요.`;
  return again === total ? `내일은 다시 볼 문제 ${again}개가 나와요.` : `내일은 다시 볼 문제 ${again}개와 새 문제 ${total - again}개가 나와요.`;
}

/**
 * 연속 학습 타일 아래에 적는 말. 오늘 한 것이 연속 학습에 어떻게 들어갔는지 알린다.
 * 오늘 것이 아직 요약에 들어오지 않았으면(doneToday가 false) 아무 말도 하지 않는다.
 */
export function streakNote({ current, longest, doneToday }: { current: number; longest: number; doneToday: boolean }): string | null {
  if (!doneToday) return null;
  if (current <= 1) return "오늘부터 시작이에요.";
  return current >= longest ? "오늘로 이어졌어요. 가장 긴 기록이에요." : `오늘로 이어졌어요. 가장 길게는 ${longest}일이에요.`;
}

/** 이번 주 목표 타일 아래에 적는 말 */
export function weekNote(week: ProgressSummary["week"], today: string): string {
  if (week.met) return "이번 주 목표를 채웠어요.";
  const { left, reachable } = weekOutlook(week, today);
  return reachable ? `${left}일 더 하면 목표를 채워요.` : "할 수 있는 날만큼 이어 가요.";
}
