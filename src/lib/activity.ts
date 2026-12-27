/**
 * 서버가 채점한 학습 활동이 끝났다는 신호.
 *
 * 채점하는 화면은 채점 응답을 받은 뒤 notifyActivity()만 부른다. 도토리와 배지를 보여 주는 쪽이 onActivity()로 듣고
 * 진도를 다시 받아 달라진 것을 보여 준다. 채점 화면이 진도 표시를 몰라도 되게 하려는 것이다.
 * 점수는 서버가 정한다. 이 신호에는 무엇을 했는지만 싣고 결과나 점수는 싣지 않는다.
 */
export type ActivityKind = "daily" | "concept" | "cert" | "exam" | "replay" | "predict" | "goal";

const EVENT = "naran:activity";

export function notifyActivity(kind?: ActivityKind): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<{ kind?: ActivityKind }>(EVENT, { detail: { kind } }));
}

/** 듣기를 그만둘 때 부를 함수를 돌려준다. */
export function onActivity(listener: (kind?: ActivityKind) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handle = (event: Event) => listener((event as CustomEvent<{ kind?: ActivityKind }>).detail?.kind);
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}
