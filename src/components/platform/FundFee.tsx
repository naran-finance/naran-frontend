import { useId, useState } from "react";
import { Link } from "react-router-dom";
import type { FundDetail, FundRow, Peers } from "../../api/funds";
import { pageLabel } from "../../content/nav";
import FeeCost, { type FeeItem } from "./FeeCost";
import { FIRST_TERMS } from "./fee";

/** 보수가 낮은 편인지 높은 편인지 가늠하라고 함께 보여 주는 값(%) */
const GUIDE_RATES = [0.05, 0.5];

const onlyNumber = (text: string) => {
  const [whole, ...rest] = text.replace(/[^0-9.]/g, "").split(".");
  return rest.length > 0 ? `${whole}.${rest.join("")}` : whole;
};

/** 상품 상세의 보수 계산기. 비슷한 상품 가운데 보수가 가장 낮은 것과 견준다. */
export default function FundFee({ fund, peers }: { fund: FundDetail; peers: Peers | null }) {
  const rateId = useId();
  const [terms, setTerms] = useState(FIRST_TERMS);
  const [rate, setRate] = useState(fund.totalExpenseRatio === null ? "" : String(fund.totalExpenseRatio));
  const typed = Number.parseFloat(rate);
  const mine = Number.isFinite(typed) ? typed : null;
  const cheapest = (peers?.items ?? [])
    .filter(peer => peer.totalExpenseRatio !== null && peer.code !== fund.code)
    .reduce<FundRow | null>((best, peer) => (!best || (peer.totalExpenseRatio ?? 0) < (best.totalExpenseRatio ?? 0) ? peer : best), null);

  const items: FeeItem[] = [
    { key: fund.code, name: fund.name, rate: mine, tone: "1" },
    ...(cheapest ? [{ key: cheapest.code, name: cheapest.name, rate: cheapest.totalExpenseRatio }] : []),
    ...GUIDE_RATES.filter(guide => guide !== mine).map(guide => ({ key: `guide-${guide}`, name: `보수가 연 ${guide}%라면`, rate: guide, guide: true })),
  ];

  return (
    <section className="section" aria-labelledby="fund-fee">
      <div className="section-head">
        <h2 id="fund-fee">보수 계산기</h2>
        <p>총보수는 상품을 갖고 있는 동안 매년 빠져나가는 비용이에요. {cheapest ? "아래 비슷한 상품 가운데 보수가 가장 낮은 것과 견줘 보세요." : "금액과 기간을 바꿔 가며 얼마나 나가는지 보세요."}</p>
      </div>
      <FeeCost
        terms={terms}
        onTerms={setTerms}
        items={items}
        ask={mine === null ? "이 상품의 총보수를 적으면 바로 계산해 드려요. 운용사 누리집이나 투자설명서에 있어요." : undefined}
      >
        <div>
          <label className="field-label" htmlFor={rateId}>총보수(연)</label>
          <div className="ef-unit">
            <input id={rateId} className="field-input ef-rate" inputMode="decimal" value={rate} placeholder="공시 확인" onChange={event => setRate(onlyNumber(event.target.value))} />
            <span>%</span>
          </div>
        </div>
      </FeeCost>
      {cheapest && (
        <p className="ef-fine">
          {peers?.basis === "SAME_CATEGORY" && "분류만 같고 따라가는 지수나 배수는 다른 상품이에요. "}
          두 상품의 다른 점은 <Link to={`/compare?codes=${encodeURIComponent(`${fund.code},${cheapest.code}`)}`}>{pageLabel("/compare")}</Link>에서 한 표로 볼 수 있어요.
        </p>
      )}
    </section>
  );
}
