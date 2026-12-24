/**
 * 단계별 퀴즈와 투자 사기 가려내기의 기록. 계정이 아니라 이 브라우저에만 남는다.
 * 점수를 주는 규칙과 저장한 값을 읽는 일, 로그아웃할 때 지우는 일을 여기 둔다.
 */

/** 이미 쓰던 사람의 기록이 이어지도록 예전 키와 항목 이름을 그대로 쓴다. */
export const ACADEMY_KEY = "naran.academy.membership.v1";
/** 이 앞머리로 시작하는 키만 단계별 퀴즈의 기록이다. */
const ACADEMY_PREFIX = "naran.academy.";
const CLEARED = "naran:academy-cleared";

const STREAK_BONUS = 3;
const STREAK_BONUS_MAX = 15;

/** 푼 문제마다 맞혔는지. 한 번이라도 맞힌 문제는 true로 남는다. */
export type Answered = Record<string, boolean>;

export interface Progress {
  xp: number;
  streak: number;
  answeredIds: Answered;
  regAnsweredIds: Answered;
}

export type Part = "answeredIds" | "regAnsweredIds";

export const EMPTY: Progress = { xp: 0, streak: 0, answeredIds: {}, regAnsweredIds: {} };

const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0);
const answers = (value: unknown): Answered => (value && typeof value === "object" && !Array.isArray(value) ? (value as Answered) : {});

/** 저장해 둔 글을 기록으로 읽는다. 없거나 깨졌으면 빈 기록(EMPTY 그 자체)을 준다. */
export function parseProgress(raw: string | null): Progress {
  if (raw === null) return EMPTY;
  try {
    const saved = JSON.parse(raw) as Partial<Progress> | null;
    if (!saved || typeof saved !== "object") return EMPTY;
    return {
      xp: count(saved.xp),
      streak: count(saved.streak),
      answeredIds: answers(saved.answeredIds),
      regAnsweredIds: answers(saved.regAnsweredIds),
    };
  } catch {
    return EMPTY;
  }
}

/** 이어서 맞힌 만큼 더 받는 점수 */
export const streakBonus = (streak: number) => Math.min(STREAK_BONUS_MAX, streak * STREAK_BONUS);

/**
 * 답 하나를 기록한다. 점수와 연속 정답은 그 문제에 처음 고른 답으로만 센다.
 * 틀린 뒤 다시 골라 맞히면 맞힌 문제로는 남지만 점수는 없고 연속 정답도 그대로다.
 */
export function answer(progress: Progress, part: Part, id: string, correct: boolean, points: number): { progress: Progress; gained: number } {
  const before = progress[part][id];
  const first = before === undefined;
  const gained = first && correct ? points : 0;
  return {
    gained,
    progress: {
      ...progress,
      xp: progress.xp + gained,
      streak: !first ? progress.streak : correct ? progress.streak + 1 : 0,
      [part]: { ...progress[part], [id]: before === true || correct },
    },
  };
}

/** 저장소의 키 가운데 단계별 퀴즈의 것만 고른다. 예측 기록이나 관심 상품 같은 다른 키는 고르지 않는다. */
export const academyKeys = (keys: string[]) => keys.filter(key => key.startsWith(ACADEMY_PREFIX));

/**
 * 이 브라우저에 남은 단계별 퀴즈 기록을 지우고, 열려 있는 화면에도 알린다.
 * 로그아웃할 때 부른다. 같은 기기를 쓰는 다음 사람에게 앞사람의 점수가 보이지 않게 하려는 것이다.
 */
export function clearAcademyRecords(): void {
  if (typeof window === "undefined") return;
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
    for (const key of academyKeys(keys)) localStorage.removeItem(key);
  } catch {
    /* 저장소를 쓸 수 없으면 남은 기록도 없다. */
  }
  window.dispatchEvent(new Event(CLEARED));
}

/** 기록을 지웠다는 신호를 듣는다. 듣기를 그만둘 때 부를 함수를 돌려준다. */
export function onAcademyCleared(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(CLEARED, listener);
  return () => window.removeEventListener(CLEARED, listener);
}
