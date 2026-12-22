import type { InputHTMLAttributes } from "react";

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** 원 단위 금액을 적는 칸. 적는 동안에도 세 자리마다 쉼표를 찍고, 커서는 고치던 자리에 둔다. */
export default function AmountInput({ value, onChange, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange"> & {
  /** 비어 있으면 NaN */
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      autoComplete="off"
      className="field-input"
      {...rest}
      type="text"
      inputMode="numeric"
      value={Number.isNaN(value) ? "" : Math.round(value).toLocaleString("ko-KR")}
      onChange={event => {
        const input = event.currentTarget;
        const after = digitsOf(input.value.slice(input.selectionEnd ?? input.value.length)).length;
        const forward = (event.nativeEvent as InputEvent).inputType === "deleteContentForward";
        const digits = digitsOf(input.value).slice(0, 12);
        onChange(digits === "" ? NaN : Number(digits));
        // 쉼표를 다시 찍으면 커서가 맨 끝으로 가므로, 오른쪽에 있던 숫자 개수로 제자리를 찾는다.
        queueMicrotask(() => {
          let at = input.value.length;
          for (let left = after; left > 0 && at > 0; at--) if (input.value[at - 1] !== ",") left--;
          // 쉼표 바로 뒤에 두면 지우기를 눌러도 쉼표만 지워졌다가 다시 찍힌다.
          if (!forward && input.value[at - 1] === ",") at--;
          input.setSelectionRange(at, at);
        });
      }}
    />
  );
}
