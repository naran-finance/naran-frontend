import type { AssetClass, WealthHoldingDto } from "../../api/client";
import type { PracticeAnalysis, PracticePosition, PracticeProduct, PracticeScenario } from "../../api/types";
import { pct, signedPct, won } from "../../lib/format";
import { plain } from "../diagnosis/plain";

export type Shocks = PracticeScenario["shocks"];

export interface Holding {
  rowId: string;
  productId: string;
  label: string;
  amount: number;
  annualFeePercent: number;
  duration: number;
  leverage: number;
  strike: number;
  premium: number;
  borrowingRatePercent: number;
}

export interface Mix { budget: number; holdings: Holding[] }

/** 계산을 마친 배분과 충격. 배분을 바꾼 뒤 비교할 기준이 된다. */
export interface Outcome { mix: Mix; shocks: Shocks; analysis: PracticeAnalysis }

// 서버가 받는 범위. 벗어난 값은 보내기 전에 화면에서 알려 준다.
const MIN_WON = 1_000;
const MAX_WON = 10_000_000_000;
const MAX_LABEL = 60;
export const MAX_ITEMS = 20;

let serial = 0;

export function newHolding(product: PracticeProduct, amount: number): Holding {
  return {
    rowId: `row-${++serial}`,
    productId: product.id,
    label: product.name,
    amount,
    annualFeePercent: product.annualFeePercent,
    duration: product.duration || 5,
    leverage: product.leverage,
    // 시작 주가가 100이라 콜은 그 위, 풋은 그 아래에서 시작해야 가만히 있어도 이익이 나는 일이 없다.
    strike: product.mechanism === "PUT" ? 95 : 105,
    premium: 2.5,
    borrowingRatePercent: 5,
  };
}

/** 처음 열었을 때 바로 계산해 볼 배분. 충격마다 움직이는 상품이 하나씩은 있고, 남은 100만 원은 현금이다. */
const EXAMPLE: [id: string, amount: number][] = [
  ["equity-etf", 3_000_000],
  ["global-equity", 2_000_000],
  ["long-bond", 3_000_000],
  ["gold", 1_000_000],
];

export function exampleMix(products: PracticeProduct[]): Mix {
  const holdings = EXAMPLE.flatMap(([id, amount]) => {
    const product = products.find(item => item.id === id);
    return product ? [newHolding(product, amount)] : [];
  });
  return { budget: 10_000_000, holdings: holdings.length > 0 ? holdings : products.slice(0, 1).map(product => newHolding(product, 5_000_000)) };
}

/** 보유 자산의 자산군마다 대신 쓸 실험 상품. 서버의 자산군 이름은 한글이라 상품 id로 잇는다. */
const STAND_IN: Record<AssetClass, string> = {
  KR_EQUITY: "stock",
  US_EQUITY: "global-equity",
  BOND: "short-bond",
  CASH: "cash",
  GOLD: "gold",
  ALTERNATIVE: "reit",
};

/** 보유 자산 점검에 저장한 자산을 배분으로 바꾼다. 금액이 큰 것부터 담을 수 있는 만큼만 담는다. */
export function mixFromWealth(items: WealthHoldingDto[], products: PracticeProduct[]): Mix {
  const holdings = items
    .filter(item => item.amountKrw >= MIN_WON)
    .sort((a, b) => b.amountKrw - a.amountKrw)
    .slice(0, MAX_ITEMS)
    .map(item => {
      const product = products.find(candidate => candidate.id === STAND_IN[item.assetClass]) ?? products[0];
      return {
        ...newHolding(product, Math.round(item.amountKrw)),
        label: `${item.assetName} (${item.ticker})`.slice(0, MAX_LABEL),
        // 현금은 이자를 계산하지 않으므로 보수만 빼면 손해처럼 보인다.
        annualFeePercent: product.mechanism === "CASH" ? 0 : Math.min(item.annualFeePct, 5),
      };
    });
  return { budget: sumOf(holdings), holdings };
}

export const sumOf = (holdings: Holding[]) => holdings.reduce((sum, holding) => sum + (holding.amount || 0), 0);

// ---------------------------------------------------------------- 입력칸

interface Condition {
  key: "duration" | "leverage" | "borrowingRatePercent" | "strike" | "premium" | "annualFeePercent";
  label: string;
  unit: string;
  min: number;
  max: number;
  help: string;
}

