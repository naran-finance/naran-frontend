import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onRecordsCleared } from "../lib/personalRecords";

/** 로그인 없이 쓰는 관심 목록(이 브라우저에만 저장)과 비교 바구니(최대 4개). 로그아웃하면 지워진다. */
export interface ShelfItem {
  code: string;
  name: string;
}

interface ShelfValue {
  watch: ShelfItem[];
  isWatched: (code: string) => boolean;
  toggleWatch: (item: ShelfItem) => void;
  basket: ShelfItem[];
  inBasket: (code: string) => boolean;
  toggleBasket: (item: ShelfItem) => "added" | "removed" | "full";
  clearBasket: () => void;
  recent: ShelfItem[];
  pushRecent: (item: ShelfItem) => void;
}

export const MAX_COMPARE = 4;
const WATCH_KEY = "finmate.watch";
const BASKET_KEY = "finmate.compare";
const RECENT_KEY = "finmate.recent";

function load(key: string): ShelfItem[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x.code === "string") : [];
  } catch {
    return [];
  }
}

function save(key: string, items: ShelfItem[]) {
  try {
    // 빈 목록은 적지 않는다. 지운 뒤에 빈 값이 다시 남지 않게 한다.
    if (items.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* 저장소를 못 쓰는 환경에서도 화면은 동작해야 한다 */
  }
}

const ShelfContext = createContext<ShelfValue | null>(null);

export function ShelfProvider({ children }: { children: ReactNode }) {
  const [watch, setWatch] = useState<ShelfItem[]>(() => load(WATCH_KEY));
  const [basket, setBasket] = useState<ShelfItem[]>(() => load(BASKET_KEY).slice(0, MAX_COMPARE));

  const [recent, setRecent] = useState<ShelfItem[]>(() => load(RECENT_KEY).slice(0, 8));
  useEffect(() => save(RECENT_KEY, recent), [recent]);
  const pushRecent = useCallback((item: ShelfItem) => {
    setRecent((prev) => [item, ...prev.filter((x) => x.code !== item.code)].slice(0, 8));
  }, []);

  useEffect(() => save(WATCH_KEY, watch), [watch]);
  useEffect(() => save(BASKET_KEY, basket), [basket]);

  useEffect(() => onRecordsCleared(() => {
    setWatch([]);
    setBasket([]);
    setRecent([]);
  }), []);

  const toggleWatch = useCallback((item: ShelfItem) => {
    setWatch((prev) =>
      prev.some((x) => x.code === item.code) ? prev.filter((x) => x.code !== item.code) : [item, ...prev].slice(0, 50),
    );
  }, []);

  const toggleBasket = useCallback(
    (item: ShelfItem): "added" | "removed" | "full" => {
      if (basket.some((x) => x.code === item.code)) {
        setBasket(basket.filter((x) => x.code !== item.code));
        return "removed";
      }
      if (basket.length >= MAX_COMPARE) return "full";
      setBasket([...basket, item]);
      return "added";
    },
    [basket],
  );

  const value = useMemo<ShelfValue>(
    () => ({
      watch,
      isWatched: (code) => watch.some((x) => x.code === code),
      toggleWatch,
      basket,
      inBasket: (code) => basket.some((x) => x.code === code),
      toggleBasket,
      clearBasket: () => setBasket([]),
      recent,
      pushRecent,
    }),
    [watch, basket, toggleWatch, toggleBasket, recent, pushRecent],
  );

  return <ShelfContext.Provider value={value}>{children}</ShelfContext.Provider>;
}

export function useShelf() {
  const ctx = useContext(ShelfContext);
  if (!ctx) throw new Error("ShelfProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}
