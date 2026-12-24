/**
 * 시장 시리즈마다 화면에 적는 말. 값과 날짜는 서버(GET /market/series)가 주고, 여기에는 읽는 법과 이어 볼 곳만 둔다.
 * 앞날을 내다보는 말, 살 때와 팔 때를 알려 주는 말은 적지 않는다.
 */

export type SeriesGroup = "fx" | "rate" | "price";

export interface SeriesCopy {
  id: string;
  /** 서버가 주는 이름과 같다. 값을 받기 전에 제목으로 쓴다. */
  name: string;
  group: SeriesGroup;
  /** 값 앞뒤에 붙는 말. "1달러에 1,341.06원"처럼 한 번에 읽힌다. */
  before: string;
  unit: string;
  /** 두 값의 차이에 붙는 단위 */
  changeUnit: string;
  digits: number;
  /** 변화를 비율(%)로도 적는다. 환율만 그렇다. 금리와 물가는 %p 차이만 적는다. */
  ratio: boolean;
  /** 이름 아래 한 줄 */
  short: string;
  /** 읽는 법 세 줄 */
  read: [string, string, string];
  concepts: { to: string; label: string }[];
  terms: { to: string; label: string }[];
  calc:
    | { kind: "exchange"; foreign: string; amount: number; per: number }
    | { kind: "interest" }
    | { kind: "spread"; long: string; short: string }
    | { kind: "prices" };
}

const FX_CONCEPTS = [{ to: "/learn/exchange-rates", label: "환율" }, { to: "/learn/currency-exposure", label: "환노출과 환헤지" }];
const FX_TERMS = [{ to: "/glossary/exchange-rate", label: "환율" }, { to: "/glossary/currency-hedge", label: "환헤지" }];
const NOON = "미국 연준이 뉴욕에서 정오에 잰 값이에요. 한 주 치가 다음 주 초에 한꺼번에 나오고, 은행에서 환전할 때는 수수료가 붙어 이 값과 달라요.";
const ECB_FIX = "유럽중앙은행이 영업일마다 한 번 정해 알리는 기준환율이에요. 은행에서 환전할 때는 수수료가 붙어 이 값과 달라요.";

