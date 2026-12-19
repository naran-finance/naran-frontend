/** 화면 표시용 숫자 형식. 숫자 계산은 서버가 하고, 여기서는 모양만 바꾼다. */

export function won(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  return `${Math.round(v).toLocaleString("ko-KR")}원`;
}

/** 금액 + "원". 값이 없으면 "-"만 보여 준다. */
export function priceWon(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  return `${Math.round(v).toLocaleString("ko-KR")}원`;
}

export function price(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  return Math.round(v).toLocaleString("ko-KR");
}

/** 1억 이상은 "1.2조", "3,400억" 식으로 줄인다. */
export function bigWon(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  const eok = v / 1e8;
  if (eok >= 10000) return `${(eok / 10000).toFixed(eok >= 100000 ? 0 : 1)}조`;
  if (eok >= 1) return `${Math.round(eok).toLocaleString("ko-KR")}억`;
  return `${Math.round(v / 1e4).toLocaleString("ko-KR")}만`;
}

export function signedPct(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${Math.abs(v).toFixed(digits)}%`;
}

export function pct(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "-";
  return `${v.toFixed(digits)}%`;
}

export function tone(v: number | null | undefined): "up" | "down" | "flat" {
  if (v === null || v === undefined || Math.abs(v) < 0.005) return "flat";
  return v > 0 ? "up" : "down";
}

export function date(iso: string | null | undefined): string {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  return `${y}.${m}.${d}`;
}

export function leverageLabel(l: number | null): string | null {
  if (l === null) return null;
  if (l === 1) return null;
  if (l < 0) return `인버스 ${l === -1 ? "" : `${Math.abs(l)}배`}`.trim();
  return `레버리지 ${l}배`;
}

/**
 * 보수 비용 단순 추정: 원금 × 기간(년) × 총보수(%).
 * 원금 고정, 복리, 수익률 가정 없음. 실제 비용은 평가금액에 따라 달라진다.
 */
export function simpleFeeCost(principal: number, years: number, terPct: number): number {
  if (!(principal > 0) || !(years > 0) || !(terPct >= 0)) return 0;
  return principal * years * (terPct / 100);
}

export const RISK_LABELS: Record<number, string> = {
  1: "매우 높은 위험",
  2: "높은 위험",
  3: "다소 높은 위험",
  4: "보통 위험",
  5: "낮은 위험",
  6: "매우 낮은 위험",
};
