import { useEffect, useState } from "react";

/**
 * 상단 스크롤 진행률(0~1). requestAnimationFrame으로 쓰로틀해 리페인트 부하를 줄인다.
 */
export function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return progress;
}

/**
 * 뷰포트에 들어온 [data-reveal] 요소를 한 번씩 자연스럽게 드러낸다.
 * prefers-reduced-motion 환경에서는 즉시 표시한다.
 */
export function useRevealOnScroll(triggerKey: string | number = "") {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (nodes.length === 0) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      nodes.forEach(node => node.classList.add("is-revealed"));
      return;
    }

    const io = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );

    nodes.forEach(node => {
      if (node.classList.contains("is-revealed")) return;
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98) {
        node.classList.add("is-revealed");
      } else {
        io.observe(node);
      }
    });

    return () => io.disconnect();
  }, [triggerKey]);
}

/**
 * 숫자가 부드럽게 올라가는 카운트업. reduced-motion에서는 즉시 최종 값을 보여 준다.
 */
export function useCountUp(target: number, durationMs = 460) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !Number.isFinite(target)) {
      setDisplay(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (t < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return display;
}
