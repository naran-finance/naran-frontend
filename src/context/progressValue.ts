import { createContext, useContext } from "react";
import type { GoalFocus, ProgressSummary } from "../api/progress";
import type { ProgressDelta } from "../lib/progress";

export interface ProgressContextValue {
  /** 회원의 진도 요약. 비회원이거나 아직 받지 못했으면 null */
  summary: ProgressSummary | null;
  /** 회원인데 아직 한 번도 받지 못해 기다리는 중인지 */
  loading: boolean;
  /** 받지 못했는지. 진도가 없어도 화면의 나머지는 쓸 수 있어야 한다 */
  failed: boolean;
  /** 요약을 다시 받고 앞 값과 달라진 것을 돌려준다. 비회원이거나 받지 못했으면 null. 알림은 띄우지 않는다. */
  refresh: () => Promise<ProgressDelta | null>;
  /** 목표를 저장한다. 서버가 돌려준 요약을 바로 쓰고 달라진 것을 돌려준다. 실패하면 던진다. */
  saveGoal: (goal: { weeklyDays: number; focus: GoalFocus }) => Promise<ProgressDelta>;
  /** 화면에 보여 준 새 배지를 봤다고 적는다. */
  markBadgesSeen: (codes: string[]) => void;
  /** 축하 창을 미룬다. 돌려받은 함수를 부르면 미뤄 둔 것을 차례로 띄운다. */
  holdCelebrations: () => () => void;
}

export const ProgressContext = createContext<ProgressContextValue | null>(null);

/** 회원의 진도 요약과 목표 저장. ProgressProvider(ProgressContext.tsx) 안에서만 쓴다. */
export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress는 ProgressProvider 안에서만 쓸 수 있습니다.");
  return context;
}
