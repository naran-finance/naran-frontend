import type { QuantDriftDto, QuantFactorDto, QuantRegimeDto } from "../../api/client";
import { pct, signedPct } from "../../lib/format";

export type Level = "NORMAL" | "CAUTION" | "HIGH_RISK";

/** 서버는 계산한 기간에서 점수가 높은 5%를 HIGH_RISK, 그다음 10%를 CAUTION으로 보낸다. */
export const LEVELS: Record<Level, { label: string; now: string; share: string }> = {
  NORMAL: { label: "평소 범위", now: "평소 범위 안에 있어요", share: "평소와 가장 달랐던 15%에 들지 않아요." },
  CAUTION: { label: "조금 벗어남", now: "평소에서 조금 벗어나 있어요", share: "평소와 가장 달랐던 15% 안에 들어요." },
  HIGH_RISK: { label: "크게 벗어남", now: "평소에서 크게 벗어나 있어요", share: "평소와 가장 달랐던 5% 안에 들어요." },
};

export const levelOf = (day: QuantRegimeDto): Level =>
  day.regimeLevel === "HIGH_RISK" || day.regimeLevel === "CAUTION" ? day.regimeLevel : "NORMAL";

export interface Reading {
  name: string;
  mean: string;
  /** 값 앞에 붙여 읽는 말 */
  before: string;
  value: string;
  odd: boolean;
}

function gapWords(gap: number) {
  if (gap >= 1.5) return "꽤 컸어요";
  if (gap >= 0.5) return "조금 컸어요";
  if (gap > -0.5) return "비슷했어요";
  return gap > -1.5 ? "조금 작았어요" : "꽤 작았어요";
}

/** 모델이 본 값을 말로 푼다. 눈에 띈다고 보는 기준은 서버가 이유를 적을 때와 같다. */
export function readingsOf({ marketVolPct: shake, creditSpreadZ: gap, kospiBreadth: rising }: QuantRegimeDto): Reading[] {
  return [
    {
      name: "시장 전체의 흔들림",
      mean: "최근 20거래일 동안 시장이 날마다 얼마나 크게 오르내렸는지 봐요.",
      before: shake !== null && shake < 1 ? "그때까지 본 날의" : "그때까지 본 날 가운데",
      value: shake === null ? "" : shake >= 1 ? "가장 컸어요" : `${Math.floor(shake * 100)}%보다 컸어요`,
      odd: shake !== null && shake >= 0.85,
    },
    {
      name: "회사채와 국고채의 금리 차이",
      mean: "벌어질수록 기업에 돈을 빌려주기를 꺼리는 때예요.",
      before: "최근 60거래일 평균과 견줘",
      value: gap === null ? "" : gapWords(gap),
      odd: gap !== null && gap >= 1.5,
    },
    {
      name: "오르는 흐름인 종목",
      mean: "최근 20일 평균보다 비싼 종목의 비율이에요. 낮을수록 많은 종목이 함께 떨어지는 때예요.",
      before: "조사한 종목의",
      value: rising === null ? "" : pct(rising * 100, 0),
      odd: rising !== null && rising <= 0.35,
    },
  ];
}

const COUNT = ["", "한", "두", "세"];

/** 고른 날을 왜 그렇게 봤는지 한 문장으로 */
export function reasonOf(day: QuantRegimeDto) {
  const odd = readingsOf(day).filter(reading => reading.odd).length;
  if (levelOf(day) === "NORMAL") {
    return odd === 0 ? "눈에 띄게 달라진 값이 없었어요." : `눈에 띄는 값이 ${COUNT[odd]} 가지 있었지만, 함께 놓고 보면 평소 범위였어요.`;
  }
  return odd === 0 ? "하나씩 보면 크게 튀지 않았지만, 함께 놓고 보면 드문 조합이었어요." : `눈에 띄는 값이 ${COUNT[odd]} 가지 있었어요.`;
}

