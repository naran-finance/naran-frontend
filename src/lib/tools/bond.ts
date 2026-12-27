import { infoOf } from "./list.ts";
import { aboutWon, comma, floorWon, percent, readWon, won } from "./money.ts";
import { num, pick, rateField, wonField, yearsField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 채권 가격과 금리. 앞으로 받을 이자와 원금을 시장 금리로 할인해 더한 값이 가격이다.
 * 이자를 주는 날에 맞춰 금리를 나눠 쓴다(1년에 두 번 주면 금리의 절반으로 반년마다 할인).
 */

/** 채권의 값(끝수를 버리기 전). freq는 한 해에 이자를 주는 횟수다. */
export function bondPrice(face: number, couponPct: number, yieldPct: number, years: number, freq: number): number {
  const periods = Math.round(years * freq);
  const coupon = (face * couponPct) / 100 / freq;
  const rate = yieldPct / 100 / freq;
  let price = 0;
  for (let period = 1; period <= periods; period += 1) price += coupon / (1 + rate) ** period;
  return price + face / (1 + rate) ** periods;
}

/** 듀레이션(해). 돈을 받는 때를 그 돈의 지금 값으로 무게를 두어 평균한 값이다. */
export function bondDuration(face: number, couponPct: number, yieldPct: number, years: number, freq: number): number {
  const periods = Math.round(years * freq);
  const coupon = (face * couponPct) / 100 / freq;
  const rate = yieldPct / 100 / freq;
  let price = 0;
  let weighted = 0;
  for (let period = 1; period <= periods; period += 1) {
    const value = (coupon + (period === periods ? face : 0)) / (1 + rate) ** period;
    price += value;
    weighted += period * value;
  }
  return price > 0 ? weighted / price / freq : 0;
}

const FREQ_NAME: Record<string, string> = { "4": "3개월마다", "2": "6개월마다", "1": "1년마다" };
const half = (value: number) => Number(value.toFixed(1));

function run(values: Values) {
  const face = num(values, "face");
  const coupon = num(values, "coupon");
  const years = num(values, "years");
  const market = num(values, "market");
  const freq = Number(pick(values, "freq"));

  const exact = bondPrice(face, coupon, market, years, freq);
  const price = floorWon(exact);
  const lower = Math.max(0, market - 1);
  const up = bondPrice(face, coupon, market + 1, years, freq);
  const down = bondPrice(face, coupon, lower, years, freq);
  const upRate = (up / exact - 1) * 100;
  const downRate = (down / exact - 1) * 100;
  const duration = bondDuration(face, coupon, market, years, freq);
  const each = floorWon((face * coupon) / 100 / freq);
  const periods = Math.round(years * freq);
  // 견줄 채권: 만기만 다르고 나머지는 같다.
  const other = years === 1 ? 5 : 1;
  const from = Math.max(0, half(market - 3));
  const rates = Array.from({ length: 13 }, (_, index) => half(from + index * 0.5));
  const side = price === face ? "액면과 같은" : price < face ? `액면 ${readWon(face)}보다 싼` : `액면 ${readWon(face)}보다 비싼`;

  return {
    sentence: `표면금리 ${percent(coupon)}, 만기 ${years}년인 채권은 시장 금리가 ${percent(market)}일 때 ${side} ${aboutWon(price)}이고, 금리가 1%포인트 더 오르면 가격이 ${percent(Math.abs(upRate))} 내려요.`,
    stats: [
      { label: "채권 가격", value: won(price), note: `액면의 ${percent((exact / face) * 100)}` },
      { label: "금리가 1%포인트 오르면", value: percent(upRate), note: `${won(floorWon(up))}이 돼요` },
      { label: market >= 1 ? "금리가 1%포인트 내리면" : "금리가 0%까지 내리면", value: `+${percent(downRate)}`, note: `${won(floorWon(down))}이 돼요` },
      { label: "듀레이션", value: `${comma(duration, 2)}년`, note: "클수록 금리가 움직일 때 가격이 크게 변해요" },
    ],
    figure: {
      type: "LINE" as const, title: "시장 금리에 따른 채권 가격", unit: "원", money: true,
      labels: rates.map(rate => `${comma(rate, 1)}%`),
      series: [
        { name: `만기 ${years}년`, values: rates.map(rate => floorWon(bondPrice(face, coupon, rate, years, freq))) },
        { name: `만기 ${other}년`, values: rates.map(rate => floorWon(bondPrice(face, coupon, rate, other, freq))) },
      ],
      caption: "금리가 오르면 가격이 내려가요. 만기가 길수록 선이 가팔라서, 같은 금리 변화에도 가격이 더 크게 움직여요.",
    },
    steps: [
      `한 번에 받는 이자 = 액면 ${won(face)} × 표면금리 ${percent(coupon)} ÷ ${freq} = ${won(each)} (${FREQ_NAME[String(freq)]}, 모두 ${periods}번)`,
      `한 번마다 할인하는 금리 = 시장 금리 ${percent(market)} ÷ ${freq} = ${percent(market / freq, 4)}`,
      "가격 = 받을 이자마다 (1 + 할인 금리)^(받는 차례)로 나눈 값의 합 + 만기에 받는 액면을 같은 방법으로 나눈 값",
      `가격 = ${won(price)} (원 미만 버림)`,
      `듀레이션 = 돈을 받는 때를 그 돈의 지금 값으로 무게를 두어 평균한 값 = ${comma(duration, 2)}년`,
    ],
  };
}

export const bondTool: ToolDef = {
  ...infoOf("bond-price"),
  lead: "시장 금리가 오르내릴 때 이미 나온 채권의 가격이 얼마나 움직이는지 계산해요.",
  fields: [
    wonField("face", "액면 금액", 10_000_000),
    rateField("coupon", "표면금리 (연)", 3, { max: 30, help: "채권에 적힌 이자율이에요. 만기까지 바뀌지 않아요." }),
    yearsField("years", "남은 만기", 5),
    rateField("market", "시장 금리 (만기수익률, 연)", 4, {
      max: 30,
      assumed: "표면금리보다 1%포인트 높게 넣어, 금리가 오르면 가격이 액면 아래로 내려가는 것이 보이게 했어요. 지금 시장 금리로 바꿔 보세요.",
    }),
    {
      kind: "choice", id: "freq", label: "이자를 주는 주기", initial: "2",
      options: [
        { value: "4", label: "3개월마다" },
        { value: "2", label: "6개월마다" },
        { value: "1", label: "1년마다" },
      ],
    },
  ],
  run,
  method: [
    "이자를 주는 날에 맞춰 시장 금리를 나눠 할인했어요. 방금 이자를 받은 날의 가격이에요.",
    "이자를 받는 날 사이에 사고팔 때 주고받는 경과이자, 세금, 수수료는 넣지 않았어요.",
    "실제 시장 가격은 발행한 곳의 신용도와 거래가 얼마나 활발한지에 따라서도 달라져요.",
  ],
  myths: [
    { myth: "금리가 오르면 가진 채권의 이자도 올라서 좋다", fact: "이미 나온 채권의 이자는 그대로예요. 새로 나오는 채권이 이자를 더 주니까 내 채권은 값을 깎아야 팔려요. 그래서 가격이 내려가요." },
    { myth: "채권은 언제 팔아도 원금은 돌려받는다", fact: "만기 전에 팔면 그때의 금리에 따라 산 값보다 싸게 팔 수도 있어요. 만기까지 들고 있어도 발행한 곳이 갚지 못하면 손실이 나요." },
    { myth: "만기가 길든 짧든 금리의 영향은 같다", fact: "만기가 길수록 같은 금리 변화에 가격이 더 크게 움직여요. 그 민감한 정도를 나타낸 값이 듀레이션이에요." },
  ],
  sources: [],
};
