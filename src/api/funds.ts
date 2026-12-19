import { request } from "./client";

export interface CategoryRef {
  key: string;
  label: string;
}

export interface FundRow {
  code: string;
  name: string;
  type: "ETF" | "FUND";
  manager: string | null;
  category: CategoryRef;
  leverage: number | null;
  classificationInferred: boolean;
  totalExpenseRatio: number | null;
  close: number | null;
  changeRate: number | null;
  volume: number | null;
  tradeValue: number | null;
  netAssets: number | null;
  themes: string[];
  sample: boolean;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface FundDetail {
  code: string;
  name: string;
  type: "ETF" | "FUND";
  manager: string | null;
  category: CategoryRef;
  underlyingIndex: string | null;
  leverage: number | null;
  classificationInferred: boolean;
  totalExpenseRatio: number | null;
  listedDate: string | null;
  riskGrade: number | null;
  distribution: string | null;
  summary: string | null;
  themes: string[];
  source: "DATA_GO_KR" | "SAMPLE";
  sourceUrl: string | null;
  sample: boolean;
  asOf: string;
  latest: {
    baseDate: string;
    close: number;
    nav: number | null;
    changeRate: number;
    volume: number | null;
    netAssets: number | null;
    premiumPct: number | null;
  } | null;
  returns: { m1: number | null; m3: number | null; m6: number | null; y1: number | null };
  range52w: { high: number | null; low: number | null };
}

export interface PricePoint {
  date: string;
  close: number;
  nav: number | null;
  changeRate: number;
  volume: number | null;
}

export interface History {
  code: string;
  asOf: string;
  points: PricePoint[];
}

export interface Compare {
  asOf: string;
  sample: boolean;
  funds: FundDetail[];
  rebased: { code: string; points: { date: string; value: number }[] }[];
}

export interface Meta {
  asOf: string;
  source: "DATA_GO_KR" | "SAMPLE";
  sample: boolean;
  total: number;
  etfCount: number;
  fundCount: number;
  categories: { key: string; label: string; count: number }[];
  themes: { tag: string; count: number }[];
}

export interface Peers {
  code: string;
  basis: "SAME_INDEX" | "SAME_CATEGORY";
  items: FundRow[];
}

export type SortKey = "netAssets" | "change" | "fee" | "name" | "tradeValue";

export interface ListParams {
  type?: "ALL" | "ETF" | "FUND";
  category?: string;
  theme?: string;
  q?: string;
  sort?: SortKey;
  dir?: "asc" | "desc";
  page?: number;
  size?: number;
}

function qs(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const fundsApi = {
  meta: () => request<Meta>("/funds/meta"),
  list: (p: ListParams = {}) =>
    request<PageResponse<FundRow>>(`/funds${qs({ ...p })}`),
  detail: (code: string) => request<FundDetail>(`/funds/${encodeURIComponent(code)}`),
  peers: (code: string, limit = 5) => request<Peers>(`/funds/${encodeURIComponent(code)}/peers${qs({ limit })}`),
  history: (code: string, days: number) =>
    request<History>(`/funds/${encodeURIComponent(code)}/history${qs({ days })}`),
  compare: (codes: string[], days = 180) =>
    request<Compare>(`/funds/compare${qs({ codes: codes.join(","), days })}`),
};
