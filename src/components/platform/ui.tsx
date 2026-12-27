import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useCapabilities } from "../../context/CapabilitiesContext";
import { useShelf, type ShelfItem } from "../../context/ShelfContext";
import { signedPct, tone } from "../../lib/format";
import Notice from "../ui/Notice";

/** 오르내림. 색을 못 봐도 알 수 있게 부호를 함께 적는다. */
export function ChangeText({ value }: { value: number | null | undefined }) {
  return <span className={`ef-change chg ${tone(value)}`}>{signedPct(value)}</span>;
}

/** 뜻이 낯선 말. 누르면 용어 사전의 풀이로 간다. */
export function Term({ slug, children }: { slug: string; children: ReactNode }) {
  return <Link className="ef-term" to={`/glossary/${slug}`}>{children}</Link>;
}

function Heart() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.9 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.7 1.1-1.6 2.7-2.7 4.7-2.7 3.4 0 5.7 3.2 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
    </svg>
  );
}

/** 목록에서 관심 상품에 넣고 빼는 하트 */
export function HeartButton({ item }: { item: ShelfItem }) {
  const { isWatched, toggleWatch } = useShelf();
  const on = isWatched(item.code);
  return (
    <button type="button" className={on ? "ef-heart is-on" : "ef-heart"} aria-pressed={on} aria-label={`${item.name} 관심 상품`} onClick={() => toggleWatch(item)}>
      <Heart />
    </button>
  );
}

/** 상품 상세에서 관심 상품에 넣고 빼는 단추 */
export function WatchButton({ item }: { item: ShelfItem }) {
  const { isWatched, toggleWatch } = useShelf();
  const on = isWatched(item.code);
  return (
    <button type="button" className={on ? "btn btn-secondary ef-watch is-on" : "btn btn-secondary ef-watch"} onClick={() => toggleWatch(item)}>
      <Heart />{on ? "관심 상품에서 빼기" : "관심 상품에 담기"}
    </button>
  );
}

/** 상품과 숫자가 실제가 아닐 때 화면 위에서 한 번 알린다. 메뉴에서 뺀 화면은 맨 위에서 이미 알리므로(ShelfLayout) 겹쳐 띄우지 않는다. */
export function SampleNotice() {
  const { known, data } = useCapabilities();
  if (known && !data.funds) return null;
  return (
    <Notice>
      <strong>예시 데이터</strong>예요. 상품 이름, 가격, 보수는 기능을 보여 드리려고 지어낸 것이라 실제로 거래되는 상품이 아니에요.
    </Notice>
  );
}
