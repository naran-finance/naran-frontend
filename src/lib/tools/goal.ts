import { aboutWon, ceilWon, floorWon, percent, readMonths, readWon, won } from "./money.ts";
import { SOURCES, taxKind, taxPercent, withhold, type TaxKind } from "./rules.ts";
import { monthsField, num, pick, rateField, taxField, timeline, wonField } from "./shared.ts";
import { infoOf } from "./list.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 목표 금액을 모으려면 매달 얼마를 넣어야 하는지.
 * 가진 돈과 달마다 넣는 돈이 월복리로 불어나고, 세금은 만기에 불어난 돈 전체에서 한 번 뗀다고 본다.
 */

/** k개월 뒤의 세전 잔액. 달마다 첫날에 넣는다. */
export function balanceAfter(start: number, monthly: number, ratePct: number, months: number): number {
  const rate = ratePct / 100 / 12;
  if (rate === 0) return start + monthly * months;
  const grown = (1 + rate) ** months;
  return start * grown + monthly * (1 + rate) * ((grown - 1) / rate);
}

/** 만기에 세금을 떼고 손에 쥐는 돈 */
export function payoutAfter(start: number, monthly: number, ratePct: number, months: number, kind: TaxKind): number {
  const paid = start + monthly * months;
  const gain = floorWon(balanceAfter(start, monthly, ratePct, months) - paid);
  return paid + gain - withhold(gain, kind).total;
}

/**
 * 목표에 닿는 가장 적은 달 납입액(원 단위). 가진 돈만으로 닿으면 0이다.
 * 세금을 비율로만 뗀다고 보고 식으로 먼저 구한 뒤, 끝수를 버리는 실제 셈으로 모자라지 않는지 확인한다.
 */
export function monthlyForGoal(goal: number, start: number, ratePct: number, months: number, kind: TaxKind): number {
  if (payoutAfter(start, 0, ratePct, months, kind) >= goal) return 0;
  const rate = ratePct / 100 / 12;
  const keep = 1 - taxPercent(kind) / 100;
  const grown = (1 + rate) ** months;
  const each = rate === 0 ? months : (1 + rate) * ((grown - 1) / rate);
  // 10원 미만을 버리는 세금 때문에 식보다 수십 원 덜 넣어도 닿을 수 있어, 넉넉히 아래에서 시작해 위로 맞춘다.
  let monthly = Math.max(0, ceilWon((goal - start - keep * start * (grown - 1)) / (months + keep * (each - months))) - 40);
  for (let tries = 0; tries < 4000 && payoutAfter(start, monthly, ratePct, months, kind) < goal; tries += 1) monthly += 1;
  return monthly;
}

