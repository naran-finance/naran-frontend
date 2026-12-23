import { useSearchParams } from "react-router-dom";

type Changes = Record<string, string | null>;

/** 고른 탭, 조건, 항목을 주소에 남긴다. 함께 적힌 다른 값은 그대로 두고, 값이 비면 그 이름을 뺀다. */
export function useAddress() {
  const [params, setParams] = useSearchParams();
  const urlWith = (changes: Changes) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    return `?${next}`;
  };
  return { params, urlWith, change: (changes: Changes) => setParams(urlWith(changes), { replace: true }) };
}
