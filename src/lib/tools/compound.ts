import { infoOf } from "./list.ts";
import { aboutWon, floorWon, percent, readWon, won } from "./money.ts";
import { num, rateField, wonField, yearsField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 복리와 비용. 같은 돈을 같은 수익률로 굴릴 때 해마다 떼는 보수가 다르면 긴 시간 뒤에 얼마나 벌어지는지 본다.
 * 보수는 해마다 불어난 돈 전체에서 뗀다고 보고 달로 나눠 셈한다.
 */

/** 해마다의 잔액. 0번째는 처음 넣은 돈이고 k번째는 k년 뒤다. 달마다 첫날에 넣는다. */
export function growWithFee(start: number, monthly: number, ratePct: number, feePct: number, years: number): number[] {
  const perMonth = ((1 + ratePct / 100) * (1 - feePct / 100)) ** (1 / 12);
  const out = [start];
  let balance = start;
  for (let month = 1; month <= years * 12; month += 1) {
    balance = (balance + monthly) * perMonth;
    if (month % 12 === 0) out.push(floorWon(balance));
  }
  return out;
}

function run(values: Values) {
  const start = num(values, "start");
  const monthly = num(values, "monthly");
  const years = num(values, "years");
  const rate = num(values, "rate");
  const feeA = num(values, "feea");
  const feeB = num(values, "feeb");

  const none = growWithFee(start, monthly, rate, 0, years);
  const a = growWithFee(start, monthly, rate, feeA, years);
  const b = growWithFee(start, monthly, rate, feeB, years);
  const paid = start + monthly * 12 * years;
  const [endNone, endA, endB] = [none, a, b].map(line => line[line.length - 1]);
  const gap = Math.abs(endA - endB);
  const [cheap, dear] = feeA <= feeB ? [feeA, feeB] : [feeB, feeA];
  const [endCheap, endDear] = feeA <= feeB ? [endA, endB] : [endB, endA];
  const kept = (1 + rate / 100) * (1 - feeA / 100);

  const sentence = paid === 0
    ? "넣는 돈이 없어서 견줄 것이 없어요. 처음 넣는 돈이나 매달 넣는 돈을 넣어 주세요."
    : gap === 0
      ? `두 보수가 같아서 ${years}년 뒤에도 차이가 없어요.`
      : `같은 돈을 연 ${percent(rate)}로 ${years}년 굴려도 보수가 연 ${percent(cheap)}면 ${aboutWon(endCheap)}, 연 ${percent(dear)}면 ${aboutWon(endDear)}이 되어 ${aboutWon(gap)}이 벌어져요.`;

  return {
    sentence,
    stats: [
      { label: `보수 A (연 ${percent(feeA)})`, value: won(endA), note: `보수가 없을 때보다 ${aboutWon(endNone - endA)} 적어요` },
      { label: `보수 B (연 ${percent(feeB)})`, value: won(endB), note: `보수가 없을 때보다 ${aboutWon(endNone - endB)} 적어요` },
      { label: "두 보수의 차이", value: won(gap), note: paid > 0 ? `직접 넣은 돈 ${readWon(paid)}의 ${percent((gap / paid) * 100, 1)}` : "넣은 돈이 없어요" },
    ],
    figure: {
      type: "LINE" as const, title: "보수에 따라 불어나는 돈", unit: "원", money: true,
      labels: ["처음", ...Array.from({ length: years }, (_, index) => `${index + 1}년`)],
      series: [
        { name: "보수 없음", values: none },
        { name: `보수 A ${percent(feeA)}`, values: a },
        { name: `보수 B ${percent(feeB)}`, values: b },
      ],
      caption: "처음에는 거의 겹치던 선이 해가 갈수록 벌어져요. 보수는 해마다 불어난 돈 전체에서 떼기 때문이에요.",
    },
    steps: [
      `한 해 뒤에 남는 비율 = (1 + 수익률) × (1 − 보수). 보수 A라면 (1 + ${percent(rate)}) × (1 − ${percent(feeA)}) = ${kept.toFixed(5)}`,
      "달마다 불어나는 비율 = 위 값의 12제곱근. 달마다 첫날에 돈을 넣고 이 비율로 불려요.",
      `직접 넣은 돈 = 처음 ${won(start)} + 매달 ${won(monthly)} × ${years * 12}개월 = ${won(paid)}`,
      `${years}년 뒤 = 보수 없음 ${won(endNone)}, 보수 A ${won(endA)}, 보수 B ${won(endB)} (원 미만 버림)`,
      `차이 = ${won(gap)}`,
    ],
  };
}

export const compoundTool: ToolDef = {
  ...infoOf("compound-cost"),
  lead: "같은 돈을 같은 수익률로 굴려도 해마다 떼는 보수가 다르면 긴 시간 뒤에 얼마나 벌어지는지 봐요.",
  fields: [
    wonField("start", "처음 넣는 돈", 10_000_000, { min: 0 }),
    wonField("monthly", "매달 넣는 돈", 300_000, { min: 0, adds: [100_000, 500_000] }),
    yearsField("years", "기간", 20),
    rateField("rate", "수익률 (연, 보수를 떼기 전)", 5, {
      assumed: "앞날의 수익률은 아무도 몰라서, 두 보수를 견주기 쉬운 값으로 넣었어요. 실제 수익률은 해마다 다르고 손실이 나는 해도 있어요.",
    }),
    rateField("feea", "연 보수 A", 0.1, { max: 10, help: "상품 설명서의 총보수나 합성총보수를 넣어요." }),
    rateField("feeb", "연 보수 B", 1, { max: 10 }),
  ],
  run,
  method: [
    "수익률이 해마다 같다고 봤어요. 실제로는 오르는 해와 내리는 해가 섞여 있고, 순서에 따라 결과가 달라져요.",
    "보수는 해마다 불어난 돈 전체에서 일정한 비율을 뗀다고 보고 달로 나눠 셈했어요. 실제 상품은 날마다 조금씩 떼요.",
    "사고팔 때의 수수료, 세금, 환전 비용처럼 보수 말고 드는 돈은 넣지 않았어요.",
  ],
  myths: [
    { myth: "보수 1%는 번 돈의 1%를 가져간다는 뜻이다", fact: "번 돈이 아니라 맡긴 돈 전체의 1%를 해마다 떼요. 수익률이 연 5%인 해라면 그해 번 돈의 5분의 1쯤이 보수로 나가는 셈이에요." },
    { myth: "보수 0.5%포인트 차이는 작아서 따질 필요가 없다", fact: "한 해만 보면 작지만 떼인 돈은 그 뒤로 불어날 기회도 함께 잃어요. 기간이 길수록 차이가 복리로 벌어져요." },
    { myth: "보수가 비싼 상품은 그만큼 성과가 좋다", fact: "보수는 정해진 대로 반드시 나가지만 성과는 정해져 있지 않아요. 비싼 보수가 더 나은 결과를 약속하지는 않아요." },
  ],
  sources: [],
};
