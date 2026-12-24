import { fall, rowsOf } from "./build.ts";
import { axisOf, eok, num, pct, range, str } from "./format.ts";
import type { Model, Pt } from "./types.ts";

/** 번 돈에서 이자와 세금을 치르고 남는 주주 몫. 세금은 이자를 뺀 뒤 남은 돈의 rate% */
export function ownersShare(earned: number, interest: number, taxRate: number): { tax: number; left: number } {
  const beforeTax = earned - interest;
  const tax = beforeTax > 0 ? (beforeTax * taxRate) / 100 : 0;
  return { tax, left: beforeTax - tax };
}

const OWNER_YEARS: Record<string, { name: string; earned: number }> = { good: { name: "좋은 해", earned: 100 }, bad: { name: "나쁜 해", earned: 30 } };

/** 남는 몫: 번 돈에서 이자와 세금을 먼저 치르고 남는 것이 주주 몫이라, 번 돈이 줄면 주주 몫은 더 크게 준다. 돈은 억 원 */
export const owners: Model = vals => {
  const key = str(vals, "year", "good");
  const year = OWNER_YEARS[key] ?? OWNER_YEARS.good;
  const interest = num(vals, "interest", 20);
  const taxRate = num(vals, "tax", 25);
  const { tax, left } = ownersShare(year.earned, interest, taxRate);
  const good = ownersShare(OWNER_YEARS.good.earned, interest, taxRate).left;
  const { rows } = fall([
    { label: "사업으로 번 돈", delta: year.earned },
    { label: "빌린 돈의 이자", delta: -interest },
    { label: "세금", delta: -tax },
    { label: "주주에게 남는 몫", total: true },
  ], eok);
  return {
    scene: rowsOf(0, OWNER_YEARS.good.earned, rows),
    sentence: key === "bad"
      ? `번 돈이 ${eok(OWNER_YEARS.good.earned)}에서 ${eok(year.earned)}으로 ${pct((1 - year.earned / OWNER_YEARS.good.earned) * 100, 0)} 줄었는데, 이자 ${eok(interest)}은 그대로라서 주주 몫은 ${eok(good)}에서 ${eok(left)}으로 ${pct((1 - left / good) * 100, 0)} 줄어요.`
      : `번 돈 ${eok(year.earned)}에서 이자 ${eok(interest)}과 세금 ${eok(tax)}을 먼저 치르고 남은 ${eok(left)}이 주주 몫이에요. 주주는 맨 마지막에 남는 것을 받아요.`,
    table: { head: ["해", "사업으로 번 돈", "이자", "세금", "주주에게 남는 몫"], rows: Object.values(OWNER_YEARS).map(each => { const one = ownersShare(each.earned, interest, taxRate); return [each.name, eok(each.earned), eok(interest), eok(one.tax), eok(one.left)]; }) },
  };
};

/** 회사 가치를 채권자와 주주가 나눠 받는 순서: 채권자가 빌려준 만큼 먼저, 주주가 나머지 */
export function claimsOf(value: number, debt: number): { lender: number; owner: number } {
  return { lender: Math.min(value, debt), owner: Math.max(0, value - debt) };
}

/** 두 권리: 채권자는 약속한 만큼만 먼저 받고, 주주는 남는 것을 다 받는다. 돈은 억 원 */
export const claims: Model = vals => {
  const debt = num(vals, "debt", 100);
  const value = num(vals, "value", 150);
  const max = debt * 3;
  const now = claimsOf(value, debt);
  const xs = range(0, max, 10);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, max, [0, 100, 200, 300], eok, "회사 가치"),
      y: axisOf(0, 200, [0, 50, 100, 150, 200], each => (each === 0 ? "0" : `${each}억`), "받는 돈"),
      lines: [
        { name: "채권자", tone: "b", dash: true, pts: xs.map((x): Pt => [x, claimsOf(x, debt).lender]) },
        { name: "주주", tone: "a", pts: xs.map((x): Pt => [x, claimsOf(x, debt).owner]) },
      ],
      refs: [{ x: debt, label: `빚 ${eok(debt)}` }],
      dots: [
        { at: [value, now.lender], tone: "b", label: `채권자 ${eok(now.lender)}`, side: now.lender >= now.owner ? "up" : "down" },
        { at: [value, now.owner], tone: "a", label: `주주 ${eok(now.owner)}`, side: now.lender >= now.owner ? "down" : "up" },
      ],
    },
    sentence: value === 0
      ? `회사 가치가 0이 되면 채권자도 주주도 아무것도 받지 못해요.`
      : value < debt
      ? `회사 가치가 ${eok(value)}이면 채권자도 빌려준 ${eok(debt)} 가운데 ${eok(now.lender)}만 받고, 주주는 아무것도 받지 못해요.`
      : `회사 가치가 ${eok(value)}이면 채권자는 빌려준 ${eok(debt)}을 먼저 받고, 주주는 남은 ${eok(now.owner)}을 받아요. 회사가 더 커져도 채권자가 받는 돈은 늘지 않아요.`,
    table: { head: ["회사 가치", "채권자가 받는 돈", "주주가 받는 돈"], rows: [50, 100, 150, 200, 300].map(each => [eok(each), eok(claimsOf(each, debt).lender), eok(claimsOf(each, debt).owner)]) },
  };
};
