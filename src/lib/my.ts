import type { MyCourse } from "../api/progress";
import type { QuizAttemptPage, QuizAttemptSummary, ReviewScheduleSummary } from "../api/types";
import { unmaskTerm } from "./dailyRecap.ts";
import { dayLabel, dayOf } from "./day.ts";

/** 내 학습의 탭. 주소의 ?tab= 값과 같다. 요약은 값 없이 연다. */
export type MyTab = "summary" | "badges" | "courses" | "review" | "notes" | "records";

export const MY_TABS: { value: MyTab; label: string }[] = [
  { value: "summary", label: "요약" },
  { value: "badges", label: "배지" },
  { value: "courses", label: "과정" },
  { value: "review", label: "다시 볼 것" },
  { value: "notes", label: "노트" },
  { value: "records", label: "기록" },
];

/** 주소의 tab 값을 탭으로 바꾼다. 예전 주소(tab=wrong, tab=history)도 맞는 탭으로 받아 준다. */
export function myTab(param: string | null): MyTab {
  if (param === "wrong") return "review";
  if (param === "history") return "records";
  return MY_TABS.find(tab => tab.value === param)?.value ?? "summary";
}

export const myTabPath = (tab: MyTab): string => (tab === "summary" ? "/me" : `/me?tab=${tab}`);

export const TARGET_LABEL: Record<ReviewScheduleSummary["target"], string> = { CONCEPT: "개념", TERM: "용어", CERT: "투운사" };

type ScheduleLine = Pick<ReviewScheduleSummary, "dueAt" | "dueNow" | "questionCount" | "incorrectCount">;

/**
 * 복습 일정 한 줄의 설명. 다 맞힌 묶음은 틀린 수를 세지 않고 언제 한 번 더 확인하는지만 말한다.
 * 날짜는 한국 시간으로 적는다.
 */
export function reviewLine(item: ScheduleLine): string {
  const when = item.dueNow ? null : dayLabel(dayOf(item.dueAt));
  if (item.incorrectCount <= 0) {
    return when ? `다 맞혔어요. ${when}에 한 번 더 확인해요.` : "다 맞혔어요. 지금 한 번 더 확인할 때예요.";
  }
  const missed = item.questionCount > 1 ? `${item.questionCount}문제 중 ${item.incorrectCount}개를 틀렸어요.` : "지난번에 틀렸어요.";
  return when ? `${missed} ${when}에 다시 풀어요.` : `${missed} 지금 다시 풀 때예요.`;
}

/** 푼 뒤에 문항이 바뀐 오답에 붙이는 한 줄. 정오는 푼 때의 것이고 글은 지금 것이라 그렇다고 알린다. */
export const CHANGED_NOTE = "문항이 바뀌어 지금 글로 보여 드려요.";

/** 문항이 내려가거나 없어져 보여 줄 수 없는 오답을 알리는 한 줄. 없으면 null */
export function unavailableLine(count: number | undefined): string | null {
  if (!count || count <= 0) return null;
  return `지금은 볼 수 없는 문항이 ${count.toLocaleString("ko-KR")}개 있어요. 문항이 내려갔거나 없어져서예요.`;
}

/** 다음 쪽을 부를 때 쓸 값. 더 없거나 이전 백엔드라 값을 주지 않으면 null */
export function nextAttemptCursor(page: Pick<QuizAttemptPage, "hasNext" | "nextCursor">): string | null {
  return page.hasNext && page.nextCursor ? page.nextCursor : null;
}

/** 보고 있던 기록 뒤에 새로 받은 쪽을 붙인다. 이미 보이는 기록은 다시 붙이지 않는다. */
export function appendAttempts(shown: QuizAttemptSummary[], more: QuizAttemptSummary[]): QuizAttemptSummary[] {
  const seen = new Set(shown.map(item => item.id));
  return [...shown, ...more.filter(item => !seen.has(item.id))];
}

/** 기록이 모두 몇 번이고 그 가운데 몇 번을 보고 있는지. 전체 수를 모르면 null */
export function attemptCountLine(total: number | undefined, shown: number): string | null {
  if (total === undefined || total <= 0) return null;
  const all = total.toLocaleString("ko-KR");
  return shown >= total ? `모두 ${all}번이에요.` : `모두 ${all}번 가운데 최근 ${shown.toLocaleString("ko-KR")}번을 보고 있어요.`;
}

/** 복습 일정의 차례: 지금 할 것, 틀린 것이 있는 것, 날짜가 가까운 것 순서 */
export function sortSchedule<T extends ScheduleLine>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    Number(b.dueNow) - Number(a.dueNow)
    || Number(b.incorrectCount > 0) - Number(a.incorrectCount > 0)
    || Date.parse(a.dueAt) - Date.parse(b.dueAt));
}

/**
 * 틀린 문제의 문제 글. 용어 문제는 뜻풀이에서 답을 ○로 가린 채 저장돼 있어, 맞는 답의 설명("‘용어’: 뜻풀이 …")으로 되찾는다.
 * 되찾지 못하면 받은 글을 그대로 돌려준다.
 */
export function plainPrompt(prompt: string, correctRationale: string): string {
  if (!prompt.includes("○")) return prompt;
  const cut = prompt.indexOf("? ");
  const [question, masked] = cut === -1 ? ["", prompt] : [prompt.slice(0, cut + 1), prompt.slice(cut + 2)];
  const found = unmaskTerm(masked, correctRationale);
  if (!found || found.definition.includes("○")) return prompt;
  return question ? `${question} ${found.definition}` : found.definition;
}

export interface CourseGroups {
  /** 통과한 개념이 있고 아직 남은 과정. 가장 최근에 공부한 것부터 */
  going: MyCourse[];
  /** 아직 통과한 개념이 없는 과정. 목록 순서대로 */
  fresh: MyCourse[];
  /** 모두 통과한 과정 */
  done: MyCourse[];
  /** 성향 진단에 맞춘 순서(로드맵). 화면에는 하나의 길로만 보여 준다 */
  roadmaps: MyCourse[];
}

/** 과정을 하고 있는 것, 시작 전, 마친 것으로 나눈다. 로드맵은 따로 뺀다. */
export function groupCourses(courses: MyCourse[]): CourseGroups {
  const main = courses.filter(course => course.kind !== "ROADMAP");
  const studiedAt = (course: MyCourse) => (course.lastStudiedAt ? Date.parse(course.lastStudiedAt) : 0);
  const finished = (course: MyCourse) => course.conceptCount > 0 && course.passedCount >= course.conceptCount;
  return {
    going: main.filter(course => course.passedCount > 0 && !finished(course))
      .sort((a, b) => studiedAt(b) - studiedAt(a) || b.percent - a.percent || a.order - b.order),
    fresh: main.filter(course => course.passedCount === 0).sort((a, b) => a.order - b.order),
    done: main.filter(finished).sort((a, b) => a.order - b.order),
    roadmaps: courses.filter(course => course.kind === "ROADMAP"),
  };
}
