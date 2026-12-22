import type { ChartDrawingItem, ChartLabAnalysisResult, ChartOhlcBar, ChartTimeframe } from "../../api/client";
import type { Point } from "./drawings";

export type Forecast = ChartLabAnalysisResult["forecast"];

/** 20봉 평균과, 그 위아래로 표준편차 두 배만큼 벌린 범위(볼린저 밴드) */
export interface Band {
  index: number;
  mean: number;
  upper: number;
  lower: number;
}

export interface Levels {
  high: number;
  low: number;
}

const VISIBLE = 90;

/** 화면에 안 보이는 앞쪽 봉까지 써서 첫 봉부터 값이 나오게 한다. */
export function bandsOf(bars: ChartOhlcBar[]): Band[] {
  const out: Band[] = [];
  for (let last = 19; last < bars.length; last++) {
    const recent = bars.slice(last - 19, last + 1);
    const mean = recent.reduce((sum, bar) => sum + bar.close, 0) / 20;
    const spread = Math.sqrt(recent.reduce((sum, bar) => sum + (bar.close - mean) ** 2, 0) / 20);
    out.push({ index: bars[last].index, mean, upper: mean + 2 * spread, lower: Math.max(0.1, mean - 2 * spread) });
  }
  return out;
}

export function levelsOf(daily: ChartOhlcBar[]): Levels | null {
  const recent = daily.slice(-20);
  const highs = recent.map(bar => bar.high).filter(Number.isFinite);
  const lows = recent.map(bar => bar.low).filter(Number.isFinite);
  return highs.length > 0 && lows.length > 0 ? { high: Math.max(...highs), low: Math.min(...lows) } : null;
}

/** 마지막 종가가 어디쯤인지 짧은 말로. 보조선을 끄더라도 보여 준다. */
export function readNow(bars: ChartOhlcBar[], bands: Band[], levels: Levels | null, timeframe: ChartTimeframe): string[] {
  const now = bands.at(-1);
  const close = bars.at(-1)?.close;
  if (!now || close === undefined) return [];
  const unit = timeframe === "1D" ? "일" : "봉";
  const place = close >= now.upper ? "위로 벗어남" : close <= now.lower ? "아래로 벗어남" : close >= now.mean ? "위쪽 절반" : "아래쪽 절반";
  const notes = [
    `20${unit} 평균선보다 ${close >= now.mean ? "위" : "아래"}`,
    `볼린저 밴드 ${place}`,
    `최근 20${unit} 흔들림 ${((now.upper - now.mean) / 2 / now.mean * 100).toFixed(2)}%`,
  ];
  if (levels && close >= levels.high * 0.99) notes.push("일봉 20일 고점 근처");
  else if (levels && close <= levels.low * 1.01) notes.push("일봉 20일 저점 근처");
  return notes;
}

export type View = ReturnType<typeof buildView>;

/** 최근 90봉과 오른쪽 앞날 자리의 좌표. 켜 둔 선과 범위가 모두 들어오도록 세로 폭을 잡는다. */
export function buildView({ bars, width, horizon, bands, levels, drawings, forecast }: {
  bars: ChartOhlcBar[];
  width: number;
  horizon: number;
  bands: Band[];
  levels: Levels | null;
  drawings: ChartDrawingItem[];
  forecast: Forecast;
}) {
  const narrow = width < 600;
  const height = narrow ? 340 : 460;
  const pad = narrow ? { l: 58, r: 10, t: 22, b: 30 } : { l: 72, r: 20, t: 24, b: 34 };

  const visible = bars.slice(-VISIBLE);
  const startIdx = visible[0].index;
  const endIdx = visible[visible.length - 1].index;
  const totalSlots = visible.length + horizon;

  const prices = visible.flatMap(bar => [bar.high, bar.low]);
  for (const band of bands) if (band.index >= startIdx) prices.push(band.upper, band.lower);
  if (levels) prices.push(levels.high, levels.low);
  for (const item of drawings) {
    if (item.price1 != null) prices.push(item.price1);
    if (item.price2 != null) prices.push(item.price2);
  }
  for (const step of forecast) {
    prices.push(step.low95, step.high95);
    if (step.userLinePrice != null) prices.push(step.userLinePrice);
  }
  const rawMin = Math.min(...prices);
  const rawMax = Math.max(...prices);
  const margin = Math.max((rawMax - rawMin) * 0.08, rawMax * 0.01, 1);
  const minP = Math.max(0.1, rawMin - margin);
  const maxP = rawMax + margin;
  const spanP = Math.max(maxP - minP, 1);

  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  return {
    narrow, width, height, pad, plotW, plotH, visible, startIdx, endIdx, totalSlots, minP, maxP,
    xOf: (index: number) => pad.l + ((index - startIdx) / Math.max(totalSlots - 1, 1)) * plotW,
    yOf: (value: number) => pad.t + (1 - (value - minP) / spanP) * plotH,
    indexAt: (x: number) => {
      const raw = startIdx + ((x - pad.l) / plotW) * (totalSlots - 1);
      return Math.max(startIdx, Math.min(endIdx, Math.round(raw)));
    },
    priceAt: (y: number) => {
      const raw = minP + (1 - (y - pad.t) / plotH) * spanP;
      return Math.max(1, Math.round(raw * 100) / 100);
    },
  };
}

/** 누른 자리를 봉과 가격으로 바꾼다. 축이나 여백을 누르면 null. */
export function pointAt(view: View, box: DOMRect, clientX: number, clientY: number): Point | null {
  const { width, height, pad } = view;
  const x = ((clientX - box.left) / box.width) * width;
  const y = ((clientY - box.top) / box.height) * height;
  if (x < pad.l || x > width - pad.r || y < pad.t || y > height - pad.b) return null;
  return { index: view.indexAt(x), price: view.priceAt(y) };
}

/** 두 점을 이은 선이 다른 봉에서 가리키는 가격 */
export function projectPrice(item: ChartDrawingItem, index: number): number | null {
  if (item.index1 == null || item.index2 == null || item.price1 == null || item.price2 == null) return null;
  if (item.index1 === item.index2) return null;
  return item.price1 + ((item.price2 - item.price1) * (index - item.index1)) / (item.index2 - item.index1);
}
