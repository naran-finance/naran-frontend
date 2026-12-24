import { useEffect, useState } from "react";

/**
 * 첫 화면을 그린 뒤 브라우저가 한가해지면 true가 된다. 급하지 않은 코드를 그때 불러오는 데 쓴다.
 * 한가해지지 않아도 timeout(밀리초)이 지나면 켜진다.
 */
export function useIdle(timeout = 1500) {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setIdle(true), 300);
    return () => window.clearTimeout(id);
  }, [timeout]);

  return idle;
}
