import { bar, rowsOf } from "./build.ts";
import { axisOf, fixed, man, num, pct, range, signed, signedPct, str, trim, won } from "./format.ts";
import type { Model, Pt, View } from "./types.ts";

/** 만기 때 옵션 한 주의 손익. kind는 call 또는 put, side는 buy 또는 sell */
export function optionProfit(kind: string, side: string, strike: number, premium: number, price: number): number {
  const worth = kind === "put" ? Math.max(0, strike - price) : Math.max(0, price - strike);
  return side === "sell" ? premium - worth : worth - premium;
}
export const breakEven = (kind: string, strike: number, premium: number) => (kind === "put" ? strike - premium : strike + premium);

const manAxis = (value: number) => (value === 0 ? "0" : `${value > 0 ? "+" : "-"}${fixed(Math.abs(value) / 10000, Math.abs(value) % 10000 === 0 ? 0 : 1)}만`);

/** 손익 선 하나를 이익(0 위)과 손실(0 아래) 띠와 함께 그린다. 손실 쪽도 같은 눈금으로 보인다. */
function profitScene(points: Pt[], xTicks: number[], yLimit: number, extra: Pick<View["scene"] & { kind: "plot" }, "refs" | "dots" | "lines">, xTitle: string, yTitle: string): View["scene"] {
  return {
    kind: "plot",
    x: axisOf(points[0][0], points[points.length - 1][0], xTicks, value => fixed(value), xTitle),
    y: axisOf(-yLimit, yLimit, [-yLimit, -yLimit / 2, 0, yLimit / 2, yLimit], manAxis, yTitle),
    bands: [
      { name: "이익", tone: "up", top: points.map(([x, y]): Pt => [x, Math.max(0, y)]), bottom: points.map(([x]): Pt => [x, 0]) },
      { name: "손실", tone: "down", top: points.map(([x]): Pt => [x, 0]), bottom: points.map(([x, y]): Pt => [x, Math.min(0, y)]) },
    ],
    lines: [{ name: "만기 때 손익", tone: "ink", pts: points }],
    ...extra,
  };
}

/** 옵션 손익: 콜과 풋, 사기와 팔기를 고르고 행사가를 밀면 꺾이는 곳과 손익분기가 옮겨 간다. */
export const option: Model = vals => {
  const [kind, side] = str(vals, "type", "call-buy").split("-");
  const strike = num(vals, "strike", 105000);
  const premium = num(vals, "premium", 2500);
  const low = num(vals, "low", 90000);
  const high = num(vals, "high", 120000);
  const even = breakEven(kind, strike, premium);
  const xs = [...new Set([...range(low, high, 1000), strike, even])].filter(x => x >= low && x <= high).sort((a, b) => a - b);
  const points = xs.map((x): Pt => [x, optionProfit(kind, side, strike, premium, x)]);
  const name = kind === "put" ? "풋" : "콜";
  const sentence = side === "buy"
    ? `${name}을 사면 잃는 돈은 낸 값 ${won(premium)}까지예요. 만기 때 주가가 ${kind === "put" ? `${won(even)} 아래로 내려가야` : `${won(even)}을 넘어야`} 이익이에요.`
    : `${name}을 팔면 버는 돈은 받은 값 ${won(premium)}까지예요. 주가가 ${won(even)}${kind === "put" ? "보다 내려갈수록" : "을 넘어 오를수록"} 손실이 커져요.`;
  return {
    scene: profitScene(points, range(low, high, 10000), 20000, {
      refs: [{ x: strike, label: `행사가 ${fixed(strike)}` }],
      dots: [{ at: [even, 0], tone: "ink", label: `손익분기 ${fixed(even)}`, side: "down" }],
    }, "만기 때 주가(원)", "한 주의 손익(원)"),
    sentence,
    table: {
      head: ["만기 때 주가", "한 주의 손익"],
      rows: range(low, high, 5000).map(x => [won(x), signed(optionProfit(kind, side, strike, premium, x), won)]),
    },
  };
};

/**
 * 같은 돈, 다른 손익: 같은 돈을 현물, 선물(증거금), 콜옵션에 넣었을 때 기초자산의 움직임에 따라 손익이 어떻게 달라지는지 본다.
 * 선물은 넣은 돈의 (100 / 증거금률)배를 움직이고, 옵션은 낸 값(프리미엄)까지만 잃는다.
 */
export function sameMoney(money: number, move: number, marginRate: number, premiumRate: number): { spot: number; futures: number; option: number } {
  const spot = (money * move) / 100;
  const futures = ((money * 100) / marginRate) * (move / 100);
  const option = (money / premiumRate) * (Math.max(0, move) - premiumRate);
  return { spot, futures, option };
}

