import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { date as dayText } from "../../lib/format";
import { ticks } from "../../lib/chart";
import type { Line, LineTone } from "./lines";
import "../../styles/etf.css";

/** 차트에서 짚은 날과 그날의 값. 값은 lines와 같은 순서이고, 기록이 없는 날은 undefined다. */
export interface Picked {
  date: string;
  values: (number | undefined)[];
}

interface Props {
  lines: Line[];
  label: string;
  format: (value: number) => string;
  /** 세로축 눈금 글자. 좁은 화면에서는 단위까지 적을 자리가 없다. */
  axis?: (value: number) => string;
  /** 견줄 기준선(예: 시작 가격 100) */
  baseline?: number;
  /** 차트 위에 놓을 내용. 짚은 날이 없으면 null을 받는다. */
  head: (picked: Picked | null) => ReactNode;
}

const HEIGHT = 260;
const TOP = 12;
const BOTTOM = 30;
/** 양 끝 점이 잘리지 않게 두는 여백 */
const EDGE = 5;

/** 이 선이 어느 상품인지 알려 주는 짧은 선 */
export function LineKey({ tone }: { tone: LineTone }) {
  return <svg className={`ef-key ef-line-${tone}`} viewBox="0 0 22 6" width="22" height="6" aria-hidden="true"><path d="M1 3H21" /></svg>;
}

/** 가격 흐름을 선으로 그린다. 마우스, 손가락, 화살표 키로 날짜를 짚으면 그날 값을 보여 준다. */
export default function PriceChart(props: Props) {
  const { lines, head } = props;
  // 상품마다 기록이 있는 날이 다를 수 있어 모든 날을 합쳐 가로축으로 쓴다.
  const days = useMemo(() => [...new Set(lines.flatMap(line => line.points.map(point => point.date)))].sort(), [lines]);
  if (days.length < 2) return <>{head(null)}<p className="ef-fine">가격 기록이 아직 짧아서 그래프를 그릴 수 없어요.</p></>;
  // 기간을 바꾸면 짚어 둔 날을 잊도록 새로 그린다.
  return <Chart key={`${days[0]} ${days.length}`} {...props} days={days} />;
}

function Chart({ lines, label, format, axis = format, baseline, head, days }: Props & { days: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);

  // 좌표를 실제 폭에 맞춰야 좁은 화면에서도 글자가 작아지지 않는다.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const byDay = useMemo(() => lines.map(line => new Map(line.points.map(point => [point.date, point.value]))), [lines]);
  const last = days.length - 1;
  const index = at === null ? null : Math.min(at, last);
  const valuesOn = (day: string) => byDay.map(points => points.get(day));
  const picked = index === null ? null : { date: days[index], values: valuesOn(days[index]) };

  const values = lines.flatMap(line => line.points.map(point => point.value));
  if (baseline !== undefined) values.push(baseline);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const room = (high - low) * 0.08 || Math.abs(high) * 0.02 || 1;
  const min = low - room;
  const max = high + room;
  const marks = ticks(min, max);

  const right = width - Math.max(...marks.map(tick => axis(tick).length)) * 8 - 12;
  const x = (day: number) => EDGE + (right - EDGE * 2) * day / last;
  const y = (value: number) => TOP + (HEIGHT - TOP - BOTTOM) * (max - value) / (max - min);
  const place = new Map(days.map((day, order) => [day, order]));
  const path = (line: Line) => line.points
    .map((point, order) => `${order ? "L" : "M"}${x(place.get(point.date) ?? 0).toFixed(1)} ${y(point.value).toFixed(1)}`)
    .join("");

  const dates = width < 480 ? 2 : 4;
  const dayMarks = index === null ? Array.from({ length: dates }, (_, order) => Math.round(last * order / (dates - 1))) : [index];
  const anchor = (day: number) => x(day) < 40 ? "start" : x(day) > right - 40 ? "end" : "middle";

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const ratio = (left - EDGE) / (right - EDGE * 2);
    setAt(Math.round(Math.min(1, Math.max(0, ratio)) * last));
  };
  const spoken = (day: number) => [
    dayText(days[day]),
    ...valuesOn(days[day]).map((value, order) => value !== undefined && `${lines.length > 1 ? `${lines[order].label} ` : ""}${format(value)}`),
  ].filter(Boolean).join(", ");
  const summary = lines
    .filter(line => line.points.length > 0)
    .map(line => `${line.label} ${format(line.points[0].value)}에서 ${format(line.points[line.points.length - 1].value)}`)
    .join(", ");

  return (
    <figure className="ef-chart">
      <figcaption>{head(picked)}</figcaption>
      <div className="ef-plot" ref={box}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`${label}. ${dayText(days[0])}부터 ${dayText(days[last])}까지. ${summary}.`}
            onPointerDown={pick}
            onPointerMove={pick}
            onPointerLeave={event => { if (event.pointerType === "mouse") setAt(null); }}
          >
            {marks.map(tick => (
              <g key={tick}>
                <line className="ef-grid" x1="0" x2={right} y1={y(tick)} y2={y(tick)} />
                <text x={right + 8} y={y(tick) + 4}>{axis(tick)}</text>
              </g>
            ))}
            {baseline !== undefined && <line className="ef-base" x1="0" x2={right} y1={y(baseline)} y2={y(baseline)} />}
            {dayMarks.map(day => <text key={day} x={x(day)} y={HEIGHT - 6} textAnchor={anchor(day)}>{dayText(days[day])}</text>)}
            {index !== null && <line className="ef-cursor" x1={x(index)} x2={x(index)} y1="0" y2={HEIGHT - BOTTOM + 6} />}
            {lines.map(line => <path key={line.key} className={`ef-line-${line.tone}`} d={path(line)} />)}
            {index !== null && picked?.values.map((value, order) => value !== undefined && (
              <circle key={lines[order].key} className={`ef-line-${lines[order].tone}`} cx={x(index)} cy={y(value)} r="4" />
            ))}
          </svg>
        )}
        <input
          className="sr-only"
          type="range"
          min={0}
          max={last}
          value={index ?? last}
          aria-label="날짜 고르기"
          aria-valuetext={spoken(index ?? last)}
          onChange={event => setAt(Number(event.target.value))}
          onFocus={() => setAt(before => before ?? last)}
          onBlur={() => setAt(null)}
        />
      </div>
    </figure>
  );
}
