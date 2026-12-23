import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** 방문 기록 한 칸(location.key)마다 마지막으로 보던 세로 위치 */
const positions = new Map<string, number>();
const GIVE_UP_MS = 3000;

/** 주소의 # 뒤에 적힌 항목. 주소가 잘려 % 표기가 깨져 있어도 화면은 떠야 한다. */
function anchorOf(hash: string): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

/**
 * 새 화면은 맨 위에서, 뒤로 가기는 보던 자리에서, #이 붙은 주소는 그 항목에서 시작한다.
 * 화면과 자료가 늦게 그려지므로 내용 높이가 바뀔 때마다 다시 맞추고, 사용자가 먼저 움직이면 멈춘다.
 */
export function useScrollMemory(content: RefObject<HTMLElement | null>) {
  const { key, pathname, hash } = useLocation();
  const action = useNavigationType();
  const last = useRef<{ key: string; pathname: string } | null>(null);

  useEffect(() => {
    const save = () => positions.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key]);

  useLayoutEffect(() => {
    const before = last.current;
    last.current = { key, pathname };
    // 같은 화면에서 조건(?q=)만 바뀐 것은 자리를 지킨다.
    if (before && before.pathname === pathname && before.key !== key) return;

    const saved = action === "POP" ? positions.get(key) : undefined;
    const reach = (): boolean => {
      if (saved === undefined && hash) {
        const target = anchorOf(hash);
        target?.scrollIntoView({ behavior: "instant", block: "start" });
        return !!target;
      }
      window.scrollTo({ top: saved ?? 0, behavior: "instant" });
      return Math.abs(window.scrollY - (saved ?? 0)) < 2;
    };
    // 처음 들어온 화면은 브라우저가 정한 자리를 그대로 둔다.
    if (!before && !hash) return;
    if (reach() || !content.current) return;

    const observer = new ResizeObserver(() => { if (reach()) stop(); });
    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(type, stop);
    };
    const timer = window.setTimeout(stop, GIVE_UP_MS);
    observer.observe(content.current);
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(type, stop, { passive: true });
    return stop;
  }, [key, pathname, hash, action, content]);
}
