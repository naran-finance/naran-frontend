import { josa } from "../josa.ts";
import { comma, readMonths, readWon } from "./money.ts";
import type { Field, LotsField, NumberField, Value, Values } from "./types.ts";

/**
 * 입력칸의 값 다루기: 처음 값, 잘못된 값 찾기, 주소(물음표 뒤)와 값 사이의 변환.
 * 주소에는 쉼표 없는 숫자와 고른 값의 이름만 남는다.
 */

/** 여러 번 나눠 산 것 가운데 한 번 */
export interface Lot {
  price: number;
  count: number;
}

/** 나눠 산 줄의 가장 많은 수 */
export const MAX_LOTS = 10;

const numberText = (value: number) => (Number.isFinite(value) ? String(Number(value.toFixed(6))) : "");

/** "70000x10-60000x5" → [{70000, 10}, {60000, 5}]. 읽지 못한 칸은 NaN으로 둔다. */
export function parseLots(text: string): Lot[] {
  return text.split("-").slice(0, MAX_LOTS).map(part => {
    const [price = "", count = ""] = part.split("x");
    const read = (raw: string) => (/^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN);
    return { price: read(price), count: read(count) };
  });
}

export function formatLots(lots: Lot[]): string {
  return lots.slice(0, MAX_LOTS).map(lot => `${numberText(lot.price)}x${numberText(lot.count)}`).join("-");
}

/** 칸이 지금 보이는지. 다른 칸의 값에 따라 숨는 칸이 있다. */
export const shown = (field: Field, values: Values) => !field.when || values[field.when.id] === field.when.is;

export function initialValues(fields: Field[]): Values {
  return Object.fromEntries(fields.map(field => [field.id, field.initial]));
}

/** 소수 자릿수. 계산 찌꺼기는 세지 않는다. */
function decimalsOf(value: number): number {
  const text = Math.abs(value).toFixed(8).replace(/0+$/, "");
  return text.length - text.indexOf(".") - 1;
}

const amount = (field: NumberField, value: number) =>
  field.as === "won" ? readWon(value) : field.as === "months" ? `${comma(value)}개월` : `${comma(value, field.decimals)}${field.unit}`;

function checkNumber(field: NumberField, value: number): string | null {
  if (typeof value !== "number" || Number.isNaN(value)) return `${field.label}${josa(field.label, "을/를")} 넣어 주세요.`;
  if (!Number.isFinite(value)) return "숫자로 넣어 주세요.";
  if (decimalsOf(value) > field.decimals) {
    return field.decimals === 0 ? "소수점 없이 넣어 주세요." : `소수 ${field.decimals}자리까지 넣을 수 있어요.`;
  }
  const low = amount(field, field.min);
  const high = amount(field, field.max);
  if (value < field.min) return `${low}부터 넣을 수 있어요. ${low} 이상으로 고쳐 주세요.`;
  if (value > field.max) return `${high}까지 넣을 수 있어요. ${high} 이하로 고쳐 주세요.`;
  return null;
}

function checkLots(field: LotsField, text: string): string | null {
  const lots = parseLots(text);
  const filled = lots.filter(lot => !(Number.isNaN(lot.price) && Number.isNaN(lot.count)));
  if (filled.length === 0) return "산 가격과 수량을 한 줄 이상 넣어 주세요.";
  for (const [index, lot] of lots.entries()) {
    if (Number.isNaN(lot.price) && Number.isNaN(lot.count)) continue;
    const line = `${index + 1}번째 줄`;
    if (Number.isNaN(lot.price) || Number.isNaN(lot.count)) return `${line}에 가격과 수량을 모두 넣어 주세요. 쓰지 않는 줄은 지워 주세요.`;
    if (!(lot.price > 0) || !(lot.count > 0)) return `${line}의 가격과 수량은 0보다 커야 해요.`;
    if (lot.price > field.max || lot.count > field.max) return `${line}의 값이 너무 커요. ${readWon(field.max).replace(/ ?원$/, "")}까지 넣을 수 있어요.`;
  }
  return null;
}

/** 값이 잘못됐으면 고치는 법을 알려 주는 문장을, 맞으면 null을 준다. */
export function check(field: Field, value: Value | undefined): string | null {
  if (field.kind === "number") return checkNumber(field, value as number);
  if (field.kind === "choice") return field.options.some(option => option.value === value) ? null : "목록에서 하나를 골라 주세요.";
  return checkLots(field, typeof value === "string" ? value : "");
}

