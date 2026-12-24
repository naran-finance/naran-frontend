/**
 * 요청 하나를 끝까지 보낸다. 읽기 요청은 실패하면 한 번 더 보내고(readRetry), 오래 걸리면 알린다(slowReads).
 * 다시 보내더라도 부른 쪽에서는 요청 하나이므로, 떠남과 끝남도 한 번, 성공을 알리는 것도 한 번이다.
 * 브라우저에 기대지 않아 단위 테스트로 지킨다.
 */
import { GATEWAY_DOWN, type Activity, type Outcome } from "./apiActivity.ts";
import { isRead, withReadRetry, type Sending } from "./readRetry.ts";

export interface Watchers<T> {
  activity: Pick<Activity, "begin">;
  slow: { watch(answer: Promise<T>): Promise<T> };
  /** 성공한 응답을 듣는 쪽 */
  heard(data: T): void;
  /** 다시 보내기 전에 쉬는 함수(테스트에서 바꾼다) */
  rest?: (ms: number, signal?: AbortSignal | null) => Promise<void>;
}

/** 실패한 요청이 서버에 닿기는 했는지 */
function outcomeOf(error: unknown): Outcome {
  const { status } = (error ?? {}) as { status?: unknown };
  if (typeof status !== "number") return "dropped";
  return status === 0 || GATEWAY_DOWN.has(status) ? "unreachable" : "answered";
}

/** 보내는 함수를 만든다. 로그인이 끝나 같은 요청을 또 보내더라도 재시도는 통틀어 한 번이다. */
export function createDelivery<T>(sending: Sending, send: (timeoutMs?: number) => Promise<T>, { activity, slow, heard, rest }: Watchers<T>): () => Promise<T> {
  const attempt = withReadRetry(sending, send, rest);
  const reading = isRead(sending.method);
  return async () => {
    const finish = activity.begin();
    try {
      const data = await (reading ? slow.watch(attempt()) : attempt());
      heard(data);
      finish("answered");
      return data;
    } catch (error) {
      finish(outcomeOf(error));
      throw error;
    }
  };
}
