import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ACADEMY_KEY, EMPTY, answer, parseProgress, streakBonus, type Answered, type Part, type Progress } from "../lib/academyRecord";
import { onRecordsCleared } from "../lib/personalRecords";

interface MembershipContextValue {
  /** 모은 점수 */
  score: number;
  /** 처음 고른 답으로 연속해서 맞힌 횟수 */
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

function load(): Progress {
  try {
    return parseProgress(localStorage.getItem(ACADEMY_KEY));
  } catch {
    return EMPTY;
  }
}

const MembershipContext = createContext<MembershipContextValue | null>(null);

/** 단계별 퀴즈의 점수와 푼 기록. 계정이 아니라 이 브라우저에만 남고, 로그아웃하면 지워진다. */
export function MembershipProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(load);

  useEffect(() => {
    try {
      // 빈 기록은 적지 않는다. 지운 뒤에 빈 값이 다시 남지 않게 한다.
      if (progress === EMPTY) localStorage.removeItem(ACADEMY_KEY);
      else localStorage.setItem(ACADEMY_KEY, JSON.stringify(progress));
    } catch {
      /* 저장소를 쓸 수 없으면 이 창을 보는 동안만 남는다. */
    }
  }, [progress]);

  useEffect(() => {
    // 다른 탭에서 풀거나 지운 기록을 따라간다. 따라가지 않으면 이 탭이 옛 기록을 다시 적어 넣는다.
    const follow = (event: StorageEvent) => {
      if (event.key === ACADEMY_KEY || event.key === null) setProgress(load());
    };
    const stop = onRecordsCleared(() => setProgress(EMPTY));
    window.addEventListener("storage", follow);
    return () => {
      stop();
      window.removeEventListener("storage", follow);
    };
  }, []);

  function record(part: Part, id: string, correct: boolean, points: number) {
    const next = answer(progress, part, id, correct, points);
    setProgress(next.progress);
    return next.gained;
  }

  return (
    <MembershipContext.Provider
      value={{
        score: progress.xp,
        streak: progress.streak,
        quizzes: progress.answeredIds,
        offers: progress.regAnsweredIds,
        recordQuizAnswer: (id, correct, points) => record("answeredIds", id, correct, points + streakBonus(progress.streak)),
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
