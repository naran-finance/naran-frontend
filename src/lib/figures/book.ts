import { bar, rowsOf, seg } from "./build.ts";
import { fixed, man, num, pct, str, won } from "./format.ts";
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

const BOOKS: Record<string, { name: string; asks: Level[]; bids: Level[] }> = {
  busy: { name: "거래가 많은 종목", asks: [{ price: 10020, qty: 4200 }, { price: 10010, qty: 5000 }], bids: [{ price: 10000, qty: 4800 }, { price: 9990, qty: 5200 }] },
  quiet: { name: "거래가 적은 종목", asks: [{ price: 10300, qty: 120 }, { price: 10150, qty: 80 }], bids: [{ price: 9950, qty: 60 }, { price: 9800, qty: 150 }] },
};

/** 스프레드: 가장 싸게 팔겠다는 값과 가장 비싸게 사겠다는 값의 틈. 거래가 적은 종목일수록 넓다. */
export const spread: Model = vals => {
  const key = str(vals, "book", "busy");
  const one = BOOKS[key] ?? BOOKS.busy;
  const ask = one.asks[one.asks.length - 1].price;
  const bid = one.bids[0].price;
  const gap = ask - bid;
  const share = (gap / ask) * 100;
  return {
    scene: { kind: "book", asks: one.asks, bids: one.bids, gap: `호가 사이의 틈 ${won(gap)}` },
    sentence: `${one.name}은 가장 싸게 팔겠다는 값 ${won(ask)}과 가장 비싸게 사겠다는 값 ${won(bid)}의 틈이 ${won(gap)}(${pct(share)})이에요. 사자마자 팔면 그만큼 잃어요.`,
    table: { head: ["종목", "가장 싼 매도 호가", "가장 비싼 매수 호가", "틈"], rows: Object.values(BOOKS).map(item => { const a = item.asks[item.asks.length - 1].price; const b = item.bids[0].price; return [item.name, won(a), won(b), `${won(a - b)} (${pct(((a - b) / a) * 100)})`]; }) },
  };
};

/** 지정가로 살 때: 내가 정한 값이나 더 싼 값의 매도 호가만 체결되고, 남은 수량은 그 값에서 기다린다. */
export function limitBuy(asks: Level[], quantity: number, limit: number): { fills: { price: number; qty: number }[]; filled: number; waiting: number } {
  const { fills, filled } = marketBuy(asks.filter(level => level.price <= limit), quantity);
  return { fills, filled, waiting: quantity - filled };
}

/** 주문의 종류: 시장가는 바로 체결되는 대신 값을 장담하지 못하고, 지정가는 값을 지키는 대신 체결을 장담하지 못한다. */
export const types: Model = vals => {
  const kind = str(vals, "kind", "market");
  const quantity = num(vals, "qty", 400);
  const last = num(vals, "last", 10100);
  const best = ASKS[ASKS.length - 1];
  const limit = num(vals, "limit", best.price);
  const market = marketBuy(ASKS, quantity);
  const waited = limitBuy(ASKS, quantity, limit);
  const fills = kind === "limit" ? waited.fills : market.fills;
  const taken = new Map(fills.map(item => [item.price, item.qty]));
  const told = (list: { price: number; qty: number }[]) => list.map(item => `${won(item.price)}에 ${fixed(item.qty)}주`).join(", ");
  return {
    scene: {
      kind: "book",
      asks: ASKS.map(level => ({ ...level, take: taken.get(level.price) })),
      bids: kind === "limit" && waited.waiting > 0 ? [{ price: limit, qty: 0, mine: waited.waiting }, ...BIDS] : BIDS,
      last,
      gap: kind === "limit" && waited.waiting > 0 ? `남은 ${fixed(waited.waiting)}주는 ${won(limit)}에서 기다려요` : `호가 사이의 틈 ${won(best.price - BIDS[0].price)}`,
    },
    sentence: kind === "limit"
      ? `${won(limit)} 지정가로 ${fixed(quantity)}주를 내면 그 값에 나와 있던 ${fixed(waited.filled)}주만 체결되고, 남은 ${fixed(waited.waiting)}주는 ${won(limit)}에서 기다려요. 값은 지키지만 체결은 장담하지 못해요.`
      : `시장가로 ${fixed(quantity)}주를 사면 ${told(market.fills)}가 바로 체결돼요. 평균 ${won(market.average)}으로 직전 값 ${won(last)}보다 ${won(market.average - last)} 비싸요. 바로 체결되지만 값은 장담하지 못해요.`,
    table: {
      head: ["주문", "체결된 수량", "체결된 값", "남은 수량"],
      rows: [
        ["시장가", `${fixed(market.filled)}주`, `평균 ${won(market.average)}`, "없어요"],
        ["지정가", `${fixed(waited.filled)}주`, waited.filled > 0 ? told(waited.fills) : "-", waited.waiting > 0 ? `${fixed(waited.waiting)}주가 ${won(limit)}에서 기다려요` : "없어요"],
      ],
    },
  };
};

