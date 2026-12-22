import { useState } from "react";
import { ApiError } from "../../api/client";

const FAILED = "결과를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.";

/** 글 한 토막을 보내고 결과 하나를 받는다. 새로 보내면 앞의 결과는 지운다. */
export function useAsk<T>(ask: (text: string) => Promise<T>) {
  const [state, setState] = useState<{ busy: boolean; result: T | null; error: string }>({ busy: false, result: null, error: "" });

  async function send(text: string) {
    setState({ busy: true, result: null, error: "" });
    try {
      setState({ busy: false, result: await ask(text.trim()), error: "" });
    } catch (reason) {
      setState({ busy: false, result: null, error: reason instanceof ApiError ? reason.message : FAILED });
    }
  }
  return { ...state, send };
}
