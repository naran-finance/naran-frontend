import type { ChartDrawingItem } from "../../api/client";
import { price } from "../../lib/format";
import { projectPrice, type Band, type Forecast, type Levels, type View } from "./chartView";
import { isAuto, nameOf } from "./drawings";
import { between, line, type Spot } from "../../lib/chart";

const FIB_RATIOS = [0, 0.382, 0.5, 0.618, 1];

/** 봉 위에서도 읽히도록 테두리를 두른 글자. 오른쪽에 자리가 없으면 왼쪽으로 붙인다. */
function Label({ view, x, y, text }: { view: View; x: number; y: number; text: string }) {
  const { width, height, pad } = view;
  const fits = x + 8 + text.length * 11 <= width - pad.r;
  return (
    <text className="cl-label" x={fits ? x + 8 : x - 8} y={Math.max(pad.t + 13, Math.min(height - pad.b - 5, y))} textAnchor={fits ? "start" : "end"}>
      {text}
    </text>
  );
}

/** 그림 폭을 가로지르는 가격선 */
function Across({ view, value, ...look }: { view: View; value: number; stroke: string; strokeWidth: number; strokeDasharray: string }) {
  return <line x1={view.pad.l} x2={view.width - view.pad.r} y1={view.yOf(value)} y2={view.yOf(value)} {...look} />;
}

export function Candles({ view }: { view: View }) {
  const body = Math.max(2.5, Math.min(7, (view.plotW / view.totalSlots) * 0.65));
  return (
    <g>
      {view.visible.map(bar => {
        const x = view.xOf(bar.index);
        const color = bar.close >= bar.open ? "var(--up-text)" : "var(--down-text)";
        return (
          <g key={bar.index}>
            <line x1={x} x2={x} y1={view.yOf(bar.high)} y2={view.yOf(bar.low)} stroke={color} />
            <rect
              x={x - body / 2}
              y={view.yOf(Math.max(bar.open, bar.close))}
              width={body}
              height={Math.max(Math.abs(view.yOf(bar.open) - view.yOf(bar.close)), 1.2)}
              fill={color}
            />
          </g>
        );
      })}
    </g>
  );
}

/** 켜 둔 보조선: 20봉 평균, 볼린저 밴드, 일봉 20일 고점과 저점 */
export function Guides({ view, bands, average, band, levels }: { view: View; bands: Band[]; average: boolean; band: boolean; levels: Levels | null }) {
  const shown = bands.filter(point => point.index >= view.startIdx);
  const along = (pick: (point: Band) => number): Spot[] => shown.map(point => [view.xOf(point.index), view.yOf(pick(point))]);
  const upper = along(point => point.upper);
  const lower = along(point => point.lower);
  return (
    <g fill="none">
      {band && <>
        <polygon points={between(upper, lower)} fill="var(--text-faint)" opacity="0.1" />
        <path d={line(upper)} stroke="var(--text-faint)" strokeDasharray="3 3" />
        <path d={line(lower)} stroke="var(--text-faint)" strokeDasharray="3 3" />
      </>}
      {average && <path d={line(along(point => point.mean))} stroke="var(--text-faint)" strokeWidth="1.5" />}
      {levels && <>
        <Across view={view} value={levels.high} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="6 4" />
        <Across view={view} value={levels.low} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="6 4" />
        <Label view={view} x={view.pad.l} y={view.yOf(levels.high) - 6} text={`일봉 20일 고점 ${price(levels.high)}`} />
        <Label view={view} x={view.pad.l} y={view.yOf(levels.low) + 16} text={`일봉 20일 저점 ${price(levels.low)}`} />
      </>}
    </g>
  );
}

