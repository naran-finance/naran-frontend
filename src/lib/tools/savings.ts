import { comma, floorWon, percent, readMonths, readWon, won } from "./money.ts";
import { SOURCES, overLimitNote, taxKind, taxLines, taxPercent, withhold } from "./rules.ts";
import type { Compounding } from "./deposit.ts";
import { monthsField, num, pick, rateField, taxField, wonField } from "./shared.ts";
import { infoOf } from "./list.ts";
import type { ToolDef, Values } from "./types.ts";

/** 매달 같은 돈을 넣는 적금의 이자. 달 단위로 계산하고, 달마다 첫날에 넣는다고 본다. */

/**
 * k번째로 넣은 돈에 붙는 이자(k는 1부터). 먼저 넣은 돈일수록 이자가 붙는 달이 많다.
 *   단리: 넣는 돈 × 연 금리 ÷ 12 × 남은 개월 수
 *   월복리: 넣는 돈 × ((1 + 연 금리 ÷ 12)^남은 개월 수 − 1)
 */
export function interestOfDeposit(monthly: number, ratePct: number, months: number, order: number, how: Compounding): number {
  const rate = ratePct / 100 / 12;
  const left = months - order + 1;
  if (!(monthly > 0) || !(rate > 0) || !(left > 0)) return 0;
  return how === "simple" ? monthly * rate * left : monthly * ((1 + rate) ** left - 1);
}

/**
 * 만기까지 붙는 세전 이자.
 *   단리: 넣는 돈 × 연 금리 ÷ 12 × 개월 수 × (개월 수 + 1) ÷ 2
 *   월복리: 넣는 돈 × (1 + 달 금리) × ((1 + 달 금리)^개월 수 − 1) ÷ 달 금리 − 넣은 돈 합계
 */
export function savingsInterest(monthly: number, ratePct: number, months: number, how: Compounding): number {
  const rate = ratePct / 100 / 12;
  if (!(monthly > 0) || !(rate > 0) || !(months > 0)) return 0;
  if (how === "simple") return floorWon(monthly * rate * (months * (months + 1)) / 2);
  return floorWon(monthly * (1 + rate) * (((1 + rate) ** months - 1) / rate) - monthly * months);
}

/** 넣은 달마다 이자가 붙는 개월 수를 더하는 줄. 12개월이면 12 + 11 + … + 1 = 78이다. */
function monthSum(months: number): string {
  if (months === 1) return "이자가 붙는 개월 수 = 1";
  const terms = months === 2 ? "2 + 1" : `${months} + ${months - 1} + … + 1`;
  return `이자가 붙는 개월 수의 합 = ${terms} = ${months} × ${months + 1} ÷ 2 = ${comma((months * (months + 1)) / 2)}`;
}

/** 그림에 찍는 점의 가장 많은 수 */
const MAX_POINTS = 60;

function run(values: Values) {
  const monthly = num(values, "monthly");
  const rate = num(values, "rate");
  const months = num(values, "months");
  const how = pick(values, "how") as Compounding;
  const kind = taxKind(pick(values, "tax"));

  const paid = monthly * months;
  const gross = savingsInterest(monthly, rate, months, how);
  const tax = withhold(gross, kind).total;
  const net = gross - tax;
  // 넣은 돈 전부가 처음부터 끝까지 들어 있었다고 잘못 셈한 이자
  const naive = floorWon(paid * (rate / 100) * (months / 12));
  const share = taxPercent(kind);
  const sum = (months * (months + 1)) / 2;

  const step = Math.ceil(months / MAX_POINTS);
  const orders: number[] = [];
  for (let order = 1; order <= months; order += step) orders.push(order);
  // 적금 이자가 "넣은 돈 × 금리"보다 적은 까닭을 숫자로 말한다. 한 달짜리는 둘이 같아 견주지 않는다.
  const less = gross > 0 && naive > gross;
  const ratio = less ? (gross / naive) * 100 : 100;
  const ratioSay = ratio >= 45 && ratio <= 58 ? "절반쯤" : `${percent(ratio, 0)}쯤`;
  const lead = `매달 ${readWon(monthly)}씩 연 ${percent(rate)}로 ${readMonths(months)} 넣으면`;

  return {
    sentence: less
      ? `${lead} 세전 이자가 ${won(gross)}으로, ${readWon(paid)}을 처음부터 한 번에 맡겼을 때 붙는 ${won(naive)}의 ${ratioSay}이고 ${tax > 0 ? `세금을 떼면 ${won(net)}을 받아요` : "세금 없이 그대로 받아요"}.`
      : `${lead} ${tax > 0 ? "세금을 떼고 " : ""}이자가 ${won(net)}이에요.`,
    stats: [
      { label: "세후 이자", value: won(net), note: share > 0 ? `세전 ${won(gross)}에서 세금 ${won(tax)}` : "떼는 세금 없음" },
      { label: "만기에 받는 돈", value: won(paid + net), note: `넣은 돈 ${readWon(paid)}에 세후 이자를 더한 금액` },
      { label: "넣은 돈에 견준 세후 이자", value: percent(paid > 0 ? (net / paid) * 100 : 0), note: `금리는 연 ${percent(rate)}지만 넣은 돈 전체로 보면 이만큼 불어요` },
    ],
    figure: {
      type: months <= 12 ? "BARS" as const : "LINE" as const,
      title: "몇 번째에 넣었는지에 따라 붙는 이자(세전)", unit: "원", money: true,
      // 휴대폰에서도 한 줄에 들어가게 가로축에는 차례의 숫자만 적는다.
      labels: orders.map(String),
      series: [{ name: "그 차례에 넣은 돈에 붙는 이자", values: orders.map(order => floorWon(interestOfDeposit(monthly, rate, months, order, how))) }],
      caption: months > 1
        ? `첫 달에 넣은 돈은 ${months}개월 동안, 마지막 달에 넣은 돈은 1개월 동안만 이자가 붙어요. 그래서 같은 돈을 처음부터 한 번에 맡겼을 때보다 이자가 훨씬 적어요.`
        : "한 달만 넣으면 그 돈에 한 달 치 이자가 붙어요.",
    },
    steps: [
      `넣는 돈 합계 = ${won(monthly)} × ${months}개월 = ${won(paid)}`,
      how === "simple"
        ? monthSum(months)
        : `달 금리 = 연 ${percent(rate)} ÷ 12 = ${percent(rate / 12, 4)}`,
      how === "simple"
        ? `세전 이자 = 매달 넣는 돈 ${won(monthly)} × 연 ${percent(rate)} ÷ 12 × ${comma(sum)} = ${won(gross)} (원 미만 버림)`
        : `세전 이자 = 달마다 넣은 돈이 만기까지 월복리로 불어난 금액의 합 − 넣는 돈 합계 = ${won(gross)} (원 미만 버림)`,
      ...taxLines(gross, kind),
      `세후 이자 = ${won(gross)} − ${won(tax)} = ${won(net)}`,
      `만기에 받는 돈 = 넣는 돈 합계 ${won(paid)} + 세후 이자 ${won(net)} = ${won(paid + net)}`,
    ],
    cautions: overLimitNote(gross, "이자"),
  };
}

