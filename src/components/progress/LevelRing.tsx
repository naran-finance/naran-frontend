import type { ProgressSummary } from "../../api/progress";
import { levelProgress } from "../../lib/progress";
import ProgressRing from "../ui/ProgressRing";
import "../../styles/progress.css";

/** 레벨 고리. 가운데는 레벨, 고리는 다음 레벨까지 모은 도토리다. */
export default function LevelRing({ summary, size = 72 }: { summary: Pick<ProgressSummary, "points" | "level">; size?: number }) {
  const { gained, span } = levelProgress(summary);
  return (
    <span className={`level-ring${size < 44 ? " is-small" : ""}`}>
      <ProgressRing value={gained} max={span} label={`레벨 ${summary.level.number}, 다음 레벨까지 모은 도토리`} size={size} stroke={size < 44 ? 3 : 6}>
        {summary.level.number}
      </ProgressRing>
    </span>
  );
}
