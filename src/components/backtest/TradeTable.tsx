import { useState } from "react";
import type { StudioTradeMarker } from "../../api/client";
import { date, price, signedPct, tone } from "../../lib/format";
import { reasonOf } from "./config";

const FIRST = 12;

/** 사고판 날과 까닭. 최근 것부터 보여 준다. */
export default function TradeTable({ trades }: { trades: StudioTradeMarker[] }) {
  const [all, setAll] = useState(false);
  if (trades.length === 0) return <div className="empty"><p>이 규칙으로는 한 번도 사지 않았어요. 기준을 조금 느슨하게 바꿔서 다시 계산해 보세요.</p></div>;
  const rows = [...trades].reverse().slice(0, all ? undefined : FIRST);
  return (
    <>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="사고판 내역 표">
        <table className="table">
          <thead><tr><th scope="col">날짜</th><th scope="col">한 일</th><th scope="col">가격</th><th scope="col">까닭</th><th scope="col">산 값에 견준 수익</th></tr></thead>
          <tbody>
            {rows.map(trade => (
              <tr key={`${trade.date}-${trade.side}`}>
                <th scope="row">{date(trade.date)}</th>
                <td>{trade.side === "BUY" ? "사기" : "팔기"}</td>
                <td>{price(trade.price)}</td>
                <td>{reasonOf(trade)}</td>
                <td className={`chg ${tone(trade.returnPct)}`}>{trade.returnPct === null ? "" : signedPct(trade.returnPct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {trades.length > FIRST && !all && <button type="button" className="btn btn-secondary btn-small" onClick={() => setAll(true)}>모두 보기({trades.length}건)</button>}
    </>
  );
}
