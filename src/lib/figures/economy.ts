import { man, num, pct, trim } from "./format.ts";
import type { Model } from "./types.ts";

/** 물가가 해마다 rate%씩 years년 오른 뒤, 같은 돈으로 살 수 있는 양(지금을 1로) */
export const buyingPower = (rate: number, years: number) => 1 / (1 + rate / 100) ** years;

/** 물가 바구니: 알 100개가 지금 살 수 있는 양이고, 물가상승률을 밀면 10년 뒤에 살 수 있는 알이 줄어든다. */
export const basket: Model = vals => {
  const rate = num(vals, "rate", 2);
  const years = num(vals, "years", 10);
  const money = num(vals, "money", 100);
  const power = buyingPower(rate, years);
  const kept = Math.round(power * 100);
  return {
    scene: {
      kind: "dots",
      cols: 20,
      unit: `알 하나는 지금 ${man(money)}으로 살 수 있는 양의 1%예요.`,
      groups: [
        { name: `${years}년 뒤에도 살 수 있는 양`, count: kept, tone: "a", value: `${kept}%` },
        { name: "물가가 올라 못 사게 된 양", count: 100 - kept, tone: "quiet", value: `${100 - kept}%` },
      ],
    },
    sentence: rate === 0
      ? `물가가 그대로면 ${years}년 뒤에도 ${man(money)}으로 지금과 같은 양을 살 수 있어요.`
      : `물가가 해마다 ${pct(rate)} 오르면 ${years}년 뒤 ${man(money)}으로 살 수 있는 양은 지금의 ${pct(power * 100, 0)}예요. 같은 물건을 사려면 약 ${man(Math.round(money / power))}이 필요해요.`,
    table: {
      head: ["물가상승률", `${years}년 뒤 살 수 있는 양`, "같은 물건의 값"],
      rows: [1, 2, 3, 4].map(value => [pct(value, 0), pct(buyingPower(value, years) * 100), `${trim(money / buyingPower(value, years))}만 원`]),
    },
  };
};
