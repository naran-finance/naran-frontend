import { comma, readWon } from "./money.ts";
import type { NumberField } from "./types.ts";

/** 숫자 칸에 적는 글 다루기. 적는 동안 쉼표를 찍고, 쉼표를 다시 찍어도 커서가 제자리에 있게 한다. */

/** 정수 부분에 적을 수 있는 가장 많은 자릿수. 1조가 13자리다. */
const MAX_DIGITS = 13;

/** 적은 글에서 숫자와 소수점만 남기고 세 자리마다 쉼표를 찍는다. 소수는 decimals 자리까지만 받는다. */
export function tidyNumber(text: string, decimals: number): string {
  const cleaned = text.replace(/[^\d.]/g, "");
  const dot = decimals > 0 ? cleaned.indexOf(".") : -1;
  const digits = (dot < 0 ? cleaned : cleaned.slice(0, dot)).replace(/\./g, "");
  const whole = digits.replace(/^0+(?=\d)/, "").slice(0, MAX_DIGITS).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (dot < 0) return whole;
  return `${whole || "0"}.${cleaned.slice(dot + 1).replace(/\./g, "").slice(0, decimals)}`;
}

/** 칸에 적힌 글의 값. 비었으면 NaN이다. */
export function numberOf(text: string): number {
  const plain = text.replace(/,/g, "");
  return plain === "" || plain === "." ? NaN : Number(plain);
}

/** 값을 칸에 적는 글로. 비었으면(NaN) 빈 글자다. */
export const writeNumber = (value: number, decimals: number) => (Number.isFinite(value) ? comma(value, decimals).replace("−", "") : "");

/** 두 값이 같은지. 빈 값끼리도 같다고 본다. */
export const sameNumber = (a: number, b: number) => a === b || (Number.isNaN(a) && Number.isNaN(b));

/** 커서 오른쪽에 있는 숫자와 소수점의 수 */
export const keptAfter = (text: string, caret: number) => text.slice(caret).replace(/[^\d.]/g, "").length;

/**
 * 쉼표를 다시 찍은 글에서 커서가 있어야 할 자리. 오른쪽에 있던 숫자의 수(kept)로 찾는다.
 * 쉼표 바로 뒤에 두면 지우기를 눌러도 쉼표만 지워졌다가 다시 찍히므로, 앞으로 지우는 중이 아니면 쉼표 앞에 둔다.
 */
export function caretAt(text: string, kept: number, forward = false): number {
  let at = text.length;
  for (let left = kept; left > 0 && at > 0; at--) if (text[at - 1] !== ",") left--;
  if (!forward && text[at - 1] === ",") at--;
  return at;
}

/** 눌러서 더하는 단추의 글. "+100만", "+1년", "+6개월" */
export function addLabel(field: NumberField, step: number): string {
  if (field.as === "won") return `+${readWon(step).replace(/ ?원$/, "")}`;
  if (field.as === "months") return step % 12 === 0 ? `+${step / 12}년` : `+${step}개월`;
  return `+${comma(step, field.decimals)}${field.unit}`;
}

/** 더한 값. 빈 칸은 0으로 보고, 가장 큰 값을 넘지 않는다. */
export function added(field: NumberField, value: number, step: number): number {
  const sum = (Number.isFinite(value) ? value : 0) + step;
  return Math.min(field.max, Number(sum.toFixed(field.decimals)));
}
