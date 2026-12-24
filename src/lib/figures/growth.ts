import { axis, axisOf, man, num, pct, range, trim } from "./format.ts";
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