const FEATURES: Record<string, string> = {
  log_ret_20d: "최근 20일 수익률",
  yz_vol_20d: "가격이 흔들리는 정도",
  frgn_net_mcap_20d: "외국인이 사고판 규모",
  credit_spread_z: "회사채와 국고채의 금리 차이",
  kospi_breadth_ma20: "오르는 흐름인 종목의 비율",
  news_cnt_z_1d: "뉴스 양",
};
export const featureName = (name: string) => FEATURES[name] ?? "그 밖의 값";

const CHANGES: Record<string, string> = { WARN: "조금 달라짐", DRIFT: "많이 달라짐" };
export const changeOf = (report: QuantDriftDto) => CHANGES[report.status] ?? "비슷함";

/** 서버는 지난 점검까지 모두 보내고 가장 새것이 앞에 온다. */
export const latestCheck = (reports: QuantDriftDto[]) => reports.filter(report => report.runId === reports[0].runId);

const percent = (value: number | null) => (value === null ? null : value * 100);
// 0에 가까운 값에 "+0.00%"처럼 뜻 없는 부호가 붙지 않게 한다.
const signed = (value: number | null) => signedPct(value !== null && Math.abs(value) < 0.005 ? 0 : value);

/** 서버 값은 로그 수익률이라 흔히 쓰는 수익률로 바꾼다. */
export const returnOf = (stock: QuantFactorDto) => (stock.logRet20d === null ? null : (Math.exp(stock.logRet20d) - 1) * 100);
export const shakeOf = (stock: QuantFactorDto) => pct(percent(stock.yzVol20d), 1);
export const foreignOf = (stock: QuantFactorDto) => signed(percent(stock.frgnNetMcap20d));
export const institutionOf = (stock: QuantFactorDto) => signed(percent(stock.instNetMcap20d));

export function filingsOf(stock: QuantFactorDto) {
  const found = [stock.dartDilutive30d ? "유상증자나 전환사채" : "", stock.dartBuyback30d ? "자사주 매입이나 소각" : ""];
  return found.filter(Boolean).join(", ") || "없음";
}

type Rank = "epTtmRank" | "bpRatioRank" | "gpAtRank" | "accrualsRank";

/** 서버 순위는 값이 가장 큰 종목이 1인 비율이다. 읽기 쉽게 몇 번째인지로 바꾼다. */
function place(stock: QuantFactorDto, all: QuantFactorDto[], key: Rank, from: "largest" | "smallest") {
  const rank = stock[key];
  if (rank === null) return "-";
  const total = all.filter(other => other[key] !== null).length;
  const fromSmallest = Math.min(Math.max(Math.round(rank * total), 1), total);
  return `${total}개 중 ${from === "largest" ? total - fromSmallest + 1 : fromSmallest}번째`;
}

function newsAmount(value: number | null) {
  if (value === null) return "-";
  return value >= 1 ? "평소보다 많음" : value <= -1 ? "평소보다 적음" : "평소와 비슷함";
}

function newsMood(value: number | null) {
  if (value === null) return "-";
  return value >= 0.05 ? "좋은 소식이 많음" : value <= -0.05 ? "나쁜 소식이 많음" : "한쪽으로 기울지 않음";
}

/** 고른 종목의 값을 이름과 짝지은 목록 */
export function factsOf(stock: QuantFactorDto, all: QuantFactorDto[]): [name: string, value: string][] {
  return [
    ["최근 20일 수익률", signed(returnOf(stock))],
    ["가격 흔들림", shakeOf(stock)],
    ["외국인 순매수", foreignOf(stock)],
    ["기관 순매수", institutionOf(stock)],
    ["10억 원어치 거래될 때 움직인 폭", pct(percent(stock.amihudIlliq20d), 3)],
    ["이익에 비해 싼 순서", place(stock, all, "epTtmRank", "largest")],
    ["순자산에 비해 싼 순서", place(stock, all, "bpRatioRank", "largest")],
    ["자산으로 이익을 잘 내는 순서", place(stock, all, "gpAtRank", "largest")],
    ["이익이 현금으로 잘 들어오는 순서", place(stock, all, "accrualsRank", "smallest")],
    ["뉴스 양", newsAmount(stock.newsCntZ1d)],
    ["최근 3일 뉴스 분위기", newsMood(stock.polarityEma3d)],
    ["최근 30일 공시", filingsOf(stock)],
  ];
}
