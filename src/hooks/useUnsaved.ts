import { useEffect } from "react";

/** 저장하지 않은 내용이 있는 동안에는 새로고침하거나 창을 닫을 때 브라우저가 한 번 묻는다. 문구는 브라우저가 정한다. */
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
}
