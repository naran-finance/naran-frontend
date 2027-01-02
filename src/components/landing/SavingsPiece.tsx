import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { toQuery, initialValues } from "../../lib/tools/fields";
import { toolPath } from "../../lib/tools/list";
import { percent, readWon, won } from "../../lib/tools/money";
import { taxKind, withhold } from "../../lib/tools/rules";
import { savingsInterest, savingsTool } from "../../lib/tools/savings";

const MONTHS = 12;

/** 적금 이자 계산기를 두 손잡이로 줄인 것. 식은 계산기 화면과 같은 함수를 쓰고, 넣은 값 그대로 그 화면을 연다. */
export default function SavingsPiece() {
  const [monthly, setMonthly] = useState(300_000);
  const [rate, setRate] = useState(5);
  const start = initialValues(savingsTool.fields);
  const gross = savingsInterest(monthly, rate, MONTHS, "simple");
  const net = gross - withhold(gross, taxKind(String(start.tax))).total;
  const paid = monthly * MONTHS;
  // 넣은 돈이 처음부터 다 들어 있었다고 잘못 셈한 이자
  const guess = Math.floor(paid * rate / 100);

  return (
    <article className="lp-calc ink">
      <h3>연 {percent(rate)} 적금, 이자는 생각의 절반쯤이에요</h3>
      <output className="lp-calc-screen" aria-live="polite">
        <span>1년 뒤 받는 이자(세금 뺀 값)</span>
        <strong>{won(net)}</strong>
      </output>
      <dl className="lp-calc-bars">
        <div><dt>어림으로 생각한 이자</dt><dd>{won(guess)}</dd></div>
        <div className="is-real" style={{ "--bar": `${guess > 0 ? (net / guess) * 100 : 0}%` } as CSSProperties}><dt>실제로 받는 이자</dt><dd>{won(net)}</dd></div>
      </dl>
      <label className="lp-calc-knob">
        <span>매달 넣는 돈<strong>{readWon(monthly)}</strong></span>
        <input type="range" min={100_000} max={1_000_000} step={50_000} value={monthly} aria-valuetext={readWon(monthly)} onChange={event => setMonthly(Number(event.target.value))} />
      </label>
      <label className="lp-calc-knob">
        <span>금리 (연)<strong>{percent(rate)}</strong></span>
        <input type="range" min={1} max={8} step={0.5} value={rate} aria-valuetext={percent(rate)} onChange={event => setRate(Number(event.target.value))} />
      </label>
      <Link className="lp-go" to={`${toolPath(savingsTool.id)}?${toQuery(savingsTool.fields, { ...start, monthly, rate, months: MONTHS }, true)}`}>이 값 그대로 계산기에서 보기</Link>
    </article>
  );
}
