import { useId, useState } from "react";
import { clampNote } from "../../lib/range";
import "../../styles/chart-lab.css";

/**
 * 정해진 범위의 숫자만 넘기는 입력칸. 고치는 동안에는 적은 글자를 그대로 두고, 칸을 벗어나거나 엔터를 누르면 범위에 맞춘다.
 * 범위 밖의 값을 맞췄을 때는 칸 아래에서 알린다. 말없이 바꾸면 넣은 값으로 계산된 줄 알게 된다.
 */
export default function NumberField({ label, unit, help, value, min, max, step = 1, onChange }: {
  label: string;
  unit?: string;
  help?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const send = (number: number) => onChange(Number((Math.round(number / step) * step).toFixed(4)));

  function change(text: string) {
    setDraft(text);
    setNote(null);
    const number = Number(text);
    if (text !== "" && number >= min && number <= max) send(number);
  }

  function settle() {
    if (draft === null) return;
    if (draft !== "") {
      const wanted = Number(draft);
      send(Math.max(min, Math.min(max, wanted)));
      setNote(clampNote(wanted, min, max));
    }
    setDraft(null);
  }

  return (
    <div className="cl-field">
      <label className="field-label" htmlFor={id}>{label}{unit && ` (${unit})`}</label>
      <input
        id={id}
        className="field-input"
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={draft ?? String(value)}
        onChange={event => change(event.target.value)}
        onBlur={settle}
        // 엔터로 바로 계산을 시키면 칸을 벗어나지 않으므로, 보내기 전에 여기서 맞춘다.
        onKeyDown={event => { if (event.key === "Enter") settle(); }}
        aria-describedby={`${help ? `${id}-help ` : ""}${id}-note`}
      />
      {help && <small id={`${id}-help`}>{help}</small>}
      <small id={`${id}-note`} className="cl-fixed" role="status">{note}</small>
    </div>
  );
}
