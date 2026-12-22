import { useState, type ComponentProps, type InputHTMLAttributes } from "react";
import AmountInput from "../ui/AmountInput";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> & {
  /** 비어 있으면 NaN */
  value: number;
  onChange: (value: number) => void;
  unit: string;
};

/** 비율이나 배수를 적는 칸. "-"나 "0."처럼 적는 중인 글자는 그대로 두고, 밖에서 값이 바뀌면 그 값을 보여 준다. */
export function NumberInput({ value, onChange, unit, ...rest }: Props) {
  const [text, setText] = useState(() => String(value));
  const typing = text === "" ? Number.isNaN(value) : Number(text) === value;
  return (
    <span className="px-num">
      <input
        {...rest}
        className="field-input"
        type="number"
        step="any"
        value={typing ? text : Number.isNaN(value) ? "" : String(value)}
        onChange={event => {
          setText(event.target.value);
          onChange(event.target.value === "" ? NaN : Number(event.target.value));
        }}
      />
      {unit && <em>{unit}</em>}
    </span>
  );
}

/** 이름과 짧은 뜻이 붙은 숫자 칸 */
export function NumberField({ id, label, help, ...rest }: Props & { id: string; label: string; help: string }) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <NumberInput {...rest} id={id} aria-describedby={`${id}-help`} />
      <small id={`${id}-help`}>{help}</small>
    </div>
  );
}

/** 끝에 "원"을 붙인 금액 칸 */
export function MoneyInput(props: ComponentProps<typeof AmountInput>) {
  return <span className="px-num"><AmountInput {...props} /><em>원</em></span>;
}
