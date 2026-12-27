import { useState, type InputHTMLAttributes } from "react";
import { caretAt, keptAfter, numberOf, sameNumber, tidyNumber, writeNumber } from "../../lib/tools/typing";

/**
 * 숫자를 적는 칸. 휴대폰에서는 숫자 자판이 뜨고, 적는 동안 세 자리마다 쉼표를 찍는다.
 * 소수를 받는 칸은 "3."처럼 적는 중인 글을 그대로 두어야 해서, 값과 같은 동안에는 적은 글을 보여 준다.
 */
export default function NumberInput({ value, decimals, onChange, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "inputMode"> & {
  /** 비어 있으면 NaN */
  value: number;
  /** 받을 소수 자릿수. 0이면 소수점을 받지 않는다. */
  decimals: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(() => writeNumber(value, decimals));
  // 값이 밖에서 바뀌면(더하기 단추, 처음 값으로) 적던 글을 버리고 그 값을 적는다.
  const text = sameNumber(numberOf(draft), value) ? draft : writeNumber(value, decimals);

  return (
    <input
      autoComplete="off"
      className="field-input"
      {...rest}
      type="text"
      inputMode={decimals > 0 ? "decimal" : "numeric"}
      value={text}
      onChange={event => {
        const input = event.currentTarget;
        const kept = keptAfter(input.value, input.selectionEnd ?? input.value.length);
        const forward = (event.nativeEvent as InputEvent).inputType === "deleteContentForward";
        const tidy = tidyNumber(input.value, decimals);
        setDraft(tidy);
        onChange(numberOf(tidy));
        // 쉼표를 다시 찍으면 커서가 맨 끝으로 가므로 고치던 자리로 돌려놓는다.
        queueMicrotask(() => {
          const at = caretAt(input.value, kept, forward);
          input.setSelectionRange(at, at);
        });
      }}
    />
  );
}
