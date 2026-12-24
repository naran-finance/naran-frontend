import { createElement, type ReactNode } from "react";
import { useInView } from "../../hooks/useInView";

/** 스크롤해서 보일 때 한 번 떠오르며 나타난다. 움직임을 줄인 사람에게는 처음부터 보인다. */
export default function Reveal({ as = "div", delay = 0, className, children }: {
  as?: "div" | "section" | "li" | "article";
  /** 옆의 것보다 늦게 나오게 할 때(ms). 목록은 60~80씩 늘려 준다. */
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const [ref, seen] = useInView<HTMLElement>("0px 0px -8% 0px");
  return createElement(as, {
    ref,
    className: `reveal${seen ? " is-in" : ""}${className ? ` ${className}` : ""}`,
    style: delay > 0 ? { transitionDelay: `${delay}ms` } : undefined,
  }, children);
}
