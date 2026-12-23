import type { ChartDrawingItem, ChartDrawingType, ChartLabAnalysisResult, ChartOhlcBar, ChartTimeframe } from "../../api/client";
import { price } from "../../lib/format";

export interface Point {
  index: number;
  price: number;
}

export const TIMEFRAMES: { value: ChartTimeframe; label: string }[] = [
  { value: "1D", label: "일봉" },
  { value: "1H", label: "60분" },
  { value: "15M", label: "15분" },
  { value: "5M", label: "5분" },
];

export const frameLabel = (timeframe: string) => TIMEFRAMES.find(item => item.value === timeframe)?.label ?? timeframe;

export const TOOLS: Record<ChartDrawingType, { name: string; points: 1 | 2; hint: string }> = {
  TRENDLINE: { name: "추세선", points: 2, hint: "시작점과 끝점을 차례로 눌러 주세요." },
  HORIZONTAL: { name: "수평선", points: 1, hint: "선을 둘 가격을 눌러 주세요." },
  FIBONACCI: { name: "피보나치", points: 2, hint: "고점과 저점을 차례로 눌러 주세요." },
  ENTRY_LONG: { name: "진입가", points: 1, hint: "사려는 가격을 눌러 주세요." },
  TAKE_PROFIT: { name: "목표가", points: 1, hint: "이익을 보고 팔 가격을 눌러 주세요." },
  STOP_LOSS: { name: "손절가", points: 1, hint: "손실을 멈출 가격을 눌러 주세요." },
};

const LINES: ChartDrawingType[] = ["TRENDLINE", "HORIZONTAL", "FIBONACCI"];
export const isLine = (item: ChartDrawingItem) => LINES.includes(item.type);
export const isAuto = (item: ChartDrawingItem) => item.id.startsWith("auto-");

/** 차트, 목록, 결과표가 같은 선을 같은 이름으로 부르게 한다. */
export function nameOf(item: ChartDrawingItem, all: ChartDrawingItem[]): string {
  if (item.id === "auto-res") return "자동 저항선";
  if (item.id === "auto-sup") return "자동 지지선";
  const { name } = TOOLS[item.type];
  if (!isLine(item)) return name;
  return `${name} ${all.filter(other => other.type === item.type && !isAuto(other)).indexOf(item) + 1}`;
}

export function draw(tool: ChartDrawingType, points: Point[], drawings: ChartDrawingItem[]): ChartDrawingItem {
  const [start, end] = points;
  const item: ChartDrawingItem = {
    id: `d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: tool,
    index1: start.index,
    price1: start.price,
    ...(end && { index2: end.index, price2: end.price }),
  };
  return { ...item, label: nameOf(item, [...drawings, item]) };
}

/** 저장해 둔 글자를 선으로 되돌린다. 읽을 수 없으면 null. */
export function parseDrawings(json: string): ChartDrawingItem[] | null {
  try {
    return (JSON.parse(json) as ChartDrawingItem[]).filter(item => item.type in TOOLS);
  } catch {
    return null;
  }
}

/** 서버가 준 봉 이름("2026-12-18", 분봉은 "12-18 09:00")을 읽기 쉽게 바꾼다. */
export function barLabel(label: string): string {
  const [, month, day, time] = /^(?:\d{4}-)?(\d{2})-(\d{2})(?: (.+))?$/.exec(label) ?? [];
  return month ? `${Number(month)}월 ${Number(day)}일${time ? ` ${time}` : ""}` : label;
}

/** 일봉은 한 해가 넘는 기간이라 연도까지 적는다. */
export function rangeLabel(from: string, to: string): string {
  const dated = (label: string) => (/^\d{4}-/.test(label) ? label.replaceAll("-", ".") : barLabel(label));
  return `${dated(from)} ~ ${dated(to)}`;
}

/** 목록에 적는 자리: 어느 날 얼마에서 어느 날 얼마까지 */
export function placeOf(item: ChartDrawingItem, bars: ChartOhlcBar[]): string {
  if (item.type === "FIBONACCI") {
    const ends = [item.price1 ?? 0, item.price2 ?? 0];
    return `고점 ${price(Math.max(...ends))}, 저점 ${price(Math.min(...ends))}`;
  }
  if (item.type !== "TRENDLINE") return price(item.price1);
  const at = (index: number | null | undefined, value: number | null | undefined) => {
    const bar = bars.find(one => one.index === index);
    return `${bar ? `${barLabel(bar.label)} ` : ""}${price(value)}`;
  };
  return `${at(item.index1, item.price1)}에서 ${at(item.index2, item.price2)}까지`;
}

/** 서버가 과거 확인에 쓰는 선. 추세선, 수평선, 피보나치 순서로 먼저 그은 하나만 쓴다. */
export function testedLine(drawings: ChartDrawingItem[]): ChartDrawingItem | null {
  for (const type of LINES) {
    const found = drawings.find(item => item.type === type);
    if (found) return found;
  }
  return null;
}

const lastPrice = (drawings: ChartDrawingItem[], type: ChartDrawingType) => drawings.findLast(item => item.type === type)?.price1 ?? null;

/** 산 값에서 몇 % 떨어지면 파는지. 서버와 같은 기본값(8%, 5%)과 한도를 쓴다. */
export function exitRule(drawings: ChartDrawingItem[], current: number): { up: number; down: number } {
  const entry = lastPrice(drawings, "ENTRY_LONG") ?? current;
  const away = (target: number | null, usual: number, least: number, most: number) =>
    Number((target === null ? usual : Math.max(least, Math.min(most, (Math.abs(target - entry) / entry) * 100))).toFixed(1));
  return {
    up: away(lastPrice(drawings, "TAKE_PROFIT"), 8, 2, 50),
    down: away(lastPrice(drawings, "STOP_LOSS"), 5, 1.5, 30),
  };
}

/** 비용을 빼고도 이익으로 끝난 횟수. 서버는 비율만 준다. */
export const winsOf = ({ winRatePct, tradeCount }: ChartLabAnalysisResult["backtest"]) => Math.round((winRatePct * tradeCount) / 100);

/** 분봉은 모두 일봉으로 만든 값이고, 예시 상품은 일봉도 만든 값이다. */
export const isExample = (barSource: string) => barSource.startsWith("SAMPLE") || barSource.startsWith("SYNTHETIC");
