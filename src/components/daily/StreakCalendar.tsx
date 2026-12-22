import type { DailyStats } from "../../api/daily";
import { addDays, dayLabel, weekdayIndex } from "../../lib/day";

const WEEKS = 12;

/** 연속 학습일과 최근 12주 기록. 한 줄이 한 요일, 한 칸이 하루다. */
export default function StreakCalendar({ stats, today }: { stats: DailyStats; today: string }) {
  const byDate = new Map(stats.days.map(day => [day.date, day]));
  const first = addDays(today, -(7 * (WEEKS - 1) + weekdayIndex(today)));
  const cells: string[] = [];
  for (let day = first; day <= today; day = addDays(day, 1)) cells.push(day);
  const studied = cells.filter(day => byDate.has(day)).length;

  return (
    <div className="streak">
      {stats.completedDays === 0 ? <>
        <p className="streak-now">오늘이 첫날이에요</p>
        <p className="streak-meta">다섯 문제를 모두 풀면 오늘 칸이 채워져요.</p>
      </> : <>
        <p className="streak-now"><strong>{stats.streak}</strong>일 연속</p>
        <p className="streak-meta">가장 길게 {stats.longestStreak}일, 모두 {stats.completedDays}일 학습</p>
      </>}
      <div className="streak-grid" role="img" aria-label={`최근 ${WEEKS}주 동안 ${studied}일 학습했습니다`}>
        {["월", "", "수", "", "금", "", ""].map((label, row) => <i key={row} className="streak-weekday">{label}</i>)}
        {cells.map(day => {
          const done = byDate.get(day);
          return (
            <i
              key={day}
              className={`streak-day${done ? " is-done" : ""}${day === today ? " is-today" : ""}`}
              title={done ? `${dayLabel(day)}, ${done.total}문제 중 ${done.correct}개 맞음` : dayLabel(day)}
            />
          );
        })}
      </div>
      <p className="streak-range"><span>{dayLabel(first)}</span><span>오늘</span></p>
    </div>
  );
}
