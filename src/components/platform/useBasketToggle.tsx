import { MAX_COMPARE, useShelf, type ShelfItem } from "../../context/ShelfContext";
import { useToast } from "../../hooks/useToast";

/** 비교함에 담거나 뺀다. 자리가 없어 담지 못하면 이유를 알린다. */
export function useBasketToggle() {
  const { toggleBasket } = useShelf();
  const { show, node } = useToast();
  const toggle = (item: ShelfItem) => {
    if (toggleBasket(item) === "full") show(`비교함에는 ${MAX_COMPARE}개까지 담을 수 있어요. 하나를 빼고 다시 담아 주세요.`);
  };
  return { toggle, toast: <div className="ef-toast">{node}</div> };
}
