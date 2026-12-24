import { withJosa } from "../josa.ts";
import { aboutWon, floorTen, floorWon, readWon, won } from "./money.ts";

/**
 * 해마다 바뀔 수 있는 세율과 제도 값을 여기 한 곳에 모은다. 계산기는 숫자를 이 파일에서만 가져온다.
 * 법이 바뀌면 이 파일의 값과 확인한 날(RULES_AS_OF)만 고친다. 출처는 법령 원문과 공공기관 자료다.
 */

/** 아래 값을 출처에서 확인한 날 */
export const RULES_AS_OF = "2026-12-25";

export interface Source {
  name: string;
  url: string;
}

export const SOURCES = {
  incomeTax: { name: "소득세법 제14조, 제129조", url: "https://www.law.go.kr/법령/소득세법" },
  localTax: { name: "지방세법 제103조의13", url: "https://www.law.go.kr/법령/지방세법" },
  taxBreaks: { name: "조세특례제한법 제88조의2, 제89조의3", url: "https://www.law.go.kr/법령/조세특례제한법" },
  ruralTax: { name: "농어촌특별세법 제5조", url: "https://www.law.go.kr/법령/농어촌특별세법" },
  rounding: { name: "국고금 관리법 제47조", url: "https://www.law.go.kr/법령/국고금관리법" },
  prepayment: { name: "금융소비자 보호에 관한 법률 제20조", url: "https://www.law.go.kr/법령/금융소비자보호에관한법률" },
  inflationTarget: { name: "한국은행 물가안정목표제", url: "https://www.bok.or.kr/portal/main/contents.do?menuNo=200291" },
} satisfies Record<string, Source>;

/** 이자와 배당에서 먼저 떼는 소득세율(소득세법 제129조 제1항) */
export const INCOME_TAX_RATE = 0.14;
/** 소득세에 함께 붙는 지방소득세의 비율(지방세법 제103조의13) */
export const LOCAL_TAX_SHARE = 0.1;
/** 깎아 준 소득세에 붙는 농어촌특별세의 비율(농어촌특별세법 제5조) */
export const RURAL_TAX_SHARE = 0.1;
/** 한 해의 이자와 배당이 이 금액을 넘으면 다른 소득과 합쳐 다시 계산한다(소득세법 제14조 제3항 제6호) */
export const FINANCIAL_INCOME_LIMIT = 20_000_000;
/** 세금을 물리지 않는 저축에 넣을 수 있는 원금(조세특례제한법 제88조의2) */
export const TAX_FREE_SAVINGS_LIMIT = 50_000_000;
/** 낮은 세율을 적용받는 조합 예탁금의 한도(조세특례제한법 제89조의3) */
export const COOP_DEPOSIT_LIMIT = 30_000_000;
/** 대출받은 날부터 이 개월 수가 지나면 중도상환수수료를 받을 수 없다(금융소비자 보호에 관한 법률 제20조) */
export const PREPAYMENT_FEE_MONTHS = 36;
/** 한국은행의 물가안정목표(소비자물가 상승률, 전년 같은 때와 견줌). 2019년부터 이 값이다. */
export const INFLATION_TARGET = 2;

/** 이자를 받을 때 세금을 어떻게 떼는지. 비율은 모두 이자에 대한 것이다. */
export interface TaxKind {
  id: string;
  /** 고르는 칸에 적는 이름 */
  label: string;
  /** 문장에 넣는 짧은 이름 */
  short: string;
  /** 소득세율 */
  income: number;
  /** 소득세에 지방소득세가 함께 붙는지 */
  local: boolean;
  /** 깎아 준 소득세에 농어촌특별세가 붙는지 */
  rural: boolean;
  /** 누가, 언제 가입한 것에 해당하는지 */
  note: string;
}

/**
 * 이자에 붙는 세금의 종류. 조합 예탁금은 가입한 해와 소득에 따라 세율이 다르다(2025년 12월 23일에 바뀐 조세특례제한법 제89조의3).
 * 조합 예탁금에는 지방소득세가 붙지 않고, 깎아 준 소득세(14%와의 차이)의 10%가 농어촌특별세로 붙는다.
 */
