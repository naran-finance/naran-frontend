/** 다시 보낼 때 기다리는 시간(ms). 쉬던 서버가 뜨는 데 10~20초 걸린다. */
export const RETRY_TIMEOUT_MS = 30_000;
/** 연결 실패는 바로 돌아오므로 잠깐 쉬었다가 보낸다. */
export const NETWORK_PAUSE_MS = 1_000;

export interface Sending {
  method?: string;
  /** 부른 쪽이 직접 정한 제한 시간. 정했으면 다시 보내지 않는다. */
  timeoutMs?: number;
  signal?: AbortSignal | null;
}

export const isRead = (method = "GET") => ["GET", "HEAD"].includes(method.toUpperCase());

/** 실패한 요청을 다시 보낼지 정한다. 다시 보내지 않으면 null이다. 쓰기는 두 번 처리될 수 있어 다시 보내지 않는다. */
export function planRetry({ method, timeoutMs, signal }: Sending, error: unknown, retried: boolean): { pauseMs: number; timeoutMs: number } | null {
  if (retried || !isRead(method) || timeoutMs !== undefined || signal?.aborted) return null;
  // status가 0이면 서버의 답을 받지 못한 것이다.
  const { status, code } = (error ?? {}) as { status?: unknown; code?: unknown };
  if (status !== 0) return null;
  if (code === "TIMEOUT") return { pauseMs: 0, timeoutMs: RETRY_TIMEOUT_MS };
  if (code === "NETWORK") return { pauseMs: NETWORK_PAUSE_MS, timeoutMs: RETRY_TIMEOUT_MS };
  return null;
}

/** 쉬는 동안 부른 쪽이 취소하면 바로 끝낸다. */
export function pause(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const cancel = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

/** 한 요청을 보내는 함수를 만든다. 로그인이 끝나 같은 요청을 또 보내더라도 재시도는 통틀어 한 번이다. */
export function withReadRetry<T>(sending: Sending, send: (timeoutMs?: number) => Promise<T>, rest = pause): () => Promise<T> {
  let retried = false;
  return async () => {
    try {
      return await send(sending.timeoutMs);
    } catch (error) {
      const plan = planRetry(sending, error, retried);
      if (!plan) throw error;
      retried = true;
      if (plan.pauseMs > 0) await rest(plan.pauseMs, sending.signal);
      return send(plan.timeoutMs);
    }
  };
}
