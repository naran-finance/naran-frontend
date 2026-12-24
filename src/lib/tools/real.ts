import { infoOf } from "./list.ts";
import { aboutWon, floorWon, percent, readWon, won } from "./money.ts";
import { INFLATION_TARGET, SOURCES, taxKind, taxPercent } from "./rules.ts";
import { num, pick, rateField, wonField, yearsField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 물가를 뺀 실제 수익. 통장에 찍히는 돈이 늘어도 물가가 그만큼 오르면 살 수 있는 것은 늘지 않는다.
 * 세금은 해마다 번 돈에서 뗀다고 보고, 그 뒤에 물가로 나눈다.
 */

export interface RealRate {
  /** 세금을 뗀 수익률(%) */
  net: number;
  /** 물가까지 뺀 실제 수익률(%) */
  real: number;
}

export function realRate(ratePct: number, inflationPct: number, taxPct: number): RealRate {
  const net = ratePct * (1 - taxPct / 100);
  return { net, real: ((1 + net / 100) / (1 + inflationPct / 100) - 1) * 100 };
}

function run(values: Values) {
  const amount = num(values, "amount");
  const rate = num(values, "rate");
  const inflation = num(values, "inflation");
  const years = num(values, "years");
  const taxed = pick(values, "tax") === "general";
  const taxPct = taxed ? taxPercent(taxKind("general")) : 0;

  const { net, real } = realRate(rate, inflation, taxPct);
  const at = Array.from({ length: years + 1 }, (_, year) => year);
  const shown = at.map(year => floorWon(amount * (1 + net / 100) ** year));
  const worth = at.map(year => floorWon((amount * (1 + net / 100) ** year) / (1 + inflation / 100) ** year));
  const idle = at.map(year => floorWon(amount / (1 + inflation / 100) ** year));
  const [endShown, endWorth, endIdle] = [shown, worth, idle].map(line => line[years]);
  const lead = `연 ${percent(rate)}로 ${years}년 굴리면 ${taxed ? "세금을 떼고 " : ""}${aboutWon(endShown)}이 되지만, 물가가 해마다 ${percent(inflation)} 오르면 지금 돈으로 ${aboutWon(endWorth)}어치라서`;

  return {
    sentence: inflation === 0
      ? `물가가 오르지 않는다고 보면 ${years}년 뒤 ${aboutWon(endShown)}이 그대로 실제 값어치이고, 실제 수익률은 ${taxed ? "세금을 뗀 " : ""}연 ${percent(net)}예요.`
      : real >= 0
        ? `${lead} 실제로는 연 ${percent(real)}씩 불어난 셈이에요.`
        : `${lead} 실제 값어치는 오히려 연 ${percent(-real)}씩 줄어든 셈이에요.`,
    stats: [
      { label: "물가를 뺀 실제 수익률", value: `연 ${percent(real)}`, note: `세금을 뗀 수익률 연 ${percent(net)}에서 물가 ${percent(inflation)}를 뺀 값` },
      { label: `${years}년 뒤 통장에 찍히는 돈`, value: won(endShown), note: taxed ? `해마다 번 돈의 ${percent(taxPct)}를 세금으로 뗐어요` : "세금 없이 셈했어요" },
      { label: "지금 돈의 값어치로", value: won(endWorth), note: `처음 ${readWon(amount)}과 견주면 ${endWorth >= amount ? "+" : ""}${percent(amount > 0 ? (endWorth / amount - 1) * 100 : 0, 1)}` },
      { label: "굴리지 않고 그냥 뒀다면", value: won(endIdle), note: `${readWon(amount)}으로 살 수 있는 것이 이만큼으로 줄어요` },
    ],
    figure: {
      type: "LINE" as const, title: "통장에 찍히는 돈과 실제 값어치", unit: "원", money: true,
      labels: at.map(year => (year === 0 ? "처음" : `${year}년`)),
      series: [
        { name: "통장에 찍히는 돈", values: shown },
        { name: "물가를 뺀 값어치", values: worth },
        { name: "그냥 둔 돈의 값어치", values: idle },
      ],
      caption: "위쪽 선과 가운데 선의 사이가 물가가 가져간 몫이에요. 아무것도 하지 않은 돈은 물가만큼 값어치가 줄어요.",
    },
    steps: [
      taxed
        ? `세금을 뗀 수익률 = ${percent(rate)} × (1 − ${percent(taxPct)}) = ${percent(net, 3)}`
        : `세금을 뗀 수익률 = ${percent(rate)} (세금 없음)`,
      `실제 수익률 = (1 + ${percent(net, 3)}) ÷ (1 + ${percent(inflation)}) − 1 = ${percent(real, 3)}`,
      `${years}년 뒤 통장에 찍히는 돈 = ${won(amount)} × (1 + ${percent(net, 3)})^${years} = ${won(endShown)}`,
      `지금 돈의 값어치 = ${won(endShown)} ÷ (1 + ${percent(inflation)})^${years} = ${won(endWorth)}`,
      `그냥 둔 돈의 값어치 = ${won(amount)} ÷ (1 + ${percent(inflation)})^${years} = ${won(endIdle)}`,
    ],
  };
}

export const realTool: ToolDef = {
  ...infoOf("real-return"),
  lead: "수익률에서 세금과 물가를 빼면 돈으로 살 수 있는 것이 실제로 얼마나 늘어나는지 계산해요.",
  fields: [
    wonField("amount", "넣는 돈", 10_000_000),
    rateField("rate", "수익률이나 금리 (연)", 3, {
      assumed: "예금 금리에 가까운 값으로 넣었어요. 가입한 상품의 금리나 견줘 보고 싶은 수익률로 바꿔 주세요.",
    }),
    rateField("inflation", "물가 상승률 (연)", INFLATION_TARGET, {
      max: 50,
      assumed: `한국은행의 물가안정목표인 연 ${INFLATION_TARGET}%를 넣었어요. 실제 물가 상승률은 해마다 달라요.`,
    }),
    yearsField("years", "기간", 10),
    {
      kind: "choice", id: "tax", label: "세금", initial: "general",
      options: [
        { value: "general", label: "15.4% 떼기", note: "이자와 배당에 붙는 일반과세예요. 해마다 번 돈에서 뗀다고 봐요." },
        { value: "none", label: "세금 없이", note: "세금을 물리지 않는 상품이거나, 세금을 따로 따질 때 골라요." },
      ],
    },
  ],
  run,
  method: [
    "실제 수익률 = (1 + 세금을 뗀 수익률) ÷ (1 + 물가 상승률) − 1로 셈했어요. 둘을 그냥 빼는 것보다 정확해요.",
    "수익률과 물가 상승률이 해마다 같다고 봤어요. 실제로는 해마다 다르고, 내가 사는 물건의 값은 평균 물가와 다르게 움직일 수 있어요.",
    "세금은 해마다 번 돈에서 15.4%를 뗀다고 봤어요. 주식을 팔아 얻은 차익처럼 세금을 매기는 방식이 다른 수익은 '세금 없이'를 고르고 따로 따져 주세요.",
  ],
  myths: [
    { myth: "금리 3%에서 물가 2%를 빼면 실제로 1% 번다", fact: "세금을 먼저 떼야 해요. 연 3%에서 15.4%를 떼면 2.54%이고, 물가 2%를 빼면 실제로는 0.53%쯤이에요." },
    { myth: "원금이 보장되면 손해 볼 일이 없다", fact: "통장의 숫자는 줄지 않아도, 물가보다 덜 불어나면 그 돈으로 살 수 있는 것은 줄어요. 숫자가 아니라 값어치를 봐야 해요." },
    { myth: "물가 2%는 작아서 무시해도 된다", fact: "해마다 2%씩 오르면 10년 뒤에는 같은 돈으로 살 수 있는 것이 18%쯤 줄고, 20년 뒤에는 33%쯤 줄어요." },
  ],
  sources: [SOURCES.inflationTarget, SOURCES.incomeTax, SOURCES.localTax],
};
