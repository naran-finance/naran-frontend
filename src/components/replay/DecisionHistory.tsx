import type { ReplaySessionView } from "../../api/types";
import { pct, won } from "../../lib/format";
import Change from "./Change";
import { plain } from "./words";

/** 지금까지 내린 판단과 그 뒤에 열린 결과 */
export default function DecisionHistory({ view }: { view: ReplaySessionView }) {
  const { portfolio, decisions } = view;
  return (
    <section className="section" aria-labelledby="rp-history-title">
      <div className="section-head"><h2 id="rp-history-title">지난 판단과 결과</h2></div>
      <dl className="stats">
        <div><dt>내 평가액</dt><dd>{won(portfolio.value)}</dd><dd>비용을 빼고 <Change value={portfolio.totalReturnPct} /></dd></div>
        <div><dt>첫 판단 때 전부 샀다면</dt><dd><Change value={portfolio.buyAndHoldReturnPct} /></dd></div>
        <div><dt>지금 보유 비중</dt><dd>{pct(portfolio.stockWeightPct, 0)}</dd></div>
        <div><dt>지금까지 낸 비용</dt><dd>{won(portfolio.totalCost)}</dd></div>
      </dl>
      <ol className="rows rp-history">
        {decisions.map(decision => (
          <li key={decision.step}>
            <div>
              <h3>{decision.step + 1}번째 판단, {decision.decisionDay}일째에 {plain(decision.positionLabel)}</h3>
              <p className="rp-quote">{decision.rationale}</p>
              <p>
                {decision.revealedUntilDay}일째까지 주가 <Change value={decision.stockReturnPct} />, 내 평가액 <Change value={decision.portfolioReturnPct} />
                {decision.cost > 0 && `, 낸 비용 ${won(decision.cost)}`}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