export const SERIES_COPY: SeriesCopy[] = [
  {
    id: "USD_KRW", name: "원/달러 환율", group: "fx", before: "1달러에 ", unit: "원", changeUnit: "원", digits: 2, ratio: true,
    short: "1달러를 사는 데 드는 원화예요.",
    read: [
      "숫자가 오르면 달러가 비싸지고 원화 가치가 내려간 거예요. 숫자가 내리면 그 반대예요.",
      "달러로 된 자산을 가지고 있으면, 자산 값이 그대로여도 환율이 오른 만큼 원화로 본 값이 늘고 내린 만큼 줄어요.",
      NOON,
    ],
    concepts: FX_CONCEPTS, terms: FX_TERMS,
    calc: { kind: "exchange", foreign: "달러", amount: 100, per: 1 },
  },
  {
    id: "USD_JPY", name: "엔/달러 환율", group: "fx", before: "1달러에 ", unit: "엔", changeUnit: "엔", digits: 2, ratio: true,
    short: "1달러를 사는 데 드는 엔화예요.",
    read: [
      "숫자가 오르면 달러가 비싸지고 엔화 가치가 내려간 거예요.",
      "원/달러 환율과 나란히 보면, 달러가 두 나라 돈에 견주어 함께 움직였는지 한쪽만 움직였는지 알 수 있어요.",
      NOON,
    ],
    concepts: FX_CONCEPTS, terms: [...FX_TERMS, { to: "/glossary/dollar-index", label: "달러 인덱스" }],
    calc: { kind: "exchange", foreign: "달러", amount: 100, per: 1 },
  },
  {
    id: "JPY_KRW", name: "원/100엔 환율", group: "fx", before: "100엔에 ", unit: "원", changeUnit: "원", digits: 2, ratio: true,
    short: "100엔을 사는 데 드는 원화예요. 원/달러와 엔/달러로 계산한 값이에요.",
    read: [
      "숫자가 오르면 엔화가 비싸지고 원화 가치가 내려간 거예요.",
      "엔화는 100엔을 한 묶음으로 적어요. 1엔 값으로 보려면 100으로 나누면 돼요.",
      "원/달러 환율을 엔/달러 환율로 나누고 100을 곱해 구했어요. 두 값이 모두 있는 날에만 계산해요.",
    ],
    concepts: FX_CONCEPTS, terms: FX_TERMS,
    calc: { kind: "exchange", foreign: "엔", amount: 10000, per: 100 },
  },
  {
    id: "EUR_USD", name: "달러/유로 환율", group: "fx", before: "1유로에 ", unit: "달러", changeUnit: "달러", digits: 4, ratio: true,
    short: "1유로를 사는 데 드는 달러예요.",
    read: [
      "숫자가 오르면 유로가 비싸지고 달러 가치가 내려간 거예요.",
      "달러와 유로는 세계에서 가장 많이 거래되는 두 돈이라, 달러가 다른 돈에 견주어 얼마나 센지 볼 때 자주 써요.",
      ECB_FIX,
    ],
    concepts: FX_CONCEPTS, terms: [{ to: "/glossary/exchange-rate", label: "환율" }, { to: "/glossary/dollar-index", label: "달러 인덱스" }],
    calc: { kind: "exchange", foreign: "유로", amount: 100, per: 1 },
  },
  {
    id: "EUR_KRW", name: "원/유로 환율", group: "fx", before: "1유로에 ", unit: "원", changeUnit: "원", digits: 2, ratio: true,
    short: "1유로를 사는 데 드는 원화예요.",
    read: [
      "숫자가 오르면 유로가 비싸지고 원화 가치가 내려간 거예요.",
      "유로로 된 자산을 가지고 있으면 환율이 오른 만큼 원화로 본 값이 늘고 내린 만큼 줄어요.",
      ECB_FIX,
    ],
    concepts: FX_CONCEPTS, terms: FX_TERMS,
    calc: { kind: "exchange", foreign: "유로", amount: 100, per: 1 },
  },
  {
    id: "US_EFFR", name: "미국 실효 연방기금금리", group: "rate", before: "연 ", unit: "%", changeUnit: "%p", digits: 2, ratio: false,
    short: "미국 은행끼리 하루 동안 돈을 빌릴 때 실제로 낸 금리예요.",
    read: [
      "미국 연준이 정한 목표 범위 안에서 움직여요. 그래서 연준이 금리를 올리거나 내린 날에 계단처럼 바뀌어요.",
      "이 금리가 높을수록 돈을 빌리는 값이 비싸고, 예금과 채권이 주는 이자도 함께 높아지는 편이에요.",
      "한국은행 기준금리나 미국의 목표 금리 자체가 아니라, 하루하루 거래된 금리를 모아 낸 값이에요.",
    ],
    concepts: [{ to: "/learn/interest-rates", label: "금리" }, { to: "/learn/base-rate-policy", label: "기준금리 결정 읽기" }],
    terms: [{ to: "/glossary/base-rate", label: "기준금리" }, { to: "/glossary/fomc", label: "FOMC" }],
    calc: { kind: "interest" },
  },
  {
    id: "US_T10Y", name: "미국 국채 10년 금리", group: "rate", before: "연 ", unit: "%", changeUnit: "%p", digits: 2, ratio: false,
    short: "미국 정부가 10년 동안 돈을 빌릴 때 시장에서 매겨지는 금리예요.",
    read: [
      "채권 금리가 오르면 이미 나와 있는 채권의 가격은 내려요. 금리와 가격은 반대로 움직여요.",
      "긴 기간의 금리라서 오랫동안의 물가와 경기를 사람들이 어떻게 보는지가 담겨요.",
      "미국 재무부가 그날 거래된 국채 값으로 계산해 발표하고, 연준이 모아서 내는 값이에요.",
    ],
    concepts: [{ to: "/learn/bond-price-yield", label: "채권 가격과 금리" }, { to: "/learn/bonds", label: "채권" }],
    terms: [{ to: "/glossary/treasury-yield", label: "국채 금리" }, { to: "/glossary/yield-curve", label: "수익률곡선" }],
    calc: { kind: "interest" },
  },
  {
    id: "US_T2Y", name: "미국 국채 2년 금리", group: "rate", before: "연 ", unit: "%", changeUnit: "%p", digits: 2, ratio: false,
    short: "미국 정부가 2년 동안 돈을 빌릴 때 시장에서 매겨지는 금리예요.",
    read: [
      "짧은 기간의 금리라서 연준이 정하는 금리를 가깝게 따라 움직여요.",
      "채권 금리가 오르면 이미 나와 있는 채권의 가격은 내려요. 만기가 짧을수록 가격이 덜 움직여요.",
      "미국 재무부가 그날 거래된 국채 값으로 계산해 발표하고, 연준이 모아서 내는 값이에요.",
    ],
    concepts: [{ to: "/learn/bond-price-yield", label: "채권 가격과 금리" }, { to: "/learn/base-rate-policy", label: "기준금리 결정 읽기" }],
    terms: [{ to: "/glossary/treasury-yield", label: "국채 금리" }, { to: "/glossary/yield-curve", label: "수익률곡선" }],
    calc: { kind: "interest" },
  },
  {
    id: "US_T10Y2Y", name: "미국 장단기 금리 차(10년−2년)", group: "rate", before: "", unit: "%p", changeUnit: "%p", digits: 2, ratio: false,
    short: "미국 국채 10년 금리에서 2년 금리를 뺀 값이에요.",
    read: [
      "보통은 오래 빌려줄수록 금리를 더 받아서 이 값이 0보다 커요.",
      "0보다 작으면 2년 금리가 10년 금리보다 높다는 뜻이에요. 이런 때를 장단기 금리가 뒤집혔다고 말해요.",
      "두 금리가 모두 있는 날에만 빼서 구했어요. 이 값 하나로 경기를 알 수 있는 것은 아니에요.",
    ],
    concepts: [{ to: "/learn/yield-curve-reading", label: "수익률 곡선 읽기" }, { to: "/learn/business-cycle", label: "경기와 GDP" }],
    terms: [{ to: "/glossary/yield-curve", label: "수익률곡선" }, { to: "/glossary/recession", label: "경기침체" }],
    calc: { kind: "spread", long: "US_T10Y", short: "US_T2Y" },
  },
  {
    id: "US_CPI_YOY", name: "미국 소비자물가 상승률", group: "price", before: "", unit: "%", changeUnit: "%p", digits: 1, ratio: false,
    short: "미국 소비자물가가 1년 전 같은 달보다 얼마나 올랐는지예요.",
    read: [
      "3%라면 1년 전에 100달러이던 장바구니가 지금은 103달러쯤이라는 뜻이에요.",
      "이 값이 내려가도 물가가 내린 것은 아니에요. 오르는 빠르기가 느려진 거예요. 0보다 작을 때만 물가가 내린 거예요.",
      "미국 노동통계국의 소비자물가지수(모든 품목, 계절조정 전)로 계산했어요. 달마다 한 번, 다음 달 중순쯤 나와요.",
    ],
    concepts: [{ to: "/learn/inflation-prices", label: "물가와 인플레이션" }, { to: "/learn/real-interest-rate", label: "명목금리와 실질금리" }],
    terms: [{ to: "/glossary/cpi", label: "소비자물가지수" }, { to: "/glossary/inflation", label: "인플레이션" }],
    calc: { kind: "prices" },
  },
];

