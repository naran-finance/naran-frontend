import type { WealthHoldingInput } from "../../api/client";
import { pct, won } from "../../lib/format";
import Bars from "./Bars";
import type { Diagnosis } from "./diagnosis";

/** 어디에 쏠려 있는지: 자산군 비중과 항목별 쏠림 점수 */
export default function SpreadResult({ diagnosis, rows }: { diagnosis: Diagnosis; rows: WealthHoldingInput[] }) {
  const total = diagnosis.totalAmountKrw;
  const held = diagnosis.currentBreakdown.filter(item => item.currentAmountKrw > 0).sort((a, b) => b.currentAmountKrw - a.currentAmountKrw);
  const none = diagnosis.currentBreakdown.filter(item => item.currentAmountKrw <= 0);
  const largest = rows.reduce((max, row) => (row.amountKrw > max.amountKrw ? row : max));
  if (held.length === 0) {
    return (
      <section className="section" aria-labelledby="we-spread-title">
        <div className="section-head">
          <h2 id="we-spread-title">비중을 계산할 금액이 없어요</h2>
          <p>평가금액이 모두 0원이에요. 금액을 적고 다시 계산해 주세요.</p>
        </div>
      </section>
    );
  }
  return (
    <section className="section" aria-labelledby="we-spread-title">
      <div className="section-head">
        <h2 id="we-spread-title">{held.length === 1 ? `${held[0].label}에 모두 몰려 있어요` : `${held[0].label} 비중이 ${pct(held[0].currentWeightPct, 1)}로 가장 커요`}</h2>
      </div>
      <Bars
        label="자산군별 비중"
        items={held.map(item => ({
          key: item.assetClass,
          name: item.label,
          percent: item.currentWeightPct,
          value: `${pct(item.currentWeightPct, 1)}, ${won(item.currentAmountKrw)}`,
        }))}
      />
      {none.length > 0 && <p className="we-note">갖고 있지 않은 자산군: {none.map(item => item.label).join(", ")}</p>}
      <dl className="stats we-stats">
        <div><dt>총 평가금액</dt><dd>{won(total)}</dd><dd>{diagnosis.holdingCount}개 항목</dd></div>
        <div><dt>가장 큰 항목의 비중</dt><dd>{pct((largest.amountKrw / total) * 100, 1)}</dd><dd>{largest.assetName}</dd></div>
        <div><dt>쏠림 점수(HHI)</dt><dd>{diagnosis.hhiConcentration.toLocaleString("ko-KR")}</dd><dd>{diagnosis.hhiLabel}</dd></div>
      </dl>
      <p className="we-note">쏠림 점수는 항목마다 비중을 제곱해 더한 값이라 한 항목에 몰릴수록 커져요. 1,500보다 작으면 고르게 나뉜 편, 2,500부터는 많이 쏠린 편으로 봐요. ETF는 안에 여러 종목이 있어도 한 항목으로 셌어요.</p>
    </section>
  );
}
