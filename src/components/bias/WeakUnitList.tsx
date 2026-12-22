import { Link } from "react-router-dom";
import type { BiasReport } from "../../api/bias";

/** 취약 단원과 이어서 공부할 화면. */
export default function WeakUnitList({ units }: { units: BiasReport["weakUnits"] }) {
  if (units.items.length === 0) {
    return (
      <div className="card glossary-message">
        {units.judgedUnits === 0
          ? "판단할 풀이 기록이 아직 부족합니다. 문제를 풀면 약한 단원을 알려 드립니다."
          : "지금 기준으로 약한 단원이 없습니다."}{" "}
        <Link to="/academy/cert-lab">투자자산운용사 스터디 랩</Link> <Link to="/learn">개념 학습</Link>
      </div>
    );
  }
  return (
    <div className="my-list">
      {units.items.map(unit => (
        <article key={unit.key} className="card my-item">
          <div>
            <span className="badge badge-muted">{unit.track === "CERT" ? "투운사" : "개념"}</span>
            <h3>{unit.title}</h3>
            <p>정답률 {unit.accuracyPct}% ({unit.correctCount} / {unit.questionCount})</p>
            <p>{unit.reason}</p>
          </div>
          <Link className="btn btn-secondary" to={unit.path}>{unit.linkLabel}</Link>
        </article>
      ))}
    </div>
  );
}
