import { Link } from "react-router-dom";
import type { FundRow, SortKey } from "../../api/funds";
import { useShelf } from "../../context/ShelfContext";
import { bigWon, leverageLabel, pct, price } from "../../lib/format";
import { ChangeText, HeartButton } from "./ui";
import { useBasketToggle } from "./useBasketToggle";
import "../../styles/etf.css";

/** 운용사와 분류. 배수가 있는 상품은 이름만 보고 지나치지 않게 함께 적는다. */
const about = (row: FundRow) => [
  row.manager,
  row.type === "FUND" && "펀드",
  row.category.label + (row.classificationInferred ? "(추정)" : ""),
  leverageLabel(row.leverage),
].filter(Boolean).join(", ");

/** 상품 목록 표. 왼쪽 칸에 표시한 상품이 비교함에 담긴다. */
export default function FundTable({ rows, label, sort }: {
  rows: FundRow[];
  label: string;
  /** 지금 줄 세운 기준. 그 칸의 제목을 진하게 보여 준다. */
  sort?: { key: SortKey; dir: "asc" | "desc" };
}) {
  const { inBasket } = useShelf();
  const { toggle, toast } = useBasketToggle();
  const order = (key: SortKey) => sort?.key !== key ? undefined : sort.dir === "asc" ? "ascending" : "descending";

  return (
    <>
      <div className="table-wrap">
        <table className="table ef-funds" aria-label={label}>
          <thead>
            <tr>
              <th scope="col">비교</th>
              <th scope="col" aria-sort={order("name")}>상품</th>
              <th scope="col" aria-sort={order("fee")}>총보수(연)</th>
              <th scope="col" aria-sort={order("netAssets")}>순자산</th>
              <th scope="col" aria-sort={order("tradeValue")}>거래대금</th>
              <th scope="col">종가</th>
              <th scope="col" aria-sort={order("change")}>등락률</th>
              <th scope="col">관심</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => {
              const item = { code: row.code, name: row.name };
              return (
                <tr key={row.code}>
                  <td>
                    <label className="ef-pick">
                      <input type="checkbox" checked={inBasket(row.code)} onChange={() => toggle(item)} aria-label={`${row.name} 비교함에 담기`} />
                    </label>
                  </td>
                  <th scope="row">
                    <Link to={`/funds/${row.code}`}>
                      <strong>{row.name}</strong>
                      <span>{about(row)}</span>
                    </Link>
                  </th>
                  <td>{row.totalExpenseRatio === null ? "공시 확인" : pct(row.totalExpenseRatio, 3)}</td>
                  <td>{bigWon(row.netAssets)}</td>
                  <td>{bigWon(row.tradeValue)}</td>
                  <td>{price(row.close)}</td>
                  <td><ChangeText value={row.changeRate} /></td>
                  <td><HeartButton item={item} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {toast}
    </>
  );
}
