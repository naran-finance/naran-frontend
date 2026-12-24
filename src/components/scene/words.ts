import type { SceneInfo, ScenePoint } from "../../api/scenes";
import type { MarketEvent } from "../../content/marketEvents";
import { MARKET_EVENTS } from "../../content/marketEvents";
import { SERIES_COPY } from "../../content/marketSeries";
import { eventsWithin, formatValue } from "../../lib/marketSeries";

/** 시리즈의 값을 앞말과 단위까지 붙여 적는다. */
export function valueText(seriesId: string, value: number): string {
  const copy = SERIES_COPY.find(item => item.id === seriesId);
  return `${copy?.before ?? ""}${formatValue(value, copy?.digits ?? 2)}${copy?.unit ?? ""}`;
}

/** "연 4.85%". 가산금리를 더해 실제로 내는 금리 */
export const rateText = (rate: number) => `연 ${formatValue(rate, 2)}%`;

export const dollars = (value: number) => `${Math.round(value).toLocaleString("ko-KR")}달러`;

/** 두 값 사이의 움직임. 환율은 비율로, 금리는 차이로 적는다. */
export function moveText(scene: SceneInfo, from: number, to: number): string {
  const loan = scene.kind === "FIX_LOAN";
  const change = Math.round((loan ? to - from : (to / from - 1) * 100) * (loan ? 100 : 10)) / (loan ? 100 : 10);
  if (change === 0) return "거의 그대로예요";
  return `${formatValue(Math.abs(change), loan ? 2 : 1)}${loan ? "%p" : "%"} ${change > 0 ? "올랐어요" : "내렸어요"}`;
}

/** 볼 수 있는 값의 기간 안에 있었던 일. 시장 화면의 차트와 같은 목록을 쓴다. */
export const eventsShown = (points: ScenePoint[], last = points.length - 1): MarketEvent[] => eventsWithin(MARKET_EVENTS, points[0].date, points[last].date);
