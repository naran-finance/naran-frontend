import { useId, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import type { ChartDrawingItem, ChartOhlcBar } from "../../api/client";
import { price } from "../../lib/format";
import { Candles, Drawing, ForecastBand, Guides } from "./ChartLayers";
import { buildView, pointAt, type Band, type Forecast, type Levels } from "./chartView";
import { barLabel, type Point } from "./drawings";
import { ticks } from "../../lib/chart";
import { useWidth } from "../../hooks/useWidth";

/** 봉 차트와 그 위에 긋는 선. 누른 자리를 봉과 가격으로 바꿔 넘기고, 무엇을 그을지는 부모가 정한다. */
export default function DrawChart({ name, bars, bands, average, band, levels, drawings, pending, forecast, horizon, hint, problem, actions, onPress }: {
  name: string;
  bars: ChartOhlcBar[];
  bands: Band[];
  average: boolean;
  band: boolean;
  levels: Levels | null;
  drawings: ChartDrawingItem[];
  /** 두 점이 필요한 선의 첫 점 */
  pending: Point | null;
  forecast: Forecast;
  horizon: number;
  hint: string;
  problem: boolean;
  actions: ReactNode;
  onPress: (point: Point) => void;
}) {
  const [box, width] = useWidth();
  const [hover, setHover] = useState<Point | null>(null);
  const clip = `cl-plot-${useId().replace(/\W/g, "")}`;
  const view = useMemo(
    () => buildView({ bars, width, horizon, bands: band ? bands : [], levels, drawings, forecast }),
    [bars, width, horizon, band, bands, levels, drawings, forecast],
  );
  const { pad, height, visible, xOf, yOf } = view;
  const right = width - pad.r;
  const bottom = height - pad.b;
  const now = xOf(view.endIdx);
  const at = (event: MouseEvent<SVGSVGElement>) => pointAt(view, event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY);
  const dates = view.narrow || visible.length < 80 ? [visible[0]] : [visible[0], visible[30], visible[60]];
  const lastLabel = barLabel(visible[visible.length - 1].label);

  return (
    <div>
      <div className="cl-chart-head">
        <p className={problem ? "cl-hint is-problem" : "cl-hint"} role="status">{hint}</p>
        <div className="cl-acts">{actions}</div>
      </div>
      <div className="cl-canvas" ref={box}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          onClick={event => { const point = at(event); if (point) onPress(point); }}
          onMouseMove={event => setHover(at(event))}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={`${name} 차트, ${barLabel(visible[0].label)}부터 ${lastLabel}까지. 마지막 종가 ${price(visible[visible.length - 1].close)}.`}
        >
          <defs><clipPath id={clip}><rect x={pad.l} y={pad.t} width={view.plotW} height={view.plotH} /></clipPath></defs>

          <rect x={now} y={pad.t} width={right - now} height={view.plotH} fill="var(--surface-soft)" opacity="0.55" />
          {ticks(view.minP, view.maxP).map(value => (
            <g key={value}>
              <line className="cl-grid" x1={pad.l} x2={right} y1={yOf(value)} y2={yOf(value)} />
              <text className="cl-tick" x={pad.l - 8} y={yOf(value) + 4.5} textAnchor="end">{price(value)}</text>
            </g>
          ))}
          {right - now >= 90 && <text className="cl-tick" x={right - 6} y={pad.t + 16} textAnchor="end">앞으로 {horizon}봉</text>}

          <g clipPath={`url(#${clip})`}>
            <ForecastBand view={view} forecast={forecast} />
            <Guides view={view} bands={bands} average={average} band={band} levels={levels} />
            <Candles view={view} />
            {drawings.map(item => <Drawing key={item.id} view={view} item={item} all={drawings} horizon={horizon} />)}
            {pending && hover && <line x1={xOf(pending.index)} y1={yOf(pending.price)} x2={xOf(hover.index)} y2={yOf(hover.price)} stroke="var(--text)" strokeWidth="1.6" strokeDasharray="4 3" />}
            {pending && <circle cx={xOf(pending.index)} cy={yOf(pending.price)} r="4.5" fill="var(--text)" />}
          </g>

          {hover && (
            <g className="cl-cross">
              <line x1={xOf(hover.index)} x2={xOf(hover.index)} y1={pad.t} y2={bottom} />
              <line x1={pad.l} x2={right} y1={yOf(hover.price)} y2={yOf(hover.price)} />
            </g>
          )}

          <line x1={pad.l} x2={right} y1={bottom} y2={bottom} stroke="var(--border-strong)" />
          {dates.map((bar, index) => (
            <text key={bar.index} className="cl-tick" x={xOf(bar.index)} y={height - 9} textAnchor={index === 0 ? "start" : "middle"}>{barLabel(bar.label)}</text>
          ))}
          <text className="cl-tick" x={now} y={height - 9} textAnchor={now + lastLabel.length * 4.5 > width ? "end" : "middle"}>{lastLabel}</text>
        </svg>
      </div>
      <p className="cl-cursor">
        {hover ? `${barLabel(visible[hover.index - view.startIdx].label)}, 가격 ${price(hover.price)}` : "차트를 짚으면 그 자리의 날짜와 가격이 나와요."}
      </p>
    </div>
  );
}
