import type { CertGradedItem, CertOutcome, CertSubjectCode } from "../../api/types";

// 채점한 문제를 세고, 거르고, 묶는 규칙. 화면 없이 확인할 수 있게 여기에 모아 둔다.

/** 해설 목록에서 볼 범위 */
export type ReviewScope = "wrong" | "unanswered" | "all";

/** 시험지나 묶음 안에서의 번호가 붙은 문제 */
export interface NumberedItem {
  number: number;
  item: CertGradedItem;
}

export interface OutcomeCounts {
  correct: number;
  wrong: number;
  unanswered: number;
}

export interface SubjectGroup {
  code: CertSubjectCode;
  name: string;
  items: NumberedItem[];
}

type Answered = Pick<CertGradedItem, "correct" | "selectedChoiceId"> & { outcome?: CertOutcome };
/** 예전에 이 브라우저에 남긴 오답. 나중에 생긴 칸은 없을 수 있다. */
type SavedNote = Omit<CertGradedItem, "outcome" | "reviewed" | "references"> & Partial<Pick<CertGradedItem, "outcome" | "reviewed" | "references">>;

/** 맞음, 틀림, 답하지 않음 가운데 무엇인지. 서버가 outcome을 주기 전에 남긴 결과에는 값이 없어 고른 답으로 가린다. */
export function outcomeOf(item: Answered): CertOutcome {
  if (item.outcome) return item.outcome;
  if (item.correct) return "CORRECT";
  return item.selectedChoiceId ? "WRONG" : "UNANSWERED";
}

export function countOutcomes(items: NumberedItem[]): OutcomeCounts {
  const counts: OutcomeCounts = { correct: 0, wrong: 0, unanswered: 0 };
  for (const { item } of items) {
    const outcome = outcomeOf(item);
    if (outcome === "CORRECT") counts.correct += 1;
    else if (outcome === "WRONG") counts.wrong += 1;
    else counts.unanswered += 1;
  }
  return counts;
}

export function inScope(scope: ReviewScope, item: Answered): boolean {
  if (scope === "all") return true;
  return outcomeOf(item) === (scope === "wrong" ? "WRONG" : "UNANSWERED");
}

/** 처음 보여 줄 범위. 틀린 문제가 있으면 그것부터, 없으면 답하지 않은 문제, 둘 다 없으면 전체. */
export function firstScope(counts: OutcomeCounts): ReviewScope {
  return counts.wrong > 0 ? "wrong" : counts.unanswered > 0 ? "unanswered" : "all";
}

/** 과목마다 묶는다. 과목과 문제의 순서는 받은 그대로 두고, 번호도 시험지의 번호를 지킨다. */
export function groupBySubject(items: NumberedItem[]): SubjectGroup[] {
  const groups = new Map<CertSubjectCode, SubjectGroup>();
  for (const entry of items) {
    const { subject, subjectName } = entry.item;
    const group = groups.get(subject) ?? { code: subject, name: subjectName, items: [] };
    group.items.push(entry);
    groups.set(subject, group);
  }
  return [...groups.values()];
}

/**
 * 로그인하지 않은 사람의 오답을 새 채점 결과로 고친다. 맞힌 문제는 빼고, 틀린 문제는 맨 뒤에 넣는다.
 * 답하지 않은 문제는 푼 것이 아니므로 넣지도 빼지도 않는다. 한도를 넘으면 오래된 오답부터 버린다.
 */
export function mergeWrongNotes(before: CertGradedItem[], graded: CertGradedItem[], max: number): CertGradedItem[] {
  const notes = new Map(before.map(item => [item.questionId, item]));
  for (const item of graded) {
    const outcome = outcomeOf(item);
    if (outcome === "UNANSWERED") continue;
    notes.delete(item.questionId);
    if (outcome === "WRONG") notes.set(item.questionId, item);
  }
  return [...notes.values()].slice(-max);
}

/** 브라우저에 남아 있던 오답을 지금 모양으로 맞춘다. 예전에는 답하지 않은 문제도 오답으로 남겼으므로 걸러 낸다. */
export function restoreWrongNotes(saved: unknown): CertGradedItem[] {
  if (!Array.isArray(saved)) return [];
  return (saved as SavedNote[])
    .filter(item => outcomeOf(item) === "WRONG")
    .map(item => ({ ...item, outcome: "WRONG", references: item.references ?? [], reviewed: item.reviewed ?? false }));
}
