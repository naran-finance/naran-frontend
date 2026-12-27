import { infoOf } from "./list.ts";
import { percent, readWon, won } from "./money.ts";
import { FINANCIAL_INCOME_LIMIT, INCOME_TAX_RATE, SOURCES, overLimitNote, taxKind, taxLines, withhold, withholdForeign } from "./rules.ts";
import { num, pick, rateField, wonField } from "./shared.ts";
import type { ToolDef, Values } from "./types.ts";

/**
 * 배당 세후 수령액. 국내 주식은 받을 때 15.4%를 떼고,
 * 해외 주식은 현지에서 먼저 뗀 세금이 국내 세율(14%)보다 적을 때만 그 차이를 국내에서 더 뗀다.
 */

function run(values: Values) {
  const foreign = pick(values, "where") === "foreign";
  const amount = num(values, "amount");
  const abroad = num(values, "foreign");
  const home = withhold(amount, taxKind("general"));
  const away = withholdForeign(amount, abroad / 100);
  const tax = foreign ? away.total : home.total;
  const net = amount - tax;
  const share = amount > 0 ? (tax / amount) * 100 : 0;
  const homeTax = away.income + away.local;

  const sentence = !foreign
    ? `세전 배당금 ${readWon(amount)}에서 세금 ${won(tax)}(${percent(share)})을 떼고 ${won(net)}을 받아요.`
    : homeTax === 0
      ? `세전 배당금 ${readWon(amount)}에서 현지 세금 ${won(away.foreign)}(${percent(abroad)})을 떼고 ${won(net)}을 받고, 국내에서 더 떼는 세금은 없어요.`
      : `세전 배당금 ${readWon(amount)}에서 현지 세금 ${won(away.foreign)}(${percent(abroad)})과 국내에서 더 떼는 ${won(homeTax)}을 빼고 ${won(net)}을 받아요.`;

  return {
    sentence,
    stats: [
      { label: "세후 배당금", value: won(net), note: `세전의 ${percent(100 - share)}` },
      {
        label: "세금 합계", value: won(tax),
        note: foreign
          ? `현지 ${won(away.foreign)}, 국내 소득세 ${won(away.income)}, 지방소득세 ${won(away.local)}`
          : `소득세 ${won(home.income)}, 지방소득세 ${won(home.local)}`,
      },
      { label: "세전 배당금", value: won(amount), note: foreign ? "원화로 바꾼 금액" : "회사가 알린 배당금 × 가진 주식 수" },
    ],
    figure: {
      type: "BARS" as const, title: "배당금에서 세금을 떼면", unit: "원", money: true,
      labels: foreign ? ["세전", "현지 세금", "국내 세금", "세후"] : ["세전", "소득세", "지방소득세", "세후"],
      series: [{ name: "금액", values: foreign ? [amount, away.foreign, homeTax, net] : [amount, home.income, home.local, net] }],
      caption: foreign
        ? `현지에서 뗀 세금이 국내 소득세율 ${percent(INCOME_TAX_RATE * 100)}보다 적을 때만 그 차이를 국내에서 더 떼요.`
        : "받을 때 소득세 14%와 지방소득세 1.4%를 먼저 떼고 들어와요.",
    },
    steps: foreign
      ? [
        `현지 세금 = 배당금 ${won(amount)} × ${percent(abroad)} = ${won(away.foreign)} (원 미만 버림)`,
        `국내 소득세 = 배당금 × ${percent(INCOME_TAX_RATE * 100)} − 현지 세금 = ${won(away.income)} (0보다 작으면 0, 10원 미만 버림)`,
        `지방소득세 = 국내 소득세 ${won(away.income)} × 10% = ${won(away.local)} (10원 미만 버림)`,
        `세후 배당금 = ${won(amount)} − ${won(tax)} = ${won(net)}`,
      ]
      : [...taxLines(amount, taxKind("general"), "배당금"), `세후 배당금 = ${won(amount)} − ${won(tax)} = ${won(net)}`],
    cautions: overLimitNote(amount, "넣은 배당금"),
  };
}

export const dividendTool: ToolDef = {
  ...infoOf("dividend-after-tax"),
  lead: "배당금에서 세금을 떼고 실제로 받는 돈을 계산해요. 해외 주식은 현지에서 먼저 뗀 세금도 넣어요.",
  fields: [
    {
      kind: "choice", id: "where", label: "어디 주식의 배당인지", initial: "domestic",
      options: [
        { value: "domestic", label: "국내 주식", note: "받을 때 소득세 14%와 지방소득세 1.4%를 떼요." },
        { value: "foreign", label: "해외 주식", note: "현지에서 먼저 세금을 떼고, 모자란 만큼만 국내에서 더 떼요." },
      ],
    },
    wonField("amount", "세전 배당금", 1_000_000, {
      adds: [100_000, 1_000_000],
      help: `한 해에 받는 배당금을 넣으면 종합과세 기준(${readWon(FINANCIAL_INCOME_LIMIT)})을 넘는지도 알려 줘요.`,
    }),
    rateField("foreign", "현지에서 떼는 세율", 15, {
      max: 50, when: { id: "where", is: "foreign" },
      help: "나라마다 달라요. 미국 주식은 보통 15%예요. 증권사 거래 내역에서 확인할 수 있어요.",
    }),
  ],
  run,
  method: [
    "일반 계좌에서 받는 배당을 기준으로 했어요. 개인종합자산관리계좌나 연금계좌에서 받는 배당은 세금을 매기는 방식이 달라요.",
    "요건을 갖춘 고배당 기업의 배당을 따로 과세하는 제도처럼 특례가 적용되는 경우는 넣지 않았어요.",
    "해외 배당은 원화로 바꾼 금액을 넣는다고 봤어요. 환전할 때의 환율과 수수료에 따라 실제로 받는 돈은 달라져요.",
    "세금은 세금마다 10원 미만을 버려요. 끝수를 다루는 차례는 증권사마다 조금 달라요.",
  ],
  myths: [
    { myth: "회사가 알린 배당금이 그대로 계좌에 들어온다", fact: "받을 때 세금 15.4%를 먼저 떼요. 배당금이 100만 원이면 154,000원을 떼고 846,000원이 들어와요." },
    { myth: "해외 주식 배당은 현지에서 떼고 국내에서 15.4%를 또 뗀다", fact: "현지 세율이 국내 소득세율 14%보다 높거나 같으면 국내에서 더 떼지 않아요. 낮을 때만 그 차이와 지방소득세를 더 떼요." },
    { myth: "배당을 받으면 받은 만큼 이득이다", fact: "배당을 받을 권리가 사라지는 날(배당락일)에는 주가가 배당만큼 내려가는 것이 보통이에요. 배당은 내 주식 값의 일부를 현금으로 돌려받는 것에 가까워요." },
  ],
  sources: [SOURCES.incomeTax, SOURCES.localTax, SOURCES.rounding],
};