export const savingsTool: ToolDef = {
  ...infoOf("savings-interest"),
  lead: "매달 같은 돈을 넣는 적금이 만기에 주는 이자를 세금까지 떼고 계산해요. 적금의 이자가 금리보다 적어 보이는 까닭도 알 수 있어요.",
  fields: [
    wonField("monthly", "매달 넣는 돈", 300_000, { adds: [100_000, 500_000] }),
    rateField("rate", "금리 (연)", 5, { help: "상품 설명서에 적힌 약정 금리를 넣어요. 우대 금리를 받는다면 더한 값을 넣어요." }),
    monthsField("months", "넣는 기간", 12),
    {
      kind: "choice", id: "how", label: "이자 계산 방식", initial: "simple",
      options: [
        { value: "simple", label: "단리", note: "넣은 돈마다 들어 있던 기간만큼 이자가 붙어요. 적금은 대부분 단리예요." },
        { value: "monthly", label: "월복리", note: "달마다 붙은 이자가 원금에 더해져 다음 달 이자를 낳아요." },
      ],
    },
    taxField(),
  ],
  run,
  method: [
    "달마다 첫날에 넣고, 달 단위로 이자를 계산해요. 은행은 넣은 날부터 만기일 전날까지의 날수로 계산해서 몇십 원에서 몇백 원이 다를 수 있어요.",
    "넣기로 한 날보다 늦게 넣으면 만기가 미뤄지거나 이자가 줄어요. 이 계산은 한 번도 늦지 않았다고 봐요.",
    "이자는 원 미만을, 세금은 세금마다 10원 미만을 버려요. 끝수를 다루는 차례는 금융회사마다 조금 달라요.",
  ],
  myths: [
    { myth: "연 5% 적금에 1년 동안 360만 원을 넣으면 이자가 18만 원이다", fact: "세전 이자는 97,500원이에요. 첫 달에 넣은 30만 원만 12개월 치 이자를 받고, 마지막 달에 넣은 30만 원은 한 달 치만 받기 때문이에요. 세금을 떼면 82,490원이 남아요." },
    { myth: "적금 금리가 예금 금리보다 높으면 적금이 더 많이 번다", fact: "이미 목돈이 있다면 사정이 달라요. 같은 돈을 1년 동안 굴릴 때 적금의 이자는 같은 금리 예금의 절반쯤이라, 금리가 아니라 받는 이자 금액으로 견줘야 해요." },
    { myth: "금리가 아주 높은 적금이면 이자도 크다", fact: "금리가 높아도 매달 넣을 수 있는 돈이 적거나 기간이 짧으면 이자 금액은 작아요. 금리와 함께 넣을 수 있는 한도와 기간을 넣어 금액을 확인해 보세요." },
  ],
  sources: [SOURCES.incomeTax, SOURCES.localTax, SOURCES.taxBreaks, SOURCES.ruralTax, SOURCES.rounding],
};
