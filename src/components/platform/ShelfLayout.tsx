import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { MAX_COMPARE, useShelf, type ShelfItem } from "../../context/ShelfContext";
import Icon from "../Icon";
import "../../styles/etf.css";

/** 옆 목록에서 처음에 보여 주는 개수 */
const SHOWN = 6;

/**
 * ETF 화면의 틀. main을 여기서 그리므로 화면에서 다시 그리지 않는다.
 * 옆에는 관심 상품과 최근 본 상품을, 아래에는 비교함을 둔다. 비교 화면처럼 같은 내용이 이미 있으면 끈다.
 */
export default function ShelfLayout({ children, rail = true, tray = true }: { children: ReactNode; rail?: boolean; tray?: boolean }) {
  return (
    <>
      <main className="page">
        {rail ? <div className="shelf"><div className="shelf-main">{children}</div><Rail /></div> : children}
      </main>
      {tray && <Tray />}
    </>
  );
}

function Rail() {
  const { code } = useParams();
  const { watch, toggleWatch, recent } = useShelf();
  const seen = recent.filter(item => item.code !== code?.toUpperCase());
  if (watch.length === 0 && seen.length === 0) return null;
  return (
    <aside className="shelf-rail" aria-label="관심 상품과 최근 본 상품">
      {watch.length > 0 && <RailList title="관심 상품" items={watch} onRemove={toggleWatch} />}
      {seen.length > 0 && <RailList title="최근 본 상품" items={seen} />}
    </aside>
  );
}

function RailList({ title, items, onRemove }: { title: string; items: ShelfItem[]; onRemove?: (item: ShelfItem) => void }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, SHOWN);
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {shown.map(item => (
          <li key={item.code}>
            <Link to={`/funds/${item.code}`}>{item.name}</Link>
            {onRemove && (
              <button type="button" className="ef-x" aria-label={`${item.name} 관심 상품에서 빼기`} onClick={() => onRemove(item)}><Icon name="close" size={16} /></button>
            )}
          </li>
        ))}
      </ul>
      {shown.length < items.length && <button type="button" className="ef-text" onClick={() => setAll(true)}>{items.length}개 모두 보기</button>}
    </section>
  );
}

function Tray() {
  const { basket, toggleBasket, clearBasket } = useShelf();
  if (basket.length === 0) return null;
  return (
    <div className="tray" role="region" aria-label="비교함">
      <div className="tray-in">
        <strong role="status">비교함 {basket.length}/{MAX_COMPARE}</strong>
        <ul>
          {basket.map(item => (
            <li key={item.code}>
              <span>{item.name}</span>
              <button type="button" className="ef-x" aria-label={`${item.name} 비교함에서 빼기`} onClick={() => toggleBasket(item)}><Icon name="close" size={16} /></button>
            </li>
          ))}
        </ul>
        <button type="button" className="tray-clear" onClick={clearBasket}>비우기</button>
        {basket.length < 2
          ? <span className="tray-more">하나 더 담아 주세요</span>
          : <Link className="btn btn-primary" to={`/compare?codes=${basket.map(item => item.code).join(",")}`}>비교하기</Link>}
      </div>
    </div>
  );
}
