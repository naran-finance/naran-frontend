import type { MarketIndicator } from "../../api/types";
import { dayLabel } from "../../lib/day";
import { usePointed } from "./usePointed";

const WIDTH = 260;
const HEIGHT = 60;
const EDGE = 6;

type Point = MarketIndicator["points"][number];

/** 작은 추이 선. 짚으면 아래 글이 그날 값으로 바뀐다. */
export default function TrendLine({ name, points, unit, format }: { name: string; points: Point[]; unit: string; format: (value: number) => string }) {
  const { ratio, handlers } = usePointed();
  const first = points[0];
  const last = points[points.length - 1];
  const low = Math.min(...points.map(point => point.value));
  const high = Math.max(...points.map(point => point.value));
  const start = Date.parse(first.date);
  const span = Math.max(1, Date.parse(last.date) - start);
  const x = (point: Point) => EDGE + (Date.parse(point.date) - start) / span * (WIDTH - EDGE * 2);
  const y = (point: Point) => high === low ? HEIGHT / 2 : HEIGHT - EDGE - (point.value - low) / (high - low) * (HEIGHT - EDGE * 2);
  const away = (point: Point) => Math.abs(x(point) - (ratio ?? 1) * WIDTH);
  const picked = ratio === null ? null : points.reduce((near, point) => (away(point) < away(near) ? point : near));
  const dot = picked ?? last;

  return (
    <figure className="mk-trend">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${name} 추이, ${dayLabel(first.date)}부터 ${dayLabel(last.date)}까지. 가장 낮은 값 ${format(low)}${unit}, 가장 높은 값 ${format(high)}${unit}`}
        {...handlers}
      >
        {picked && <line x1={x(picked)} x2={x(picked)} y1="0" y2={HEIGHT} />}
        <polyline points={points.map(point => `${x(point).toFixed(1)},${y(point).toFixed(1)}`).join(" ")} />
        <circle cx={x(dot)} cy={y(dot)} r="4" />
      </svg>
      <figcaption>
        {picked ? <>{dayLabel(picked.date)} <strong>{format(picked.value)}{unit}</strong></>
          : low === high ? `${dayLabel(first.date)}부터 그대로예요`
          : `${dayLabel(first.date)}부터 ${format(low)}~${format(high)}${unit} 사이`}
      </figcaption>
    </figure>
  );
}
