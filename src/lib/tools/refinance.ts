import { infoOf } from "./list.ts";
import { schedule, type Repay } from "./loan.ts";
import { aboutWon, floorWon, percent, readMonths, readWon, won } from "./money.ts";
import { PREPAYMENT_FEE_MONTHS, SOURCES } from "./rules.ts";
import { MAX_MONTHS, monthsField, num, pick, rateField, timeline, wonField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 대출 갈아타기. 남은 원금을 같은 기간, 같은 방식으로 새 금리에 옮긴다고 보고
 * 달마다 아끼는 이자가 갈아타는 데 드는 돈(중도상환수수료와 그 밖의 비용)을 언제 넘는지 본다.
 */

/**
 * 중도상환수수료. 갚는 원금 × 수수료율 × (3년에서 남은 기간 ÷ 3년)으로 셈한다.
 * 대출받은 날부터 3년이 지나면 받을 수 없다(금융소비자 보호에 관한 법률 제20조).
 */
export function prepaymentFee(principal: number, feePct: number, usedMonths: number): number {
  const left = Math.max(0, PREPAYMENT_FEE_MONTHS - usedMonths);
  return floorWon(principal * (feePct / 100) * (left / PREPAYMENT_FEE_MONTHS));
}

export interface Refinance {
  /** 중도상환수수료 */
  fee: number;
  /** 갈아타는 데 드는 돈 전부 */
  costs: number;
  /** 갈아탄 뒤 쌓인 손익(아낀 이자 − 드는 돈). 0번째는 갈아탄 날이고 k번째는 k개월 뒤다. */
  net: number[];
  /** 손익이 처음 0을 넘는 달. 남은 기간 안에 없으면 null이다. */
  breakEven: number | null;
  /** 지금 대출과 새 대출의 첫 달 이자, 남은 기간의 이자 합계 */
  before: { first: number; interest: number };
  after: { first: number; interest: number };
}

export function refinance(principal: number, oldRate: number, newRate: number, months: number, how: Repay, feePct: number, usedMonths: number, otherCost: number): Refinance {
  const old = schedule(principal, oldRate, months, how);
  const fresh = schedule(principal, newRate, months, how);
  const fee = prepaymentFee(principal, feePct, usedMonths);
  const costs = fee + otherCost;
  const net = [0 - costs];
  let breakEven: number | null = null;
  for (let index = 0; index < months; index += 1) {
    net.push(net[index] + old[index].interest - fresh[index].interest);
    if (breakEven === null && net[index + 1] > 0) breakEven = index + 1;
  }
  const sum = (rows: typeof old) => rows.reduce((total, row) => total + row.interest, 0);
  return {
    fee, costs, net, breakEven,
    before: { first: old[0]?.interest ?? 0, interest: sum(old) },
    after: { first: fresh[0]?.interest ?? 0, interest: sum(fresh) },
  };
}

function run(values: Values) {
  const left = num(values, "amount");
  const rate = num(values, "rate");
  const next = num(values, "next");
  const months = num(values, "months");
  const used = num(values, "used");
  const feePct = num(values, "fee");
  const other = num(values, "cost");
  const how = pick(values, "how") as Repay;

  const result = refinance(left, rate, next, months, how, feePct, used, other);
  const { fee, costs, net, breakEven } = result;
  const saved = result.before.interest - result.after.interest;
  const final = net[net.length - 1];
  const { at, labels } = timeline(months);
  const move = `남은 ${readWon(left)}을 연 ${percent(rate)}에서 연 ${percent(next)}로 갈아타면`;

  const sentence = saved <= 0
    ? (final === 0
      ? "새 금리가 지금 금리와 같고 드는 돈도 없어서 갈아타도 달라지는 것이 없어요."
      : `새 금리가 지금 금리보다 낮지 않아서 갈아타면 남은 ${readMonths(months)} 동안 ${aboutWon(-final)}을 더 내요.`)
    : final <= 0
      ? `${move} 이자를 ${aboutWon(saved)} 아끼지만 드는 돈 ${aboutWon(costs)}이 더 커서, 남은 ${readMonths(months)} 안에는 이득이 없어요.`
      : costs === 0
        ? `${move} 드는 돈 없이 첫 달부터 이자가 줄어, 남은 ${readMonths(months)} 동안 모두 ${aboutWon(final)}을 아껴요.`
        : `${move} 드는 돈 ${aboutWon(costs)}을 ${breakEven}개월 만에 되찾고, 남은 ${readMonths(months)} 동안 모두 ${aboutWon(final)}을 아껴요.`;

  return {
    sentence,
    stats: [
      { label: final >= 0 ? "남은 기간에 아끼는 돈" : "남은 기간에 더 내는 돈", value: won(Math.abs(final)), note: `이자 차이 ${won(saved)}에서 드는 돈 ${won(costs)}을 뺀 값` },
      {
        label: "이득이 시작되는 때",
        value: breakEven === null ? "없어요" : costs === 0 ? "첫 달부터" : `${breakEven}개월 뒤`,
        note: breakEven === null ? "남은 기간 안에는 드는 돈을 되찾지 못해요" : costs === 0 ? "갈아타는 데 드는 돈이 없어요" : `${readMonths(breakEven)} 안에 대출을 다 갚거나 또 옮기면 손해예요`,
      },
      { label: "갈아타는 데 드는 돈", value: won(costs), note: used >= PREPAYMENT_FEE_MONTHS ? "대출받은 지 3년이 지나 중도상환수수료가 없어요" : `중도상환수수료 ${won(fee)}${other > 0 ? `, 그 밖의 비용 ${won(other)}` : ""}` },
      { label: "첫 달 이자", value: won(result.after.first), note: `지금은 ${won(result.before.first)}` },
    ],
    figure: {
      type: "LINE" as const, title: "갈아탄 뒤 쌓이는 손익", unit: "원", money: true,
      labels: ["갈아탄 날", ...labels],
      series: [{ name: "아낀 이자에서 드는 돈을 뺀 값", values: [net[0], ...at.map(month => net[month])] }],
      caption: breakEven === null
        ? "선이 0 위로 올라오지 않아요. 남은 기간 안에는 갈아타는 데 든 돈을 되찾지 못해요."
        : costs === 0 ? "드는 돈이 없어 처음부터 0 위에서 시작해요." : `드는 돈만큼 아래에서 시작해 ${breakEven}개월째에 0을 넘어요. 그 뒤로 벌어지는 만큼이 이득이에요.`,
    },
    steps: [
      `중도상환수수료 = 남은 원금 ${won(left)} × 수수료율 ${percent(feePct)} × (${PREPAYMENT_FEE_MONTHS} − ${Math.min(used, PREPAYMENT_FEE_MONTHS)})개월 ÷ ${PREPAYMENT_FEE_MONTHS}개월 = ${won(fee)} (원 미만 버림)`,
      `갈아타는 데 드는 돈 = 중도상환수수료 ${won(fee)} + 그 밖의 비용 ${won(other)} = ${won(costs)}`,
      `첫 달에 아끼는 이자 = 지금 대출의 이자 ${won(result.before.first)} − 새 대출의 이자 ${won(result.after.first)} = ${won(result.before.first - result.after.first)}`,
      `남은 기간의 이자 = 지금 대출 ${won(result.before.interest)}, 새 대출 ${won(result.after.interest)}, 차이 ${won(saved)}`,
      breakEven === null
        ? "이득이 시작되는 때 = 달마다 아낀 이자를 더해도 드는 돈을 넘지 못해요."
        : `이득이 시작되는 때 = 달마다 아낀 이자의 합이 드는 돈 ${won(costs)}을 처음 넘는 달 = ${breakEven}개월째`,
    ],
  };
}

export const refinanceTool: ToolDef = {
  ...infoOf("loan-refinance"),
  lead: "더 낮은 금리로 옮길 때 아끼는 이자와 갈아타는 데 드는 돈을 견줘, 언제부터 이득인지 계산해요.",
  fields: [
    wonField("amount", "남은 대출 원금", 100_000_000, { adds: [10_000_000, 100_000_000] }),
    monthsField("months", "남은 기간", 120, { adds: [12, 60] }),
    rateField("rate", "지금 금리 (연)", 5),
    rateField("next", "새 대출 금리 (연)", 4.2),
    monthsField("used", "대출받은 지", 12, { min: 0, max: MAX_MONTHS, adds: [6, 12], help: "3년(36개월)이 지났으면 중도상환수수료가 없어요." }),
    rateField("fee", "중도상환수수료율", 0.7, {
      max: 5,
      assumed: "예로 넣은 값이에요. 수수료율은 금융회사와 상품마다 달라서, 대출 약정서나 상품 설명서에 적힌 값으로 바꿔 주세요.",
    }),
    wonField("cost", "그 밖에 드는 돈", 0, { min: 0, adds: [100_000, 1_000_000], help: "인지세나 보증료처럼 새 대출을 받을 때 드는 돈이 있으면 넣어요." }),
    {
      kind: "choice", id: "how", label: "갚는 방식", initial: "level",
      options: [
        { value: "level", label: "원리금균등", note: "두 대출 모두 이 방식으로 갚는다고 봐요." },
        { value: "principal", label: "원금균등", note: "두 대출 모두 이 방식으로 갚는다고 봐요." },
        { value: "bullet", label: "만기일시", note: "두 대출 모두 이 방식으로 갚는다고 봐요." },
      ],
    },
  ],
  run,
  method: [
    "남은 원금을 같은 기간, 같은 방식으로 새 금리에 그대로 옮긴다고 봤어요. 기간을 늘리거나 금액을 바꾸면 결과가 달라져요.",
    "중도상환수수료는 갚는 원금 × 수수료율 × (3년에서 남은 기간 ÷ 3년)으로 셈했어요. 많은 곳이 이 방식을 날수로 계산하지만 금융회사와 상품에 따라 다를 수 있어요. 대출 기간이 3년보다 짧으면 그 기간으로 나누기도 해요.",
    "대출받은 날부터 3년이 지나면 중도상환수수료를 받을 수 없어요.",
    "두 금리가 끝까지 같다고 봤어요. 변동금리는 금리가 바뀔 때마다 결과가 달라져요. 새 대출의 우대 조건과 한도 심사는 넣지 않았어요.",
  ],
  myths: [
    { myth: "금리가 조금이라도 낮으면 갈아타는 것이 무조건 이득이다", fact: "갈아타는 데 드는 돈을 되찾을 때까지는 손해예요. 금리 차이가 작거나 남은 기간이 짧으면 끝까지 되찾지 못할 수도 있어요." },
    { myth: "중도상환수수료는 언제 갚아도 똑같다", fact: "시간이 갈수록 줄어들고, 대출받은 날부터 3년이 지나면 받을 수 없어요. 몇 달만 기다려도 드는 돈이 달라져요." },
    { myth: "매달 내는 돈이 줄면 그만큼 이득이다", fact: "기간을 늘려서 줄어든 것이라면 이자 합계는 오히려 늘 수 있어요. 매달 내는 돈이 아니라 이자 합계와 드는 돈을 함께 봐야 해요." },
  ],
  sources: [SOURCES.prepayment],
};
