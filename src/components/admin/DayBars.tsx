import { useState } from "react";
import { dayLabel } from "../../lib/day";
import { count } from "./text";

export interface DayValue {
  date: string;
  value: number;
}

/** 날짜별 막대. 막대에 대면 제목 줄의 합계가 그날 숫자로 바뀐다. 모든 숫자는 화면 아래의 표에서 볼 수 있다. */
export default function DayBars({ title, unit, days }: { title: string; unit: string; days: DayValue[] }) {
  const [at, setAt] = useState<string | null>(null);
  const total = days.reduce((sum, day) => sum + day.value, 0);
  const most = days.reduce((best, day) => (day.value > best.value ? day : best));
  const here = days.find(day => day.date === at);
  const summary = total === 0
    ? `${title}: ${days.length}일 동안 없음`
    : `${title}: ${days.length}일 동안 ${count(total, unit)}, 가장 많은 날은 ${dayLabel(most.date)} ${count(most.value, unit)}`;

  return (
    <figure className="ad-chart">
      <figcaption>
        <strong>{title}</strong>
        <span>{here ? `${dayLabel(here.date)} ${count(here.value, unit)}` : `${days.length}일 동안 ${count(total, unit)}`}</span>
      </figcaption>
      {/* 손가락은 떼는 순간 떠난 것으로 치므로, 마우스가 떠날 때만 합계로 되돌린다. */}
      <div className="ad-plot" role="img" aria-label={summary} onPointerLeave={event => { if (event.pointerType === "mouse") setAt(null); }}>
        {days.map(day => (
          <span key={day.date} className={day === here ? "is-here" : undefined} onPointerEnter={() => setAt(day.date)}>
            {day.value > 0 && <i style={{ height: `${(day.value / most.value) * 100}%` }} />}
          </span>
        ))}
      </div>
      <div className="ad-scale" aria-hidden="true">
        <span>{total > 0 && count(most.value)}</span>
        <span>0</span>
      </div>
      <div className="ad-dates" aria-hidden="true">
        <span>{dayLabel(days[0].date)}</span>
        <span>오늘</span>
      </div>
    </figure>
  );
}
