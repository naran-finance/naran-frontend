import { Link } from "react-router-dom";
import type { PracticeProduct, PracticeScenario } from "../../api/types";
import { signedWon, tone, won } from "../../lib/format";
import { conceptPath } from "../../lib/learnLinks";
import { plain } from "../diagnosis/plain";
import ImpactList from "./ImpactList";
import { byAsset, causesOf, cautionsOf, conceptOf, shareNote, shareOf, shockName, sumCauses, type Outcome } from "./model";

/** 총손익을 먼저 보여 주고, 어느 자산이 무엇 때문에 움직였는지로 나눈다. */
export default function ShockResult({ outcome: { analysis, mix, shocks }, products, scenarios }: {
  outcome: Outcome;
  products: Map<string, PracticeProduct>;
  scenarios: PracticeScenario[];
}) {
  const parts = analysis.positions.flatMap(position => {
    const holding = mix.holdings.find(item => item.rowId === position.rowId);
    const product = products.get(position.productId);
    return holding && product ? [{ position, causes: causesOf(position, holding, product, shocks), cautions: cautionsOf(position, product) }] : [];
  });
  const causes = sumCauses(parts.flatMap(part => part.causes));
  const { budget, profitLoss, linearExposureRatio, optionPremium } = analysis;

  return (
    <>
      <p className="px-basis">적용한 충격: {shockName(shocks, scenarios)}. 비용은 {shocks.days}일 치를 뺐어요. 실제 시세, 세금, 중간 매매는 넣지 않은 가정 계산이에요.</p>
      <dl className="stats">
        <div>
          <dt>손익</dt>
          <dd className={`chg ${tone(Math.round(profitLoss))}`}>{signedWon(profitLoss)}</dd>
          <dd>총 예산의 {shareOf(profitLoss, budget)}</dd>
        </div>
        <div>
          <dt>충격 뒤 평가액</dt>
          <dd>{won(analysis.endingValue)}</dd>
          <dd>{won(budget)}에서 시작했어요.</dd>
        </div>
        <div>
          <dt>배수까지 더한 투자 규모</dt>
          <dd>예산의 {linearExposureRatio.toFixed(2)}배</dd>
          <dd>1배를 넘으면 낸 돈보다 큰 금액이 움직여요.{optionPremium > 0 && ` 옵션에 낸 ${won(optionPremium)}은 빠져 있어요.`}</dd>
        </div>
      </dl>

      <div className="px-why">
        <section aria-labelledby="px-by-asset">
          <h3 id="px-by-asset">어느 자산에서 생겼나요</h3>
          <ImpactList budget={budget} items={byAsset(analysis).map(share => ({ label: share.assetClass, note: shareNote(share), amount: share.profitLoss }))} />
        </section>
        <section aria-labelledby="px-by-cause">
          <h3 id="px-by-cause">무엇 때문에 움직였나요</h3>
          {causes.length > 0 ? <ImpactList budget={budget} items={causes} /> : <p>이 배분에는 이 충격으로 움직이는 상품이 없어요.</p>}
        </section>
      </div>

      <section className="px-lessons" aria-labelledby="px-lessons">
        <h3 id="px-lessons">이번 결과에서 볼 점</h3>
        <ul>{analysis.lessons.map(lesson => <li key={lesson}>{plain(lesson)}</li>)}</ul>
      </section>

      <section aria-labelledby="px-by-product">
        <h3 id="px-by-product">상품마다 자세히</h3>
        {parts.map(({ position, causes: own, cautions }) => {
          const concept = conceptOf(position.conceptSlug);
          return (
            <details key={position.rowId} className="fold">
              <summary>{position.label} <span className={`chg ${tone(Math.round(position.profitLoss))}`}>{signedWon(position.profitLoss)}</span></summary>
              {own.length > 0
                ? <ul>{own.map(cause => <li key={cause.label}><strong>{cause.label} {signedWon(cause.amount)}</strong> {cause.how}</li>)}</ul>
                : <p>이 충격에는 움직이지 않아요.</p>}
              {cautions.map(caution => <p key={caution}>{caution}</p>)}
              {concept && <p><Link to={conceptPath(concept.slug)}>{concept.title} 개념 읽기</Link></p>}
            </details>
          );
        })}
      </section>
    </>
  );
}
