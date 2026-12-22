import { useId, useState } from "react";
import "../../styles/chart-lab.css";

/** 정해진 범위의 숫자만 넘기는 입력칸. 고치는 동안에는 적은 글자를 그대로 두고, 칸을 벗어나면 범위에 맞춘다. */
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
  const send = (number: number) => onChange(Number((Math.round(number / step) * step).toFixed(4)));

  function change(text: string) {
    setDraft(text);
    const number = Number(text);
    if (text !== "" && number >= min && number <= max) send(number);
  }

  function settle() {
    if (draft === null) return;
    if (draft !== "") send(Math.max(min, Math.min(max, Number(draft))));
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
        aria-describedby={help && `${id}-help`}
      />
      {help && <small id={`${id}-help`}>{help}</small>}
    </div>
  );
}
