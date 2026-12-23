import { useState, type PointerEvent, type ReactNode } from "react";
import { ticks } from "../../lib/chart";
import { useWidth } from "../../hooks/useWidth";
import "../../styles/chart-lab.css";

export interface Scale {
  x: (index: number) => number;
  y: (value: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** 날짜순 값을 그리는 틀. 눈금, 날짜, 짚은 날의 값 읽기를 맡고 안쪽 그림은 부르는 쪽이 그린다. */
export default function Plot({ label, count, low, high, height, format, dates, rest, read, spots, children }: {
  /** 그림을 보지 못해도 흐름을 알 수 있는 문장 */
  label: string;
  count: number;
  low: number;
  high: number;
  height: number;
  format: (value: number) => string;
  /** 아래에 적을 날짜. 좁은 화면에서는 처음과 끝만 남긴다. */
  dates: { index: number; text: string }[];
  /** 아무 데도 짚지 않았을 때의 한 줄 */
  rest: string;
  read: (index: number) => string;
  /** 짚은 날에 점을 찍을 값 */
  spots: (index: number) => number[];
  children: (scale: Scale) => ReactNode;
}) {
  const [box, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const narrow = width < 520;
  const scale: Scale = {
    left: narrow ? 56 : 68,
    right: width - 8,
    top: 14,
    bottom: height - 30,
    x: index => scale.left + (index / Math.max(count - 1, 1)) * (scale.right - scale.left),
    y: value => scale.top + (1 - (value - low) / Math.max(high - low, 1e-9)) * (scale.bottom - scale.top),
  };
  const { left, right, top, bottom, x, y } = scale;
  const shown = narrow ? dates.filter((_, index) => index === 0 || index === dates.length - 1) : dates;

  function follow(event: PointerEvent<SVGSVGElement>) {
    const frame = event.currentTarget.getBoundingClientRect();
    const place = ((event.clientX - frame.left) / frame.width) * width;
    setAt(Math.max(0, Math.min(count - 1, Math.round(((place - left) / (right - left)) * (count - 1)))));
  }

  return (
    <div className="bt-plot">
      <p className="cl-cursor">{at === null ? rest : read(at)}</p>
      <div ref={box}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={label}
          onPointerDown={follow}
          onPointerMove={follow}
          // 손가락은 짚은 자리를 가리므로 뗀 뒤에도 값을 남겨 둔다.
          onPointerLeave={event => { if (event.pointerType === "mouse") setAt(null); }}
        >
          {ticks(low, high).map(value => (
            <g key={value}>
              <line className="cl-grid" x1={left} x2={right} y1={y(value)} y2={y(value)} />
              <text className="cl-tick" x={left - 8} y={y(value) + 4.5} textAnchor="end">{format(value)}</text>
            </g>
          ))}
          {children(scale)}
          {at !== null && (
            <g>
              <line x1={x(at)} x2={x(at)} y1={top} y2={bottom} stroke="var(--text-faint)" />
              {spots(at).map((value, index) => <circle key={index} cx={x(at)} cy={y(value)} r="4.5" fill="var(--text)" stroke="var(--surface)" strokeWidth="2" />)}
            </g>
          )}
          {shown.map((date, index) => (
            <text key={date.index} className="cl-tick" x={x(date.index)} y={height - 8} textAnchor={index === 0 ? "start" : date.index === count - 1 ? "end" : "middle"}>{date.text}</text>
          ))}
        </svg>
      </div>
    </div>
  );
}