/** 보이는 칸 가운데 잘못된 것들. 칸의 id와 고치는 법이다. */
export function problems(fields: Field[], values: Values): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of fields) {
    if (!shown(field, values)) continue;
    const problem = check(field, values[field.id]);
    if (problem) out[field.id] = problem;
  }
  return out;
}

/** 숨은 칸의 값이 잘못돼 있으면 처음 값으로 바꾼 값 묶음. 계산에 넘기기 전에 쓴다. */
export function settled(fields: Field[], values: Values): Values {
  const out: Values = { ...values };
  for (const field of fields) {
    if (!shown(field, values) && check(field, values[field.id]) !== null) out[field.id] = field.initial;
  }
  return out;
}

/** 숫자 칸 옆에 적어 주는 읽기. 금액은 "1억 2,000만 원", 개월 수는 "10년"이다. */
export function reading(field: NumberField, value: number): string {
  if (!Number.isFinite(value) || value < 0) return "";
  if (field.as === "won") return value >= 10_000 ? readWon(value) : "";
  if (field.as === "months") return value >= 12 ? readMonths(value) : "";
  return "";
}

/** 칸의 값을 글로 적는다. "10,000,000원", "3.5%", 고른 것의 이름. 정적 HTML이 어떤 값으로 계산했는지 적을 때 쓴다. */
export function valueText(field: Field, value: Value | undefined): string {
  if (field.kind === "number") return typeof value === "number" && Number.isFinite(value) ? `${comma(value, field.decimals)}${field.unit}` : "";
  if (field.kind === "choice") return field.options.find(option => option.value === value)?.label ?? "";
  return parseLots(typeof value === "string" ? value : "")
    .filter(lot => Number.isFinite(lot.price) && Number.isFinite(lot.count))
    .map(lot => `${comma(lot.price, 2)}${field.unit}에 ${comma(lot.count, 4)}주`).join(", ");
}

/* ---------- 주소 ---------- */

function encode(field: Field, value: Value): string {
  if (field.kind === "number") return typeof value === "number" ? numberText(value) : "";
  return typeof value === "string" ? value : "";
}

function decode(field: Field, raw: string): Value {
  if (field.kind === "number") {
    // 쉼표가 든 숫자를 붙여 넣은 주소도 읽는다. 숫자가 아니면 처음 값을 쓴다.
    const text = raw.replace(/,/g, "").trim();
    return /^-?\d+(\.\d+)?$/.test(text) && text.length <= 20 ? Number(text) : field.initial;
  }
  if (field.kind === "choice") return field.options.some(option => option.value === raw) ? raw : field.initial;
  return /^[\dx.-]{1,400}$/.test(raw) ? formatLots(parseLots(raw)) : field.initial;
}

/** 값이 모두 처음 값과 같은지 */
export function isInitial(fields: Field[], values: Values): boolean {
  return fields.every(field => encode(field, values[field.id]) === encode(field, field.initial));
}

/**
 * 주소의 물음표 뒤에 적을 글. 처음 값 그대로면 빈 글자를 주고, 하나라도 바꿨으면 모든 칸을 적는다.
 * 모두 적어 두면 나중에 처음 값이 바뀌어도 공유한 주소는 같은 결과를 보여 준다.
 * always를 켜면 처음 값 그대로여도 모두 적는다. 남에게 보내는 링크는 받는 사람의 기기에 남은 값에 가리지 않아야 해서다.
 */
export function toQuery(fields: Field[], values: Values, always = false): string {
  if (!always && isInitial(fields, values)) return "";
  const params = new URLSearchParams();
  for (const field of fields) params.set(field.id, encode(field, values[field.id]));
  return params.toString();
}

/** 주소에서 값을 읽는다. 없는 칸과 읽지 못한 값은 처음 값으로 둔다. 범위를 벗어난 숫자는 그대로 두어 화면이 고치는 법을 알려 준다. */
export function fromQuery(fields: Field[], query: string): Values {
  const params = new URLSearchParams(query);
  return Object.fromEntries(fields.map(field => {
    const raw = params.get(field.id);
    return [field.id, raw === null ? field.initial : decode(field, raw)];
  }));
}

/** 주소에 이 계산기의 값이 하나라도 적혀 있는지 */
export function hasQuery(fields: Field[], query: string): boolean {
  const params = new URLSearchParams(query);
  return fields.some(field => params.has(field.id));
}
