import type { Axis, Control, Fmt, Tick, Vals } from "./types.ts";

/** 자릿수를 정해 쉼표를 넣는다. -0은 0으로 적는다. */
export function fixed(value: number, digits = 0): string {
  const rounded = Number(value.toFixed(digits));
  return (Object.is(rounded, -0) ? 0 : rounded).toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** 필요 없는 소수 0은 떼고 적는다. 3.20 -> 3.2 */
export function trim(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits));
  return (Object.is(rounded, -0) ? 0 : rounded).toLocaleString("ko-KR", { maximumFractionDigits: digits });
}

export const won = (value: number) => `${fixed(Math.round(value))}원`;

/** 만 원 단위의 돈. 1억이 넘으면 억으로 적는다. man(12345) -> "1억 2,345만 원" */
export function man(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const size = Math.abs(rounded);
  if (size < 10000) return `${sign}${fixed(size)}만 원`;
  const eok = Math.floor(size / 10000);
  const rest = size % 10000;
  return rest === 0 ? `${sign}${fixed(eok)}억 원` : `${sign}${fixed(eok)}억 ${fixed(rest)}만 원`;
}

/** 원 단위의 돈을 만 원에서 끊어 적는다. wonMan(2625000) -> "262만 5,000원" */
export function wonMan(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const size = Math.abs(rounded);
  if (size < 10000) return `${sign}${fixed(size)}원`;
  const rest = size % 10000;
  const head = man(Math.floor(size / 10000));
  return rest === 0 ? `${sign}${head}` : `${sign}${head.replace(/ 원$/, "")} ${fixed(rest)}원`;
}

/** 억 원 단위의 돈 */
export const eok = (value: number) => `${trim(value)}억 원`;

export const pct = (value: number, digits = 1) => `${trim(value, digits)}%`;
/** 부호를 붙인 퍼센트. 오름과 내림을 색만으로 가르지 않으려고 쓴다. */
export const signedPct = (value: number, digits = 1) => `${value > 0 ? "+" : ""}${trim(value, digits)}%`;
export const signed = (value: number, text: (size: number) => string) => `${value > 0 ? "+" : value < 0 ? "-" : ""}${text(Math.abs(value))}`;

/** 밀대의 값을 읽는 말 */
export function formatValue(fmt: Fmt, value: number): string {
  switch (fmt) {
    case "pct": return `${trim(value, 0)}%`;
    case "pct1": return `${trim(value, 2)}%`;
    case "pp": return `${value > 0 ? "+" : ""}${trim(value, 2)}%p`;
    case "won": return won(value);
    case "man": return man(value);
    case "times": return `${trim(value, 1)}배`;
    case "days": return `${trim(value, 0)}일`;
    case "years": return `${trim(value, 0)}년`;
    case "count": return `${trim(value, 0)}번`;
    case "shares": return `${fixed(value)}주`;
    case "hour": return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(Math.round(value % 60)).padStart(2, "0")}`;
    case "bp": return `${trim(value, 2)}%p`;
    case "eok": return eok(value);
    default: return trim(value, 2);
  }
}

export const num = (vals: Vals, key: string, fallback: number): number => {
  const value = vals[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};
export const str = (vals: Vals, key: string, fallback: string): string => {
  const value = vals[key];
  return typeof value === "string" ? value : fallback;
};

/** 처음 값: 정해 둔 값 위에 만지는 것의 처음 값을 얹는다. */
export function initialVals(params: Vals | undefined, controls: Control[] | undefined): Vals {
  const vals: Vals = { ...(params ?? {}) };
  for (const control of controls ?? []) vals[control.key] = control.value;
  return vals;
}

/** 보기 좋은 눈금 간격(1, 2, 2.5, 5의 배수) */
export function niceStep(span: number, count: number): number {
  const rough = span / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * power;
}

/** min과 max를 눈금에 맞춰 넓히고 눈금을 만든다. */
export function axis(min: number, max: number, label: (value: number) => string, count = 4, title?: string): Axis {
  const span = max - min || 1;
  const step = niceStep(span, count);
  const low = Math.floor(min / step + 1e-9) * step;
  const high = Math.ceil(max / step - 1e-9) * step;
  const ticks: Tick[] = [];
  for (let at = low; at <= high + step / 2; at += step) ticks.push({ at: Number(at.toFixed(10)), label: label(Number(at.toFixed(10))) });
  return { min: low, max: high, ticks, title };
}

/** 눈금을 직접 정한 축 */
export const axisOf = (min: number, max: number, ats: number[], label: (value: number) => string, title?: string): Axis =>
  ({ min, max, ticks: ats.map(at => ({ at, label: label(at) })), title });

export const range = (from: number, to: number, step = 1): number[] => {
  const list: number[] = [];
  for (let value = from; value <= to + step / 1e6; value += step) list.push(Number(value.toFixed(10)));
  return list;
};

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
