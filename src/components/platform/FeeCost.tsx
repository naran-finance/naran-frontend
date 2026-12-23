import { useId, type ReactNode } from "react";
import { pct, simpleFeeCost, won } from "../../lib/format";
import AmountInput from "../ui/AmountInput";
import Segmented from "../ui/Segmented";
import { spokenWon, type FeeTerms } from "./fee";
import type { LineTone } from "./lines";
import "../../styles/etf.css";

export interface FeeItem {
  key: string;
  name: string;
  /** 연 총보수(%). 알 수 없으면 null */
  rate: number | null;
  /** 상품이 아니라 크기를 가늠하라고 넣은 줄이면 true. 가장 낮은 상품을 고를 때 뺀다. */
  guide?: boolean;
  tone?: LineTone;
}

const MAX_AMOUNT = 10_000_000_000;
const AMOUNTS = [10_000_000, 50_000_000, 100_000_000].map(amount => ({ value: String(amount), label: spokenWon(amount) }));
const YEARS = ["1", "3", "5", "10"].map(years => ({ value: years, label: `${years}년` }));

/** 같은 돈을 같은 기간 맡겼을 때 보수로 나가는 금액. 상품 상세와 나란히 비교가 함께 쓴다. */
export default function FeeCost({ terms, onTerms, items, ask, children }: {
  terms: FeeTerms;
  onTerms: (terms: FeeTerms) => void;
  items: FeeItem[];
  /** 답을 내기 전에 먼저 받아야 할 값이 있을 때의 안내 */
  ask?: string;
  /** 금액과 기간 옆에 더 놓을 입력칸 */
  children?: ReactNode;
}) {
  const amountId = useId();
  const costs = items.map(item => ({ ...item, cost: item.rate === null ? null : simpleFeeCost(terms.amount, terms.years, item.rate) }));
  const known = costs.flatMap(item => (item.guide || item.cost === null ? [] : [{ name: item.name, cost: item.cost }]));
  const least = Math.min(...known.map(item => item.cost));
  const gap = Math.round(Math.max(...known.map(item => item.cost)) - least);
  const kept = `${spokenWon(terms.amount)}을 ${terms.years}년 두면`;
  const longest = Math.max(...costs.map(item => item.cost ?? 0));

  return (
    <div className="panel ef-card">
      <div className="ef-terms">
        <div>
          <label className="field-label" htmlFor={amountId}>투자 금액</label>
          <div className="ef-unit">
            <AmountInput id={amountId} placeholder="0" value={terms.amount || NaN} onChange={amount => onTerms({ ...terms, amount: Math.min(MAX_AMOUNT, amount || 0) })} />
            <span>원</span>
          </div>
        </div>
        <Segmented label="자주 쓰는 금액" options={AMOUNTS} value={String(terms.amount)} onChange={amount => onTerms({ ...terms, amount: Number(amount) })} />
        <div>
          <span className="field-label">보유 기간</span>
          <Segmented label="보유 기간" options={YEARS} value={String(terms.years)} onChange={years => onTerms({ ...terms, years: Number(years) })} />
        </div>
        {children}
      </div>

      <p className="ef-answer" role="status">
        {ask ? ask
          : known.length === 0 ? "총보수를 알 수 없어서 아직 계산하지 못했어요."
          : terms.amount === 0 ? "금액을 적으면 바로 계산해 드려요."
          : gap > 0 ? <>{kept} 보수가 가장 낮은 상품과 높은 상품의 차이가 <strong>약 {won(gap)}</strong>이에요.</>
          : <>{kept} {known.length > 1 ? "어느 상품이든" : `${known[0].name}의`} 보수로 <strong>약 {won(least)}</strong>이 나가요.</>}
      </p>

      <ul className="ef-costs">
        {costs.map(item => (
          <li key={item.key} className={item.guide ? "is-muted" : undefined}>
            <div>
              <strong>{item.name}</strong>
              {!item.guide && <span>{item.rate === null ? "총보수 공시 확인" : `연 ${pct(item.rate, 3)}`}</span>}
            </div>
            <div className={`ef-cost-bar${item.tone ? ` ef-line-${item.tone}` : ""}`} aria-hidden="true">
              <i style={{ width: `${item.cost && longest > 0 ? Math.max(1, item.cost / longest * 100) : 0}%` }} />
            </div>
            <div>
              <strong>{item.cost === null ? "-" : `약 ${won(item.cost)}`}</strong>
              {!item.guide && item.cost !== null && item.cost > least && <span>{won(item.cost - least)} 더</span>}
            </div>
          </li>
        ))}
      </ul>

      <p className="ef-fine">금액이 그대로라고 보고 금액, 기간, 총보수를 곱한 값이에요. 그동안의 수익과 손실, 세금, 사고팔 때 드는 비용은 넣지 않았어요.</p>
    </div>
  );
}