export const versus: Model = vals => {
  const money = num(vals, "money", 100);
  const move = num(vals, "move", -5);
  const marginRate = num(vals, "margin", 10);
  const premiumRate = num(vals, "premium", 3);
  const now = sameMoney(money, move, marginRate, premiumRate);
  const tone = (value: number) => (value > 0 ? "up" : value < 0 ? "down" : "quiet");
  const text = (value: number) => signed(Math.round(value), man);
  const over = now.futures < -money;
  return {
    scene: rowsOf(-money * 1.5, money * 4, [
      bar("현물(그대로 사기)", now.spot, tone(now.spot), text(now.spot)),
      bar(`선물(증거금 ${pct(marginRate, 0)})`, now.futures, tone(now.futures), text(now.futures)),
      bar(`콜옵션 사기(값 ${pct(premiumRate, 0)})`, now.option, tone(now.option), text(now.option)),
    ], { ticks: [-money, 0, money * 2, money * 4].map(at => ({ at, label: at === 0 ? "0" : signed(at, man) })) }),
    sentence: move === 0
      ? `기초자산이 그대로면 현물과 선물은 0이고, 콜옵션은 낸 값 ${man(money)}을 모두 잃어요.`
      : `똑같이 ${man(money)}을 넣고 기초자산이 ${pct(Math.abs(move), 0)} ${move < 0 ? "내리면" : "오르면"} 현물은 ${text(now.spot)}, 선물은 ${text(now.futures)}, 콜옵션은 ${text(now.option)}이에요.${over ? ` 선물은 넣은 돈보다 ${man(-now.futures - money)}을 더 잃어요.` : ""}`,
    table: {
      head: ["기초자산의 움직임", "현물", "선물", "콜옵션 사기"],
      rows: [-15, -10, -5, 0, 5, 10, 15].map(value => { const one = sameMoney(money, value, marginRate, premiumRate); return [signedPct(value, 0), text(one.spot), text(one.futures), text(one.option)]; }),
    },
  };
};

/** 계약의 모양: 사기로 약속한 것(선도), 살 권리(콜), 팔 권리(풋)는 기초자산 값에 따라 손익이 다르게 꺾인다. */
export const kinds: Model = vals => {
  const kind = str(vals, "kind", "forward");
  const strike = num(vals, "strike", 100000);
  const premium = num(vals, "premium", 3000);
  const low = strike - 20000;
  const high = strike + 20000;
  const profit = (price: number) => (kind === "forward" ? price - strike : optionProfit(kind, "buy", strike, premium, price));
  const xs = [...new Set([...range(low, high, 1000), strike])].sort((a, b) => a - b);
  const points = xs.map((x): Pt => [x, profit(x)]);
  const sentence = kind === "forward"
    ? `${won(strike)}에 사기로 약속했다면 만기 때 값이 오른 만큼 벌고 내린 만큼 잃어요. 손익이 꺾이지 않는 곧은 선이에요.`
    : kind === "put"
      ? `${won(strike)}에 팔 권리를 ${won(premium)}에 샀다면 값이 내릴수록 벌고, 오르면 낸 값 ${won(premium)}만 잃어요.`
      : `${won(strike)}에 살 권리를 ${won(premium)}에 샀다면 값이 오를수록 벌고, 내리면 낸 값 ${won(premium)}만 잃어요.`;
  return {
    scene: profitScene(points, range(low, high, 10000), 20000, { refs: [{ x: strike, label: `약속한 값 ${fixed(strike)}` }] }, "만기 때 기초자산의 값(원)", "한 단위의 손익(원)"),
    sentence,
    table: { head: ["만기 때 값", "사기로 약속(선도)", "살 권리(콜)", "팔 권리(풋)"], rows: range(low, high, 10000).map(x => [won(x), signed(x - strike, won), signed(optionProfit("call", "buy", strike, premium, x), won), signed(optionProfit("put", "buy", strike, premium, x), won)]) },
  };
};

/** 선도거래: 값을 미리 정해 두면 만기 시세에 따라 산 쪽이 번 만큼 판 쪽이 잃는다. 본문의 밀 100톤, 톤당 30만 원 */
export const forward: Model = vals => {
  const agreed = num(vals, "agreed", 30);
  const tons = num(vals, "tons", 100);
  const price = num(vals, "price", 25);
  const buyer = (price - agreed) * tons;
  const tone = (value: number) => (value > 0 ? "up" : value < 0 ? "down" : "quiet");
  const limit = 5 * tons;
  return {
    scene: rowsOf(-limit, limit, [
      bar("산 쪽(제분소)", buyer, tone(buyer), signed(buyer, man)),
      bar("판 쪽(농부)", -buyer, tone(-buyer), signed(-buyer, man)),
    ], { ticks: [-limit, 0, limit].map(at => ({ at, label: at === 0 ? "0" : signed(at, man) })) }),
    sentence: price === agreed
      ? `만기 시세가 약속한 ${man(agreed)}과 같으면 어느 쪽도 벌거나 잃지 않아요.`
      : price < agreed
        ? `만기 시세가 ${man(price)}이어도 제분소는 약속대로 ${man(agreed)}에 사야 해요. 시세보다 톤당 ${man(agreed - price)}, 모두 ${man(-buyer)}을 더 내고, 농부는 그만큼 더 받아요.`
        : `만기 시세가 ${man(price)}이어도 농부는 약속대로 ${man(agreed)}에 팔아야 해요. 시세보다 톤당 ${man(price - agreed)}, 모두 ${man(buyer)}을 덜 받고, 제분소는 그만큼 싸게 사요.`,
    table: { head: ["만기 때 시세(톤당)", "산 쪽(제분소)", "판 쪽(농부)"], rows: [25, 28, 30, 32, 35].map(value => [man(value), signed((value - agreed) * tons, man), signed((agreed - value) * tons, man)]) },
  };
};

