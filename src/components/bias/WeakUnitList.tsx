import { Link } from "react-router-dom";
import type { BiasReport } from "../../api/bias";

/** 취약 단원과 이어서 공부할 화면. */
export default function WeakUnitList({ units }: { units: BiasReport["weakUnits"] }) {
  if (units.items.length === 0) {
    return (
      <div className="bias-weak-empty">
        <p>
          {units.judgedUnits === 0
            ? "판단할 풀이 기록이 아직 부족합니다. 확인 문제나 스터디 랩 문제를 풀면 약한 단원을 알려 드립니다."
            : "지금 기준으로 다시 볼 약한 단원이 없습니다. 새 문제를 풀면 기준에 따라 자동으로 갱신됩니다."}
        </p>
        <div className="bias-weak-empty-actions">
          <Link className="btn btn-secondary btn-small" to="/academy/cert-lab">투자자산운용사 스터디 랩</Link>
          <Link className="btn btn-secondary btn-small" to="/learn">개념 학습</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bias-weak-grid">
      {units.items.map(unit => {
        const pct = Math.max(0, Math.min(100, unit.accuracyPct));
        return (
          <article key={unit.key} className="bias-weak-card" aria-labelledby={`weak-${unit.key}`}>
            <div className="bias-weak-top">
              <div className="bias-weak-badges">
                <span className="bias-badge is-market">{unit.track === "CERT" ? "투운사" : "개념"}</span>
                {unit.lowSample && (
                  <span className="bias-badge is-insufficient">표본 적음 참고용</span>
                )}
              </div>
              <span className="bias-weak-accuracy">{unit.accuracyPct}%</span>
            </div>

            <h3 id={`weak-${unit.key}`}>{unit.title}</h3>

            <div className="bias-weak-bar-wrap">
              <div className="bias-weak-bar-track" aria-hidden="true">
                <span className="bias-weak-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="bias-weak-stats">
                <span>정답 {unit.correctCount} / {unit.questionCount}문항</span>
                <span>오답 {unit.wrongCount}문항</span>
                {unit.recentAccuracyPct !== null && (
                  <span>최근 정답률 {unit.recentAccuracyPct}%</span>
                )}
              </div>
            </div>

            <p className="bias-weak-reason">{unit.reason}</p>

            {unit.wrongTopics.length > 0 && (
              <div className="bias-weak-topics" aria-label="틀린 주제">
                {unit.wrongTopics.map(topic => (
                  <span key={topic} className="bias-topic-chip">{topic}</span>
                ))}
              </div>
            )}

            <div className="bias-weak-foot">
              <Link className="btn btn-secondary btn-small" to={unit.path}>{unit.linkLabel}</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
