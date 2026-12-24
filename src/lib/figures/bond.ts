import { axis, axisOf, man, num, pct, range, signedPct, str, trim } from "./format.ts";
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

/** 받을 돈의 줄: 해마다 이자를 받고 마지막 해에 원금을 돌려받는다. */
export const cashflows: Model = vals => {
  const face = num(vals, "face", 1000);
  const coupon = num(vals, "coupon", 3);
  const years = Number(str(vals, "years", "10")) || 10;
  const interest = (face * coupon) / 100;
  return {
    scene: {
      kind: "plot",
      x: axisOf(0.4, 10.6, range(1, 10, 1), value => `${value}년`),
      y: axisOf(0, 1100, [0, 250, 500, 750, 1000], value => (value === 0 ? "0" : man(value).replace(" 원", "")), "받는 돈(만 원)"),
      bars: range(1, years, 1).flatMap(year => [
        ...(year === years ? [{ at: year, from: 0, to: face, tone: "c" as const, width: 0.5 }] : []),
        { at: year, from: year === years ? face : 0, to: (year === years ? face : 0) + interest, tone: "a" as const, width: 0.5 },
      ]),
      dots: [{ at: [years, face + interest], tone: "c", label: `원금 ${man(face)}`, side: years > 6 ? "left" : "right" }, { at: [1, interest], tone: "a", label: `이자 ${man(interest)}`, side: "up" }],
    },
    sentence: `만기가 ${years}년이면 해마다 이자 ${man(interest)}을 ${years}번 받고, 마지막 해에 원금 ${man(face)}을 돌려받아요. 모두 ${man(face + interest * years)}이에요.`,
    table: { head: ["해", "이자", "원금"], rows: range(1, years, 1).map(year => [`${year}년째`, man(interest), year === years ? man(face) : "-"]) },
  };
};

/** 금리가 change%p 바뀔 때 채권 값이 바뀌는 폭(%). 표면금리와 같은 시장금리에서 시작한다. */
export const priceChange = (coupon: number, years: number, change: number) => (bondPrice(100, coupon, years, coupon + change) / 100 - 1) * 100;
/** 수정 듀레이션: 금리 1%p에 값이 몇 % 움직이는지를 아주 작은 변화로 잰 값 */
export const modifiedDuration = (coupon: number, years: number) => -priceChange(coupon, years, 0.01) / 0.01;

/** 듀레이션은 기울기: 만기가 긴 채권일수록 선이 가파르고, 같은 금리 변화에 값이 더 크게 움직인다. */
export const slope: Model = vals => {
  const coupon = num(vals, "coupon", 3);
  const years = Number(str(vals, "years", "10")) || 10;
  const change = num(vals, "change", 1);
  const xs = range(-2, 2, 0.25);
  const moved = priceChange(coupon, years, change);
  return {
    scene: {
      kind: "plot",
      x: axisOf(-2, 2, [-2, -1, 0, 1, 2], value => (value === 0 ? "그대로" : `${value > 0 ? "+" : ""}${value}%p`), "시장금리의 변화"),
      y: axisOf(-30, 40, [-20, 0, 20, 40], value => signedPct(value, 0), "채권 값의 변화"),
      lines: [3, 10, 20].map(maturity => ({ name: `만기 ${maturity}년`, tone: maturity === years ? "c" as const : "quiet" as const, thin: maturity !== years, dash: maturity !== years, pts: xs.map((x): Pt => [x, priceChange(coupon, maturity, x)]) })),
      dots: [{ at: [change, moved], tone: "c", label: signedPct(moved), side: change > 1 ? "left" : "right" }],
    },
    sentence: change === 0 ? `금리가 그대로면 값도 그대로예요. 밀대를 움직여 보세요.` : `만기 ${years}년 채권(듀레이션 약 ${trim(modifiedDuration(coupon, years))})은 금리가 ${trim(Math.abs(change), 2)}%p ${change > 0 ? "오르면" : "내리면"} 값이 ${pct(Math.abs(moved))} ${moved < 0 ? "내려요" : "올라요"}. 만기가 길수록 선이 가파르고, 그 기울기가 듀레이션이에요.`,
    table: { head: ["만기", "듀레이션", "금리 +1%p", "금리 -1%p"], rows: [3, 10, 20].map(maturity => [`${maturity}년`, trim(modifiedDuration(coupon, maturity)), signedPct(priceChange(coupon, maturity, 1)), signedPct(priceChange(coupon, maturity, -1))]) },
  };
};

/** 100곳에 고르게 빌려줬을 때의 평균 수익률(%). 못 갚은 곳에서는 recover%만 돌려받는다고 둔다. */
export const lendingReturn = (rate: number, defaults: number, recover: number) => ((100 - defaults) * rate - defaults * (100 - recover)) / 100;

/** 낱알 칸: 회사채를 낸 100곳 가운데 못 갚는 곳이 늘면 높은 금리가 손실로 깎여 나간다. */
export const credit: Model = vals => {
  const defaults = num(vals, "defaults", 5);
  const safe = num(vals, "safe", 3);
  const rate = num(vals, "rate", 9);
  const recover = num(vals, "recover", 40);
  const got = lendingReturn(rate, defaults, recover);
  const even = Math.ceil(((rate - safe) * 100) / (rate + 100 - recover));
  return {
    scene: {
      kind: "dots",
      cols: 20,
      unit: `알 하나는 금리 ${pct(rate, 0)}로 돈을 빌린 회사 한 곳이에요. 못 갚은 곳에서는 ${recover}%만 돌려받는다고 두었어요.`,
      groups: [{ name: "약속대로 갚은 곳", count: 100 - defaults, tone: "a", value: `${100 - defaults}곳` }, { name: "못 갚은 곳", count: defaults, tone: "down", value: `${defaults}곳` }],
    },
    sentence: defaults === 0 ? `한 곳도 빠짐없이 갚으면 ${pct(rate, 0)}를 다 받아요. 국채 ${pct(safe, 0)}보다 높은 ${pct(rate - safe, 0)}p가 못 갚을 위험의 값이에요.` : `100곳 가운데 ${defaults}곳이 못 갚으면 평균 수익률은 ${pct(got)}예요. ${got < safe ? `국채 ${pct(safe, 0)}보다 못해요.` : `${even}곳을 넘으면 국채 ${pct(safe, 0)}보다 못해져요.`}`,
    table: { head: ["못 갚은 곳", "평균 수익률", `국채 ${pct(safe, 0)}와 견주면`], rows: [0, 2, 5, 8, 10, 15].map(value => { const one = lendingReturn(rate, value, recover); return [`${value}곳`, pct(one), `${one >= safe ? "+" : ""}${trim(one - safe)}%p`]; }) },
  };
};
