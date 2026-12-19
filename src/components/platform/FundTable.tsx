import { Link } from "react-router-dom";
import type { FundRow } from "../../api/funds";
import { useShelf } from "../../context/ShelfContext";
import { bigWon, leverageLabel, pct, price } from "../../lib/format";
import { HeartButton, RateBadge, Skeleton } from "./ui";

interface Props {
  rows: FundRow[];
  loading?: boolean;
  onBasketFull?: () => void;
  compact?: boolean;
  /** compact에서도 총보수 열을 보여 준다 */
  withFee?: boolean;
}

/**
 * 목록 행: 하트, 이름, 현재가, 등락률 배지, 순자산, 총보수, 비교 담기.
 * 링크는 이름 하나뿐이고, 행 전체 클릭은 ::after로 넓힌다. 버튼을 링크 안에 넣지 않는다.
 */
export default function FundTable({ rows, loading, onBasketFull, compact, withFee }: Props) {
  const { isWatched, toggleWatch, inBasket, toggleBasket } = useShelf();

  if (loading) {
    return (
      <div className="fund-table">
        {Array.from({ length: compact ? 3 : 8 }).map((_, i) => (
          <div className="ft-row" key={i}>
            <Skeleton h={18} w="40%" />
            <Skeleton h={18} w="20%" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`fund-table ${compact ? "compact" : ""} ${withFee ? "with-fee" : ""}`} role="table" aria-label="상품 목록">
      {!compact && (
        <div className="ft-head" role="row">
          <span role="columnheader" className="c-name">상품</span>
          <span role="columnheader" className="c-num">현재가</span>
          <span role="columnheader" className="c-num">등락률</span>
          <span role="columnheader" className="c-num hide-sm">순자산</span>
          <span role="columnheader" className="c-num hide-sm">총보수</span>
          <span role="columnheader" className="c-act">
            <span className="sr-only">비교</span>
          </span>
        </div>
      )}
      {rows.map((r) => {
        const lev = leverageLabel(r.leverage);
        const basketOn = inBasket(r.code);
        return (
          <div className="ft-row" role="row" key={r.code}>
            <span className="c-name" role="cell">
              <HeartButton on={isWatched(r.code)} label={r.name} onClick={() => toggleWatch({ code: r.code, name: r.name })} />
              <span className="nm">
                <Link to={`/funds/${r.code}`} className="row-link">
                  {r.name}
                </Link>
                <small>
                  <span className={`type-pill is-${(r.type ?? "ETF").toLowerCase()}`}>{r.type === "FUND" ? "펀드" : "ETF"}</span>{" "}
                  {[r.manager, r.category.label + (r.classificationInferred ? "(추정)" : "")].filter(Boolean).join(", ")}
                  {lev && <span className="lev-flag">{lev}</span>}
                </small>
              </span>
            </span>
            <span className="c-num" role="cell">{price(r.close)}</span>
            <span className="c-num" role="cell">
              <RateBadge value={r.changeRate} />
            </span>
            <span className="c-num hide-sm" role="cell">{bigWon(r.netAssets)}</span>
            <span className="c-num hide-sm fee-cell" role="cell">{r.totalExpenseRatio === null ? "공시 확인" : pct(r.totalExpenseRatio, 3)}</span>
            {!compact && (
              <span className="c-act" role="cell">
                <button
                  type="button"
                  className={`add-cmp ${basketOn ? "on" : ""}`}
                  aria-pressed={basketOn}
                  aria-label={basketOn ? `${r.name} 비교에서 빼기` : `${r.name} 비교에 담기`}
                  onClick={() => {
                    if (toggleBasket({ code: r.code, name: r.name }) === "full") onBasketFull?.();
                  }}
                >
                  {basketOn ? "담김" : "비교"}
                </button>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
