import { bar, rowsOf, seg } from "./build.ts";
import { axis, axisOf, man, num, pct, range, signed, trim } from "./format.ts";
import type { Model, Pt } from "./types.ts";

/** 해마다 rate%씩 years년 불린 배수 */
export const grown = (rate: number, years: number) => (1 + rate / 100) ** years;

/** 복리와 단리: 같은 금리라도 이자에 이자가 붙으면 시간이 갈수록 벌어진다. */
export const compound: Model = vals => {
  const start = num(vals, "start", 1000);
  const rate = num(vals, "rate", 6);
  const years = num(vals, "years", 20);
  const span = num(vals, "span", 30);
  const withInterest = (year: number) => start * grown(rate, year);
  const simple = (year: number) => start * (1 + (rate / 100) * year);
  const xs = range(0, span, 1);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, span, range(0, span, 10), value => (value === 0 ? "지금" : `${value}년`)),
      y: axis(0, withInterest(span), value => (value === 0 ? "0" : man(value).replace(" 원", "")), 4, "만 원"),
      lines: [
        { name: "단리(이자가 원금에만 붙어요)", tone: "quiet", dash: true, pts: xs.map((x): Pt => [x, simple(x)]) },
        { name: "복리(이자에도 이자가 붙어요)", tone: "a", pts: xs.map((x): Pt => [x, withInterest(x)]) },
      ],
      dots: [
        { at: [years, simple(years)], tone: "quiet", label: man(simple(years)), side: years > span * 0.7 ? "left" : "down" },
        { at: [years, withInterest(years)], tone: "a", label: man(withInterest(years)), side: years > span * 0.7 ? "left" : "up" },
      ],
    },
    sentence: years <= 1 ? `첫 해에는 단리와 복리가 ${man(withInterest(1))}으로 같아요. 이자에 이자가 붙는 것은 둘째 해부터예요.` : `연 ${pct(rate)}로 ${years}년이면 ${man(start)}이 복리로 ${man(withInterest(years))}(${trim(grown(rate, years), 2)}배), 단리로는 ${man(simple(years))}이에요. 차이 ${man(withInterest(years) - simple(years))}이 이자에 붙은 이자예요.`,
    table: {
      head: ["기간", "단리", "복리", "복리 배수"],
      rows: [1, 5, 10, 20, 30].filter(year => year <= span).map(year => [`${year}년`, man(simple(year)), man(withInterest(year)), `${trim(grown(rate, year), 2)}배`]),
    },
  };
};

/** 비용의 틈: 해마다 fee%를 내면 같은 수익률에서도 끝의 돈이 그만큼 줄어든다. 숫자 실험과 같은 식 (1+수익률) x (1-비용) */
export const afterFee = (rate: number, fee: number, years: number) => ((1 + rate / 100) * (1 - fee / 100)) ** years;

export const fee: Model = vals => {
  const start = num(vals, "start", 1000);
  const rate = num(vals, "rate", 6);
  const years = num(vals, "years", 30);
  const cost = num(vals, "fee", 1);
  const xs = range(0, years, 1);
  const free = start * grown(rate, years);
  const paid = start * afterFee(rate, cost, years);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, years, range(0, years, 10), value => (value === 0 ? "지금" : `${value}년`)),
      y: axis(0, free, value => (value === 0 ? "0" : man(value).replace(" 원", "")), 4, "만 원"),
      bands: [{ name: "비용으로 나간 몫", tone: "down", top: xs.map((x): Pt => [x, start * grown(rate, x)]), bottom: xs.map((x): Pt => [x, start * afterFee(rate, cost, x)]) }],
      lines: [
        { name: "비용이 없을 때", tone: "quiet", dash: true, pts: xs.map((x): Pt => [x, start * grown(rate, x)]) },
        { name: `해마다 ${pct(cost)}를 낼 때`, tone: "ink", pts: xs.map((x): Pt => [x, start * afterFee(rate, cost, x)]) },
      ],
      dots: [{ at: [years, free], tone: "quiet", label: man(free), side: "left" }, { at: [years, paid], tone: "ink", label: man(paid), side: "left" }],
    },
    sentence: cost === 0 ? `비용이 없으면 ${years}년 뒤 ${man(start)}이 ${man(free)}이 돼요. 밀대를 움직여 비용을 넣어 보세요.` : `해마다 ${pct(cost)}를 내면 ${years}년 뒤 ${man(free)}이 될 돈이 ${man(paid)}이 돼요. 불어난 돈의 ${pct((1 - paid / free) * 100, 0)}가 비용으로 사라져요.`,
    table: { head: ["한 해 비용", `${years}년 뒤 금액`, "비용으로 사라진 몫"], rows: [0, 0.1, 0.5, 1, 2].map(value => [pct(value), man(start * afterFee(rate, value, years)), pct((1 - afterFee(rate, value, years) / grown(rate, years)) * 100, 0)]) },
  };
};

