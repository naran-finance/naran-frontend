import { useEffect, useRef } from "react";
import { useProgress } from "../context/ProgressContext";

/**
 * 진도를 보여 주는 화면(홈, 내 학습)이 열릴 때 요약을 조용히 다시 받는다.
 * 채점이 끝났다는 신호 없이 쌓인 도토리도 이 화면에서는 맞는 값으로 보여야 하기 때문이다.
 * 처음 받는 중이면 그 응답을 그대로 쓴다. 달라진 것을 알리지는 않는다.
 */
export function useFreshProgress() {
  const progress = useProgress();
  const { refresh } = progress;
  const had = useRef(progress.summary !== null);
  useEffect(() => {
    if (had.current) void refresh();
  }, [refresh]);
  return progress;
}
