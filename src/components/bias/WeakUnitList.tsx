import { Link } from "react-router-dom";
import type { BiasReport, BiasWeakUnit } from "../../api/bias";
import { pageLabel } from "../../content/nav";
import Tag from "../ui/Tag";

/** 투운사는 과목을 골라 둔 화면으로, 개념은 그 개념으로 바로 보낸다. */
function target(unit: BiasWeakUnit) {
  if (unit.track === "CONCEPT") return { to: unit.path, label: "다시 보기" };
  return { to: `/academy/cert-lab?subject=${encodeURIComponent(unit.key.replace(/^cert:am-/, "").toUpperCase())}`, label: "문제 풀기" };
}

/** 문제 풀이 기록에서 고른 약한 단원 */
export default function WeakUnitList({ units }: { units: BiasReport["weakUnits"] }) {
  return (
    <>
      {units.items.length === 0 ? (
        <div className="empty">
          <p>{units.judgedUnits === 0 ? "아직 약한 단원을 찾을 만큼 푼 문제가 없어요. 확인 문제를 풀면 여기에 나와요." : "지금은 다시 볼 단원이 없어요. 새 문제를 풀면 다시 골라 드려요."}</p>
          <Link className="btn btn-secondary btn-small" to="/learn">{pageLabel("/learn")}</Link>
        </div>
      ) : (
        <ul className="rows br-weak">
          {units.items.map(unit => {
            const { to, label } = target(unit);
            return (
              <li key={unit.key}>
                <div>
                  <h3>{unit.title} {unit.lowSample && <Tag>푼 문제 적음</Tag>}</h3>
                  <p>
                    {unit.questionCount}문제 중 {unit.correctCount}개를 맞혀 정답률 {unit.accuracyPct}%예요.
                    {unit.recentAccuracyPct !== null && ` 최근 풀이에서는 ${unit.recentAccuracyPct}%예요.`}
                  </p>
                  {unit.wrongTopics.length > 0 && <p>틀린 주제: {unit.wrongTopics.join(", ")}</p>}
                </div>
                <Link className="btn btn-secondary btn-small" to={to} aria-label={`${unit.title} ${label}`}>{label}</Link>
              </li>
            );
          })}
        </ul>
      )}
      <details className="fold br-rule">
        <summary>어떤 단원을 고르나요?</summary>
        <p>{units.criteria}</p>
      </details>
    </>
  );
}
