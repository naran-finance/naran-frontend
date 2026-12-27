import { request } from "./client";

/** 상품 자료가 어디서 왔는지. PUBLIC_DATA는 실제 ETF 자료, SAMPLE은 만들어 낸 예시 상품, NONE은 아직 자료가 없음 */
export type FundsSource = "PUBLIC_DATA" | "SAMPLE" | "NONE";

/** 자료 상태 알림(omf-docs/contracts/capabilities.md). 화면이 메뉴와 안내를 정하기 전에 한 번 받는다. */
export interface Capabilities {
  funds: {
    source: FundsSource;
    /** 자료 기준일. 자료가 없으면 null */
    asOf: string | null;
    /** 상품 찾기와 비교를 메뉴에 둘지 */
    listed: boolean;
  };
  login: { providers: string[] };
  ai: { tutor: boolean };
  beta: { openAccess: boolean };
}

export const capabilitiesApi = {
  get: (signal?: AbortSignal) => request<Capabilities>("/meta/capabilities", { signal }),
};
