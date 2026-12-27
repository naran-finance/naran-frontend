import { useEffect, useRef, useState } from "react";
import { openedAt } from "../lib/predictRound";
import { scrollBehavior } from "../lib/motion";

/**
 * 가려졌던 뒤 구간을 왼쪽에서 오른쪽으로 여는 시계. opened는 지금까지 열린 칸 수다.
 * 다 열리면 onOpen을 한 번 부른다. 움직임을 줄이도록 설정한 사람에게는 바로 다 연다.
 * 여는 도중에 화면을 떠나면 onOpen 대신 onLeave를 부른다.
 */
export function useOpening(onLeave?: () => void) {
  const [opened, setOpened] = useState(0);
  const running = useRef<{ frame: number; end: number; onOpen: () => void } | null>(null);
  const leave = useRef(onLeave);
  useEffect(() => { leave.current = onLeave; });

  useEffect(() => () => {
    if (!running.current) return;
    cancelAnimationFrame(running.current.frame);
    running.current = null;
    leave.current?.();
  }, []);

  function finish() {
    const now = running.current;
    if (!now) return;
    cancelAnimationFrame(now.frame);
    running.current = null;
    setOpened(now.end);
    now.onOpen();
  }

  function start(judged: number, end: number, onOpen: () => void) {
    running.current = { frame: 0, end, onOpen };
    if (scrollBehavior() === "auto") return finish();
    setOpened(0);
    let from: number | null = null;
    const tick = (time: number) => {
      if (!running.current) return;
      from ??= time;
      const here = openedAt(time - from, judged, end);
      if (here >= end) return finish();
      setOpened(here);
      running.current.frame = requestAnimationFrame(tick);
    };
    running.current.frame = requestAnimationFrame(tick);
  }

  return { opened, start, finish, reset: () => setOpened(0) };
}
