import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * 한 화면에서 목록과 본문을 오갈 때 자리를 맞춘다. 주소의 조건(?term=)만 바뀌면 화면 틀은 자리를 옮기지 않기 때문이다.
 * 다른 항목을 열면 본문 처음부터, 본문이 닫히고 목록만 남으면 보던 자리에서 시작한다.
 *
 * @param open  항목을 골라 본문을 읽는 중인지
 * @param shown 지금 본문에 나온 항목
 */
export function useReadingScroll(open: boolean, shown: string | null, body: RefObject<HTMLElement | null>) {
  const listAt = useRef(0);
  const last = useRef<{ open: boolean; shown: string | null } | null>(null);

  // 본문을 열면 목록이 사라지면서 스크롤이 한 번 더 생긴다. 그 자리를 기억하지 않도록 그리기 전에 떼어 낸다.
  useLayoutEffect(() => {
    if (open) return;
    const save = () => { listAt.current = window.scrollY; };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [open]);

  useLayoutEffect(() => {
    const before = last.current;
    last.current = { open, shown };
    if (!before || (before.open === open && before.shown === shown)) return;
    const text = body.current;
    if (!text || text.offsetParent === null) {
      if (before.open && !open) window.scrollTo({ top: listAt.current, behavior: "instant" });
      return;
    }
    if (text.getBoundingClientRect().top < 0) text.scrollIntoView({ block: "start", behavior: "instant" });
    // 누른 링크가 목록과 함께 사라졌으면 키보드로 본문부터 이어 읽을 수 있게 초점을 옮긴다.
    const focused = document.activeElement;
    if (open && focused instanceof HTMLElement && (focused === document.body || focused.offsetParent === null)) text.focus({ preventScroll: true });
  }, [open, shown, body]);
}
