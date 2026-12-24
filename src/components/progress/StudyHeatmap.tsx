import { useState } from "react";
import type { ProgressDay } from "../../api/progress";
import { addDays, dayLabel } from "../../lib/day";
import { HEAT_STEPS, HEAT_WEEKS, heatWeeks, type HeatWeek } from "../../lib/progress";
import "../../styles/progress.css";

const LEGEND = [
  { level: 0, label: "쉰 날" },
  { level: 1, label: `도토리 1~${HEAT_STEPS[0] - 1}` },
  { level: 2, label: `${HEAT_STEPS[0]}~${HEAT_STEPS[1] - 1}` },
  { level: 3, label: `${HEAT_STEPS[1]} 이상` },
];

const number = (value: number) => value.toLocaleString("ko-KR");

/** 12월 21일~27일. 달이 바뀌는 주는 11월 30일~12월 6일. */
function weekLabel(start: string): string {
  const end = addDays(start, 6);
  return start.slice(5, 7) === end.slice(5, 7) ? `${dayLabel(start)}~${Number(end.slice(8))}일` : `${dayLabel(start)}~${dayLabel(end)}`;
}

/**
 * 최근 12주 동안 날마다 얻은 도토리. 한 줄이 한 요일, 한 칸이 하루이고 많이 얻은 날일수록 같은 색이 짙다.
 * 색만으로는 알 수 없으니 범례에 기준 숫자를 적고, compact가 아니면 주마다 센 표를 함께 둔다.
 */
export default function StudyHeatmap({ days, today, compact = false }: { days: ProgressDay[]; today: string; compact?: boolean }) {
  const weeks = heatWeeks(days, today);
  const studied = weeks.reduce((sum, week) => sum + week.studied, 0);
  const points = weeks.reduce((sum, week) => sum + week.points, 0);

  return (
    <div className={`heat${compact ? " is-compact" : ""}`}>
      <div className="heat-chart">
        <div className="heat-plot">
          <div className="heat-grid" role="img" aria-label={`최근 ${HEAT_WEEKS}주 동안 ${studied}일 학습했습니다`}>
            {["월", "", "수", "", "금", "", ""].map((label, row) => <i key={row} className="heat-weekday">{label}</i>)}
            {weeks.flatMap(week => week.cells.map(cell => (
              <i
                key={cell.date}
                className={`heat-day is-l${cell.level}${cell.today ? " is-today" : ""}`}
                title={cell.points > 0 ? `${dayLabel(cell.date)}, 도토리 ${number(cell.points)}개` : `${dayLabel(cell.date)}, 쉼`}
              />
            )))}
          </div>
          <p className="heat-range"><span>{dayLabel(weeks[0].start)}</span><span>오늘</span></p>
        </div>
        {!compact && (
          <ul className="heat-legend" aria-label="칸 색의 뜻">
            {LEGEND.map(item => <li key={item.level}><i className={`heat-day is-l${item.level}`} />{item.label}</li>)}
          </ul>
        )}
      </div>
      {/* 학습한 날이 없으면 0만 늘어선 표 대신 한 문장을 둔다. */}
      {!compact && (studied > 0 ? <WeekTable weeks={weeks} studied={studied} points={points} />
        : <p className="heat-empty">아직 학습한 날이 없어요. 문제를 풀어 도토리를 얻으면 오늘 칸부터 채워져요.</p>)}
    </div>
  );
}

/** 칸 그림과 같은 내용을 숫자로 적은 표. 좁은 화면에서는 접어 둔다. */
function WeekTable({ weeks, studied, points }: { weeks: HeatWeek[]; studied: number; points: number }) {
  const [open, setOpen] = useState(() => window.matchMedia("(min-width: 721px)").matches);
  const half = Math.ceil(weeks.length / 2);
  return (
    <details className="heat-numbers" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>주마다 숫자로 보기<span>{HEAT_WEEKS}주 동안 {studied}일, 도토리 {number(points)}개</span></summary>
      <div className="heat-tables">
        {[weeks.slice(0, half), weeks.slice(half)].map((part, index) => (
          <table key={index} className="table">
            <caption className="sr-only">{dayLabel(part[0].start)} 주부터 {dayLabel(part[part.length - 1].start)} 주까지 주마다 학습한 날과 얻은 도토리</caption>
            <thead><tr><th scope="col">주</th><th scope="col">학습한 날</th><th scope="col">도토리</th></tr></thead>
            <tbody>
              {part.map(week => (
                <tr key={week.start}>
                  <th scope="row">{weekLabel(week.start)}</th>
                  <td>{week.studied}일</td>
                  <td>{number(week.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </details>
  );
}
