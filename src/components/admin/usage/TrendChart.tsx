import { useEffect, useRef, useState, type PointerEvent } from "react";
import { line, type Spot } from "../../../lib/chart";
import { dayLabel } from "../../../lib/day";
import { axisTicks } from "../../../lib/usageStats";
import { count } from "../text";

export interface TrendSeries {
  name: string;
  /** 날짜와 같은 순서, 같은 개수 */
  values: number[];
}

const HEIGHT = 176;
const TOP = 10;
/** 날짜 글자가 들어가는 아래 띠 */
const DATE_BAND = 26;
/** 눈금 숫자 한 글자의 너비 어림(13px 고정폭 숫자) */
const DIGIT = 7.6;

const at1 = (value: number) => value.toFixed(1);

/** 위쪽 두 모서리만 둥근 막대. 바닥 쪽은 반듯하다. 값이 작아도 2px은 보이게 한다. */
function column(left: number, top: number, width: number, floor: number): string {
  const start = Math.min(top, floor - 2);
  const round = Math.min(4, width / 2, floor - start);
  const right = left + width;
  return `M${at1(left)},${at1(floor)}V${at1(start + round)}Q${at1(left)},${at1(start)} ${at1(left + round)},${at1(start)}`
    + `H${at1(right - round)}Q${at1(right)},${at1(start)} ${at1(right)},${at1(start + round)}V${at1(floor)}Z`;
}

/**
 * 날짜별 선이나 막대. 한 그림에는 단위가 같은 값만 넣고 세로축은 하나이며 0에서 시작한다.
 * 계열 색은 놓인 순서대로 정해져 있고(첫째, 둘째) 글자는 글자색만 쓴다. 계열이 둘이면 이름표가 붙는다.
 * 그림에 대면 그날의 값이 제목 줄에 나오고, 대지 않으면 오늘 값이 나온다. 모든 값은 함께 놓는 표에도 있다.
 */
export default function TrendChart({ title, unit, dates, series, form }: {
  title: string;
  unit: string;
  dates: string[];
  /** 둘까지. 선 그림에서 첫째 계열은 아래를 옅게 칠한다. */
  series: TrendSeries[];
  form: "line" | "bar";
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const watcher = new ResizeObserver(entries => setWidth(Math.floor(entries[0].contentRect.width)));
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  const last = dates.length - 1;
  const shown = picked !== null && picked <= last ? picked : last;
  const ticks = axisTicks(Math.max(0, ...series.flatMap(item => item.values)));
  const top = ticks[ticks.length - 1];
  const gutter = Math.ceil(count(top).length * DIGIT) + 10;
  const plot = Math.max(0, width - gutter);
  const floor = HEIGHT - DATE_BAND;
  const slot = plot / dates.length;
  const x = (index: number) => slot * (index + 0.5);
  const y = (value: number) => floor - (value / top) * (floor - TOP);
  // 막대는 칸의 3분의 2쯤만 쓴다. 칸을 다 채우면 색 면이 너무 무겁고 이웃 막대와 붙는다.
  const bar = Math.max(1, Math.min(24, slot * 0.64));

  const point = (event: PointerEvent<SVGRectElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    setPicked(Math.min(last, Math.max(0, Math.floor((event.clientX - left) / slot))));
  };

  const summary = `${title}, ${dates.length}일 동안의 날짜별 값. ${series.map(item => {
    const most = Math.max(...item.values);
    return most > 0
      ? `${item.name}: 가장 많은 날은 ${dayLabel(dates[item.values.indexOf(most)])} ${count(most, unit)}, 오늘은 ${count(item.values[last], unit)}`
      : `${item.name}: 없음`;
  }).join(". ")}`;

  return (
    <figure className="us-chart">
      <figcaption>
        <strong>{title}</strong>
        <span>
          {shown === last ? "오늘" : dayLabel(dates[shown], true)}
          {series.length === 1 && ` ${count(series[0].values[shown], unit)}`}
        </span>
      </figcaption>
      {series.length > 1 && (
        <ul className="us-legend">
          {series.map((item, order) => (
            <li key={item.name}><i className={`us-key us-s${order + 1}`} aria-hidden="true" />{item.name}<strong>{count(item.values[shown], unit)}</strong></li>
          ))}
        </ul>
      )}
      <div ref={box} className="us-plot">
        {plot > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={summary}>
            {ticks.map(tick => (
              <g key={tick}>
                <line className={tick === 0 ? "us-grid us-base" : "us-grid"} x1={0} x2={plot} y1={y(tick)} y2={y(tick)} />
                <text className="us-tick" x={width} y={y(tick)} textAnchor="end" dominantBaseline="middle">{count(tick)}</text>
              </g>
            ))}
            <text className="us-tick" x={0} y={HEIGHT - 6}>{dayLabel(dates[0])}</text>
            <text className="us-tick" x={plot} y={HEIGHT - 6} textAnchor="end">오늘</text>
            {picked !== null && form === "bar" && <rect className="us-band" x={slot * shown} y={TOP} width={slot} height={floor - TOP} />}
            {picked !== null && form === "line" && <line className="us-cross" x1={x(shown)} x2={x(shown)} y1={TOP} y2={floor} />}
            {form === "bar" && (
              <g className="us-s1">
                {series[0].values.map((value, index) => value > 0 && (
                  <path key={dates[index]} className={picked === null || index === shown ? "us-bar" : "us-bar is-away"} d={column(x(index) - bar / 2, y(value), bar, floor)} />
                ))}
              </g>
            )}
            {form === "line" && series.map((item, order) => {
              const spots: Spot[] = item.values.map((value, index) => [x(index), y(value)]);
              return (
                <g key={item.name} className={`us-s${order + 1}`}>
                  {order === 0 && <path className="us-area" d={`${line(spots)}L${at1(x(last))},${floor}L${at1(x(0))},${floor}Z`} />}
                  <path className="us-line" d={line(spots)} />
                </g>
              );
            })}
            {form === "line" && series.map((item, order) => (
              <circle key={item.name} className={`us-dot us-s${order + 1}`} cx={x(shown)} cy={y(item.values[shown])} r={4} />
            ))}
            {/* 손가락은 떼는 순간 떠난 것으로 치므로, 마우스가 떠날 때만 오늘 값으로 되돌린다. */}
            <rect
              className="us-hit"
              x={0}
              y={0}
              width={plot}
              height={HEIGHT}
              onPointerDown={point}
              onPointerMove={point}
              onPointerLeave={event => { if (event.pointerType === "mouse") setPicked(null); }}
            />
          </svg>
        )}
      </div>
    </figure>
  );
}
