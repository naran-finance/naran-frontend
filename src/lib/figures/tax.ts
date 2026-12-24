import { fall, rowsOf } from "./build.ts";
import { man, num, pct, won, wonMan } from "./format.ts";
import type { Model } from "./types.ts";

/** 이자와 배당에서 먼저 떼는 세금(2026년 12월 기준): 소득세 14%와 그 10%인 지방소득세 1.4% */
export const WITHHOLD = { income: 14, local: 1.4 };
export function withheld(amount: number): { income: number; local: number; net: number } {
  const income = (amount * WITHHOLD.income) / 100;
  const local = (amount * WITHHOLD.local) / 100;
  return { income, local, net: amount - income - local };
}

/** 세금 폭포: 받은 이자와 배당에서 소득세와 지방소득세가 차례로 떼이고 남은 것이 통장에 들어온다. amount는 만 원 */
export const withhold: Model = vals => {
  const amount = num(vals, "amount", 100);
  const { income, local, net } = withheld(amount * 10000);
  const total = amount * 10000;
  return {
    scene: {
      kind: "rows",
      min: 0,
      max: total,
      rows: [
        { label: "받기로 한 돈", value: won(total), segs: [{ from: 0, to: total, tone: "quiet" }] },
        { label: `소득세 ${pct(WITHHOLD.income, 0)}`, value: `-${won(income)}`, segs: [{ from: total - income, to: total, tone: "down" }] },
        { label: `지방소득세 ${pct(WITHHOLD.local)}`, value: `-${won(local)}`, segs: [{ from: net, to: total - income, tone: "down" }] },
        { label: "통장에 들어온 돈", value: won(net), strong: true, segs: [{ from: 0, to: net, tone: "a" }] },
      ],
    },
    sentence: `${man(amount)}을 받으면 ${won(income + local)}을 먼저 떼고 ${won(net)}이 들어와요.`,
    table: {
      head: ["받기로 한 돈", "소득세 14%", "지방소득세 1.4%", "통장에 들어온 돈"],
      rows: [10, 100, 500, 1000].map(value => { const cut = withheld(value * 10000); return [man(value), won(cut.income), won(cut.local), won(cut.net)]; }),
    },
  };
};

/** 세금을 뗀 뒤의 수익률(%) */
export const afterTaxRate = (rate: number) => (rate * (100 - WITHHOLD.income - WITHHOLD.local)) / 100;

/** 세후 이자: 예금 이자에서 15.4%를 떼고 남는 것이 손에 쥐는 돈이다. principal은 만 원 */
export const afterTax: Model = vals => {
  const principal = num(vals, "principal", 3000);
  const rate = num(vals, "rate", 3.2);
  const interest = principal * 10000 * (rate / 100);
  const cut = withheld(interest);
  const { rows } = fall([
    { label: `한 해 이자(금리 ${pct(rate)})`, delta: interest },
    { label: "세금 15.4%", delta: -(cut.income + cut.local) },
    { label: "손에 쥐는 이자", total: true },
  ], wonMan);
  return {
    scene: rowsOf(0, principal * 10000 * 0.06, rows, { big: { label: "세금을 뗀 뒤의 수익률", value: pct(afterTaxRate(rate), 2) } }),
    sentence: `${man(principal)}을 금리 ${pct(rate)}에 한 해 맡기면 이자는 ${wonMan(interest)}이지만, 세금 ${wonMan(cut.income + cut.local)}을 떼고 ${wonMan(cut.net)}을 받아요. 세금을 뗀 뒤의 수익률은 ${pct(afterTaxRate(rate), 2)}예요.`,
    table: { head: ["금리", "한 해 이자", "세금", "손에 쥐는 이자", "세금을 뗀 뒤의 수익률"], rows: [2, 3.2, 4, 5].map(value => { const each = principal * 100 * value; const one = withheld(each); return [pct(value), won(each), won(one.income + one.local), won(one.net), pct(afterTaxRate(value), 2)]; }) },
  };
};
