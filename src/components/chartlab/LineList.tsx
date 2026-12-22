import type { ChartDrawingItem, ChartOhlcBar } from "../../api/client";
import Icon from "../Icon";
import { isLine, nameOf, placeOf } from "./drawings";

/** 차트에 그은 선과 가격. 하나씩 지울 수 있다. */
export default function LineList({ drawings, bars, onRemove }: { drawings: ChartDrawingItem[]; bars: ChartOhlcBar[]; onRemove: (id: string) => void }) {
  if (drawings.length === 0) return <p className="cl-none">아직 그은 선이 없어요. 차트를 눌러 직접 긋거나 자동 추세선을 넣어 보세요.</p>;
  return (
    <ul className="cl-lines">
      {drawings.map(item => {
        const name = nameOf(item, drawings);
        const replaced = !isLine(item) && drawings.findLast(other => other.type === item.type) !== item;
        return (
          <li key={item.id}>
            <span>
              <strong>{name}</strong>
              <small>{placeOf(item, bars)}{replaced && ", 나중에 표시한 값으로 계산해요"}</small>
            </span>
            <button type="button" aria-label={`${name} 지우기`} onClick={() => onRemove(item.id)}><Icon name="close" size={18} /></button>
          </li>
        );
      })}
    </ul>
  );
}
