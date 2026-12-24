import { axis, axisOf, man, num, pct, range, signedPct } from "./format.ts";
import type { Model, Pt } from "./types.ts";

/** 한 해에 한 번 이자를 주는 채권의 값. 받을 돈을 시장금리로 하나씩 당겨 온 값의 합이다. */
export function bondPrice(face: number, coupon: number, years: number, market: number): number {
  const rate = market / 100;
  let price = 0;
  for (let year = 1; year <= years; year += 1) price += (face * coupon) / 100 / (1 + rate) ** year;
  return price + face / (1 + rate) ** years;
}

/** 채권 가격과 금리 곡선: 시장금리를 밀면 점이 곡선을 따라 움직인다. 금리가 오르면 값이 내린다. */
export const price: Model = vals => {
  const face = num(vals, "face", 1000);
  const coupon = num(vals, "coupon", 3);
  const years = num(vals, "years", 10);
  const market = num(vals, "market", 4);
  const now = bondPrice(face, coupon, years, market);
  const gap = now - face;
  const xs = range(1, 7, 0.25);
  const how = Math.abs(gap) < 0.5 ? "시장금리가 표면금리와 같아서 값이 액면과 같아요" : `액면보다 ${man(Math.abs(gap))}(${pct((Math.abs(gap) / face) * 100)}) ${gap < 0 ? "싸요" : "비싸요"}`;
  return {
    scene: {
      kind: "plot",
      x: axisOf(1, 7, range(1, 7, 1), value => pct(value, 0), "시장금리"),
      y: axis(bondPrice(face, coupon, years, 7), bondPrice(face, coupon, years, 1), value => man(value).replace(" 원", ""), 4, "채권 값(만 원)"),
      lines: [{ name: "채권 값", tone: "c", pts: xs.map((x): Pt => [x, bondPrice(face, coupon, years, x)]) }],
      refs: [{ y: face, label: `액면 ${man(face)}` }, { x: coupon, label: `표면금리 ${pct(coupon, 0)}` }],
      dots: [{ at: [market, now], tone: "c", label: man(now), side: "up" }],
    },
    sentence: `시장금리가 ${pct(market, 2)}면 이 채권 값은 ${man(now)}이에요. ${how}.`,
    table: {
      head: ["시장금리", "채권 값", "액면과의 차이"],
      rows: range(1, 7, 1).map(value => { const at = bondPrice(face, coupon, years, value); return [pct(value, 0), man(at), signedPct(((at - face) / face) * 100)]; }),
    },
  };
};
