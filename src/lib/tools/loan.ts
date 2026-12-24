import { aboutWon, comma, floorWon, percent, readMonths, readWon, won } from "./money.ts";
import { monthsField, num, rateField, timeline, wonField } from "./shared.ts";
import { infoOf } from "./list.ts";
import type { ToolDef, ToolTable, Values } from "./types.ts";

/** 대출을 갚는 세 가지 방식의 달마다 내는 돈. 달 단위로 계산하고 금리는 끝까지 같다고 본다. */

/** level: 원리금균등, principal: 원금균등, bullet: 만기일시 */
export type Repay = "level" | "principal" | "bullet";

export const REPAY_NAME: Record<Repay, string> = { level: "원리금균등", principal: "원금균등", bullet: "만기일시" };

export interface Payment {
  /** 1부터 세는 회차 */
  month: number;
  /** 그 달에 내는 돈(원금 + 이자) */
  pay: number;
  principal: number;
  interest: number;
  /** 내고 난 뒤 남은 원금 */
  balance: number;
}

/**
 * 원리금균등으로 달마다 내는 돈. 원 미만은 버리고, 모자란 끝수는 마지막 달에 맞춘다.
 *   원금 × 달 금리 ÷ (1 − (1 + 달 금리)^−개월 수)
 */
export function levelPayment(principal: number, ratePct: number, months: number): number {
  const rate = ratePct / 100 / 12;
  if (!(principal > 0) || !(months > 0)) return 0;
  return floorWon(rate === 0 ? principal / months : (principal * rate) / (1 - (1 + rate) ** -months));
}

/** 달마다의 상환 표. 이자는 남은 원금 × 달 금리이고 원 미만을 버린다. */
export function schedule(principal: number, ratePct: number, months: number, how: Repay): Payment[] {
  const rate = ratePct / 100 / 12;
  const rows: Payment[] = [];
  if (!(principal > 0) || !(months > 0)) return rows;
  const level = levelPayment(principal, ratePct, months);
  const even = floorWon(principal / months);
  let balance = principal;
  for (let month = 1; month <= months; month += 1) {
    const interest = floorWon(balance * rate);
    const last = month === months;
    const part = last ? balance
      : how === "bullet" ? 0
      : how === "principal" ? even
      // 금리가 아주 높아 이자가 내는 돈보다 크면 원금은 줄지 않는다.
      : Math.min(balance, Math.max(0, level - interest));
    balance -= part;
    rows.push({ month, pay: part + interest, principal: part, interest, balance });
  }
  return rows;
}

export interface RepaySummary {
  first: number;
  last: number;
  /** 가장 많이 내는 달의 금액 */
  highest: number;
  interest: number;
  /** 원금과 이자를 모두 더한 돈 */
  total: number;
}

export function summarize(rows: Payment[]): RepaySummary {
  const interest = rows.reduce((sum, row) => sum + row.interest, 0);
  const principal = rows.reduce((sum, row) => sum + row.principal, 0);
  return {
    first: rows[0]?.pay ?? 0,
    last: rows[rows.length - 1]?.pay ?? 0,
    highest: Math.max(0, ...rows.map(row => row.pay)),
    interest,
    total: principal + interest,
  };
}

const METHODS: Repay[] = ["level", "principal", "bullet"];

function table(how: Repay, rows: Payment[]): ToolTable {
  return {
    title: REPAY_NAME[how],
    columns: ["회차", "내는 돈", "원금", "이자", "남은 원금"],
    rows: rows.map(row => [`${row.month}회`, comma(row.pay), comma(row.principal), comma(row.interest), comma(row.balance)]),
    note: "단위는 원이에요.",
  };
}

