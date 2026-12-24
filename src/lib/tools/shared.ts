import { INTEREST_TAXES } from "./rules.ts";
import type { ChoiceField, NumberField, Values } from "./types.ts";

/** 계산기들이 함께 쓰는 입력칸 틀과 값 꺼내기 */

export const num = (values: Values, id: string) => Number(values[id]);
export const pick = (values: Values, id: string) => String(values[id] ?? "");

/** 넣을 수 있는 가장 큰 금액. 1조 원이다. */
export const MAX_WON = 1_000_000_000_000;
/** 가장 긴 기간. 50년이다. */
export const MAX_MONTHS = 600;

type Extra<T> = Partial<Omit<T, "kind" | "id" | "label" | "initial">>;

export function wonField(id: string, label: string, initial: number, extra: Extra<NumberField> = {}): NumberField {
  return { kind: "number", as: "won", unit: "원", min: 1, max: MAX_WON, decimals: 0, adds: [1_000_000, 10_000_000], ...extra, id, label, initial };
}

/** 연 금리나 수익률(%). 소수 둘째 자리까지 넣는다. */
export function rateField(id: string, label: string, initial: number, extra: Extra<NumberField> = {}): NumberField {
  return { kind: "number", as: "plain", unit: "%", min: 0, max: 100, decimals: 2, ...extra, id, label, initial };
}

export function monthsField(id: string, label: string, initial: number, extra: Extra<NumberField> = {}): NumberField {
  return { kind: "number", as: "months", unit: "개월", min: 1, max: MAX_MONTHS, decimals: 0, adds: [6, 12], ...extra, id, label, initial };
}

export function yearsField(id: string, label: string, initial: number, extra: Extra<NumberField> = {}): NumberField {
  return { kind: "number", as: "plain", unit: "년", min: 1, max: 50, decimals: 0, adds: [1, 5], ...extra, id, label, initial };
}

/** 이자에 붙는 세금을 고르는 칸 */
export function taxField(id = "tax"): ChoiceField {
  return {
    kind: "choice", id, label: "세금", initial: INTEREST_TAXES[0].id,
    options: INTEREST_TAXES.map(kind => ({ value: kind.id, label: kind.label, note: kind.note })),
  };
}

/** 그림의 가로축에 쓸 때. 길면 해마다, 짧으면 달마다 찍는다. */
export function timeline(months: number): { at: number[]; labels: string[] } {
  const byYear = months > 36;
  const step = byYear ? 12 : months > 12 ? 3 : 1;
  const at: number[] = [];
  for (let month = step; month < months; month += step) at.push(month);
  at.push(months);
  const labels = at.map(month => (byYear && month % 12 === 0 ? `${month / 12}년` : `${month}개월`));
  return { at, labels };
}
