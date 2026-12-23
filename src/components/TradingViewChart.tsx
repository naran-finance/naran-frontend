import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";

const MESSAGES = {
  loading: "차트를 불러오는 중이에요.",
  external: "시세가 늦을 수 있으니 기준 시각은 차트 안에서 확인해 주세요. 차트가 보이지 않으면 다시 불러와 주세요.",
  blocked: "차트를 불러오지 못했어요. 다시 불러오거나 TradingView에서 바로 확인해 주세요.",
};

/** 공식 임베드를 별도 문서에서 실행해 재시도, 화면 이동 시 공급자 이벤트도 함께 정리한다. */
export default function TradingViewChart({ symbol, name }: { symbol: string; name: string }) {
  const { resolved } = useTheme();
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<keyof typeof MESSAGES>("loading");

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data: unknown = event.data;
      if (!data || typeof data !== "object" || !("channel" in data) || data.channel !== "finmate-tradingview" || !("status" in data)) return;
      if (data.status === "external" || data.status === "blocked") setStatus(data.status);
    };
    window.addEventListener("message", receive);
    const timeout = window.setTimeout(() => setStatus(value => value === "loading" ? "blocked" : value), 12_000);
    return () => {
      window.removeEventListener("message", receive);
      window.clearTimeout(timeout);
    };
  }, []);

  // 막혔다고 판단한 뒤에도 늦게 열릴 수 있어 자리만 접고 문서는 그대로 둔다.
  return (
    <div className="mk-external">
      <p role="status">{MESSAGES[status]}</p>
      <div className={status === "blocked" ? "mk-frame is-blocked" : "mk-frame"}>
        <iframe ref={frame} src={`/tradingview-chart.html?${new URLSearchParams({ symbol, theme: resolved })}`} title={`${name} 주식 차트, TradingView`} />
      </div>
    </div>
  );
}
