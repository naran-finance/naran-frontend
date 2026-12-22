import { useState } from "react";
import { signedPct, tone } from "../../lib/format";

const DAYS = 10;
const MOVES = [-10, -5, 5, 10];

interface Day {
  move: number;
  index: number;
  double: number;
}
const START: Day = { move: 0, index: 100, double: 100 };

/** 하루 변화의 2배를 따라가는 ETF가 며칠 뒤 지수 변화의 2배와 얼마나 벌어지는지 본다. */
export default function LeverageGame() {
  const [days, setDays] = useState<Day[]>([]);
  const last = days.at(-1) ?? START;
  const over = days.length === DAYS;
  const simple = (last.index - 100) * 2;
  const gap = last.double - 100 - simple;

  function press(move: number) {
    const rate = move / 100;
    setDays([...days, { move, index: last.index * (1 + rate), double: Math.max(0, last.double * (1 + 2 * rate)) }]);
  }

  return (
    <section aria-labelledby="ac-game-title">
      <div className="section-head">
        <h2 id="ac-game-title">2배 ETF는 왜 지수의 2배가 아닐까요?</h2>
        <p>+5%와 −5%를 번갈아 열 번 눌러 보세요. 지수는 거의 제자리인데 2배 ETF는 훨씬 더 줄어요.</p>
      </div>
      <div className="ac-game">
        <div className="ac-controls">
          <p>{over ? "열흘이 모두 지났어요." : `${days.length + 1}일째, 지수가 하루 동안 얼마나 움직였나요?`}</p>
          <div className="ac-moves" role="group" aria-label="하루 변화">
            {MOVES.map(move => (
              <button key={move} type="button" className="btn btn-secondary" disabled={over} onClick={() => press(move)}>{signedPct(move, 0)}</button>
            ))}
          </div>
          {days.length > 0 && <button type="button" className="ac-link" onClick={() => setDays([])}>처음부터 다시</button>}
        </div>
        <div className="ac-result">
          <div className="panel">
            <p className="ac-amount" role="status">2배 ETF <strong className={`chg ${tone(last.double - 100)}`}>{signedPct(last.double - 100)}</strong></p>
            <dl className="facts">
              <div><dt>지수</dt><dd className={`chg ${tone(last.index - 100)}`}>{signedPct(last.index - 100)}</dd></div>
              <div><dt>지수 변화의 2배</dt><dd className={`chg ${tone(simple)}`}>{signedPct(simple)}</dd></div>
              <div><dt>벌어진 차이</dt><dd>{signedPct(gap)}p</dd></div>
            </dl>
            <p className="ac-basis">보수와 괴리율은 넣지 않은 단순 계산이에요.</p>
          </div>
          {days.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <caption className="sr-only">날마다의 지수와 2배 ETF. 처음 값은 둘 다 100</caption>
                <thead><tr><th scope="col">날</th><th scope="col">그날 지수</th><th scope="col">지수</th><th scope="col">2배 ETF</th></tr></thead>
                <tbody>
                  {days.map((day, index) => (
                    <tr key={index}>
                      <th scope="row">{index + 1}일째</th>
                      <td>{signedPct(day.move, 0)}</td>
                      <td>{day.index.toFixed(2)}</td>
                      <td>{day.double.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
