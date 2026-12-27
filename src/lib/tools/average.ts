import { parseLots, type Lot } from "./fields.ts";
import { infoOf } from "./list.ts";
import { comma, percent, won } from "./money.ts";
import { num, pick, wonField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/** 평균 단가. 여러 번 나눠 산 가격을 수량으로 무게를 두어 평균한다. */

export interface Bought {
  /** 산 수량의 합 */
  count: number;
  /** 산 금액의 합 */
  cost: number;
  /** 평균 단가. 산 것이 없으면 0이다. */
  average: number;
}

export function averagePrice(lots: Lot[]): Bought {
  const count = lots.reduce((sum, lot) => sum + lot.count, 0);
  const cost = lots.reduce((sum, lot) => sum + lot.price * lot.count, 0);
  return { count, cost, average: count > 0 ? cost / count : 0 };
}

/** 가격을 적는다. 원 미만이 있으면 둘째 자리까지 적는다. */
const price = (value: number) => `${comma(value, 2)}원`;

function run(values: Values) {
  // 빈 줄은 계산에서 뺀다.
  const lots = parseLots(pick(values, "lots")).filter(lot => lot.price > 0 && lot.count > 0);
  const now = num(values, "now");
  const { count, cost, average } = averagePrice(lots);
  const worth = now * count;
  const gain = worth - cost;
  const rate = cost > 0 ? (gain / cost) * 100 : 0;
  const need = now > 0 ? (average / now - 1) * 100 : 0;
  const bought = `모두 ${comma(count, 4)}주를 평균 ${price(average)}에 샀고, 지금 ${price(now)}이면`;
  const running = lots.map((_, index) => Math.round(averagePrice(lots.slice(0, index + 1)).average));

  return {
    sentence: Math.round(gain) === 0
      ? `${bought} 평균 단가와 같아서 손익이 없어요.`
      : gain < 0
        ? `${bought} ${won(-gain)} 손실(${percent(rate)})이라, 본전이 되려면 여기서 ${percent(need)} 올라야 해요.`
        : `${bought} ${won(gain)} 이익(+${percent(rate)})이에요.`,
    stats: [
      { label: "평균 단가", value: price(average), note: `${lots.length}번에 걸쳐 ${comma(count, 4)}주` },
      { label: "산 금액 합계", value: won(cost), note: `지금 값어치는 ${won(worth)}` },
      { label: "평가 손익", value: `${gain > 0 ? "+" : ""}${won(gain)}`, note: `산 금액의 ${gain > 0 ? "+" : ""}${percent(rate)}` },
      ...(gain < 0 ? [{ label: "본전까지 필요한 수익률", value: `+${percent(need)}`, note: "잃은 비율보다 더 올라야 해요" }] : []),
    ],
    figure: {
      type: "BARS" as const, title: "산 차례마다의 가격과 평균 단가", unit: "원", money: true,
      // 휴대폰에서도 한 줄에 들어가게 가로축에는 차례의 숫자만 적는다.
      labels: lots.map((_, index) => String(index + 1)),
      series: [
        { name: "그 차례에 산 가격", values: lots.map(lot => lot.price) },
        { name: "그때까지의 평균 단가", values: running },
      ],
      caption: "평균 단가는 산 가격을 그냥 평균한 값이 아니에요. 수량으로 무게를 두기 때문에 많이 산 가격 쪽으로 끌려가요.",
    },
    steps: [
      `산 금액 합계 = ${lots.map(lot => `${comma(lot.price, 2)} × ${comma(lot.count, 4)}`).join(" + ")} = ${won(cost)}`,
      `산 수량 합계 = ${lots.map(lot => comma(lot.count, 4)).join(" + ")} = ${comma(count, 4)}주`,
      `평균 단가 = ${won(cost)} ÷ ${comma(count, 4)}주 = ${price(average)}`,
      `평가 손익 = 지금 가격 ${price(now)} × ${comma(count, 4)}주 − ${won(cost)} = ${won(gain)}`,
      ...(gain < 0 ? [`본전까지 필요한 수익률 = 평균 단가 ${price(average)} ÷ 지금 가격 ${price(now)} − 1 = ${percent(need)}`] : []),
    ],
  };
}

export const averageTool: ToolDef = {
  ...infoOf("average-price"),
  lead: "여러 번 나눠 산 주식의 평균 단가와 지금 가격에서의 손익을 계산해요. 줄을 더해 더 샀을 때를 미리 볼 수 있어요.",
  fields: [
    {
      kind: "lots", id: "lots", label: "산 가격과 수량", initial: "70000x10-60000x10", unit: "원", max: 1_000_000_000,
      help: "산 차례대로 한 줄씩 넣어요. 더 살 가격과 수량을 줄로 더하면 평균 단가가 어떻게 바뀌는지 볼 수 있어요.",
    },
    wonField("now", "지금 가격", 62_000, { max: 1_000_000_000, adds: [1_000, 10_000] }),
  ],
  run,
  method: [
    "평균 단가 = 산 금액의 합 ÷ 산 수량의 합이에요. 증권사 화면의 평균 단가는 수수료를 넣거나 소수 자리를 다루는 방식에 따라 몇 원 다를 수 있어요.",
    "사고팔 때의 수수료와 세금은 넣지 않았어요. 중간에 판 것이 있으면 증권사마다 평균 단가를 다시 셈하는 방식이 달라요.",
  ],
  myths: [
    { myth: "더 사서 평균 단가를 낮추면 손실이 줄어든다", fact: "평균 단가가 내려갈 뿐 이미 난 손실 금액은 그대로예요. 더 넣은 돈만큼 같은 종목에 걸린 돈이 커져서, 더 떨어지면 손실도 커져요." },
    { myth: "평균 단가는 산 가격들을 더해 횟수로 나눈 값이다", fact: "수량이 다르면 달라요. 70,000원에 10주, 60,000원에 30주를 샀다면 평균 단가는 65,000원이 아니라 62,500원이에요." },
    { myth: "평균 단가만 낮추면 언젠가는 본전이 온다", fact: "가격이 돌아온다는 보장은 없어요. 더 살지 말지는 평균 단가가 아니라 지금 이 가격에 새로 살 만한지로 따져야 해요." },
  ],
  sources: [],
};