/** 조건이 붙은 수익(ELS 같은 구조): 만기 때 기초자산이 문턱 위면 약속한 수익을 받고, 아래면 떨어진 만큼 그대로 잃는다. 조건은 예시다. */
export const elsReturn = (level: number, barrier: number, coupon: number) => (level >= barrier ? coupon : level - 100);
export const els: Model = vals => {
  const level = num(vals, "level", 55);
  const barrier = num(vals, "barrier", 60);
  const coupon = num(vals, "coupon", 18);
  const result = elsReturn(level, barrier, coupon);
  return {
    scene: {
      kind: "plot",
      x: axisOf(30, 130, [40, 60, 80, 100, 120], value => trim(value, 0), "만기 때 기초자산(처음을 100으로)"),
      y: axisOf(-80, 40, [-80, -60, -40, -20, 0, 20, 40], value => signedPct(value, 0), "수익률"),
      lines: [
        { name: "기초자산을 그대로 들었을 때", tone: "quiet", dash: true, thin: true, pts: [[30, -70], [130, 30]] },
        { name: "조건이 붙은 상품", tone: "c", pts: [[30, -70], [barrier, barrier - 100]] },
        { name: "", tone: "c", pts: [[barrier, coupon], [130, coupon]] },
      ],
      refs: [{ x: barrier, label: `문턱 ${trim(barrier, 0)}` }],
      dots: [{ at: [level, result], tone: "c", label: signedPct(result, 0), side: result < 0 ? "right" : "up" }],
    },
    sentence: level >= barrier
      ? `만기 때 기초자산이 처음의 ${pct(level, 0)}면 문턱 ${pct(barrier, 0)} 위라서 약속한 ${pct(coupon, 0)}를 받아요. 아무리 올라도 ${pct(coupon, 0)}까지예요.`
      : `만기 때 기초자산이 처음의 ${pct(level, 0)}면 문턱 ${pct(barrier, 0)} 아래라서 떨어진 만큼인 ${pct(100 - level, 0)}를 그대로 잃어요.`,
    table: { head: ["만기 때 기초자산", "조건이 붙은 상품", "기초자산을 그대로 들었을 때"], rows: [40, 55, 60, 80, 100, 130].map(value => [pct(value, 0), signedPct(elsReturn(value, barrier, coupon), 0), signedPct(value - 100, 0)]) },
  };
};

/** 공매도: 빌려서 판 뒤 다시 사서 갚는다. 값이 내리면 벌지만 이익은 판 값까지이고, 오르면 손실에 끝이 없다. */
export const shortProfit = (sold: number, bought: number, shares: number) => (sold - bought) * shares;
export const short: Model = vals => {
  const sold = num(vals, "sold", 10000);
  const shares = num(vals, "shares", 100);
  const price = num(vals, "price", 15000);
  const high = sold * 3;
  const points = range(0, high, 1000).map((x): Pt => [x, shortProfit(sold, x, shares)]);
  const profit = shortProfit(sold, price, shares);
  const limit = sold * shares * 2;
  return {
    scene: profitScene(points, range(0, high, 10000), limit, {
      refs: [{ x: sold, label: `판 값 ${fixed(sold)}` }],
      dots: [{ at: [price, profit], tone: "ink", label: signed(profit / 10000, man), side: profit >= 0 ? "up" : price > sold * 2.4 ? "left" : "down" }],
      lines: [{ name: "손익", tone: "ink", pts: points }],
    }, "다시 살 때의 주가(원)", "손익(원)"),
    sentence: profit === 0
      ? `판 값과 같은 ${won(price)}에 다시 사면 남는 것도 잃는 것도 없어요.`
      : profit > 0
        ? `${won(sold)}에 빌려서 판 ${fixed(shares)}주를 ${won(price)}에 다시 사면 ${man(profit / 10000)}을 벌어요. 주가가 0원이 돼도 이익은 ${man((sold * shares) / 10000)}까지예요.`
        : `${won(sold)}에 빌려서 판 ${fixed(shares)}주를 ${won(price)}에 다시 사면 ${man(-profit / 10000)}을 잃어요. 주가는 끝없이 오를 수 있어서 손실에는 끝이 없어요.`,
    table: { head: ["다시 살 때의 주가", "손익"], rows: [0, 7000, 10000, 15000, 30000].map(value => [won(value), signed(shortProfit(sold, value, shares) / 10000, man)]) },
  };
};
