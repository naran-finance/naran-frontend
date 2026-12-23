import { useState, type PointerEvent } from "react";

/** 차트에서 짚은 곳. 왼쪽 끝이 0, 오른쪽 끝이 1이고 짚지 않았으면 null이다. */
export function usePointed() {
  const [ratio, setRatio] = useState<number | null>(null);
  const follow = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setRatio(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)));
  };
  // 손가락은 짚은 점을 가리므로 떼고 나서도 값을 남겨 둔다.
  const leave = (event: PointerEvent) => { if (event.pointerType === "mouse") setRatio(null); };
  return { ratio, handlers: { onPointerDown: follow, onPointerMove: follow, onPointerLeave: leave } };
}