export const INTEREST_TAXES: TaxKind[] = [
  {
    id: "general", label: "일반과세 15.4%", short: "일반과세", income: INCOME_TAX_RATE, local: true, rural: false,
    note: "소득세 14%에 지방소득세 1.4%를 더해 15.4%를 떼요. 따로 신청한 것이 없으면 이 세율이에요.",
  },
  {
    id: "free", label: "비과세 0%", short: "비과세", income: 0, local: false, rural: false,
    note: "비과세종합저축이에요. 기초연금을 받는 65세 이상, 등록 장애인 등이 원금 5,000만 원까지 가입할 수 있어요(2028년까지 가입).",
  },
  {
    id: "coop", label: "세금우대 1.4% (조합 예탁금)", short: "세금우대", income: 0, local: false, rural: true,
    note: "상호금융 조합의 예탁금 3,000만 원까지예요. 2025년까지 가입했거나, 2028년까지 가입하는 사람 가운데 법령이 정한 조합의 조합원이거나 소득이 기준(총급여 7,000만 원 또는 종합소득 6,000만 원) 이하이면 농어촌특별세 1.4%만 내요.",
  },
  {
    id: "coop5", label: "세금우대 5.9% (조합 예탁금, 2026년 가입)", short: "세금우대", income: 0.05, local: false, rural: true,
    note: "세금우대 1.4%의 조건에 들지 않는 사람이 2026년에 가입한 조합 예탁금이에요. 소득세 5%에 농어촌특별세 0.9%를 더해요.",
  },
  {
    id: "coop9", label: "세금우대 9.5% (조합 예탁금, 2027년부터 가입)", short: "세금우대", income: 0.09, local: false, rural: true,
    note: "세금우대 1.4%의 조건에 들지 않는 사람이 2027년부터 가입하는 조합 예탁금이에요. 소득세 9%에 농어촌특별세 0.5%를 더해요.",
  },
];

export const taxKind = (id: string): TaxKind => INTEREST_TAXES.find(kind => kind.id === id) ?? INTEREST_TAXES[0];

/** 이자에서 떼는 세금의 합계 비율(%). 일반과세는 15.4다. */
export function taxPercent(kind: TaxKind): number {
  const rate = kind.income * (1 + (kind.local ? LOCAL_TAX_SHARE : 0)) + (kind.rural ? (INCOME_TAX_RATE - kind.income) * RURAL_TAX_SHARE : 0);
  return Number((rate * 100).toFixed(2));
}

export interface Withheld {
  /** 소득세 */
  income: number;
  /** 지방소득세 */
  local: number;
  /** 농어촌특별세 */
  rural: number;
  total: number;
}

/**
 * 이자나 배당에서 먼저 떼는 세금. 세금마다 10원 미만을 버린다.
 * 금융회사마다 끝수를 다루는 차례가 조금 달라 실제와 몇십 원 다를 수 있다.
 */
export function withhold(amount: number, kind: TaxKind): Withheld {
  const base = Math.max(0, floorWon(amount));
  const income = floorTen(base * kind.income);
  const local = kind.local ? floorTen(income * LOCAL_TAX_SHARE) : 0;
  const rural = kind.rural ? floorTen((base * INCOME_TAX_RATE - base * kind.income) * RURAL_TAX_SHARE) : 0;
  return { income, local, rural, total: income + local + rural };
}

/** 세금을 한 줄씩 풀어 쓴다. 계산식 펼쳐 보기에 넣는다. */
export function taxLines(amount: number, kind: TaxKind, what = "이자"): string[] {
  const tax = withhold(amount, kind);
  const say = won;
  if (tax.total === 0 && kind.income === 0 && !kind.rural) return [`${kind.short}라서 ${what}에서 떼는 세금이 없어요.`];
  const lines: string[] = [];
  if (kind.income > 0) lines.push(`소득세 = ${what} ${say(floorWon(amount))} × ${Number((kind.income * 100).toFixed(1))}% = ${say(tax.income)} (10원 미만 버림)`);
  if (kind.local) lines.push(`지방소득세 = 소득세 ${say(tax.income)} × 10% = ${say(tax.local)} (10원 미만 버림)`);
  if (kind.rural) {
    lines.push(`농어촌특별세 = ${what} ${say(floorWon(amount))} × ${Number(((INCOME_TAX_RATE - kind.income) * RURAL_TAX_SHARE * 100).toFixed(1))}% = ${say(tax.rural)} (10원 미만 버림)`);
  }
  lines.push(`세금 합계 = ${say(tax.total)}`);
  return lines;
}

/**
 * 외국에서 먼저 세금을 뗀 배당에 국내에서 더 떼는 세금.
 * 국내 세액(14%)에서 외국에서 낸 세금을 빼고, 외국에서 더 많이 냈으면 더 떼지 않는다(소득세법 제129조 제4항).
 */
export function withholdForeign(amount: number, foreignRate: number): Withheld & { foreign: number } {
  const base = Math.max(0, floorWon(amount));
  const foreign = floorWon(base * Math.max(0, foreignRate));
  const income = floorTen(Math.max(0, base * INCOME_TAX_RATE - foreign));
  const local = floorTen(income * LOCAL_TAX_SHARE);
  return { foreign, income, local, rural: 0, total: foreign + income + local };
}

/** 이자나 배당이 종합과세 기준을 넘을 때 결과에 덧붙이는 말. 넘지 않으면 빈 목록이다. */
export function overLimitNote(amount: number, what: string): string[] {
  if (!(amount > FINANCIAL_INCOME_LIMIT)) return [];
  const limit = readWon(FINANCIAL_INCOME_LIMIT);
  return [`${withJosa(what, "이/가")} ${aboutWon(amount)}이에요. 한 해에 받는 이자와 배당이 ${limit}을 넘으면 넘는 만큼을 다른 소득과 합쳐 세금을 다시 계산해요(금융소득종합과세). 이 계산은 받을 때 떼는 세금까지만 보여 줘요.`];
}
