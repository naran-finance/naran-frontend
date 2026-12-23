import { useSearchParams } from "react-router-dom";

/** 고른 것 하나를 주소에 남긴다. 함께 적힌 다른 값은 그대로 두고, 빈 값을 넣으면 그 이름을 뺀다. */
export function useParam(name: string) {
  const [params, setParams] = useSearchParams();
  const set = (value: string) => setParams(before => {
    const next = new URLSearchParams(before);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  }, { replace: true, preventScrollReset: true });
  return [params.get(name) ?? "", set] as const;
}
