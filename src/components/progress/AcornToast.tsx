import { useEffect, useRef } from "react";
import Acorn from "./Acorn";
import "../../styles/progress.css";

const SHOWN_MS = 2800;

export interface AcornGain {
  amount: number;
  /** 떠 있는 동안 더 얻으면 하나씩 올라간다. 숫자가 바뀐 것을 알리는 데 쓴다 */
  turn: number;
}

/**
 * 도토리를 얻었을 때 화면 아래에 잠깐 뜨는 한 줄. 떠 있는 동안 더 얻으면 합친 수로 바꾸고 시간을 다시 잰다.
 * 자리는 늘 그려 두고 글만 넣었다 뺀다. 그래야 화면 낭독기가 하던 말을 마친 뒤 읽는다.
 */
export default function AcornToast({ gain, onDone }: { gain: AcornGain | null; onDone: () => void }) {
  // 시간은 숫자가 바뀔 때만 다시 잰다. 부모가 다시 그려져 onDone이 새로 만들어져도 떠 있는 시간은 늘지 않는다.
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  const turn = gain?.turn;
  useEffect(() => {
    if (turn === undefined) return;
    const timer = window.setTimeout(() => done.current(), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [turn]);

  const amount = gain?.amount.toLocaleString("ko-KR");
  return (
    <div className="acorn-toast-slot" role="status" aria-live="polite" aria-atomic="true">
      {gain && (
        <p className="acorn-toast ink">
          <Acorn size={20} />
          <span aria-hidden="true">도토리 <strong key={gain.turn}>+{amount}</strong></span>
          <span className="sr-only">도토리 {amount}개를 얻었어요</span>
        </p>
      )}
    </div>
  );
}
