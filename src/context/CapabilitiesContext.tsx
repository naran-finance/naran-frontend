import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { capabilitiesApi, type Capabilities, type FundsSource } from "../api/capabilities";
import type { NavData } from "../content/nav";

interface CapabilitiesValue {
  /** 응답을 받았는지. 받기 전에는 "예시 상품"이라는 안내도 띄우지 않는다(실제 자료인데 잠깐 예시라고 보이지 않게). */
  known: boolean;
  /** 메뉴와 검색이 보는 자료 상태. 응답을 받기 전과 받지 못했을 때는 모두 없는 것으로 둔다. */
  data: NavData;
  /** 상품과 시세가 어디서 왔는지. 아직 모르면 null */
  fundsSource: FundsSource | null;
}

/** 지어낸 상품이 실제처럼 보이는 것보다 메뉴에서 빠져 있는 편이 낫다. 그래서 모를 때는 닫아 둔다. */
const CLOSED: CapabilitiesValue = { known: false, data: { funds: false }, fundsSource: null };
/** 서버가 막 깨어나는 중이면 첫 요청이 늦거나 실패한다. 두 번까지 다시 묻는다. */
const RETRY_MS = [5_000, 30_000];

const CapabilitiesContext = createContext<CapabilitiesValue>(CLOSED);

/** 앱이 뜰 때 자료 상태를 한 번 받아 메뉴, 검색, 안내가 함께 쓰게 한다. */
export function CapabilitiesProvider({ children }: { children: ReactNode }) {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    const ask = (attempt: number) => {
      capabilitiesApi.get(controller.signal).then(setCapabilities, () => {
        if (controller.signal.aborted || attempt >= RETRY_MS.length) return;
        timer = window.setTimeout(() => ask(attempt + 1), RETRY_MS[attempt]);
      });
    };
    ask(0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  const value = useMemo<CapabilitiesValue>(() => (capabilities
    ? { known: true, data: { funds: capabilities.funds.listed }, fundsSource: capabilities.funds.source }
    : CLOSED), [capabilities]);

  return <CapabilitiesContext.Provider value={value}>{children}</CapabilitiesContext.Provider>;
}

export function useCapabilities() {
  return useContext(CapabilitiesContext);
}