export const GROUPS: { id: SeriesGroup; title: string; lead: string }[] = [
  { id: "fx", title: "환율", lead: "한 나라 돈을 다른 나라 돈으로 바꿀 때의 값이에요." },
  { id: "rate", title: "금리", lead: "돈을 빌리는 값이에요. 기간이 다른 금리를 나란히 보면 차이가 보여요." },
  { id: "price", title: "물가", lead: "같은 물건을 사는 데 드는 돈이 얼마나 달라졌는지예요." },
];

export const copyOf = (id: string): SeriesCopy | undefined => SERIES_COPY.find(item => item.id === id);

/** 이 개념과 이어지는 시리즈. 개념 화면이 실제 값으로 가는 링크 한 줄을 달 때 쓴다. 여러 개면 목록에서 먼저 나오는 것이다. */
export const seriesOfConcept = (slug: string): SeriesCopy | undefined => SERIES_COPY.find(item => item.concepts.some(link => link.to === `/learn/${slug}`));

/** 출처마다 화면에 붙여야 하는 말. 기관이 요구한 문구는 원문 그대로 둔다(omf-docs/architecture/market-data-sources.md). */
export const SOURCE_NOTES: Record<string, { credit: string; terms?: string }> = {
  FRB_H10: { credit: "미국 연방준비제도 이사회(Board of Governors of the Federal Reserve System), H.10" },
  FRB_H15: {
    credit: "미국 연방준비제도 이사회(Board of Governors of the Federal Reserve System), H.15",
    terms: "The EFFR is subject to the Terms of Use posted at newyorkfed.org. The New York Fed is not responsible for publication of the EFFR by 나란, does not sanction or endorse any particular republication, and has no liability for your use.",
  },
  ECB_FX: { credit: "유럽중앙은행(ECB) 유로 기준환율. 유럽중앙은행 누리집에서 무료로 받을 수 있어요." },
  BLS_CPI: {
    credit: "미국 노동통계국(BLS). 상승률은 나란이 지수로 계산했어요.",
    terms: "BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov.",
  },
};

/** 오래된 값을 줄여 둔 방법. 긴 기록을 보여 주는 곳마다 적는다. */
export const THINNED = "5년보다 오래된 값은 그 주의 마지막 값만 보여 드려요.";
