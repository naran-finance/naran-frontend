import { infoOf } from "./list.ts";
import { comma, floorWon, percent, readWon, won } from "./money.ts";
import { num, rateField, wonField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/** 손실 회복. 잃은 뒤에는 남은 돈이 작아져서, 원금으로 돌아오려면 잃은 비율보다 더 올라야 한다. */

/** 원금으로 돌아오는 데 필요한 수익률(%). 30을 넣으면 42.857…이다. */
export function recoveryNeeded(lossPct: number): number {
  if (lossPct <= 0) return 0;
  return lossPct >= 100 ? Infinity : (lossPct / (100 - lossPct)) * 100;
}

/** 해마다 같은 수익률로 회복할 때 걸리는 해. 수익률이 0 이하면 회복하지 못한다(null). */
export function yearsToRecover(lossPct: number, ratePct: number): number | null {
  if (lossPct <= 0) return 0;
  if (ratePct <= 0 || lossPct >= 100) return null;
  return Math.log(1 + recoveryNeeded(lossPct) / 100) / Math.log(1 + ratePct / 100);
}

const one = (value: number) => Number(value.toFixed(1));
/** 그림에 늘 보여 주는 손실률 */
const MARKS = [10, 20, 30, 40, 50];

function run(values: Values) {
  const loss = num(values, "loss");
  const amount = num(values, "amount");
  const rate = num(values, "rate");

  const need = recoveryNeeded(loss);
  const left = floorWon(amount * (1 - loss / 100));
  const lost = amount - left;
  const years = yearsToRecover(loss, rate);
  const marks = [...new Set([...MARKS, ...(loss > 0 ? [loss] : [])])].sort((a, b) => a - b);

  return {
    sentence: loss === 0
      ? "잃은 것이 없어서 회복할 것도 없어요. 손실률을 넣어 보세요."
      : `${percent(loss)}를 잃으면 남은 돈이 줄어든 만큼 더 크게 올라야 해서, 원금으로 돌아오려면 ${percent(loss)}가 아니라 ${percent(need)} 올라야 해요.`,
    stats: [
      { label: "원금 회복에 필요한 수익률", value: `+${percent(need)}`, note: `잃은 비율은 ${percent(loss)}` },
      { label: "남은 돈", value: won(left), note: `${readWon(amount)}에서 ${won(lost)}이 줄었어요` },
      {
        label: `연 ${percent(rate)}로 회복하는 데`,
        value: years === null ? "회복하지 못해요" : years === 0 ? "0년" : `${comma(years, 1)}년`,
        note: years === null ? "수익률이 0%면 남은 돈이 늘지 않아요" : "해마다 같은 수익률이 이어진다고 봤을 때",
      },
    ],
    figure: {
      type: "BARS" as const, title: "잃은 비율과 회복에 필요한 비율", unit: "%", money: false,
      labels: marks.map(mark => `−${comma(mark, 2)}%`),
      series: [
        { name: "잃은 비율", values: marks.map(one) },
        { name: "회복에 필요한 비율", values: marks.map(mark => one(recoveryNeeded(mark))) },
      ],
      caption: "잃은 비율이 클수록 회복에 필요한 비율은 훨씬 가파르게 커져요. 절반을 잃으면 두 배가 되어야 원금이에요.",
    },
    steps: [
      `남은 돈 = ${won(amount)} × (1 − ${percent(loss)}) = ${won(left)}`,
      `필요한 수익률 = 잃은 비율 ÷ (1 − 잃은 비율) = ${percent(loss)} ÷ ${percent(100 - loss)} = ${percent(need)}`,
      `확인: ${won(left)} × (1 + ${percent(need)}) = ${won(Math.round(left * (1 + need / 100)))}`,
      years === null
        ? "걸리는 해: 수익률이 0%라 회복하지 못해요."
        : `걸리는 해 = (1 + ${percent(rate)})를 몇 번 곱해야 (1 + ${percent(need)})가 되는지 = ${comma(years, 1)}년`,
    ],
  };
}

export const lossTool: ToolDef = {
  ...infoOf("loss-recovery"),
  lead: "잃은 뒤 원금으로 돌아오려면 몇 퍼센트가 올라야 하는지 계산해요. 잃은 비율보다 늘 더 커요.",
  fields: [
    { kind: "number", as: "plain", id: "loss", label: "손실률", unit: "%", initial: 30, min: 0, max: 99, decimals: 2, adds: [10] },
    wonField("amount", "처음 금액", 10_000_000),
    rateField("rate", "회복할 때의 수익률 (연)", 5, {
      assumed: "회복에 걸리는 시간을 가늠해 보려고 넣은 값이에요. 실제 수익률은 해마다 다르고, 회복한다는 보장도 없어요.",
    }),
  ],
  run,
  method: [
    "필요한 수익률은 잃은 비율 ÷ (1 − 잃은 비율)이에요. 금액과 상관없이 비율만으로 정해져요.",
    "걸리는 해는 해마다 같은 수익률이 이어진다고 보고 셈했어요. 실제로는 더 걸릴 수도, 회복하지 못할 수도 있어요.",
    "세금과 수수료, 중간에 더 넣거나 뺀 돈은 넣지 않았어요.",
  ],
  myths: [
    { myth: "30% 떨어졌으니 30% 오르면 본전이다", fact: "1,000만 원이 30% 떨어지면 700만 원이에요. 700만 원이 30% 올라도 910만 원이고, 원금이 되려면 42.86% 올라야 해요." },
    { myth: "많이 떨어진 만큼 많이 오른다", fact: "떨어진 폭이 오를 폭을 정해 주지 않아요. 떨어진 까닭이 그대로라면 더 떨어지거나 오래 머물 수도 있어요." },
    { myth: "손실은 조금씩 여러 번 나도 한 번 크게 나는 것과 같다", fact: "크게 잃을수록 회복이 훨씬 어려워요. 10%를 잃으면 11%만 오르면 되지만, 50%를 잃으면 100%가 올라야 해요." },
  ],
  sources: [],
};