/** 두 펀드: 수익률은 같고 보수만 다른 두 펀드가 해가 갈수록 벌어진다. */
export const funds: Model = vals => {
  const start = num(vals, "start", 3000);
  const rate = num(vals, "rate", 6);
  const low = num(vals, "feeA", 0.07);
  const high = num(vals, "feeB", 1.2);
  const years = num(vals, "years", 20);
  const span = num(vals, "span", 30);
  const xs = range(0, span, 1);
  const a = start * afterFee(rate, low, years);
  const b = start * afterFee(rate, high, years);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, span, range(0, span, 10), value => (value === 0 ? "지금" : `${value}년`)),
      y: axis(0, start * afterFee(rate, low, span), value => (value === 0 ? "0" : man(value).replace(" 원", "")), 4, "만 원"),
      lines: [
        { name: `보수 ${pct(low, 2)}인 펀드`, tone: "a", pts: xs.map((x): Pt => [x, start * afterFee(rate, low, x)]) },
        { name: `보수 ${pct(high, 2)}인 펀드`, tone: "b", dash: true, pts: xs.map((x): Pt => [x, start * afterFee(rate, high, x)]) },
      ],
      dots: [{ at: [years, a], tone: "a", label: man(a), side: years > span * 0.6 ? "left" : "up" }, { at: [years, b], tone: "b", label: man(b), side: years > span * 0.6 ? "down" : "right" }],
    },
    sentence: `${years}년 뒤 보수 ${pct(low, 2)}인 펀드는 ${man(a)}, ${pct(high, 2)}인 펀드는 ${man(b)}이에요. 수익률이 같은데도 ${man(a - b)} 차이가 나요.`,
    table: { head: ["기간", `보수 ${pct(low, 2)}`, `보수 ${pct(high, 2)}`, "차이"], rows: [1, 5, 10, 20, 30].filter(year => year <= span).map(year => { const one = start * afterFee(rate, low, year); const two = start * afterFee(rate, high, year); return [`${year}년`, man(one), man(two), man(one - two)]; }) },
  };
};

/** 보수의 문턱: 액티브 펀드가 지수보다 extra%p 더 벌었을 때 보수를 뗀 결과를 패시브와 견준다. */
export const active: Model = vals => {
  const start = num(vals, "start", 3000);
  const rate = num(vals, "rate", 6);
  const low = num(vals, "feeA", 0.07);
  const high = num(vals, "feeB", 1.2);
  const years = num(vals, "years", 20);
  const extra = num(vals, "extra", 0);
  const passive = start * afterFee(rate, low, years);
  const act = start * afterFee(rate + extra, high, years);
  const even = (1 + rate / 100) * ((1 - low / 100) / (1 - high / 100) - 1) * 100;
  const gap = act - passive;
  return {
    scene: rowsOf(0, Math.max(passive, act) * 1.05, [
      bar(`패시브(보수 ${pct(low, 2)})`, passive, "quiet", man(passive)),
      bar(`액티브(보수 ${pct(high, 2)})`, act, gap >= 0 ? "up" : "down", man(act), { strong: true }),
    ], { big: { label: `${years}년 뒤 액티브와 패시브의 차이`, value: signed(Math.round(gap), man), tone: gap >= 0 ? "up" : "down" } }),
    sentence: `액티브 펀드가 ${extra === 0 ? "지수와 똑같이" : `지수보다 한 해 ${formatPp(extra)} ${extra < 0 ? "덜" : "더"}`} 벌면 ${years}년 뒤 패시브보다 ${man(Math.abs(gap))} ${gap >= 0 ? "많아요" : "적어요"}. 보수 차이를 메우려면 해마다 ${pct(even, 2)}p쯤 지수를 이겨야 해요.`,
    table: { head: ["지수보다 더 번 폭", "액티브", "패시브", "차이"], rows: [-1, 0, 1, 2, 3].map(value => { const one = start * afterFee(rate + value, high, years); return [`${value > 0 ? "+" : ""}${value}%p`, man(one), man(passive), signed(Math.round(one - passive), man)]; }) },
  };
};
const formatPp = (value: number) => `${trim(Math.abs(value), 1)}%p`;

