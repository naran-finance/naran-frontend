import { Link } from "react-router-dom";
import type { WealthHoldingInput } from "../../api/client";
import { linkShown, pageLabel } from "../../content/nav";
import { useCapabilities } from "../../context/CapabilitiesContext";
import { pct, won } from "../../lib/format";
import Bars from "./Bars";
import type { Diagnosis } from "./diagnosis";
import { MAX_FEE_PCT } from "./holdings";

/** 견주어 볼 낮은 보수의 예 */
const LOW_FEE_PCT = 0.05;
const YEARS = 10;
const SHOWN = 4;

/** 해마다 보수로 얼마가 나가는지, 10년이면 얼마가 되는지 */
export default function FeeResult({ diagnosis, rows }: { diagnosis: Diagnosis; rows: WealthHoldingInput[] }) {
  const { data } = useCapabilities();
  if (diagnosis.totalAmountKrw <= 0) return null;
  const annual = diagnosis.estimatedAnnualFeeKrw;
  if (annual <= 0) {
    return (
      <section className="section" aria-labelledby="we-fee-title">
        <div className="section-head">
          <h2 id="we-fee-title">보수로 나가는 돈이 0원이에요</h2>
          <p>연 보수가 있는 상품이라면 표에 적어 주세요. 해마다 나가는 돈을 계산해 드려요.</p>
        </div>
      </section>
    );
  }

  const later = annual * YEARS;
  const lowLater = Math.round(diagnosis.totalAmountKrw * (LOW_FEE_PCT / 100)) * YEARS;
  const more = Math.max(0, later - lowLater);
  const costs = rows
    .map((row, index) => ({
      key: String(index),
      name: row.assetName.trim() || row.ticker.trim(),
      feePct: Math.min(MAX_FEE_PCT, row.annualFeePct),
      cost: Math.round(row.amountKrw * (Math.min(MAX_FEE_PCT, row.annualFeePct) / 100)) * YEARS,
    }))
    .filter(item => item.cost > 0)
    .sort((a, b) => b.cost - a.cost);
  const rest = costs.slice(SHOWN);
  const restCost = rest.reduce((sum, item) => sum + item.cost, 0);
  const share = (cost: number) => Math.min(100, (cost / later) * 100);

  return (
    <section className="section" aria-labelledby="we-fee-title">
      <div className="section-head"><h2 id="we-fee-title">보수로 한 해에 {won(annual)}쯤 나가요</h2></div>
      <dl className="stats we-stats">
        <div><dt>평균 보수</dt><dd>연 {pct(diagnosis.weightedAnnualFeePct)}</dd><dd>금액이 큰 항목을 더 크게 쳐서 낸 평균</dd></div>
        <div><dt>{YEARS}년 동안 내는 보수</dt><dd>{won(later)}</dd><dd>평가금액이 그대로일 때</dd></div>
        <div>
          <dt>연 {pct(LOW_FEE_PCT)}였다면 {YEARS}년 동안</dt>
          <dd>{won(lowLater)}</dd>
          <dd>{more > 0 ? `지금보다 ${won(more)} 덜 나가요.` : "지금 보수가 이 수준이거나 더 낮아요."}</dd>
        </div>
      </dl>
      {costs.length > 0 && <>
        <h3 className="we-sub">어디에서 많이 나가나요?</h3>
        <Bars
          label={`${YEARS}년 보수에서 항목마다 차지하는 비중`}
          items={[
            ...costs.slice(0, SHOWN).map(item => ({ key: item.key, name: item.name, percent: share(item.cost), value: `연 ${pct(item.feePct)}, ${won(item.cost)}` })),
            ...(rest.length > 0 ? [{ key: "rest", name: `나머지 ${rest.length}개`, percent: share(restCost), value: won(restCost) }] : []),
          ]}
        />
      </>}
      <p className="we-note">
        {YEARS}년 금액은 지금 평가금액이 그대로라고 보고 해마다의 보수를 더한 값이에요. 수익률, 매매 수수료, 세금은 넣지 않았어요.
        {linkShown("/compare", data) && <> 보수가 다른 상품은 <Link to="/compare">{pageLabel("/compare")}</Link>에서 한 표로 볼 수 있어요.</>}
      </p>
    </section>
  );
}