/** 이 상품의 손익을 실제로 바꾸는 조건만 돌려준다. */
export function conditionsOf(product: PracticeProduct | undefined): Condition[] {
  if (!product || product.mechanism === "CASH") return [];
  if (product.mechanism === "CALL" || product.mechanism === "PUT") {
    return [
      { key: "strike", label: "행사가", unit: "", min: 10, max: 200, help: `지금 주가를 100으로 볼 때 ${product.mechanism === "CALL" ? "사기로" : "팔기로"} 정한 값이에요.` },
      { key: "premium", label: "프리미엄", unit: "", min: 0.1, max: 100, help: "옵션을 살 때 내는 값이에요. 지금 주가를 100으로 볼 때의 크기예요." },
    ];
  }
  const fee: Condition = {
    key: "annualFeePercent", label: "연 보수", unit: "%", min: 0, max: 5,
    help: "1년 동안 떼는 비용이에요.",
  };
  switch (product.mechanism) {
    case "BOND":
    case "CREDIT_BOND":
      return [{ key: "duration", label: "듀레이션", unit: "", min: 0.1, max: 20, help: "금리가 1%p 오를 때 가격이 몇 % 내리는지예요." }, fee];
    case "MARGIN":
      return [
        { key: "leverage", label: "배수", unit: "배", min: 1, max: 20, help: "2배면 산 금액의 절반이 빌린 돈이에요." },
        { key: "borrowingRatePercent", label: "빌린 돈의 이자", unit: "연 %", min: 0, max: 20, help: "빌린 금액에서 날마다 나가요." },
        fee,
      ];
    case "FUTURES":
      return [{ key: "leverage", label: "배수", unit: "배", min: 1, max: 20, help: "넣은 증거금의 몇 배를 움직이는지예요." }, fee];
    default:
      return [fee];
  }
}

/** 접어 둔 줄에 보여 줄 지금 값. 예: "듀레이션 8", "빌린 돈의 이자 연 5%" */
export function conditionText({ key, label, unit }: Condition, holding: Holding): string {
  const value = Number.isNaN(holding[key]) ? "비어 있음" : unit === "연 %" ? `연 ${holding[key]}%` : `${holding[key]}${unit}`;
  return `${label} ${value}`;
}

export const SHOCK_FIELDS: { key: keyof Shocks; label: string; unit: string; min: number; max: number; help: string }[] = [
  { key: "equityPercent", label: "주가", unit: "%", min: -80, max: 100, help: "주식, ETF, 선물, 옵션이 움직여요." },
  { key: "ratePoints", label: "금리", unit: "%p", min: -2, max: 2, help: "채권 가격은 금리와 반대로 가요." },
  { key: "creditSpreadPoints", label: "회사채 가산금리", unit: "%p", min: -2, max: 3, help: "회사가 못 갚을 걱정이 커지면 올라요." },
  { key: "goldPercent", label: "금 가격", unit: "%", min: -80, max: 100, help: "금 상품이 움직여요." },
  { key: "realEstatePercent", label: "부동산 가격", unit: "%", min: -80, max: 100, help: "리츠와 부동산이 움직여요." },
  { key: "fxPercent", label: "환율", unit: "%", min: -50, max: 100, help: "오르면 해외 자산의 원화 값이 올라요." },
  { key: "days", label: "기간", unit: "일", min: 1, max: 365, help: "보수와 이자를 며칠 치 뺄지 정해요." },
];

const within = (value: number, min: number, max: number) => value >= min && value <= max;

/** 이대로는 계산할 수 없는 첫 번째 이유. 없으면 null. */
export function findProblem({ budget, holdings }: Mix, shocks: Shocks, products: Map<string, PracticeProduct>): string | null {
  if (holdings.length === 0) return "상품을 하나 이상 더해 주세요.";
  if (!within(budget, MIN_WON, MAX_WON)) return "총 예산을 1,000원에서 100억 원 사이로 적어 주세요.";
  for (const holding of holdings) {
    if (!within(holding.amount, MIN_WON, MAX_WON)) return `${holding.label}: 금액을 1,000원에서 100억 원 사이로 적어 주세요.`;
    const wrong = conditionsOf(products.get(holding.productId)).find(field => !within(holding[field.key], field.min, field.max));
    if (wrong) return `${holding.label}: ${wrong.label} 값을 ${wrong.min}에서 ${wrong.max} 사이로 적어 주세요.`;
  }
  if (sumOf(holdings) > budget) return "상품 금액을 더하면 총 예산보다 많아요. 금액을 줄이거나 예산을 늘려 주세요.";
  const wrong = SHOCK_FIELDS.find(field => !within(shocks[field.key], field.min, field.max));
  if (wrong) return `${wrong.label} 값을 ${minus(wrong.min)}에서 ${wrong.max} 사이로 적어 주세요.`;
  return Number.isInteger(shocks.days) ? null : "기간은 하루 단위로 적어 주세요.";
}

