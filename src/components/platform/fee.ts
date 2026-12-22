/** 보수 계산기에 넣는 조건 */
export interface FeeTerms {
  amount: number;
  years: number;
}

export const FIRST_TERMS: FeeTerms = { amount: 10_000_000, years: 10 };

/** 1000만 원, 1억 5000만 원처럼 말로 읽는 금액 */
export function spokenWon(amount: number): string {
  const parts = [
    { value: Math.floor(amount / 100_000_000), unit: "억" },
    { value: Math.floor((amount % 100_000_000) / 10_000), unit: "만" },
    { value: amount % 10_000, unit: "" },
  ].filter(part => part.value > 0);
  return `${parts.map(part => part.value.toLocaleString("ko-KR") + part.unit).join(" ") || "0"} 원`;
}
