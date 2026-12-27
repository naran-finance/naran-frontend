import { fixed } from "../../lib/figures/format.ts";
import type { Scene } from "../../lib/figures/types.ts";

const SIZE = 13;
const widthOf = (text: string) => [...text].reduce((sum, char) => sum + (char.charCodeAt(0) > 0x2e7f ? SIZE : SIZE * 0.6), 0);

/** 봉. 종가가 시가보다 높으면 빨간 양봉, 낮으면 파란 음봉이고 색과 함께 이름도 적는다. */
export default function CandleFigure({ scene, width: full }: { scene: Scene; width: number }) {
  if (scene.kind !== "candle") return null;
  // 봉 하나는 넓게 벌려도 더 잘 보이지 않아서 폭을 묶어 가운데에 둔다.
  const width = Math.min(full, scene.candles.length > 2 ? 640 : 520);
  const height = 260;
  const left = Math.max(...scene.ticks.map(tick => widthOf(tick.label)), 12) + 10;
  const labelRoom = 112;
  const top = 14;
  const bottom = 34;
  const innerH = height - top - bottom;
  const sy = (value: number) => top + innerH - ((value - scene.min) / (scene.max - scene.min || 1)) * innerH;
  const trail = scene.trail ?? [];
  const plotW = width - left - labelRoom;
  const trailW = trail.length ? Math.min(plotW * 0.55, trail.length * 26) : 0;
  const slot = (plotW - trailW) / scene.candles.length;
  const bodyW = Math.max(10, Math.min(44, slot * 0.5));
  const cx = (index: number) => left + trailW + slot * (index + 0.5);
  const focus = scene.candles[scene.focus];

  // 이름표가 서로 닿지 않게 위에서부터 16px씩 띄운다.
  const tags = focus ? [
    { y: sy(focus.high), text: `고가 ${fixed(focus.high)}` },
    { y: sy(Math.max(focus.open, focus.close)), text: focus.close >= focus.open ? `종가 ${fixed(focus.close)}` : `시가 ${fixed(focus.open)}` },
    { y: sy(Math.min(focus.open, focus.close)), text: focus.close >= focus.open ? `시가 ${fixed(focus.open)}` : `종가 ${fixed(focus.close)}` },
    { y: sy(focus.low), text: `저가 ${fixed(focus.low)}` },
  ] : [];
  const placed = tags.map(tag => ({ ...tag, at: tag.y }));
  for (let index = 1; index < placed.length; index += 1) placed[index].at = Math.max(placed[index].at, placed[index - 1].at + 17);
  const over = placed.length ? placed[placed.length - 1].at - (height - bottom + 4) : 0;
  if (over > 0) for (let index = placed.length - 1; index >= 0; index -= 1) placed[index].at = Math.min(placed[index].at, height - bottom + 4 - (placed.length - 1 - index) * 17);

  return (
    <div className="fc">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
        {scene.ticks.map(tick => (
          <g key={tick.at}>
            <line className="fp-grid" x1={left} x2={width - labelRoom + 6} y1={sy(tick.at)} y2={sy(tick.at)} />
            <text className="fp-tick" x={left - 8} y={sy(tick.at) + 4.5} textAnchor="end">{tick.label}</text>
          </g>
        ))}
        {trail.length > 1 && (
          <path className="fc-trail" d={trail.map((value, index) => `${index === 0 ? "M" : "L"}${(left + 12 + (index * (trailW - 24)) / Math.max(1, trail.length - 1)).toFixed(1)} ${sy(value).toFixed(1)}`).join(" ")} />
        )}
        {trail.map((value, index) => (
          <circle key={index} className={`fc-trade${index === trail.length - 1 ? " is-last" : ""}`} cx={left + 12 + (trail.length > 1 ? (index * (trailW - 24)) / (trail.length - 1) : 0)} cy={sy(value)} r={4} />
        ))}
        {scene.candles.map((candle, index) => {
          const up = candle.close >= candle.open;
          const bodyTop = sy(Math.max(candle.open, candle.close));
          const bodyBottom = sy(Math.min(candle.open, candle.close));
          return (
            <g key={index} className={`fc-candle ${up ? "is-up" : "is-down"}`}>
              <line x1={cx(index)} x2={cx(index)} y1={sy(candle.high)} y2={sy(candle.low)} />
              <rect x={cx(index) - bodyW / 2} y={bodyTop} width={bodyW} height={Math.max(2, bodyBottom - bodyTop)} rx={2} />
              <text className="fp-tick" x={cx(index)} y={height - 12} textAnchor="middle">{candle.name ?? (up ? "양봉" : "음봉")}</text>
            </g>
          );
        })}
        {focus && placed.map((tag, index) => (
          <g key={index}>
            <path className="fc-lead" d={`M${cx(scene.focus) + bodyW / 2 + 4} ${tag.y.toFixed(1)} L${width - labelRoom + 2} ${tag.at.toFixed(1)}`} />
            <text className="fp-label" x={width - labelRoom + 6} y={tag.at + 4.5}>{tag.text}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
