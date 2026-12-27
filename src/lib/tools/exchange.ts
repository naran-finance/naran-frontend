import { infoOf } from "./list.ts";
import { comma, floorWon, percent, readWon, round, won } from "./money.ts";
import { num, rateField, wonField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 환전 비용. 살 때 환율은 매매기준율에 수수료율(스프레드)을 얹은 값이고,
 * 환율 우대는 환율 전체가 아니라 이 수수료를 깎아 준다.
 */

export interface Exchanged {
  /** 우대를 받은 뒤의 수수료율(%) */
  feePct: number;
  /** 살 때 환율과 팔 때 환율 */
  buy: number;
  sell: number;
  /** 받는 외화. 소수 둘째 자리 아래는 버린다. */
  got: number;
  /** 매매기준율로 바꿨을 때보다 덜 받은 만큼을 원화로 본 값 */
  cost: number;
  /** 받은 외화를 바로 다시 원화로 바꾸면 돌아오는 돈 */
  back: number;
}

export function exchange(amount: number, base: number, spreadPct: number, prefPct: number): Exchanged {
  const fee = (spreadPct / 100) * (1 - prefPct / 100);
  const buy = base * (1 + fee);
  const sell = base * (1 - fee);
  const got = Math.floor((amount / buy) * 100 + 1e-6) / 100;
  return { feePct: fee * 100, buy, sell, got, cost: round((amount * fee) / (1 + fee)), back: floorWon(got * sell) };
}

/** 그림에 늘 보여 주는 우대율 */
const MARKS = [0, 30, 50, 70, 90, 100];

function run(values: Values) {
  const amount = num(values, "amount");
  const base = num(values, "base");
  const spread = num(values, "spread");
  const pref = num(values, "pref");

  const mine = exchange(amount, base, spread, pref);
  const plain = exchange(amount, base, spread, 0);
  const marks = [...new Set([...MARKS, pref])].sort((a, b) => a - b);
  const lost = amount - mine.back;

  return {
    sentence: mine.cost === 0
      ? `${readWon(amount)}을 매매기준율 ${comma(base, 2)}원 그대로 바꿔 ${comma(mine.got, 2)}달러를 받고, 환전 비용은 없어요.`
      : `${readWon(amount)}을 매매기준율 ${comma(base, 2)}원에 우대 ${percent(pref)}로 바꾸면 ${comma(mine.got, 2)}달러를 받고, 환전 비용으로 ${won(mine.cost)}을 내는 셈이에요.`,
    stats: [
      { label: "받는 달러", value: `${comma(mine.got, 2)}달러`, note: `살 때 환율 1달러에 ${comma(mine.buy, 2)}원` },
      { label: "환전 비용", value: won(mine.cost), note: `바꿀 돈의 ${percent(amount > 0 ? (mine.cost / amount) * 100 : 0)}` },
      { label: "우대가 없었다면", value: won(plain.cost), note: plain.cost > mine.cost ? `우대로 ${won(plain.cost - mine.cost)}을 아꼈어요` : "우대를 받지 않았어요" },
      { label: "바로 다시 원화로 바꾸면", value: won(mine.back), note: `환율이 그대로여도 ${won(lost)}이 줄어요` },
    ],
    figure: {
      type: "BARS" as const, title: "우대율에 따른 환전 비용", unit: "원", money: true,
      labels: marks.map(mark => `${comma(mark)}%`),
      series: [{ name: "환전 비용", values: marks.map(mark => exchange(amount, base, spread, mark).cost) }],
      caption: "우대율이 높을수록 비용이 줄어요. 우대 100%면 매매기준율 그대로 바꾸는 것이에요.",
    },
    steps: [
      `내는 수수료율 = 수수료율 ${percent(spread)} × (1 − 우대율 ${percent(pref)}) = ${percent(mine.feePct, 4)}`,
      `살 때 환율 = 매매기준율 ${comma(base, 2)}원 × (1 + ${percent(mine.feePct, 4)}) = ${comma(mine.buy, 2)}원`,
      `받는 달러 = ${won(amount)} ÷ ${comma(mine.buy, 2)}원 = ${comma(mine.got, 2)}달러 (소수 둘째 자리 아래 버림)`,
      `환전 비용 = 바꿀 돈 × 내는 수수료율 ÷ (1 + 내는 수수료율) = ${won(mine.cost)}`,
      `팔 때 환율 = 매매기준율 × (1 − ${percent(mine.feePct, 4)}) = ${comma(mine.sell, 2)}원. 받은 달러를 바로 팔면 ${won(mine.back)}`,
    ],
  };
}

export const exchangeTool: ToolDef = {
  ...infoOf("exchange-cost"),
  lead: "원화를 외화로 바꿀 때 매매기준율과 실제로 바꾸는 환율의 차이가 얼마의 비용인지 계산해요.",
  fields: [
    wonField("amount", "바꿀 돈", 1_000_000, { adds: [100_000, 1_000_000] }),
    {
      kind: "number", as: "plain", id: "base", label: "매매기준율 (1달러)", unit: "원", initial: 1400, min: 0.01, max: 1_000_000, decimals: 2,
      assumed: "환율은 날마다 달라서 보기 쉬운 값으로 넣었어요. 지금 고시된 매매기준율로 바꿔 주세요. 다른 통화도 그 통화의 기준율을 넣으면 같은 방식으로 계산돼요.",
    },
    rateField("spread", "환전 수수료율 (스프레드)", 1.75, {
      max: 20,
      assumed: "달러 현찰을 살 때 흔히 붙는 수준으로 넣었어요. 통화, 금융회사, 현찰인지 송금인지에 따라 달라요.",
    }),
    {
      kind: "number", as: "plain", id: "pref", label: "환율 우대율", unit: "%", initial: 50, min: 0, max: 100, decimals: 0, adds: [10],
      help: "우대는 환율 전체가 아니라 수수료에 적용돼요. 90% 우대면 수수료의 10%만 내요.",
    },
  ],
  run,
  method: [
    "살 때 환율 = 매매기준율 × (1 + 수수료율 × (1 − 우대율))로 셈했어요. 금융회사는 통화마다 수수료율을 따로 정하고, 금액으로 정해 두는 곳도 있어요.",
    "현찰, 송금, 외화 계좌, 여행자 카드에 따라 수수료율과 우대가 달라요. 내는 곳의 고시 환율을 확인해 주세요.",
    "환전 비용은 매매기준율로 바꿨을 때와 견준 값이에요. 받는 외화의 소수 자리를 다루는 방식은 금융회사마다 달라요.",
  ],
  myths: [
    { myth: "환율 우대 90%는 환율을 90% 깎아 준다는 뜻이다", fact: "환율이 아니라 수수료의 90%를 깎아 줘요. 수수료율이 1.75%라면 0.175%만 내는 것이고, 환율 자체는 매매기준율보다 조금 비싸요." },
    { myth: "뉴스에 나오는 환율로 바꿀 수 있다", fact: "뉴스의 환율은 기준이 되는 매매기준율이에요. 살 때는 그보다 비싸게, 팔 때는 그보다 싸게 바꿔요. 그 차이가 환전 비용이에요." },
    { myth: "수수료 1%대는 작아서 신경 쓸 것이 없다", fact: "바꿀 때 한 번, 다시 바꿀 때 또 한 번 내요. 수수료율 1.75%로 우대 없이 왕복하면 환율이 그대로여도 3.4%쯤 줄어요." },
  ],
  sources: [],
};
