import { useId, useState } from "react";
import { signedPct } from "../../lib/format";
import Change from "../replay/Change";
import type { DerivativeQuestion } from "./questions";

/** 만 원 단위 손익 */
const manWon = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("ko-KR")}만 원`;
const points = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}포인트`;
const look = (value: number) => (value > 0 ? "chg up" : value < 0 ? "chg down" : "chg");

/** 답을 고른 뒤 숫자를 직접 움직여 같은 계산을 확인한다. */
export default function Experiment({ question }: { question: DerivativeQuestion }) {
  if (question.experiment === "swing") return <Swing start={question.swing ?? 10} />;
  return question.experiment === "index" ? <IndexMove /> : <Expiry />;
}

function Slider({ label, min, max, value, spoken, onChange }: {
  label: string;
  min: number;
  max: number;
  value: number;
  /** 화면 낭독기가 막대 값 대신 읽는 말 */
  spoken: string;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="pr-slider">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" min={min} max={max} value={value} aria-valuetext={spoken} onChange={event => onChange(Number(event.target.value))} />
    </div>
  );
}

function Swing({ start }: { start: number }) {
  const [swing, setSwing] = useState(start);
  const up = swing / 100;
  // 오른 만큼을 정확히 되돌리는 하락률
  const down = 1 / (1 + up) - 1;
  const double = ((1 + 2 * up) * (1 + 2 * down) - 1) * 100;
  const inverse = ((1 - up) * (1 - down) - 1) * 100;
  return (
    <>
      <Slider label={`하루 ${swing}% 오르고 다음 날 ${Math.abs(down * 100).toFixed(2)}% 내려 제자리로 왔을 때`} min={3} max={25} value={swing} spoken={`${swing}%, 2배 ETF ${signedPct(double)}, 인버스 ETF ${signedPct(inverse)}`} onChange={setSwing} />
      <dl className="stats">
        <div><dt>1배 ETF</dt><dd>0.00%</dd></div>
        <div><dt>2배 ETF</dt><dd><Change value={double} /></dd></div>
        <div><dt>인버스 ETF</dt><dd><Change value={inverse} /></dd></div>
      </dl>
    </>
  );
}

function IndexMove() {
  const [move, setMove] = useState(-15);
  const loss = move * 25;
  return (
    <>
      <Slider label={`코스피200이 ${points(move)} 움직였을 때`} min={-30} max={30} value={move} spoken={`${points(move)}, 일반 선물 ${manWon(loss)}`} onChange={setMove} />
      <dl className="stats">
        <div><dt>일반 선물</dt><dd className={look(loss)}>{manWon(loss)}</dd><dd>1포인트에 25만 원</dd></div>
        <div><dt>미니 선물</dt><dd className={look(loss)}>{manWon(move * 5)}</dd><dd>1포인트에 5만 원</dd></div>
        <div><dt>맡긴 돈 1,000만 원에 견주면</dt><dd><Change value={loss / 10} digits={1} /></dd><dd>일반 선물 1계약</dd></div>
      </dl>
    </>
  );
}

function Expiry() {
  const [index, setIndex] = useState(406);
  const received = Math.max(0, index - 400);
  const result = received - 10;
  return (
    <>
      <Slider label={`만기 지수가 ${index}일 때`} min={380} max={435} value={index} spoken={`${index}, 손익 ${points(result)}`} onChange={setIndex} />
      <dl className="stats">
        <div><dt>만기에 받는 값</dt><dd>{received}포인트</dd><dd>지수에서 행사가 400을 뺀 값</dd></div>
        <div><dt>살 때 낸 값</dt><dd>10포인트</dd></div>
        <div><dt>손익</dt><dd className={look(result)}>{points(result)}</dd></div>
      </dl>
    </>
  );
}
