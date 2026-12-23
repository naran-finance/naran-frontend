import { useLayoutEffect, useRef, useState } from "react";

/** 그림을 그릴 칸의 실제 폭. 좌표를 화면 픽셀과 같게 두어야 좁은 화면에서도 차트 글자가 작아지지 않는다. */
export function useWidth() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => { if (element.clientWidth > 0) setWidth(Math.max(260, element.clientWidth)); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [box, width] as const;
}
