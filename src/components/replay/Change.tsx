import { signedPct, tone } from "../../lib/format";

/** 부호와 색이 붙은 등락률 */
export default function Change({ value, digits }: { value: number; digits?: number }) {
  return <span className={`chg ${tone(value)}`}>{signedPct(value, digits)}</span>;
}