function run(values: Values) {
  const principal = num(values, "amount");
  const rate = num(values, "rate");
  const months = num(values, "months");
  const plans = METHODS.map(how => {
    const rows = schedule(principal, rate, months, how);
    return { how, rows, sum: summarize(rows) };
  });
  const [level, even, bullet] = plans;
  const { at, labels } = timeline(months);
  const saved = bullet.sum.interest - even.sum.interest;

  return {
    sentence: rate > 0 && months > 1
      ? `${readWon(principal)}을 연 ${percent(rate)}로 ${readMonths(months)} 동안 갚으면 원리금균등은 매달 ${won(level.sum.first)}씩 내고, 이자 합계는 원금균등이 ${aboutWon(even.sum.interest)}으로 가장 적고 만기일시가 ${aboutWon(bullet.sum.interest)}으로 가장 많아요.`
      : rate > 0
        ? `${readWon(principal)}을 연 ${percent(rate)}로 한 달 뒤에 갚으면 어느 방식이든 원금에 이자 ${won(level.sum.interest)}을 더해 한 번에 내요.`
        : `금리가 0%라 어느 방식이든 이자 없이 원금 ${readWon(principal)}만 갚아요.`,
    stats: [
      { label: "원리금균등", value: `매달 ${won(level.sum.first)}`, note: `이자 합계 ${won(level.sum.interest)}. 매달 내는 돈이 같아요.` },
      { label: "원금균등", value: `첫 달 ${won(even.sum.first)}`, note: `마지막 달 ${won(even.sum.last)}, 이자 합계 ${won(even.sum.interest)}. 갈수록 줄어요.` },
      { label: "만기일시", value: `매달 ${won(bullet.sum.first)}`, note: `마지막 달에 원금 ${readWon(principal)}, 이자 합계 ${won(bullet.sum.interest)}` },
    ],
    figure: {
      type: "LINE" as const, title: "남은 원금", unit: "원", money: true,
      labels: ["처음", ...labels],
      series: plans.map(plan => ({ name: REPAY_NAME[plan.how], values: [principal, ...at.map(month => plan.rows[month - 1].balance)] })),
      caption: saved > 0
        ? `원금이 빨리 줄수록 이자를 덜 내요. 원금균등은 만기일시보다 이자를 ${aboutWon(saved)} 덜 내는 대신 처음에 내는 돈이 커요.`
        : "금리가 0%라 어느 방식이든 이자가 없어요.",
    },
    steps: [
      `달 금리 = 연 ${percent(rate)} ÷ 12 = ${percent(rate / 12, 4)}`,
      `달마다 이자 = 남은 원금 × 달 금리 (원 미만 버림)`,
      `원리금균등: 매달 내는 돈 = 원금 × 달 금리 ÷ (1 − (1 + 달 금리)^−${months}) = ${won(level.sum.first)}. 여기서 이자를 뺀 나머지가 원금을 갚아요.`,
      `원금균등: 매달 원금 = ${won(principal)} ÷ ${months} = ${won(floorWon(principal / months))}. 여기에 그 달의 이자를 더해 내요.`,
      `만기일시: 매달 이자 ${won(bullet.sum.first)}만 내고 마지막 달에 원금 ${won(principal)}을 함께 갚아요.`,
      `이자 합계: 원리금균등 ${won(level.sum.interest)}, 원금균등 ${won(even.sum.interest)}, 만기일시 ${won(bullet.sum.interest)}`,
    ],
    tables: plans.map(plan => table(plan.how, plan.rows)),
  };
}

export const loanTool: ToolDef = {
  ...infoOf("loan-repayment"),
  lead: "같은 돈을 같은 금리로 빌려도 갚는 방식에 따라 매달 내는 돈과 이자 합계가 달라져요. 세 가지 방식을 한 번에 견줘요.",
  fields: [
    wonField("amount", "빌리는 돈", 100_000_000, { adds: [10_000_000, 100_000_000] }),
    rateField("rate", "금리 (연)", 4.5, { help: "대출 약정서에 적힌 금리를 넣어요. 변동금리라면 지금 금리를 넣어요." }),
    monthsField("months", "갚는 기간", 120, { adds: [12, 60] }),
  ],
  run,
  method: [
    "달 단위로 이자를 계산해요. 금융회사는 날수로 계산해서 달의 길이에 따라 조금씩 달라요.",
    "금리가 끝까지 같다고 봐요. 변동금리 대출은 금리가 바뀔 때마다 내는 돈이 달라져요.",
    "이자만 내는 거치 기간, 중도상환, 수수료와 인지세는 넣지 않았어요.",
    "이자와 원리금균등의 매달 내는 돈은 원 미만을 버리고, 남는 끝수는 마지막 달에 맞춰요.",
  ],
  myths: [
    { myth: "원리금균등은 매달 내는 돈이 같으니 이자도 매달 같다", fact: "내는 돈은 같아도 속은 달라요. 처음에는 남은 원금이 많아 이자가 큰 몫을 차지하고, 갈수록 원금을 갚는 몫이 커져요. 표에서 원금과 이자 칸을 견줘 보세요." },
    { myth: "만기일시는 매달 내는 돈이 가장 적으니 가장 싸다", fact: "원금이 줄지 않아 이자 합계는 가장 많아요. 매달의 부담과 전체 비용은 다른 이야기예요." },
    { myth: "원금균등이 이자가 적으니 누구에게나 맞다", fact: "이자 합계는 가장 적지만 처음 몇 해에 내는 돈이 가장 커요. 그 돈을 무리 없이 낼 수 있는지가 먼저예요." },
  ],
  sources: [],
};
