import { useEffect, useLayoutEffect, useRef } from "react";

const DRAW_MS = 700;
const plain = (value: number) => value.toLocaleString("ko-KR");

/**
 * 화면에 보일 때 숫자가 한 번 올라간다. 글자는 늘 마지막 값으로 그려 두고 올라가는 동안에만 바꾸므로,
 * 움직임을 줄였거나 화면 밖에 있어도 틀린 숫자가 남지 않는다. 폭은 마지막 값에 맞춰 잡아 둔다.
 */
export default function CountUp({ value, from = 0, format = plain }: {
  value: number;
  from?: number;
  format?: (value: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const formatter = useRef(format);
  useEffect(() => { formatter.current = format; });

  useLayoutEffect(() => {
    const node = ref.current;
    const label = node?.firstChild;
    if (!node || !label) return;
    const last = formatter.current(value);
    label.nodeValue = last;
    if (value === from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let observer: IntersectionObserver | null = null;
    const play = () => {
      node.style.minWidth = `${node.offsetWidth}px`;
      label.nodeValue = formatter.current(from);
      const start = performance.now();
      const step = (now: number) => {
        const passed = Math.min(1, (now - start) / DRAW_MS);
        const eased = 1 - (1 - passed) ** 3;
        label.nodeValue = passed < 1 ? formatter.current(Math.round(from + (value - from) * eased)) : last;
        if (passed < 1) frame = requestAnimationFrame(step);
        else node.style.minWidth = "";
      };
      frame = requestAnimationFrame(step);
    };

    const box = node.getBoundingClientRect();
    if (box.top < window.innerHeight && box.bottom > 0) play();
    else if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer?.disconnect();
        play();
      }, { rootMargin: "0px 0px -8% 0px" });
      observer.observe(node);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      node.style.minWidth = "";
    };
  }, [value, from]);

  return <span ref={ref} className="countup">{format(value)}</span>;
}
