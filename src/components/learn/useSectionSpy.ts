import { useEffect, useState } from "react";

/** 머리글 아래로 이만큼 내려온 줄을 넘어선 마지막 구역을 지금 읽는 구역으로 본다. */
const LINE = 96;

/**
 * 스크롤 위치에 따라 지금 읽는 구역의 id를 알려 준다. ids는 화면에 놓인 차례대로 준다.
 * 구역이 몇 개뿐이라 스크롤할 때마다 자리를 재도 가볍다.
 */
export function useSectionSpy(ids: string[]): string | null {
  const key = ids.join(" ");
  const [current, setCurrent] = useState<string | null>(ids[0] ?? null);

  useEffect(() => {
    const list = key ? key.split(" ") : [];
    let frame = 0;
    const measure = () => {
      frame = 0;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 60;
      // 화면 끝까지 내리면 마지막 구역이 줄을 넘지 못했더라도 마지막 구역을 읽는 것으로 본다.
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let found = list[0] ?? null;
      for (const id of list) {
        const element = document.getElementById(id);
        if (element && (atEnd || element.getBoundingClientRect().top <= header + LINE)) found = id;
      }
      setCurrent(found);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [key]);

  return current;
}