// ---------------------------------------------------------------- 충격 이름

const minus = (value: number) => String(value).replace("-", "−");
const signed = (value: number, unit: string) => `${value > 0 ? "+" : ""}${minus(value)}${unit}`;

export const sameShocks = (a: Shocks, b: Shocks) => SHOCK_FIELDS.every(({ key }) => a[key] === b[key]);

/** "주가 −25%, 금리 +1%p"처럼 0이 아닌 값만 늘어놓는다. */
export function describeShocks(shocks: Shocks): string {
  const moved = SHOCK_FIELDS.filter(({ key }) => key !== "days" && Number.isFinite(shocks[key]) && shocks[key] !== 0);
  return moved.length > 0 ? moved.map(field => `${field.label} ${signed(shocks[field.key], field.unit)}`).join(", ") : "가격은 그대로";
}

export const shockName = (shocks: Shocks, scenarios: PracticeScenario[]) =>
  scenarios.find(scenario => sameShocks(scenario.shocks, shocks))?.name ?? describeShocks(shocks);

const NOTES: Record<string, string> = {
  quiet: "가격은 그대로 두고 비용만 봐요.",
  "equity-down": "주식이 많을수록 크게 흔들려요.",
  "rate-up": "채권 가격이 내려요. 듀레이션이 길수록 더 내려요.",
  "fx-up": "해외 자산의 원화 값만 올라요.",
  "equity-up": "오를 때는 얼마나 움직이는지 봐요.",
};

/** 무엇을 보려는 충격인지 한 줄로. 여러 값이 한꺼번에 바뀌는 충격은 값을 그대로 보여 준다. */
export const scenarioNote = (scenario: PracticeScenario) => NOTES[scenario.id] ?? describeShocks(scenario.shocks);

// ---------------------------------------------------------------- 결과 풀이

export interface Impact { label: string; note?: string; amount: number }
interface Cause { label: string; amount: number; how: string }

/** 화면 낭독기로 알릴 한 문장. 부호는 기기마다 다르게 읽혀서 말로 적는다. */
export function spokenResult(profitLoss: number): string {
  const size = Math.abs(Math.round(profitLoss));
  return size === 0 ? "계산했어요. 손익이 없어요." : `계산했어요. ${won(size)} ${profitLoss < 0 ? "손실" : "이익"}이에요.`;
}

export function spokenDifference(difference: number): string {
  const size = Math.abs(Math.round(difference));
  return size === 0 ? "비교했어요. 바꾸기 전과 손익이 같아요." : `비교했어요. 바꾸기 전보다 손익이 ${won(size)} ${difference < 0 ? "낮아요" : "높아요"}.`;
}

/** 손익이 예산의 몇 %인지. 반올림하면 0이 되는 작은 손익은 0%로 적지 않는다. */
export function shareOf(amount: number, budget: number): string {
  const percent = (Math.round(amount) / budget) * 100;
  return percent !== 0 && Math.abs(percent) < 0.05 ? "0.1% 미만" : signedPct(percent, 1);
}

const PRICE: Record<string, { label: string; shock: "equityPercent" | "goldPercent" | "realEstatePercent" }> = {
  주식: { label: "주가", shock: "equityPercent" },
  금: { label: "금 가격", shock: "goldPercent" },
  부동산: { label: "부동산 가격", shock: "realEstatePercent" },
};

/**
 * 상품 하나의 손익을 원인별로 나눈다. 금리, 환율, 비용은 서버가 준 몫을 쓰고 남은 손익을 가격 변화로 적는다.
 * 모두 더하면 늘 서버가 준 손익과 같다.
 */
