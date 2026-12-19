import { useScrollProgress } from "../hooks/useMotion";

/** 화면 최상단 2px 스크롤 읽기 게이지. */
export default function ScrollProgress() {
  const progress = useScrollProgress();
  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div className="scroll-progress-bar" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}
