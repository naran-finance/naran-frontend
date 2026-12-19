import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { PRO_UNLOCK_XP } from "../content/securitiesAcademy";

export type MembershipPlan = "FREE" | "PRO_DEMO";

interface AcademyProgressState {
  xp: number;
  streak: number;
  answeredIds: Record<string, boolean>;
  regAnsweredIds: Record<string, boolean>;
  plan: MembershipPlan;
}

interface MembershipContextValue {
  xp: number;
  level: number;
  levelProgressPct: number;
  streak: number;
  answeredCount: number;
  correctCount: number;
  regAnsweredCount: number;
  regCorrectCount: number;
  plan: MembershipPlan;
  xpUnlockedPro: boolean;
  hasProAccess: boolean;
  badges: string[];
  recordQuizAnswer: (quizId: string, correct: boolean, xpGain: number) => void;
  recordRegAnswer: (cardId: string, correct: boolean, xpGain: number) => void;
  toggleProDemo: () => void;
  resetProgress: () => void;
  isQuizAnswered: (quizId: string) => boolean;
  isQuizCorrect: (quizId: string) => boolean | null;
  isRegAnswered: (cardId: string) => boolean;
  isRegCorrect: (cardId: string) => boolean | null;
}

const STORAGE_KEY = "naran.academy.membership.v1";

const DEFAULT_STATE: AcademyProgressState = {
  xp: 0,
  streak: 0,
  answeredIds: {},
  regAnsweredIds: {},
  plan: "FREE",
};

function loadState(): AcademyProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AcademyProgressState>;
    return {
      xp: typeof parsed.xp === "number" && parsed.xp >= 0 ? parsed.xp : 0,
      streak: typeof parsed.streak === "number" && parsed.streak >= 0 ? parsed.streak : 0,
      answeredIds: parsed.answeredIds && typeof parsed.answeredIds === "object" ? parsed.answeredIds : {},
      regAnsweredIds: parsed.regAnsweredIds && typeof parsed.regAnsweredIds === "object" ? parsed.regAnsweredIds : {},
      plan: parsed.plan === "PRO_DEMO" ? "PRO_DEMO" : "FREE",
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const MembershipContext = createContext<MembershipContextValue | null>(null);

/**
 * 데모용 멤버십 & 증권 아카데미 XP 상태 (실결제 없음, 브라우저 localStorage 보관).
 * XP 300점 이상 달성하거나 Pro 체험 토글을 켜면 프리미엄 학습 탭을 미리 체험할 수 있다.
 */
export function MembershipProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AcademyProgressState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* 저장소를 쓸 수 없는 환경에서도 화면은 정상 동작한다 */
    }
  }, [state]);

  const recordQuizAnswer = useCallback((quizId: string, correct: boolean, xpGain: number) => {
    setState(prev => {
      const alreadyCorrect = prev.answeredIds[quizId] === true;
      const bonus = correct && !alreadyCorrect ? Math.min(15, prev.streak * 3) : 0;
      return {
        ...prev,
        xp: correct && !alreadyCorrect ? prev.xp + xpGain + bonus : prev.xp,
        streak: correct ? prev.streak + 1 : 0,
        answeredIds: { ...prev.answeredIds, [quizId]: alreadyCorrect || correct },
      };
    });
  }, []);

  const recordRegAnswer = useCallback((cardId: string, correct: boolean, xpGain: number) => {
    setState(prev => {
      const alreadyCorrect = prev.regAnsweredIds[cardId] === true;
      return {
        ...prev,
        xp: correct && !alreadyCorrect ? prev.xp + xpGain : prev.xp,
        streak: correct ? prev.streak + 1 : 0,
        regAnsweredIds: { ...prev.regAnsweredIds, [cardId]: alreadyCorrect || correct },
      };
    });
  }, []);

  const toggleProDemo = useCallback(() => {
    setState(prev => ({ ...prev, plan: prev.plan === "PRO_DEMO" ? "FREE" : "PRO_DEMO" }));
  }, []);

  const resetProgress = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  const value = useMemo<MembershipContextValue>(() => {
    const level = Math.floor(state.xp / 100) + 1;
    const levelProgressPct = state.xp % 100;
    const answeredEntries = Object.values(state.answeredIds);
    const regEntries = Object.values(state.regAnsweredIds);
    const correctCount = answeredEntries.filter(Boolean).length;
    const regCorrectCount = regEntries.filter(Boolean).length;
    const xpUnlockedPro = state.xp >= PRO_UNLOCK_XP;
    const hasProAccess = state.plan === "PRO_DEMO" || xpUnlockedPro;

    const badges: string[] = [];
    if (correctCount >= 1) badges.push("첫 정답");
    if (state.streak >= 3) badges.push("3연속 콤보");
    if (regCorrectCount >= 4) badges.push("금감원 가드");
    if (state.xp >= 150) badges.push("도란 우등생");
    if (xpUnlockedPro) badges.push("XP Pro 해금");

    return {
      xp: state.xp,
      level,
      levelProgressPct,
      streak: state.streak,
      answeredCount: answeredEntries.length,
      correctCount,
      regAnsweredCount: regEntries.length,
      regCorrectCount,
      plan: state.plan,
      xpUnlockedPro,
      hasProAccess,
      badges,
      recordQuizAnswer,
      recordRegAnswer,
      toggleProDemo,
      resetProgress,
      isQuizAnswered: id => Object.prototype.hasOwnProperty.call(state.answeredIds, id),
      isQuizCorrect: id => (Object.prototype.hasOwnProperty.call(state.answeredIds, id) ? state.answeredIds[id] : null),
      isRegAnswered: id => Object.prototype.hasOwnProperty.call(state.regAnsweredIds, id),
      isRegCorrect: id => (Object.prototype.hasOwnProperty.call(state.regAnsweredIds, id) ? state.regAnsweredIds[id] : null),
    };
  }, [state, recordQuizAnswer, recordRegAnswer, toggleProDemo, resetProgress]);

  return <MembershipContext.Provider value={value}>{children}</MembershipContext.Provider>;
}

export function useMembership() {
  const ctx = useContext(MembershipContext);
  if (!ctx) throw new Error("MembershipProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}
