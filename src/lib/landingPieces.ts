import type { CourseKind } from "../api/courses.ts";

/** 첫 화면 조각들이 쓰는 계산. 화면 부품 없이 계산만 한다. */

/** ASK 고르기 전, OPENING 뒤를 여는 중, JUDGED 맞힌 날까지 열려 맞았는지 알 때, DONE 끝까지 열린 뒤 */
export type RoundPhase = "ASK" | "OPENING" | "JUDGED" | "DONE";

/**
 * 가려진 차트 한 판이 어디까지 왔는지. 맞힌 날까지 열리기 전에는 맞았는지 말하지 않고,
 * 무엇의 언제였는지는 끝까지 열린 다음에 밝힌다.
 */
export function roundPhase(answered: boolean, opened: number, judged: number, end: number): RoundPhase {
  if (!answered) return "ASK";
  if (opened >= end) return "DONE";
  return opened >= judged ? "JUDGED" : "OPENING";
}

/** 과정 목록에서 고를 수 있는 과정의 수. 성향별 순서는 목록에 늘어놓지 않으므로 세지 않는다. 모르면 null */
export function listedCourses(kinds: Partial<Record<CourseKind, number>> | undefined): number | null {
  const count = (kinds?.TRACK ?? 0) + (kinds?.PATH ?? 0);
  return count > 0 ? count : null;
}
