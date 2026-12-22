import type { AssetClass, WealthAllocationRow, WealthDiagnosisResponse, WealthHoldingInput } from "../../api/client";
import { ASSET_CLASSES, MAX_FEE_PCT } from "./holdings";

/** 화면이 쓰는 점검 결과. 서버 응답도 이 모양을 포함하므로 어디서 계산했든 같은 화면으로 보여 준다. */
export type Diagnosis = Omit<WealthDiagnosisResponse, "planTier" | "isPro" | "regulatoryNotice" | "raModels"> & {
  raModels: ModelResult[];
};
export type ModelResult = Omit<WealthDiagnosisResponse["raModels"][number], "name" | "summary">;

const round2 = (value: number) => Math.round(value * 100) / 100;

/** 여섯 자산군에 같은 비중 */
const equalWeights = () => ASSET_CLASSES.map(() => 100 / ASSET_CLASSES.length);

const MIN_VOL_PCT = 4.5;
export const CASH_CAP_PCT = 15;

/** 덜 흔들리는 자산일수록 많이 담는 비중. 상한을 넘는 현금성 몫은 나머지에 원래 비율대로 나눈다. 서버의 RaModels와 같은 식이다. */
function riskParityWeights(): number[] {
  const inverse = ASSET_CLASSES.map(item => 1 / Math.max(MIN_VOL_PCT, item.assumedVolPct));
  const sum = inverse.reduce((total, value) => total + value, 0);
  const raw = inverse.map(value => (value / sum) * 100);
  const cash = ASSET_CLASSES.findIndex(item => item.value === "CASH");
  if (raw[cash] <= CASH_CAP_PCT) return raw;
  const others = raw.reduce((total, weight, index) => (index === cash ? total : total + weight), 0);
  const scale = (others + raw[cash] - CASH_CAP_PCT) / others;
  return raw.map((weight, index) => (index === cash ? CASH_CAP_PCT : weight * scale));
}

/** 자산군끼리 따로 움직인다고 보고 구한 단순한 변동성 */
const volatilityOf = (weights: number[]) =>
  round2(Math.sqrt(weights.reduce((sum, weight, index) => sum + ((weight / 100) * ASSET_CLASSES[index].assumedVolPct) ** 2, 0)));

/** 브라우저에서만 하는 점검. 서버의 WealthService와 같은 식이고, 서버만 아는 시장 상태가 필요한 배분은 뺀다. */
export function diagnose(rows: WealthHoldingInput[]): Diagnosis {
  const valid = rows.filter(row => Number.isFinite(row.amountKrw) && row.amountKrw >= 0);
  const total = valid.reduce((sum, row) => sum + row.amountKrw, 0);
  const amounts = new Map<AssetClass, number>(ASSET_CLASSES.map(item => [item.value, 0]));
  let hhi = 0;
  let fee = 0;
  for (const row of valid) {
    amounts.set(row.assetClass, (amounts.get(row.assetClass) ?? 0) + row.amountKrw);
    const feePct = Number.isFinite(row.annualFeePct) ? Math.max(0, Math.min(MAX_FEE_PCT, row.annualFeePct)) : 0;
    fee += row.amountKrw * (feePct / 100);
    if (total > 0) hhi += ((row.amountKrw / total) * 100) ** 2;
  }

  const breakdown = (weights?: number[]): WealthAllocationRow[] => ASSET_CLASSES.map((item, index) => {
    const amount = amounts.get(item.value) ?? 0;
    return {
      assetClass: item.value,
      label: item.label,
      currentAmountKrw: Math.round(amount),
      currentWeightPct: total > 0 ? round2((amount / total) * 100) : 0,
      targetWeightPct: weights ? round2(weights[index]) : null,
      deltaKrw: weights && total > 0 ? Math.round(total * (weights[index] / 100) - amount) : null,
    };
  });
  const model = (code: string, weights: number[]): ModelResult =>
    ({ code, estimatedVolPct: volatilityOf(weights), proLocked: false, allocations: breakdown(weights) });

  return {
    totalAmountKrw: Math.round(total),
    holdingCount: valid.length,
    hhiConcentration: Math.round(hhi),
    hhiLabel: hhi >= 2500 ? "집중 높음" : hhi >= 1500 ? "보통" : total > 0 ? "분산 양호" : "자산 없음",
    weightedAnnualFeePct: total > 0 ? round2((fee / total) * 100) : 0,
    estimatedAnnualFeeKrw: Math.round(fee),
    currentRegimeLevel: "",
    regimeSource: "",
    currentBreakdown: breakdown(),
    raModels: [model("EQUAL_WEIGHT", equalWeights()), model("RISK_PARITY_INV_VOL", riskParityWeights())],
  };
}
