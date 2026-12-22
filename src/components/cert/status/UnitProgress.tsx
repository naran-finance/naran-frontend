import { Link } from "react-router-dom";
import type { CertUnitProgress } from "../../../api/certPlan";
import { subjectNumber } from "../certText";

const FIRST = 3;

const practiceUrl = (unit: CertUnitProgress) => `/academy/cert-lab?tab=practice&subject=${unit.subject}&unit=${unit.code}`;

/** 시험에 나오는 문항 수에 아직 맞히지 못한 비율을 곱한다. 많이 나오고 덜 익힌 단원일수록 크다. */
const weight = (unit: CertUnitProgress) => (unit.total === 0 ? 0 : unit.examCount * (1 - (unit.solved - unit.wrong) / unit.total));

export default function UnitProgress({ units }: { units: CertUnitProgress[] }) {
  const first = units.filter(unit => weight(unit) > 0).sort((a, b) => weight(b) - weight(a)).slice(0, FIRST);
  const subjects = [...new Set(units.map(unit => unit.subject))].map(code => units.filter(unit => unit.subject === code));
  return (
    <>
      {first.length > 0 && (
        <section className="section" aria-labelledby="ct-first-title">
          <div className="section-head">
            <h2 id="ct-first-title">먼저 볼 단원</h2>
            <p>시험에 많이 나오는데 아직 덜 익힌 단원이에요.</p>
          </div>
          <ul className="rows ct-units">
            {first.map(unit => (
              <li key={unit.code}>
                <div>
                  <h3>{unit.name}</h3>
                  <p>{subjectNumber(unit.subject)}, 시험에 {unit.examCount}문항. {unit.solved === 0 ? "아직 풀지 않았어요." : `${unit.total}문제 중 ${unit.solved - unit.wrong}문제를 맞혔어요.`}</p>
                </div>
                <Link className="btn btn-secondary btn-small" to={practiceUrl(unit)} aria-label={`${unit.name} 문제 풀기`}>문제 풀기</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="section" aria-labelledby="ct-units-title">
        <div className="section-head">
          <h2 id="ct-units-title">단원별 진도</h2>
          <p>진한 부분이 맞힌 문제, 옅은 부분이 마지막에 틀린 문제예요. 단원 이름을 누르면 그 단원만 풀 수 있어요.</p>
        </div>
        <div className="ct-unit-groups">
          {subjects.map(group => (
            <div key={group[0].subject}>
              <h3>{group[0].subjectName}</h3>
              <ul>
                {group.map(unit => {
                  const right = unit.solved - unit.wrong;
                  const percent = (count: number) => (unit.total === 0 ? 0 : (count / unit.total) * 100);
                  return (
                    <li key={unit.code}>
                      <Link to={practiceUrl(unit)}>{unit.name}</Link>
                      <span className="ct-unit-exam">시험 {unit.examCount}문항</span>
                      <span className="ct-unit-count">{unit.solved} / {unit.total}</span>
                      <div className="ct-unit-bar" role="img" aria-label={`${unit.total}문제 중 ${unit.solved}문제를 풀어 ${right}문제를 맞혔고 ${unit.wrong}문제를 틀렸어요`}>
                        <i style={{ width: `${percent(right)}%` }} />
                        <i className="is-wrong" style={{ width: `${percent(unit.wrong)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
