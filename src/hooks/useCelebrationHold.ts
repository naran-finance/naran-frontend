import { useEffect } from "react";
import { useProgress } from "../context/ProgressContext";

/** active인 동안 축하 창을 미룬다. 문제를 푸는 중처럼 끊기면 안 되는 화면에서 쓴다. 풀리면 미뤄 둔 것이 차례로 뜬다. */
export function useCelebrationHold(active: boolean) {
  const { holdCelebrations } = useProgress();
  useEffect(() => (active ? holdCelebrations() : undefined), [active, holdCelebrations]);
}