/** 앞날의 어림 범위와, 과거 비슷한 모양이 지나간 길의 평균 */
export function ForecastBand({ view, forecast }: { view: View; forecast: Forecast }) {
  if (forecast.length === 0) return null;
  const last = view.visible[view.visible.length - 1];
  const start: Spot = [view.xOf(last.index), view.yOf(last.close)];
  const ahead = (pick: (step: Forecast[number]) => number): Spot[] => [
    start,
    ...forecast.map((step): Spot => [view.xOf(view.endIdx + step.step), view.yOf(pick(step))]),
  ];
  const similar = forecast.every(step => step.similarAvgPrice !== null);
  return (
    <g fill="none">
      <polygon points={between(ahead(step => step.high95), ahead(step => step.low95))} fill="var(--text-faint)" opacity="0.14" />
      <polygon points={between(ahead(step => step.high68), ahead(step => step.low68))} fill="var(--text-faint)" opacity="0.2" />
      <path d={line(ahead(step => step.statMedian))} stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
      {similar && <path d={line(ahead(step => step.similarAvgPrice ?? 0))} stroke="var(--good-text)" strokeWidth="2" strokeDasharray="2 3" />}
    </g>
  );
}

/** 사용자가 그은 선과 가격 하나 */
export function Drawing({ view, item, all, horizon }: { view: View; item: ChartDrawingItem; all: ChartDrawingItem[]; horizon: number }) {
  const { pad, width, xOf, yOf } = view;
  const { price1, price2, index1, index2 } = item;
  const name = nameOf(item, all);

  if (item.type === "TRENDLINE") {
    if (index1 == null || index2 == null || price1 == null || price2 == null) return null;
    const end = view.endIdx + horizon;
    const far = projectPrice(item, end);
    const color = isAuto(item) ? "var(--text-muted)" : "var(--text)";
    const later = index2 > index1 ? { index: index2, price: price2 } : { index: index1, price: price1 };
    return (
      <g stroke={color}>
        <line x1={xOf(index1)} y1={yOf(price1)} x2={xOf(index2)} y2={yOf(price2)} strokeWidth="2.2" />
        {far !== null && <line x1={xOf(later.index)} y1={yOf(later.price)} x2={xOf(end)} y2={yOf(far)} strokeWidth="1.5" strokeDasharray="5 3" />}
        <circle cx={xOf(index1)} cy={yOf(price1)} r="4" fill={color} stroke="none" />
        <circle cx={xOf(index2)} cy={yOf(price2)} r="4" fill={color} stroke="none" />
        <Label view={view} x={xOf(later.index)} y={yOf(later.price) - 9} text={name} />
      </g>
    );
  }

  if (price1 == null) return null;

  if (item.type === "HORIZONTAL") {
    return (
      <g>
        <Across view={view} value={price1} stroke="var(--text)" strokeWidth={1.6} strokeDasharray="6 3" />
        <Label view={view} x={pad.l} y={yOf(price1) - 6} text={`${name}, ${price(price1)}`} />
      </g>
    );
  }

  if (item.type === "FIBONACCI") {
    if (price2 == null) return null;
    const high = Math.max(price1, price2);
    const low = Math.min(price1, price2);
    return (
      <g>
        {FIB_RATIOS.map(ratio => {
          const level = high - (high - low) * ratio;
          const key = ratio === 0.618;
          return (
            <g key={ratio}>
              <Across view={view} value={level} stroke={key ? "var(--text)" : "var(--text-faint)"} strokeWidth={key ? 1.6 : 1} strokeDasharray="3 3" />
              <text className="cl-label is-quiet" x={width - pad.r - 4} y={yOf(level) - 4} textAnchor="end">{`${(ratio * 100).toFixed(1)}%, ${price(level)}`}</text>
            </g>
          );
        })}
      </g>
    );
  }

  const color = item.type === "TAKE_PROFIT" ? "var(--up-text)" : item.type === "STOP_LOSS" ? "var(--down-text)" : "var(--text)";
  const x = index1 == null ? xOf(view.endIdx) : xOf(Math.max(view.startIdx, index1));
  return (
    <g>
      <Across view={view} value={price1} stroke={color} strokeWidth={1} strokeDasharray="2 3" />
      <circle cx={x} cy={yOf(price1)} r="5" fill={color} />
      <Label view={view} x={x} y={yOf(price1) - 9} text={`${name} ${price(price1)}`} />
    </g>
  );
}
