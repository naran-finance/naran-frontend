import type { MarketIndicator } from "../../api/types";
import { dayLabel, todayKst } from "../../lib/day";
import { date } from "../../lib/format";

interface IndicatorInfo {
  /** 값 앞뒤에 붙는 말. "1달러에 1,341.06원"처럼 한 번에 읽힌다. */
  before: string;
  unit: string;
  changeUnit: string;
  digits: number;
  meaning: string;
  source: string;
  links: { to: string; label: string }[];
}

const INFO: Record<string, IndicatorInfo> = {
  BOK_BASE_RATE: {
    before: "연 ", unit: "%", changeUnit: "%p", digits: 2,
    meaning: "한국은행이 정하는 금리예요. 은행의 예금과 대출 금리가 이 값을 기준으로 움직여요.",
    source: "한국은행(ECOS)",
    links: [{ to: "/glossary/base-rate", label: "기준금리" }],
  },
  DFF: {
    before: "연 ", unit: "%", changeUnit: "%p", digits: 2,
    meaning: "미국 은행끼리 하루 동안 돈을 빌릴 때 실제로 낸 금리예요. 연준이 정한 목표 범위를 따라 움직여요.",
    source: "미국 연준(FRED)",
    links: [{ to: "/glossary/fomc", label: "FOMC" }, { to: "/learn?concept=bond-price-yield", label: "채권 가격과 금리" }],
  },
  DEXKOUS: {
    before: "1달러에 ", unit: "원", changeUnit: "원", digits: 2,
    meaning: "숫자가 오르면 달러가 비싸지고 원화 가치가 떨어졌다는 뜻이에요.",
    source: "미국 연준(FRED)",
    links: [{ to: "/glossary/exchange-rate", label: "환율" }, { to: "/glossary/currency-hedge", label: "환헤지" }],
  },
  DEXUSEU: {
    before: "1유로에 ", unit: "달러", changeUnit: "달러", digits: 4,
    meaning: "숫자가 오르면 유로가 비싸지고 달러 가치가 떨어졌다는 뜻이에요.",
    source: "미국 연준(FRED)",
    links: [{ to: "/glossary/dollar-index", label: "달러 인덱스" }],
  },
};

/** 서버에 지표가 새로 생겨도 서버가 준 단위와 설명으로 그대로 보여 준다. */
export const infoOf = (item: MarketIndicator): IndicatorInfo => INFO[item.id] ?? {
  before: "", unit: ` ${item.unit}`, changeUnit: ` ${item.unit}`, digits: 2,
  meaning: item.description, source: item.sourceName, links: [],
};

export const formatValue = (value: number, digits: number) =>
  value.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** 해가 다르면 연도까지 적는다. 오래된 값을 올해 값으로 읽지 않게 한다. */
export const dayText = (day: string) => (day.slice(0, 4) === todayKst().slice(0, 4) ? dayLabel(day) : date(day));
