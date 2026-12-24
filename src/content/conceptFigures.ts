/**
 * 개념마다 어떤 그림을 쓰는지 적은 표. 개념 주소(slug) -> 그림과 설정값.
 *
 * 그림을 고르는 법은 운영 문서의 개념 쓰기 안내에 있다. 한 줄 요약:
 * - point에는 배우는 사람이 꼭 얻어야 할 한 문장을 적는다. 그 한 문장이 안 나오면 그림을 만들지 않는다.
 * - model은 src/lib/figures/의 계산("묶음.이름"), scene은 그리는 틀이다.
 * - 숫자는 그 개념의 본문, 확인 문제, 숫자 실험과 같게 둔다.
 */
import type { FigureEntry } from "../lib/figures/types.ts";

export const CONCEPT_FIGURES: Record<string, FigureEntry> = {
  // 투자 기초
  volatility: {
    title: "변동성이 크면 결과가 넓게 퍼져요",
    point: "변동성 20%는 한 해 결과가 세 번에 두 번쯤 가운데에서 위아래 20%p 안에 든다는 뜻이에요.",
    model: "spread.bell", scene: "plot",
    params: { mean: 7 },
    controls: [{ key: "sigma", type: "range", label: "변동성", min: 10, max: 40, step: 1, value: 20, fmt: "pct" }],
    note: "가운데 값을 7%로 둔 어림 그림이에요. 실제 시장에서는 큰 손실이 이보다 자주 나와요.",
  },
  drawdown: {
    title: "잃은 폭과 되찾는 데 필요한 폭",
    point: "크게 잃을수록 본전으로 돌아오는 데 훨씬 큰 수익률이 필요해요.",
    model: "recover.need", scene: "rows",
    params: { start: 100 },
    controls: [{ key: "drop", type: "range", label: "떨어진 폭", min: 5, max: 90, step: 5, value: 50, fmt: "pct" }],
  },
  compounding: {
    title: "단리와 복리가 벌어지는 모습",
    point: "복리는 이자에도 이자가 붙어서 시간이 길수록 차이가 가파르게 벌어져요.",
    model: "growth.compound", scene: "plot",
    params: { start: 1000, rate: 6, span: 30 },
    controls: [{ key: "years", type: "range", label: "기간", min: 1, max: 30, step: 1, value: 20, fmt: "years" }],
  },
  correlation: {
    title: "두 자산이 얼마나 같이 움직이나",
    point: "두 자산이 다르게 움직일수록 섞었을 때 흔들림이 작아져요.",
    model: "mix.pair", scene: "plot",
    params: { vol: 20 },
    controls: [{ key: "corr", type: "range", label: "상관계수", min: -1, max: 1, step: 0.1, value: 0.2, fmt: "plain" }],
  },
  "redemption-period": {
    title: "환매를 신청한 날과 돈을 받는 날",
    point: "펀드는 신청한 날이 아니라 정해진 날의 기준가로 정산되고, 돈은 며칠 뒤에 들어와요.",
    model: "days.redeem", scene: "days",
    controls: [{ key: "day", type: "pick", label: "환매를 신청한 요일", value: "월", options: ["월", "화", "수", "목", "금"].map(value => ({ value, label: `${value}요일` })) }],
    note: "다음 영업일 기준가, 3영업일 뒤 지급은 흔한 예예요. 상품마다 달라서 설명서에서 확인해야 해요.",
  },

  // 금융상품
  "bond-price-yield": {
    title: "시장금리와 채권 값",
    point: "시장금리가 오르면 이미 나온 채권의 값은 떨어져요.",
    model: "bond.price", scene: "plot",
    params: { face: 1000, coupon: 3, years: 10 },
    controls: [{ key: "market", type: "range", label: "시장금리", min: 1, max: 7, step: 0.25, value: 4, fmt: "pct1" }],
    note: "액면 1,000만 원, 표면금리 3%, 만기 10년인 채권이에요.",
  },
  etf: {
    title: "ETF가 만들어지고 거래되는 길",
    point: "ETF는 큰 기관이 주식 꾸러미와 맞바꿔 만들고, 우리는 거래소에서 서로 사고팔아요.",
    model: "flow.etf", scene: "flow",
    controls: [{ key: "step", type: "step", label: "차례 넘기기", value: 0, max: 4 }],
  },

  // 파생과 레버리지
  "option-payoff": {
    title: "만기 때 주가에 따른 옵션 손익",
    point: "사는 쪽은 손실이 정해져 있고 파는 쪽은 이익이 정해져 있어요.",
    model: "payoff.option", scene: "plot",
    params: { premium: 2500, low: 90000, high: 120000 },
    controls: [
      { key: "type", type: "pick", label: "어떤 옵션을", value: "call-buy", options: [{ value: "call-buy", label: "콜 사기" }, { value: "call-sell", label: "콜 팔기" }, { value: "put-buy", label: "풋 사기" }, { value: "put-sell", label: "풋 팔기" }] },
      { key: "strike", type: "range", label: "행사가", min: 100000, max: 110000, step: 1000, value: 105000, fmt: "won" },
    ],
    note: "옵션 값(프리미엄)은 한 주에 2,500원으로 두었어요.",
  },
  "leveraged-etf": {
    title: "지수는 제자리인데 2배 상품은",
    point: "하루 수익률의 2배를 따라가면 오르내린 뒤 지수가 제자리여도 내 돈은 줄어 있어요.",
    model: "daily.twice", scene: "plot",
    params: { times: 2 },
    controls: [{ key: "day", type: "step", label: "하루씩 넘기기", value: 2, max: 6 }],
  },

  // 증권 시장
  "order-to-settlement": {
    title: "체결된 날과 결제되는 날",
    point: "오늘 체결돼도 돈과 주식이 실제로 맞바뀌는 날은 이틀 뒤예요.",
    model: "flow.settle", scene: "flow",
    controls: [{ key: "step", type: "step", label: "하루씩 넘기기", value: 0, max: 3 }],
    real: true,
  },

  // 경제 읽기
  "inflation-prices": {
    title: "10년 뒤 같은 돈으로 살 수 있는 양",
    point: "물가가 해마다 2% 오르면 10년 뒤 같은 돈으로 살 수 있는 양은 82%예요.",
    model: "economy.basket", scene: "dots",
    params: { years: 10, money: 100 },
    controls: [{ key: "rate", type: "range", label: "한 해 물가상승률", min: 0, max: 5, step: 0.5, value: 2, fmt: "pct1" }],
  },

  // 주문과 차트
  "order-book-reading": {
    title: "시장가 주문이 호가를 먹는 모습",
    point: "시장가 주문은 싼 호가부터 차례로 먹어서 수량이 많을수록 평균 값이 올라가요.",
    model: "book.fill", scene: "book",
    params: { last: 10100 },
    controls: [{ key: "qty", type: "range", label: "시장가로 살 수량", min: 0, max: 1000, step: 100, value: 400, fmt: "shares" }],
  },
  "chart-reading": {
    title: "봉 하나에 담긴 네 가지 값",
    point: "봉 하나에는 시가, 고가, 저가, 종가가 담기고 종가가 시가보다 높으면 빨간 양봉이에요.",
    model: "candle.one", scene: "candle",
    params: { open: 20000, high: 20600, low: 19700 },
    controls: [{ key: "close", type: "range", label: "종가", min: 19700, max: 20600, step: 100, value: 20400, fmt: "won" }],
  },

  // 세금과 계좌
  "interest-dividend-tax": {
    title: "이자와 배당에서 먼저 떼이는 세금",
    point: "이자와 배당은 15.4%를 먼저 떼고 들어와요.",
    model: "tax.withhold", scene: "rows",
    controls: [{ key: "amount", type: "range", label: "받기로 한 이자와 배당", min: 10, max: 500, step: 10, value: 100, fmt: "man" }],
    real: true,
    note: "세율은 2026년 12월 기준이에요.",
  },
};
