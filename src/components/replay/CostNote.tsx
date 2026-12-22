import type { ReplayCostModel } from "../../api/types";

const rate = (value: number) => `${value.toLocaleString("ko-KR", { maximumFractionDigits: 3 })}%`;

/** 평가액에서 빼는 비용과 체결 가정 */
export default function CostNote({ model }: { model: ReplayCostModel }) {
  return (
    <details className="fold rp-costs">
      <summary>사고팔 때 빼는 비용</summary>
      <p>
        {(model.initialCapital / 10_000).toLocaleString("ko-KR")}만 원으로 시작해요. 살 때와 팔 때 수수료 {rate(model.commissionPct)}와 불리하게 체결되는 몫 {rate(model.slippagePct)}를 빼고, 팔 때는 세금 {rate(model.sellTaxPct)}도 빼요.
      </p>
      <p>판단한 날의 마지막 가격에 사고판다고 보고, 1주보다 적은 양도 살 수 있어요. 실제 수수료와 세율은 증권사와 시기에 따라 달라요.</p>
    </details>
  );
}
