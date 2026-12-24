import { axisOf, fixed, num, range, signed, str, won } from "./format.ts";
import type { Model, Pt, View } from "./types.ts";

/** 만기 때 옵션 한 주의 손익. kind는 call 또는 put, side는 buy 또는 sell */
export function optionProfit(kind: string, side: string, strike: number, premium: number, price: number): number {
  const worth = kind === "put" ? Math.max(0, strike - price) : Math.max(0, price - strike);
  return side === "sell" ? premium - worth : worth - premium;
}
export const breakEven = (kind: string, strike: number, premium: number) => (kind === "put" ? strike - premium : strike + premium);

const manAxis = (value: number) => (value === 0 ? "0" : `${value > 0 ? "+" : "-"}${fixed(Math.abs(value) / 10000, Math.abs(value) % 10000 === 0 ? 0 : 1)}만`);

/** 손익 선 하나를 이익(0 위)과 손실(0 아래) 띠와 함께 그린다. 손실 쪽도 같은 눈금으로 보인다. */
function profitScene(points: Pt[], xTicks: number[], yLimit: number, extra: Pick<View["scene"] & { kind: "plot" }, "refs" | "dots">, xTitle: string, yTitle: string): View["scene"] {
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
  const beyond = kind === "put" ? "아래로 내려가야" : "넘어야";
  const sentence = side === "buy"
    ? `${name}을 사면 잃는 돈은 낸 값 ${won(premium)}까지예요. 만기 때 주가가 ${won(even)}을 ${beyond} 이익이에요.`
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
