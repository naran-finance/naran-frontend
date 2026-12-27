import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { MarketObs } from "../../api/types";
import type { MarketEvent } from "../../content/marketEvents";
import { ticks } from "../../lib/chart";
import { dayFull, formatValue, markLabels, moved, nearestIndex, timeScale, timeTicks, valueRange } from "../../lib/marketSeries";

const edge = (at: number) => (at < 0.06 ? "is-start" : at > 0.94 ? "is-end" : undefined);
const axisText = (value: number) => value.toLocaleString("ko-KR", { maximumFractionDigits: 4 });

/**
 * 한 시리즈의 긴 선 그림. 마우스나 손가락으로 짚거나, 그림에 초점을 두고 화살표 키로 날짜를 옮기면 위 글이 그날 값으로 바뀐다.
 * 그림은 칸에 맞춰 늘어나고 글자와 점은 HTML로 얹어서 좁은 화면에서도 글자가 작아지지 않는다. 같은 값은 표로도 볼 수 있다.
 */
export default function SeriesChart({ name, points, high, low, events, monthly, digits, before, unit }: {
  name: string;
  /** 날짜 오름차순. 두 점 이상 */
  points: MarketObs[];
  high: MarketObs | null;
  low: MarketObs | null;
  /** 이 기간에 든 날. 번호는 이 차례(1부터)다. */
  events: MarketEvent[];
  monthly: boolean;
  digits: number;
  before: string;
  unit: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const first = points[0];
  const last = points[points.length - 1];
  const x = timeScale(first.date, last.date);
  const [bottom, top] = valueRange(points);
  const left = (day: string) => x(day) * 100;
  const height = (value: number) => (1 - (value - bottom) / (top - bottom)) * 100;
  const here = picked === null ? null : points[picked];
  const value = (point: MarketObs) => `${before}${formatValue(point.value, digits)}${unit}`;
  const read = (point: MarketObs) => `${dayFull(point.date, monthly)} ${value(point)}`;

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setPicked(nearestIndex(points, Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))));
  }
  // 손가락은 짚은 점을 가리므로 떼고 나서도 값을 남겨 둔다.
  function release(event: PointerEvent) {
    if (event.pointerType === "mouse") setPicked(null);
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape") return setPicked(null);
    const next = moved(picked, event.key, points.length, event.shiftKey);
    if (next === picked) return;
    event.preventDefault();
    setPicked(next);
  }

  return (
    <div className="ms-plot">
      <p className="ms-read">
        {here ? <><time dateTime={here.date}>{dayFull(here.date, monthly)}</time> <strong>{value(here)}</strong></>
          : <>{dayFull(first.date, monthly)}부터 {dayFull(last.date, monthly)}까지예요. 그림을 짚거나 화살표 키로 날짜를 옮겨 보세요.</>}
      </p>
      <div className="ms-marks" aria-hidden="true">
        {markLabels(events, x).map(mark => <span key={mark.label} className={edge(mark.at)} style={{ left: `${mark.at * 100}%` }}>{mark.label}</span>)}
      </div>
      <div className="ms-y" aria-hidden="true">
        {ticks(bottom, top, 6).map(tick => <span key={tick} style={{ top: `${height(tick)}%` }}>{axisText(tick)}</span>)}
        <span className="ms-gauge">{axisText(ticks(bottom, top, 6).reduce((widest, tick) => (axisText(tick).length > axisText(widest).length ? tick : widest), 0))}</span>
      </div>
      <div
        className="ms-area"
        role="slider"
        tabIndex={0}
        aria-label={`${name} 그림에서 날짜 고르기`}
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={picked ?? points.length - 1}
        aria-valuetext={read(here ?? last)}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerLeave={release}
        onKeyDown={onKey}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {ticks(bottom, top, 6).map(tick => <line key={tick} className={tick === 0 ? "ms-zero" : "ms-grid"} x1={0} x2={100} y1={height(tick)} y2={height(tick)} />)}
          {events.map(event => <line key={event.date} className="ms-mark" x1={left(event.date)} x2={left(event.date)} y1={0} y2={100} />)}
          <polyline className="ms-line" points={points.map(point => `${left(point.date).toFixed(2)},${height(point.value).toFixed(2)}`).join(" ")} />
        </svg>
        {high && low && high.value !== low.value && <>
          <i className="ms-spot is-edge" style={{ left: `${left(high.date)}%`, top: `${height(high.value)}%` }} />
          <span className={`ms-tip is-high ${edge(x(high.date)) ?? ""}`} style={{ left: `${left(high.date)}%`, top: `${height(high.value)}%` }}>최고</span>
          <i className="ms-spot is-edge" style={{ left: `${left(low.date)}%`, top: `${height(low.value)}%` }} />
          <span className={`ms-tip is-low ${edge(x(low.date)) ?? ""}`} style={{ left: `${left(low.date)}%`, top: `${height(low.value)}%` }}>최저</span>
        </>}
        {!here && <i className="ms-spot" style={{ left: "100%", top: `${height(last.value)}%` }} />}
        {here && <>
          <i className="ms-cursor" style={{ left: `${left(here.date)}%` }} />
          <i className="ms-spot" style={{ left: `${left(here.date)}%`, top: `${height(here.value)}%` }} />
        </>}
      </div>
      <div className="ms-x" aria-hidden="true">
        {timeTicks(first.date, last.date).map(tick => <span key={tick.at} className={edge(x(tick.at))} style={{ left: `${left(tick.at)}%` }}>{tick.label}</span>)}
      </div>
    </div>
  );
}
