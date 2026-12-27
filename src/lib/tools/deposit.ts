import { floorWon, percent, readMonths, readWon, won } from "./money.ts";
import { SOURCES, overLimitNote, taxKind, taxLines, taxPercent, withhold, type TaxKind } from "./rules.ts";
import { monthsField, num, pick, rateField, taxField, wonField } from "./shared.ts";
import { infoOf } from "./list.ts";
import type { ToolDef, Values } from "./types.ts";

/** 한 번에 맡기는 예금의 이자. 달 단위로 계산한다. */

export type Compounding = "simple" | "monthly";

export interface DepositResult {
  /** 세금을 떼기 전 이자 */
  gross: number;
  tax: number;
  /** 세금을 뗀 이자 */
  net: number;
  /** 만기에 받는 돈(원금 + 세후 이자) */
  payout: number;
}

/**
 * 단리는 원금에만, 월복리는 달마다 이자를 원금에 더해 계산한다.
 *   단리 이자 = 원금 × 연 금리 × 개월 수 ÷ 12
 *   월복리 이자 = 원금 × ((1 + 연 금리 ÷ 12)^개월 수 − 1)
 */
export function depositInterest(principal: number, ratePct: number, months: number, how: Compounding): number {
  const rate = ratePct / 100;
  if (!(principal > 0) || !(rate > 0) || !(months > 0)) return 0;
  return floorWon(how === "simple" ? principal * rate * (months / 12) : principal * ((1 + rate / 12) ** months - 1));
}

export function deposit(principal: number, ratePct: number, months: number, how: Compounding, kind: TaxKind): DepositResult {
  const gross = depositInterest(principal, ratePct, months, how);
  const tax = withhold(gross, kind).total;
  return { gross, tax, net: gross - tax, payout: principal + gross - tax };
}

const HOW_NAME: Record<Compounding, string> = { simple: "단리", monthly: "월복리" };

function run(values: Values) {
  const principal = num(values, "amount");
  const rate = num(values, "rate");
  const months = num(values, "months");
  const how = pick(values, "how") as Compounding;
  const kind = taxKind(pick(values, "tax"));
  const mine = deposit(principal, rate, months, how, kind);
  const simple = deposit(principal, rate, months, "simple", kind);
  const compound = deposit(principal, rate, months, "monthly", kind);
  const share = taxPercent(kind);
  const formula = how === "simple"
    ? `세전 이자 = 원금 ${won(principal)} × 연 ${percent(rate)} × ${months}개월 ÷ 12 = ${won(mine.gross)} (원 미만 버림)`
    : `세전 이자 = 원금 ${won(principal)} × ((1 + 연 ${percent(rate)} ÷ 12)^${months} − 1) = ${won(mine.gross)} (원 미만 버림)`;
  const taxSay = mine.tax > 0 ? `세금 ${won(mine.tax)}을 떼고 ` : "";

  return {
    sentence: `${readWon(principal)}을 연 ${percent(rate)}(${HOW_NAME[how]})로 ${readMonths(months)} 맡기면 ${taxSay}이자 ${won(mine.net)}을 받아, 만기에 모두 ${won(mine.payout)}을 찾아요.`,
    stats: [
      { label: "세후 이자", value: won(mine.net), note: share > 0 ? `세금 ${percent(share)}를 뗀 뒤` : "떼는 세금 없음" },
      { label: "만기에 받는 돈", value: won(mine.payout), note: "원금에 세후 이자를 더한 금액" },
      { label: "세전 이자", value: won(mine.gross), note: `세금 ${won(mine.tax)}` },
    ],
    figure: {
      type: "BARS" as const, title: "단리와 월복리의 이자", unit: "원", money: true,
      labels: ["단리", "월복리"],
      series: [
        { name: "세전 이자", values: [simple.gross, compound.gross] },
        { name: "세후 이자", values: [simple.net, compound.net] },
      ],
      caption: compound.gross === simple.gross
        ? "이 조건에서는 단리와 월복리의 이자가 같아요."
        : `같은 금리와 기간이면 월복리가 세전 이자로 ${won(compound.gross - simple.gross)} 더 많아요. 기간이 길수록 차이가 커져요.`,
    },
    steps: [
      formula,
      ...taxLines(mine.gross, kind),
      `세후 이자 = ${won(mine.gross)} − ${won(mine.tax)} = ${won(mine.net)}`,
      `만기에 받는 돈 = 원금 ${won(principal)} + 세후 이자 ${won(mine.net)} = ${won(mine.payout)}`,
    ],
    cautions: overLimitNote(mine.gross, "이자"),
  };
}

export const depositTool: ToolDef = {
  ...infoOf("deposit-interest"),
  lead: "목돈을 한 번에 맡겼을 때 만기에 받는 이자를 세금까지 떼고 계산해요.",
  fields: [
    wonField("amount", "맡기는 돈", 10_000_000),
    rateField("rate", "금리 (연)", 3, { help: "상품 설명서에 적힌 약정 금리를 넣어요. 우대 금리를 받는다면 더한 값을 넣어요." }),
    monthsField("months", "맡기는 기간", 12),
    {
      kind: "choice", id: "how", label: "이자 계산 방식", initial: "simple",
      options: [
        { value: "simple", label: "단리", note: "원금에만 이자가 붙어요. 정기예금은 대부분 단리예요." },
        { value: "monthly", label: "월복리", note: "달마다 붙은 이자가 원금에 더해져 다음 달 이자를 낳아요." },
      ],
    },
    taxField(),
  ],
  run,
  method: [
    "달 단위로 계산해요. 은행은 맡긴 날부터 만기일 전날까지의 날수로 계산해서, 달의 길이에 따라 몇십 원에서 몇백 원이 다를 수 있어요.",
    "이자는 원 미만을, 세금은 세금마다 10원 미만을 버려요. 끝수를 다루는 차례는 금융회사마다 조금 달라요.",
    "만기 전에 해지하면 약정 금리보다 낮은 중도해지 금리가 적용돼요. 이 계산에는 넣지 않았어요.",
  ],
  myths: [
    { myth: "연 3%면 얼마를 맡기든 원금의 3%가 통장에 들어온다", fact: "받을 때 세금 15.4%를 먼저 떼요. 1,000만 원을 1년 맡기면 이자 30만 원 가운데 46,200원이 세금이고 253,800원이 들어와요." },
    { myth: "복리 예금은 단리보다 훨씬 많이 붙는다", fact: "1~2년짜리에서는 차이가 작아요. 연 3%로 1,000만 원을 1년 맡기면 월복리가 세전으로 4,159원 많을 뿐이에요. 복리의 힘은 기간이 길 때 나타나요." },
    { myth: "6개월짜리 연 3% 예금은 이자가 3% 붙는다", fact: "금리는 1년 기준이에요. 6개월이면 그 절반인 1.5%가 붙고, 거기서 다시 세금을 떼요." },
  ],
  sources: [SOURCES.incomeTax, SOURCES.localTax, SOURCES.taxBreaks, SOURCES.ruralTax, SOURCES.rounding],
};