/** 긴 적립: 보수가 gap%p 높은 계좌는 기간이 길수록 끝의 돈에서 더 큰 몫을 잃는다. */
export const share: Model = vals => {
  const years = num(vals, "years", 30);
  const gap = num(vals, "gap", 1);
  const lost = (year: number) => (1 - (1 - gap / 100) ** year) * 100;
  const now = lost(years);
  return {
    scene: rowsOf(0, 100, [
      bar("보수가 낮은 계좌", 100, "quiet", "100"),
      { label: `보수가 ${pct(gap, 0)}p 높은 계좌`, value: trim(100 - now, 0), strong: true, segs: [seg(0, 100 - now, "a"), seg(100 - now, 100, "down", `보수로 나간 몫 ${pct(now, 0)}`, true)] },
    ], { big: { label: `${years}년 뒤 보수로 사라진 몫`, value: pct(now, 0), tone: "down" } }),
    sentence: `보수가 한 해 ${pct(gap, 0)}p 높으면 ${years}년 뒤 받을 돈이 100에서 ${trim(100 - now, 0)}로 줄어요. ${now >= 24 && now <= 27 ? "마지막 금액의 4분의 1쯤이 보수로 나간 셈이에요." : "기간이 길수록 이 몫이 커져요."}`,
    table: { head: ["기간", "보수가 낮은 계좌", `보수가 ${pct(gap, 0)}p 높은 계좌`, "사라진 몫"], rows: [10, 20, 30, 40].map(year => [`${year}년`, "100", trim(100 - lost(year), 0), pct(lost(year), 0)]) },
  };
};

/** 통장 금액과 구매력: 세후 금리가 물가상승률보다 낮으면 통장 숫자는 늘어도 살 수 있는 양은 줄어든다. */
export const real: Model = vals => {
  const start = num(vals, "start", 1000);
  const rate = num(vals, "rate", 2.7);
  const inflation = num(vals, "inflation", 3);
  const years = num(vals, "years", 10);
  const span = num(vals, "span", 20);
  const xs = range(0, span, 1);
  const shown = (year: number) => start * grown(rate, year);
  const power = (year: number) => (start * grown(rate, year)) / grown(inflation, year);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, span, range(0, span, 5), value => (value === 0 ? "지금" : `${value}년`)),
      y: axis(Math.min(start * 0.6, power(span)), shown(span), value => man(value).replace(" 원", ""), 4, "만 원"),
      lines: [
        { name: "통장에 찍힌 돈", tone: "quiet", dash: true, pts: xs.map((x): Pt => [x, shown(x)]) },
        { name: "지금 돈으로 친 살 수 있는 양", tone: "c", pts: xs.map((x): Pt => [x, power(x)]) },
      ],
      refs: [{ y: start, label: `처음 ${man(start)}` }],
      dots: [{ at: [years, shown(years)], tone: "quiet", label: man(shown(years)), side: "up" }, { at: [years, power(years)], tone: "c", label: man(power(years)), side: "down" }],
    },
    sentence: `${years}년 뒤 통장에는 ${man(shown(years))}이 찍히지만, 물가를 빼고 보면 지금 돈으로 ${man(power(years))}어치예요. 숫자는 늘었는데 살 수 있는 양은 줄었어요.`,
    table: { head: ["기간", "통장에 찍힌 돈", "지금 돈으로 친 살 수 있는 양"], rows: [1, 5, 10, 20].filter(year => year <= span).map(year => [`${year}년`, man(shown(year)), man(power(year))]) },
  };
};