export function causesOf(position: PracticePosition, holding: Holding, product: PracticeProduct, shocks: Shocks): Cause[] {
  const effect = (label: string) => position.effects.find(item => item.label === label)?.amount ?? 0;
  const price = PRICE[product.assetClass];
  const move = price ? shocks[price.shock] / 100 : 0;
  const causes: Cause[] = [
    { label: "금리", amount: effect("금리"), how: `금리 ${signed(shocks.ratePoints, "%p")}에 듀레이션(${holding.duration})을 곱한 만큼 반대로 움직였어요.` },
    { label: "회사채 가산금리", amount: effect("신용 스프레드"), how: `가산금리 ${signed(shocks.creditSpreadPoints, "%p")}만큼 가격이 반대로 움직였어요.` },
    { label: "환율", amount: effect("환율"), how: `환율 ${signed(shocks.fxPercent, "%")}만큼 해외 자산의 원화 값이 달라졌어요.` },
    { label: "보수", amount: effect("비용"), how: `연 보수 ${holding.annualFeePercent}%를 ${shocks.days}일 치 뺐어요.` },
    {
      label: "빌린 돈의 이자",
      amount: effect("차입이자"),
      how: `빌린 ${won(position.invested * (holding.leverage - 1))}의 이자를 연 ${holding.borrowingRatePercent}%로 ${shocks.days}일 치 뺐어요.`,
    },
  ];
  const rest = position.profitLoss - causes.reduce((sum, cause) => sum + cause.amount, 0);
  if (product.mechanism === "CALL" || product.mechanism === "PUT") {
    causes.push({
      label: "옵션 만기 손익",
      amount: rest,
      how: `만기 주가 ${Number((100 + shocks.equityPercent).toFixed(2))}, 행사가 ${holding.strike}, 프리미엄 ${holding.premium}일 때의 손익이에요. 잃어도 낸 돈까지예요.`,
    });
  } else if (price && (product.mechanism === "MARGIN" || product.mechanism === "FUTURES")) {
    const plainMove = position.invested * move;
    causes.push(
      { label: price.label, amount: plainMove, how: `넣은 돈만큼만 샀다면 ${price.label} ${signed(shocks[price.shock], "%")}로 생겼을 손익이에요.` },
      { label: "배수", amount: rest - plainMove, how: `${holding.leverage}배를 움직여서 그만큼 더 커진 손익이에요.` },
    );
  } else {
    causes.push({ label: price?.label ?? "가격", amount: rest, how: price ? `${price.label} ${signed(shocks[price.shock], "%")}를 그대로 받았어요.` : "가격이 달라진 만큼이에요." });
  }
  return causes.filter(cause => Math.abs(cause.amount) >= 0.5).sort(bySize);
}

const bySize = (a: { amount: number }, b: { amount: number }) => Math.abs(b.amount) - Math.abs(a.amount);

/** 같은 원인끼리 더해 크게 움직인 순서로 돌려준다. */
export function sumCauses(causes: Cause[]): Impact[] {
  const total = new Map<string, number>();
  for (const cause of causes) total.set(cause.label, (total.get(cause.label) ?? 0) + cause.amount);
  return [...total].map(([label, amount]) => ({ label, amount })).filter(item => Math.abs(item.amount) >= 0.5).sort(bySize);
}

interface AssetShare { assetClass: string; weight: number; profitLoss: number }

/** 자산군마다 비중과 손익. 담지 않고 남긴 돈은 현금에 더한다. */
export function byAsset(analysis: PracticeAnalysis): AssetShare[] {
  const shares = analysis.allocation.map(item => ({
    assetClass: item.assetClass,
    weight: item.weightPercent,
    profitLoss: analysis.positions.filter(position => position.assetClass === item.assetClass).reduce((sum, position) => sum + position.profitLoss, 0),
  }));
  if (analysis.unallocatedCash < 1) return shares;
  const left = (analysis.unallocatedCash / analysis.budget) * 100;
  const cash = shares.find(share => share.assetClass === "현금");
  if (cash) cash.weight += left;
  else shares.push({ assetClass: "현금", weight: left, profitLoss: 0 });
  return shares;
}

export const shareNote = (share: AssetShare) => `비중 ${pct(share.weight, 1)}`;

/** 상품을 더 배울 수 있는 개념 */
const CONCEPTS: Record<string, { slug: string; title: string }> = {
  cash: { slug: "cash", title: "예금과 현금성 자산" },
  stocks: { slug: "stocks", title: "주식" },
  etf: { slug: "etf", title: "ETF" },
  funds: { slug: "funds", title: "펀드" },
  bonds: { slug: "bonds", title: "채권" },
  gold: { slug: "gold", title: "금과 원자재" },
  reits: { slug: "reits", title: "부동산과 리츠" },
  margin: { slug: "leverage", title: "레버리지" },
  futures: { slug: "futures", title: "선물" },
  options: { slug: "options", title: "옵션" },
};

export const conceptOf = (slug: string): { slug: string; title: string } | undefined => CONCEPTS[slug];

/** 서버가 붙인 설명 가운데 이 상품에만 해당하는 것. 어느 상품에나 붙는 한 문장은 뺀다. */
export const cautionsOf = (position: PracticePosition, product: PracticeProduct) =>
  ["CALL", "PUT", "MARGIN", "FUTURES"].includes(product.mechanism) || position.endingValue < 0 ? position.observations.map(plain) : [];
