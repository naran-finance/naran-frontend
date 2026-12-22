import { useState } from "react";
import type { QuantRegimeDto } from "../../api/client";
import { dayLabel } from "../../lib/day";
import ChartKey, { type KeyItem } from "../chartlab/ChartKey";
import { line, type Spot } from "../../lib/chart";
import { useWidth } from "../../hooks/useWidth";
import { LEVELS, levelOf, type Level } from "./words";

const HEIGHT = 200;
const TOP = 16;
const BOTTOM = HEIGHT - 38;
const EDGE = 14;

const DOTS: Record<Level, { fill: string; stroke: string; size: number }> = {
  NORMAL: { fill: "var(--surface)", stroke: "var(--text-faint)", size: 4.5 },
  CAUTION: { fill: "var(--text-faint)", stroke: "var(--text-faint)", size: 5 },
  HIGH_RISK: { fill: "var(--danger)", stroke: "var(--danger)", size: 7 },
};

const KEY: KeyItem[] = (["NORMAL", "CAUTION", "HIGH_RISK"] as const)
  .map(level => ({ label: LEVELS[level].label, dot: true, fill: DOTS[level].fill, stroke: DOTS[level].stroke }));

/** 날마다 평소와 얼마나 달랐는지. 점수의 숫자 자체에는 뜻이 없어 높낮이만 보여 준다. */
export default function StateChart({ days, picked, onPick }: {
  days: QuantRegimeDto[];
  picked: QuantRegimeDto;
  onPick: (day: string) => void;
}) {
  const [box, width] = useWidth();
  const [pointed, setPointed] = useState<QuantRegimeDto | null>(null);
  const scores = days.map(day => day.anomalyScore);
  const low = Math.min(...scores);
  const high = Math.max(...scores);
  const right = width - EDGE;
  const x = (index: number) => EDGE + (index / Math.max(days.length - 1, 1)) * (right - EDGE);
  const y = (score: number) => (high === low ? (TOP + BOTTOM) / 2 : BOTTOM - ((score - low) / (high - low)) * (BOTTOM - TOP));
  const spots = days.map((day, index): Spot => [x(index), y(day.anomalyScore)]);
  const shown = pointed ?? picked;
  const at = days.indexOf(shown);
  const middle = Math.floor((days.length - 1) / 2);
  const outside = days.filter(day => levelOf(day) !== "NORMAL").length;

  function dayAt(event: { currentTarget: SVGSVGElement; clientX: number }) {
    const frame = event.currentTarget.getBoundingClientRect();
    const place = ((event.clientX - frame.left) / frame.width) * width;
    const index = Math.round(((place - EDGE) / (right - EDGE)) * (days.length - 1));
    return days[Math.max(0, Math.min(days.length - 1, index))];
  }

  return (
    <div className="qt-chart">
      <p className="cl-cursor">{dayLabel(shown.tradeDate)}, {LEVELS[levelOf(shown)].label}</p>
      <div ref={box}>
        <svg
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={`${dayLabel(days[0].tradeDate)}부터 ${dayLabel(days[days.length - 1].tradeDate)}까지 평소와 얼마나 달랐는지 그린 차트. ${days.length}일 가운데 ${outside}일이 평소 범위를 벗어났어요.`}
          onClick={event => onPick(dayAt(event).tradeDate)}
          onPointerMove={event => setPointed(dayAt(event))}
          onPointerLeave={() => setPointed(null)}
        >
          {[TOP, (TOP + BOTTOM) / 2, BOTTOM].map(level => <line key={level} className="cl-grid" x1="0" x2={width} y1={level} y2={level} />)}
          <line className="qt-at" x1={x(at)} x2={x(at)} y1="2" y2={BOTTOM + 10} />
          <path className="qt-flow" d={line(spots)} />
          {days.map((day, index) => {
            const dot = DOTS[levelOf(day)];
            return <circle key={day.tradeDate} cx={spots[index][0]} cy={spots[index][1]} r={dot.size} fill={dot.fill} stroke={dot.stroke} strokeWidth="2" />;
          })}
          <text className="cl-tick" x="0" y={HEIGHT - 6}>{dayLabel(days[0].tradeDate)}</text>
          {width >= 520 && days.length > 4 && <text className="cl-tick" x={x(middle)} y={HEIGHT - 6} textAnchor="middle">{dayLabel(days[middle].tradeDate)}</text>}
          <text className="cl-tick" x={width} y={HEIGHT - 6} textAnchor="end">{dayLabel(days[days.length - 1].tradeDate)}</text>
        </svg>
      </div>
      <ChartKey items={KEY} />
    </div>
  );
}
