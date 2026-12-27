/**
 * 계산기가 함께 쓰는 돈 다루기: 끝수 버리기, 쉼표 찍기, "1억 2,000만 원"처럼 읽어 주기.
 * 화면 부품 없이 계산만 한다.
 */

/**
 * 0.1 + 0.2 같은 계산 찌꺼기 때문에 1원이 빠지지 않게 두는 여유.
 * 값이 클수록 찌꺼기도 커져서 값에 맞추되, 여유가 돈으로 보일 만큼 커지지 않게 0.01원에서 멈춘다.
 */
const slack = (value: number) => Math.min(0.01, Math.max(1e-6, Math.abs(value) * 1e-12));

/** 원 미만을 버린다. 이자처럼 받는 돈을 셈할 때 쓴다. */
export function floorWon(value: number): number {
  return Number.isFinite(value) ? Math.floor(value + slack(value)) : 0;
}

/** 10원 미만을 버린다. 세금은 10원 미만 끝수를 계산하지 않는다(국고금 관리법 제47조). */
export function floorTen(value: number): number {
  return Number.isFinite(value) ? Math.floor((value + slack(value)) / 10) * 10 : 0;
}

/** 원 미만을 올린다. 모자라지 않게 넣어야 하는 돈(매달 넣을 돈)을 셈할 때 쓴다. */
export function ceilWon(value: number): number {
  return Number.isFinite(value) ? Math.ceil(value - slack(value)) : 0;
}

/** 소수 자리를 맞춰 반올림한다. 1.005 같은 값이 내려가지 않게 여유를 둔다. */
export function round(value: number, digits = 0): number {
  if (!Number.isFinite(value)) return 0;
  const unit = 10 ** digits;
  return Math.round((value + Math.sign(value) * slack(value)) * unit) / unit;
}

/** 세 자리마다 쉼표. 소수는 digits 자리까지 적고 끝의 0은 뗀다. 음수는 빼기 기호(−)로 적는다. */
export function comma(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "-";
  const rounded = round(value, digits);
  const size = Math.abs(rounded);
  // 아주 큰 수는 toFixed가 "1e+27"처럼 적으므로 정수로 바꿔 자릿수를 모두 적는다.
  const [whole, fraction = ""] = size >= 1e21 ? [BigInt(size).toString()] : size.toFixed(digits).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const tail = fraction.replace(/0+$/, "");
  return `${rounded < 0 ? "−" : ""}${grouped}${tail ? `.${tail}` : ""}`;
}

/** 금액 + "원" */
export const won = (value: number) => `${comma(value)}원`;

/** 비율(%) 글자. 3 → "3%", 15.4 → "15.4%", 42.857 → "42.86%" */
export const percent = (value: number, digits = 2) => `${comma(value, digits)}%`;

const UNITS: [number, string][] = [[1e12, "조"], [1e8, "억"], [1e4, "만"]];

/**
 * 금액을 우리말 단위로 읽는다. 숫자 칸 옆에 적어 자릿수를 잘못 넣지 않게 돕는다.
 *   3_000_000 → "300만 원", 100_000_000 → "1억 원", 123_456_789 → "1억 2,345만 6,789원", 9_500 → "9,500원"
 */
export function readWon(value: number): string {
  if (!Number.isFinite(value)) return "";
  let left = Math.round(Math.abs(value));
  const parts: string[] = [];
  for (const [size, name] of UNITS) {
    const count = Math.floor(left / size);
    if (count > 0) parts.push(`${comma(count)}${name}`);
    left -= count * size;
  }
  const sign = value < 0 && Math.round(Math.abs(value)) > 0 ? "−" : "";
  // "300만 원"은 띄우고, 끝이 숫자면 "6,789원"처럼 붙인다.
  if (left > 0 || parts.length === 0) return `${sign}${[...parts, `${comma(left)}원`].join(" ")}`;
  return `${sign}${parts.join(" ")} 원`;
}

/**
 * 문장에 넣는 어림 금액. 큰 돈은 위 세 자리쯤만 남겨 읽기 쉽게 한다.
 *   24_363_840 → "2,436만 원", 96_480 → "96,480원", 1_253_800_000 → "12억 5,380만 원"
 */
export function aboutWon(value: number): string {
  if (!Number.isFinite(value)) return "";
  const size = Math.abs(value);
  if (size < 1e6) return won(value);
  // 100만 이상은 만 원에서, 100억 이상은 100만 원에서 반올림한다.
  const unit = size >= 1e10 ? 1e6 : 1e4;
  return readWon(Math.round(value / unit) * unit);
}

/** 개월 수를 "2년 6개월"처럼 읽는다. 12개월보다 짧으면 "6개월"이다. */
export function readMonths(months: number): string {
  if (!Number.isFinite(months) || months < 0) return "";
  const whole = Math.round(months);
  const years = Math.floor(whole / 12);
  const rest = whole % 12;
  if (years === 0) return `${rest}개월`;
  return rest === 0 ? `${years}년` : `${years}년 ${rest}개월`;
}
