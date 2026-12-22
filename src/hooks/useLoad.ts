import { useEffect, useRef, useState } from "react";

/**
 * 화면이 열릴 때 한 번 읽는 자료. key가 바뀌거나 reload를 부르면 다시 읽고, 늦게 도착한 이전 응답은 버린다.
 * reload로 다시 읽는 동안에는 보고 있던 자료를 그대로 둔다. key가 null이면 아직 읽지 않는다(로그인 확인 중처럼 무엇을 읽을지 모를 때).
 */
export function useLoad<T>(key: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; round: number; data: T | null; failed: boolean } | null>(null);
  const [round, setRound] = useState(0);
  const loader = useRef(load);
  useEffect(() => { loader.current = load; });

  useEffect(() => {
    if (key === null) return;
    let alive = true;
    loader.current().then(
      data => { if (alive) setState({ key, round, data, failed: false }); },
      () => { if (alive) setState(before => ({ key, round, data: before?.key === key ? before.data : null, failed: true })); },
    );
    return () => { alive = false; };
  }, [key, round]);

  const mine = state !== null && state.key === key ? state : null;
  return {
    data: mine?.data ?? null,
    failed: mine !== null && mine.round === round && mine.failed,
    reload: () => setRound(value => value + 1),
  };
}
