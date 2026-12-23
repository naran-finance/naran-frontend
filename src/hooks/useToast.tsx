import { useEffect, useRef, useState } from "react";

const SHOWN_MS = 2600;

/** 방금 한 동작의 결과를 잠깐 띄운다. 놓치면 안 되는 내용은 Notice로 남긴다. */
export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = (text: string) => {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), SHOWN_MS);
  };
  return { show, node: <div className="toast" role="status" hidden={!message}>{message}</div> };
}
