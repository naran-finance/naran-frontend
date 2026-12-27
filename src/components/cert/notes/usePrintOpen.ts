import { useEffect } from "react";

/** 접어 둔 공식도 인쇄에는 모두 나오게, 인쇄하는 동안만 펼친다. */
export function usePrintOpen() {
  useEffect(() => {
    let opened: HTMLDetailsElement[] = [];
    const before = () => {
      opened = [...document.querySelectorAll<HTMLDetailsElement>("details.cn-formula:not([open])")];
      for (const item of opened) item.open = true;
    };
    const after = () => {
      for (const item of opened) item.open = false;
      opened = [];
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
}