/** 숫자 실험과 같은 식: 값을 밀어내는 비용(%)은 하루 거래대금에서 내 주문이 차지하는 몫의 제곱근에 비례한다. */
export const impactCost = (amount: number, dailyVolume: number) => Math.sqrt(amount / dailyVolume) * 1;

/** 거래대금과 내 주문: 하루 거래대금에 비해 내 주문이 클수록 값을 밀어내며 팔게 된다. */
export const liquidity: Model = vals => {
  const volume = num(vals, "volume", 20000);
  const amount = num(vals, "amount", 5000);
  const half = num(vals, "spread", 0.2) / 2;
  const share = (amount / volume) * 100;
  const cost = half + impactCost(amount, volume);
  return {
    scene: rowsOf(0, volume, [
      bar("하루 거래대금", volume, "quiet", man(volume)),
      bar("내가 팔 금액", amount, "b", `${man(amount)} (${pct(share, 0)})`, { strong: true }),
    ], { big: { label: "팔면서 치르는 비용", value: `약 ${pct(cost, 2)}`, tone: "down" } }),
    sentence: `하루 거래대금이 ${man(volume)}인 종목에서 ${man(amount)}을 한 번에 팔면 하루 거래의 ${pct(share, 0)}예요. 값을 약 ${pct(cost, 2)}(${man((amount * cost) / 100)}) 밀어내며 팔게 돼요.`,
    table: { head: ["팔 금액", "하루 거래에서 차지하는 몫", "치르는 비용"], rows: [1000, 5000, 10000, 20000].map(value => [man(value), pct((value / volume) * 100, 0), pct(half + impactCost(value, volume), 2)]) },
  };
};

/** 시장 충격: 같은 금액을 여러 날에 나눠 팔면 하루에 차지하는 몫이 줄어 값을 덜 밀어낸다. */
export const split: Model = vals => {
  const volume = num(vals, "volume", 200000);
  const amount = num(vals, "amount", 5000);
  const days = num(vals, "days", 1);
  const at = (count: number) => impactCost(amount / count, volume);
  const once = at(1);
  const now = at(days);
  return {
    scene: rowsOf(0, once * 1.1, [
      bar("하루에 다 팔 때", once, "quiet", pct(once, 2)),
      bar(`${days}일에 나눠 팔 때`, now, "b", pct(now, 2), { strong: true }),
    ]),
    sentence: days === 1 ? `${man(amount)}을 하루에 다 팔면 값을 약 ${pct(once, 2)} 밀어내요. 밀대로 날을 나눠 보세요.` : `${days}일에 나눠 팔면 값을 밀어내는 비용이 ${pct(now, 2)}로, 하루에 다 팔 때의 ${pct((now / once) * 100, 0)}예요. 대신 그 ${days}일 동안 값이 움직이는 위험을 져요.`,
    table: { head: ["나눠 파는 날 수", "값을 밀어내는 비용", "하루에 다 팔 때와 견주면"], rows: [1, 2, 4, 10].map(value => [`${value}일`, pct(at(value), 2), pct((at(value) / once) * 100, 0)]) },
  };
};

/** 오갈 때마다 깎임: 사는 값과 파는 값의 틈만큼, 값이 그대로여도 사고팔 때마다 돈이 줄어든다. */
export const roundTrips: Model = vals => {
  const start = num(vals, "start", 1000);
  const ask = num(vals, "ask", 10050);
  const bid = num(vals, "bid", 9950);
  const trips = num(vals, "trips", 1);
  const left = (count: number) => start * (bid / ask) ** count;
  const now = left(trips);
  return {
    scene: rowsOf(0, start, [
      bar("처음", start, "quiet", man(start)),
      { label: `${trips}번 사고판 뒤`, value: man(now), strong: true, segs: [seg(0, now, "a"), seg(now, start, "down", `호가 틈으로 나간 돈 ${man(start - now)}`, true)] },
    ]),
    sentence: `${won(ask)}에 사서 바로 ${won(bid)}에 팔면 ${pct((1 - bid / ask) * 100)}를 잃어요. 값이 그대로여도 ${trips}번 오가면 ${man(start)}이 ${man(now)}이 돼요.`,
    table: { head: ["사고판 횟수", "남은 돈", "나간 돈"], rows: [1, 5, 10, 20].map(value => [`${value}번`, man(left(value)), man(start - left(value))]) },
  };
};
