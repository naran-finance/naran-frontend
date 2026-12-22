import { useId } from "react";

/** 이름과 지금 값을 위에 적은 막대 */
export default function Slider({ label, shown, min, max, step, value, onChange }: {
  label: string;
  /** 단위를 붙인 지금 값. 화면 낭독기도 이 말로 읽는다. */
  shown: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="ac-slider">
      <label htmlFor={id}>{label}</label>
      <strong aria-hidden="true">{shown}</strong>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={event => onChange(Number(event.target.value))} />
    </div>
  );
}
