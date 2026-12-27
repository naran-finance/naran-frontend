import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { pageView, startUsage } from "../../lib/usage";

/**
 * 사용 통계를 거는 한 곳. 화면이 바뀔 때마다 경로만 적는다(물음표 뒤가 바뀌는 것은 화면 전환으로 세지 않는다).
 * 화면에는 아무것도 그리지 않는다.
 */
export default function UsageTracker() {
  const { pathname, state } = useLocation();
  const shown = useRef<string | null>(null);

  useEffect(() => {
    startUsage();
    // 같은 화면에서 state만 바뀌는 것은 새 화면이 아니다.
    if (shown.current === pathname) return;
    shown.current = pathname;
    pageView(pathname, state);
  }, [pathname, state]);

  return null;
}
