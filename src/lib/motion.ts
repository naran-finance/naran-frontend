/** 움직임을 줄이도록 설정한 사람에게는 부드러운 스크롤을 쓰지 않는다. */
export const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
