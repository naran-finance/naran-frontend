import { man, num, pct, won } from "./format.ts";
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
