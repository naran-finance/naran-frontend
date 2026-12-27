import type { ProgressSummary } from "../../api/progress";
import { levelProgress, streakLine, weekOutlook } from "../../lib/progress";
import Acorn from "./Acorn";
import LevelRing from "./LevelRing";
import WeekStrip from "./WeekStrip";
import "../../styles/progress.css";

const number = (value: number) => value.toLocaleString("ko-KR");

function weekNote(week: ProgressSummary["week"], today: string): string {
  if (week.met) return "이번 주 목표를 채웠어요.";
  const { left, reachable } = weekOutlook(week, today);
  return reachable ? `${left}일 더 하면 이번 주 목표를 채워요.` : "이번 주는 할 수 있는 날만큼 이어 가요.";
}

/** 레벨과 도토리, 연속 학습일, 이번 주 목표를 한 줄에 놓은 먹색 띠. 홈과 내 학습이 함께 쓴다. */
export default function ProgressBand({ summary, today }: { summary: ProgressSummary; today: string }) {
  const { streak, week } = summary;
  return (
    <section className="progress-band ink" aria-label="내 진도">
      <dl>
        <div className="band-level">
          <dt>레벨 {summary.level.number} {summary.level.title}</dt>
          <dd className="band-ring"><LevelRing summary={summary} /></dd>
          <dd className="band-value"><Acorn size={22} /><span className="sr-only">도토리</span>{number(summary.points)}<small>개</small></dd>
          <dd className="band-note">다음 레벨까지 {number(levelProgress(summary).left)}개 남았어요.</dd>
        </div>
        <div className="band-streak">
          <dt>연속 학습</dt>
          <dd className="band-value">{number(streak.current)}<small>일</small></dd>
          <dd className="band-note">{streakLine(streak)}</dd>
        </div>
        <div className="band-week">
          <dt>이번 주 목표</dt>
          <dd className="band-value">{week.doneDays}<small>/ {week.goalDays}일</small></dd>
          <dd className="band-strip"><WeekStrip week={week} today={today} /></dd>
          <dd className="band-note">{weekNote(week, today)}</dd>
        </div>
      </dl>
    </section>
  );
}
