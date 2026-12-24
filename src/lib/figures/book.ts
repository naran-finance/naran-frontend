import { fixed, num, won } from "./format.ts";
import type { Level, Model } from "./types.ts";

/** 주문과 차트 과정의 본문과 같은 호가창 */
export const ASKS: Level[] = [{ price: 10130, qty: 500 }, { price: 10120, qty: 300 }, { price: 10110, qty: 200 }];
export const BIDS: Level[] = [{ price: 10100, qty: 400 }, { price: 10090, qty: 600 }, { price: 10080, qty: 250 }];

/** 시장가로 살 때 싼 매도 호가부터 차례로 체결된다. 체결된 수량과 평균 값을 돌려준다. */
export function marketBuy(asks: Level[], quantity: number): { fills: { price: number; qty: number }[]; filled: number; average: number } {
  let left = quantity;
  const fills: { price: number; qty: number }[] = [];
  for (const level of [...asks].sort((a, b) => a.price - b.price)) {
    if (left <= 0) break;
    const take = Math.min(left, level.qty);
    fills.push({ price: level.price, qty: take });
    left -= take;
  }
  const filled = quantity - left;
  return { fills, filled, average: filled > 0 ? fills.reduce((sum, fill) => sum + fill.price * fill.qty, 0) / filled : 0 };
}

/** 호가창: 시장가 주문 수량을 밀면 싼 호가부터 먹어 들어가고 평균 값이 올라간다. */
export const fill: Model = vals => {
  const quantity = num(vals, "qty", 400);
  const last = num(vals, "last", 10100);
  const { fills, filled, average } = marketBuy(ASKS, quantity);
  const taken = new Map(fills.map(item => [item.price, item.qty]));
  const sentence = quantity === 0
    ? "수량을 정하면 싼 호가부터 차례로 체결돼요. 밀대를 움직여 보세요."
    : `시장가로 ${fixed(quantity)}주를 사면 ${fills.map(item => `${won(item.price)}에 ${fixed(item.qty)}주`).join(", ")}가 체결돼 평균 ${won(average)}이에요. 직전 값 ${won(last)}보다 ${won(average - last)} 비싸요.${filled < quantity ? ` 팔려는 수량이 모자라 ${fixed(quantity - filled)}주는 체결되지 않아요.` : ""}`;
  return {
    scene: {
      kind: "book",
      asks: ASKS.map(level => ({ ...level, take: taken.get(level.price) })),
      bids: BIDS,
      last,
      gap: `호가 사이의 틈 ${won(ASKS[ASKS.length - 1].price - BIDS[0].price)}`,
    },
    sentence,
    table: {
      head: ["값", "팔려는 수량", "사려는 수량", "내 주문이 체결된 수량"],
      rows: [
        ...ASKS.map(level => [won(level.price), `${fixed(level.qty)}주`, "-", taken.has(level.price) ? `${fixed(taken.get(level.price) ?? 0)}주` : "-"]),
        ...BIDS.map(level => [won(level.price), "-", `${fixed(level.qty)}주`, "-"]),
      ],
    },
  };
};
