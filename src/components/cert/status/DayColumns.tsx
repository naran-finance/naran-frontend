import type { CertDay } from "../../../api/certPlan";
import { dayLabel } from "../../../lib/day";

const text = (day: CertDay) => (day.solved === 0 ? "안 풂" : `${day.solved}문제, ${day.correct}개 맞음`);

/** 최근 14일 동안 하루에 푼 문제. 점선이 하루 목표이고, 막대를 짚으면 그날의 수를 보여 준다. */
export default function DayColumns({ days, goal }: { days: CertDay[]; goal: number }) {
  const top = Math.max(goal, ...days.map(day => day.solved));
  const height = (count: number) => `${(count / top) * 100}%`;
  const studied = days.filter(day => day.solved > 0);
  const total = studied.reduce((sum, day) => sum + day.solved, 0);
  return (
    <section className="section" aria-labelledby="ct-days-title">
      <div className="section-head">
        <h2 id="ct-days-title">최근 {days.length}일</h2>
        <p>{studied.length === 0 ? "아직 푼 문제가 없어요. 문제를 풀면 날마다 쌓여요." : `${studied.length}일 동안 ${total}문제를 풀었어요.`}</p>
      </div>
      <div className="ct-days">
        <div className="ct-days-goal" style={{ bottom: height(goal) }} aria-hidden="true"><span>목표 {goal}문제</span></div>
        <ol>
          {days.map((day, index) => (
            <li key={day.date} className={index === days.length - 1 ? "is-today" : undefined}>
              {day.solved > 0 && <i style={{ height: height(day.solved) }} />}
              <span>{dayLabel(day.date)} {text(day)}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="ct-days-range" aria-hidden="true"><span>{dayLabel(days[0].date)}</span><span>오늘</span></p>
    </section>
  );
}
