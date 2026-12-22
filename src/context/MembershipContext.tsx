import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** 이미 쓰던 사람의 기록이 이어지도록 예전 키와 항목 이름을 그대로 쓴다. */
const STORAGE_KEY = "naran.academy.membership.v1";
const STREAK_BONUS = 3;
const STREAK_BONUS_MAX = 15;

/** 푼 문제마다 맞혔는지. 한 번이라도 맞힌 문제는 true로 남는다. */
export type Answered = Record<string, boolean>;

interface Progress {
  xp: number;
  streak: number;
  answeredIds: Answered;
  regAnsweredIds: Answered;
}

interface MembershipContextValue {
  /** 모은 점수 */
  score: number;
  /** 연속으로 맞힌 횟수 */
  streak: number;
  /** 단계별 퀴즈를 푼 기록 */
  quizzes: Answered;
  /** 투자 사기 가려내기를 푼 기록 */
  offers: Answered;
  /** 답을 기록하고 이번에 얻은 점수를 돌려준다. */
  recordQuizAnswer: (id: string, correct: boolean, points: number) => number;
  recordOfferAnswer: (id: string, correct: boolean, points: number) => number;
  resetProgress: () => void;
}

const EMPTY: Progress = { xp: 0, streak: 0, answeredIds: {}, regAnsweredIds: {} };

const count = (value: unknown) => (typeof value === "number" && value >= 0 ? value : 0);
const answers = (value: unknown) => (value && typeof value === "object" ? (value as Answered) : {});

function load(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Progress>;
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

const MembershipContext = createContext<MembershipContextValue | null>(null);

/** 단계별 퀴즈의 점수와 푼 기록. 로그인과 상관없이 이 브라우저에만 남는다. */
export function MembershipProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      /* 저장소를 쓸 수 없으면 이 창을 보는 동안만 남는다. */
    }
  }, [progress]);

  /** 점수는 처음 맞힐 때 한 번만 준다. */
  function record(part: "answeredIds" | "regAnsweredIds", id: string, correct: boolean, points: number) {
    const known = progress[part][id] === true;
    const gained = correct && !known ? points : 0;
    setProgress({
      ...progress,
      xp: progress.xp + gained,
      streak: correct ? progress.streak + 1 : 0,
      [part]: { ...progress[part], [id]: known || correct },
    });
    return gained;
  }

  return (
    <MembershipContext.Provider
      value={{
        score: progress.xp,
        streak: progress.streak,
        quizzes: progress.answeredIds,
        offers: progress.regAnsweredIds,
        recordQuizAnswer: (id, correct, points) => record("answeredIds", id, correct, points + Math.min(STREAK_BONUS_MAX, progress.streak * STREAK_BONUS)),
        recordOfferAnswer: (id, correct, points) => record("regAnsweredIds", id, correct, points),
        resetProgress: () => setProgress(EMPTY),
      }}
    >
      {children}
    </MembershipContext.Provider>
  );
}

export function useMembership() {
  const value = useContext(MembershipContext);
  if (!value) throw new Error("MembershipProvider 안에서만 쓸 수 있습니다.");
  return value;
}