function run(values: Values) {
  const goal = num(values, "goal");
  const start = num(values, "have");
  const months = num(values, "months");
  const rate = num(values, "rate");
  const kind = taxKind(pick(values, "tax"));

  const monthly = monthlyForGoal(goal, start, rate, months, kind);
  const paid = start + monthly * months;
  const payout = payoutAfter(start, monthly, rate, months, kind);
  const gain = payout - paid;
  const flat = monthlyForGoal(goal, start, 0, months, kind);
  const longer = monthlyForGoal(goal, start, rate, months + 12, kind);
  const { at, labels } = timeline(months);
  const enough = monthly === 0;

  const sentence = enough
    ? `지금 가진 ${readWon(start)}만으로 ${readMonths(months)} 뒤에 목표 ${readWon(goal)}에 닿아요. 더 넣지 않아도 돼요.`
    : gain > 0
      ? `${readWon(goal)}을 ${readMonths(months)} 안에 모으려면 매달 ${won(monthly)}씩 넣으면 되고, 직접 넣는 ${aboutWon(paid)} 말고 나머지 ${aboutWon(gain)}은 세금을 뗀 이자가 채워요.`
      : `${readWon(goal)}을 ${readMonths(months)} 안에 모으려면 이자 없이 매달 ${won(monthly)}씩 넣어야 해요.`;

  return {
    sentence,
    stats: [
      { label: "매달 넣을 돈", value: won(monthly), note: rate > 0 && flat > monthly ? `이자가 없다면 ${won(flat)}` : undefined },
      { label: "직접 넣는 돈 합계", value: won(paid), note: start > 0 ? `지금 가진 ${readWon(start)} 포함` : `${months}번 넣어요` },
      { label: "세금을 뗀 이자", value: won(gain), note: `연 ${percent(rate)}로 불어난다고 가정` },
      ...(enough ? [] : [{ label: "1년 더 걸려도 된다면", value: `매달 ${won(longer)}`, note: `${readMonths(months + 12)} 동안 모을 때` }]),
    ],
    figure: {
      type: "LINE" as const, title: "모이는 돈", unit: "원", money: true,
      labels: ["처음", ...labels],
      series: [
        { name: "불어난 돈(세전)", values: [start, ...at.map(month => floorWon(balanceAfter(start, monthly, rate, month)))] },
        { name: "직접 넣은 돈", values: [start, ...at.map(month => start + monthly * month)] },
      ],
      caption: "두 선의 사이가 이자예요. 기간이 길고 수익률이 높을수록 벌어져요. 수익률은 가정한 값이라 실제와 달라요.",
    },
    steps: [
      `달 수익률 = 연 ${percent(rate)} ÷ 12 = ${percent(rate / 12, 4)}`,
      `매달 ${won(monthly)}씩 ${months}번 넣으면 직접 넣는 돈은 ${won(paid)}${start > 0 ? `(지금 가진 ${won(start)} 포함)` : ""}`,
      `달마다 첫날에 넣고 월복리로 불어난다고 보면 ${readMonths(months)} 뒤 세전 금액은 ${won(floorWon(balanceAfter(start, monthly, rate, months)))}`,
      `불어난 돈 ${won(floorWon(balanceAfter(start, monthly, rate, months)) - paid)}에서 세금(${kind.short} ${percent(taxPercent(kind))})을 떼면 ${won(gain)}`,
      `손에 쥐는 돈 = ${won(paid)} + ${won(gain)} = ${won(payout)} (목표 ${won(goal)})`,
    ],
  };
}

export const goalTool: ToolDef = {
  ...infoOf("savings-goal"),
  lead: "목표 금액과 기간을 정하면 매달 넣어야 하는 돈을 거꾸로 계산해요.",
  fields: [
    wonField("goal", "목표 금액", 30_000_000, { adds: [10_000_000, 100_000_000] }),
    wonField("have", "지금 모아 둔 돈", 0, { min: 0, help: "없으면 0으로 둬요." }),
    monthsField("months", "모으는 기간", 36),
    rateField("rate", "수익률 (연)", 3, {
      assumed: "예금과 적금 금리에 가까운 값으로 넣었어요. 투자로 모은다면 수익률은 해마다 다르고 손실이 날 수도 있어요. 0%로 두면 이자 없이 모으는 돈이 나와요.",
    }),
    taxField(),
  ],
  run,
  method: [
    "가진 돈과 달마다 첫날에 넣는 돈이 월복리로 불어난다고 봐요. 수익률이 기간 내내 같다고 가정한 계산이에요.",
    "세금은 만기에 불어난 돈 전체에서 한 번 뗀다고 봐요. 1년짜리 예금과 적금을 이어 가면 해마다 세금을 떼므로 조금 덜 모여요.",
    "매달 넣을 돈은 목표에 모자라지 않게 원 단위로 올려요.",
  ],
  myths: [
    { myth: "수익률을 높게 잡으면 매달 넣을 돈이 크게 줄어든다", fact: "3년쯤의 짧은 기간에는 이자보다 넣는 돈이 훨씬 커요. 3,000만 원을 3년에 모을 때 수익률을 3%에서 6%로 올려도 매달 넣을 돈은 3만 원쯤 줄 뿐이에요. 대신 손실 위험이 커져요." },
    { myth: "목표 금액은 나중에도 같은 값어치다", fact: "물가가 오르면 같은 돈으로 살 수 있는 것이 줄어요. 여러 해 뒤에 쓸 돈이라면 물가를 뺀 실제 수익 계산기로 값어치를 함께 확인해 보세요." },
    { myth: "기간을 조금 늘려도 달라지는 것이 없다", fact: "넣는 횟수가 늘어 매달 부담이 눈에 띄게 줄어요. 결과의 '1년 더 걸려도 된다면'에서 바로 견줄 수 있어요." },
  ],
  sources: [SOURCES.incomeTax, SOURCES.localTax, SOURCES.taxBreaks],
};
