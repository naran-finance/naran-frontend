import { useState, type PointerEvent } from "react";
import "../../styles/replay.css";

interface Point {
  x: number;
  y: number;
}

/**
 * 선 그림의 틀. 차트 복기, 예측 챌린지, 편향 리포트가 함께 쓴다.
 * 그림은 칸에 맞춰 늘어나고 글자와 점은 HTML로 얹어서, 좁은 화면에서도 글자가 작아지지 않는다.
 */
export default function Plot({ label, x, y, lines, xTicks, yTicks, base, hidden, marks = [], spots = [], rest, read }: {
  /** 그림을 보지 못해도 흐름을 알 수 있는 한두 문장 */
  label: string;
  x: [number, number];
  y: [number, number];
  lines: { kind: "main" | "soft" | "up" | "down"; points: Point[] }[];
  xTicks: { at: number; label: string; align?: "start" | "end" }[];
  yTicks: { at: number; label: string }[];
  /** 견주어 볼 높이에 긋는 점선 */
  base?: number;
  /** 아직 열리지 않은 구간 */
  hidden?: [number, number];
  /** 세로로 긋는 날. 짧은 글자를 위에 붙일 수 있다. */
  marks?: { at: number; label?: string }[];
  spots?: (Point & { kind: "main" | "event" | "past" })[];
  /** 아무 데도 가리키지 않을 때 그림 위에 적는 한 줄 */
  rest: string;
  /** 가리킨 날의 값을 읽는 한 줄 */
  read: (x: number) => string;
}) {
  const [at, setAt] = useState<number | null>(null);
  const left = (value: number) => (x[1] === x[0] ? 50 : ((value - x[0]) / (x[1] - x[0])) * 100);
  const top = (value: number) => (1 - (value - y[0]) / (y[1] - y[0])) * 100;
  const stops = lines.filter(line => line.kind !== "soft").flatMap(line => line.points);
  const cursor = at === null ? undefined : stops.find(point => point.x === at);
  const widest = yTicks.reduce((longest, tick) => (tick.label.length > longest.length ? tick.label : longest), "");

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const here = ((event.clientX - box.left) / box.width) * 100;
    const away = (point: Point) => Math.abs(left(point.x) - here);
    if (stops.length > 0) setAt(stops.reduce((best, point) => (away(point) < away(best) ? point : best)).x);
  }

  // 손가락은 짚은 점을 가리므로, 떼고 나서도 값을 남겨 둔다.
  function release(event: PointerEvent) {
    if (event.pointerType === "mouse") setAt(null);
  }

  return (
    <div className="rp-plot">
      <p className="rp-plot-read">{cursor ? read(cursor.x) : rest}</p>
      <div className="rp-plot-y" aria-hidden="true">
        <span className="rp-plot-gauge">{widest}</span>
        {yTicks.map(tick => <span key={tick.at} style={{ top: `${top(tick.at)}%` }}>{tick.label}</span>)}
      </div>
      <div className="rp-plot-area" role="img" aria-label={label} onPointerDown={follow} onPointerMove={follow} onPointerLeave={release}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {hidden && <rect className="rp-hide" x={left(hidden[0])} y={0} width={left(hidden[1]) - left(hidden[0])} height={100} />}
          {yTicks.map(tick => <line key={tick.at} className="rp-grid" x1={0} x2={100} y1={top(tick.at)} y2={top(tick.at)} />)}
          {base !== undefined && <line className="rp-base" x1={0} x2={100} y1={top(base)} y2={top(base)} />}
          {marks.map(mark => <line key={mark.at} className="rp-mark" x1={left(mark.at)} x2={left(mark.at)} y1={0} y2={100} />)}
          {lines.map((line, index) => (
            <polyline key={index} className={`rp-line is-${line.kind}`} points={line.points.map(point => `${left(point.x).toFixed(2)},${top(point.y).toFixed(2)}`).join(" ")} />
          ))}
        </svg>
        {marks.map(mark => mark.label && <span key={mark.at} className="rp-mark-label" style={{ left: `${left(mark.at)}%` }}>{mark.label}</span>)}
        {spots.map(spot => <i key={`${spot.kind}-${spot.x}`} className={`rp-spot is-${spot.kind}`} style={{ left: `${left(spot.x)}%`, top: `${top(spot.y)}%` }} />)}
        {cursor && <>
          <i className="rp-cursor" style={{ left: `${left(cursor.x)}%` }} />
          <i className="rp-spot is-main" style={{ left: `${left(cursor.x)}%`, top: `${top(cursor.y)}%` }} />
        </>}
      </div>
      <div className="rp-plot-x" aria-hidden="true">
        {xTicks.map(tick => <span key={tick.at} className={tick.align && `is-${tick.align}`} style={{ left: `${left(tick.at)}%` }}>{tick.label}</span>)}
      </div>
    </div>
  );
}
