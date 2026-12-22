import { useEffect, useRef, useState } from "react";

const EVERY = [
  { value: 0, label: "자동 새로고침 끄기" },
  { value: 30, label: "30초마다 새로고침" },
  { value: 60, label: "60초마다 새로고침" },
];

/** @param at 서버가 지금 자료를 만든 시각 */
export default function RefreshControl({ at, onRefresh }: { at: string | null; onRefresh: () => void }) {
  const [seconds, setSeconds] = useState(0);
  const refresh = useRef(onRefresh);
  useEffect(() => { refresh.current = onRefresh; });

  useEffect(() => {
    if (seconds === 0) return;
    // 다른 탭을 보고 있을 때는 쉰다.
    const timer = window.setInterval(() => { if (!document.hidden) refresh.current(); }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  return (
    <div className="ad-refresh">
      {at && <span>{new Date(at).toLocaleTimeString("ko-KR", { hourCycle: "h23", timeZone: "Asia/Seoul" })} 기준</span>}
      <select className="field-input" aria-label="자동 새로고침" value={seconds} onChange={event => setSeconds(Number(event.target.value))}>
        {EVERY.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <button type="button" className="btn btn-secondary btn-small" onClick={onRefresh}>새로고침</button>
    </div>
  );
}
