import { useState } from "react";

const FALLBACK = "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";

/** 저장이나 보내기처럼 한 번에 하나만 도는 요청. 도는 동안 busy, 실패하면 보여 줄 문장이 error에 남는다. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : FALLBACK);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}
