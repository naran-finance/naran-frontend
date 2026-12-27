import type { Fate, OrderSide, Party, ProtocolSetup, ProtocolStep } from "../../api/protocol";

export const PARTY: Record<Party, string> = { BROKER: "증권사", VENUE: "거래소" };

/** 메시지가 어떻게 됐는지. 잘 도착한 것은 따로 표시하지 않는다. */
export const FATE: Record<Fate, { label: string; tone?: "warn" | "danger" } | null> = {
  ARRIVED: null,
  EVENT: null,
  LOST: { label: "사라짐", tone: "danger" },
  BROKEN: { label: "깨져서 버림", tone: "danger" },
  SKIPPED: { label: "순번이 달라 쓰지 않음", tone: "warn" },
};

/** 0.71초처럼 시작부터 지난 시간 */
export const clock = (millis: number) => `${(millis / 1000).toFixed(2)}초`;

/** 누구에게서 누구에게로 갔는지. 일어난 일이면 겪은 쪽만 말한다. */
export function route(step: Pick<ProtocolStep, "from" | "fate">): string {
  if (step.from === null) return "회선";
  if (step.fate === "EVENT") return PARTY[step.from];
  return step.from === "BROKER" ? "증권사에서 거래소로" : "거래소에서 증권사로";
}

/** 두 장부가 얼마나 어긋났는지. 같으면 null. */
export function gapLine(step: Pick<ProtocolStep, "broker" | "venue">): string | null {
  const gap = step.venue.filled - step.broker.filled;
  return gap === 0 ? null : `거래소에서는 체결됐는데 증권사가 모르는 수량이 ${gap}주예요.`;
}

/** 주문을 넣기 전에 고칠 점. 없으면 빈 글. */
export function orderProblem(quantity: string, market: ProtocolSetup["market"]): string {
  const count = Number(quantity);
  if (!/^\d+$/.test(quantity) || count < 1 || count > market.maxQuantity) return `수량은 1주부터 ${market.maxQuantity}주까지 넣어 주세요.`;
  return "";
}

/** 고를 수 있는 가격. 비싼 것부터. */
export function priceChoices(market: ProtocolSetup["market"]): number[] {
  const prices: number[] = [];
  for (let price = market.maxPrice; price >= market.minPrice; price -= market.tick) prices.push(price);
  return prices;
}

/** 첫 화면에 넣어 두는 가격. 호가 두 단계에 걸쳐 체결돼야 순번이 비는 것을 볼 수 있다. */
export function startPrice(side: OrderSide, market: ProtocolSetup["market"]): number {
  const levels = side === "BUY" ? market.asks : market.bids;
  return (levels[1] ?? levels[0]).price;
}

/** 처음 펼쳐 둘 단계. 고장이 난 곳이 있으면 거기, 없으면 처음. */
export function firstLook(steps: Pick<ProtocolStep, "fate">[]): number {
  const trouble = steps.findIndex(step => step.fate !== "ARRIVED" && step.fate !== "EVENT");
  return trouble < 0 ? 0 : trouble;
}
