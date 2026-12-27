/**
 * 풀던 투운사 문제 묶음. 질문하거나 의견을 보내러 다른 화면에 다녀와도 같은 자리에서 이어 풀게 이 탭에만 둔다.
 * 채점까지 받은 답을 함께 두어, 돌아와서 같은 답을 다시 보내지 않는다.
 */
import type { CertGradedItem, CertQuestionItem } from "../api/types";

const KEY = "naran.cert.am.practice.v1";

export interface SetProgress {
  index: number;
  answers: Record<string, string>;
  graded: Record<string, CertGradedItem>;
  /** 결과를 보고 있는지 */
  finished: boolean;
  /** 채점한 답을 서버가 모두 계정에 기록했다고 답했는지 */
  saved: boolean;
}

export interface PracticeDraft {
  /** 푼 사람의 회원 번호. 로그인하지 않았으면 null */
  owner: string | null;
  /** 풀던 묶음의 주소(물음표 뒤) */
  search: string;
  /** 주소에 순서 번호가 없을 때 화면이 정한 번호. 같은 번호라야 같은 문제가 같은 순서로 온다. */
  seed: number;
  /** 어느 묶음인지. 조건, 순서, 몇 번째인지를 이은 글이다. */
  set: string;
  progress: SetProgress;
}

export const BLANK: SetProgress = { index: 0, answers: {}, graded: {}, finished: false, saved: false };

/** 되살릴 것이 있는지. 아직 손대지 않은 묶음은 남기지 않는다. */
export const worthKeeping = ({ index, answers }: SetProgress) => index > 0 || Object.keys(answers).length > 0;

/** 이 화면에 다시 왔을 때 되살릴지. 끝낸 묶음은 뒤로 돌아왔을 때만 결과를 다시 보여 주고, 새로 들어왔으면 새 문제를 준다. */
export const resumable = (draft: PracticeDraft, cameBack: boolean) => cameBack || !draft.progress.finished;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isGraded = (value: unknown): value is CertGradedItem => isRecord(value) && typeof value.questionId === "string" && typeof value.correct === "boolean";

/**
 * 저장한 글을 읽는다. 깨졌거나 다른 회원의 것이면 null이다.
 * 로그인하지 않고 풀던 것은 로그인한 뒤에도 이어 푼다. 질문하려면 로그인부터 해야 하기 때문이다.
 */
export function parseDraft(raw: string | null, reader: string | null): PracticeDraft | null {
  try {
    const saved: unknown = JSON.parse(raw ?? "null");
    if (!isRecord(saved) || !isRecord(saved.progress)) return null;
    const { owner, search, seed, set, progress } = saved;
    if (owner !== null && (typeof owner !== "string" || owner !== reader)) return null;
    if (typeof search !== "string" || typeof set !== "string" || !Number.isSafeInteger(seed)) return null;
    const { index, answers, graded } = progress;
    if (!Number.isSafeInteger(index) || (index as number) < 0 || !isRecord(answers) || !isRecord(graded)) return null;
    return {
      owner, search, set,
      seed: seed as number,
      progress: {
        index: index as number,
        answers: Object.fromEntries(Object.entries(answers).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
        graded: Object.fromEntries(Object.entries(graded).filter((entry): entry is [string, CertGradedItem] => isGraded(entry[1]))),
        finished: progress.finished === true,
        saved: progress.saved === true,
      },
    };
  } catch {
    return null;
  }
}

/** 받은 문제에 있는 답만 남긴다. 그 사이 문제은행이 바뀌었어도 없는 문제를 가리키지 않는다. */
export function fitToSet(progress: SetProgress, questions: Pick<CertQuestionItem, "id">[]): SetProgress {
  const known = new Set(questions.map(question => question.id));
  const only = <T>(from: Record<string, T>) => Object.fromEntries(Object.entries(from).filter(([id]) => known.has(id)));
  const graded = only(progress.graded);
  return {
    ...progress,
    index: Math.min(progress.index, Math.max(0, questions.length - 1)),
    answers: only(progress.answers),
    graded,
    finished: progress.finished && Object.keys(graded).length > 0,
  };
}

/** 채점 결과를 더한다. 계정에 기록되지 않은 답이 하나라도 섞이면 saved는 false로 남는다. */
export function withGraded(progress: SetProgress, items: CertGradedItem[], persisted: boolean): SetProgress {
  const first = Object.keys(progress.graded).length === 0;
  return {
    ...progress,
    graded: { ...progress.graded, ...Object.fromEntries(items.map(item => [item.questionId, item])) },
    saved: persisted && (first || progress.saved),
  };
}

export function readPractice(reader: string | null): PracticeDraft | null {
  try {
    return parseDraft(sessionStorage.getItem(KEY), reader);
  } catch {
    return null;
  }
}

export function savePractice(draft: PracticeDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* 저장하지 못하면 이 화면에 있는 동안만 남는다. */
  }
}

export function clearPractice(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* 저장소를 못 쓰면 지울 것도 없다. */
  }
}
