import type { QuantDriftDto } from "../../api/client";
import { date } from "../../lib/format";
import { changeOf, featureName } from "./words";

function verdictOf(reports: QuantDriftDto[]) {
  const many = reports.filter(report => report.status === "DRIFT").length;
  const some = reports.filter(report => report.status === "WARN").length;
  if (many > 0) return `${reports.length}개 가운데 ${many}개가 많이 달라졌어요. 배운 시장과 지금 시장이 다르니 위의 판단을 덜 믿는 편이 좋아요.`;
  if (some > 0) return `${reports.length}개 가운데 ${some}개가 조금 달라졌어요. 위의 판단은 참고만 하는 편이 좋아요.`;
  return "크게 달라진 값이 없어요. 모델이 배운 때와 지금 시장이 비슷해요.";
}

/** 모델이 배운 때와 지금이 얼마나 다른지. PSI와 KS 같은 원래 이름은 접어 둔다. */
export default function DriftCheck({ reports }: { reports: QuantDriftDto[] }) {
  const [first] = reports;
  return (
    <section className="section" aria-labelledby="qt-drift-title">
      <div className="section-head">
        <h2 id="qt-drift-title">모델이 배운 때와 지금의 차이</h2>
        <p>먼저 배운 기간({date(first.refStartDate)}~{date(first.refEndDate)})과 최근({date(first.curStartDate)}~{date(first.curEndDate)})의 값을 견줬어요.</p>
      </div>
      <p className="qt-reason">{verdictOf(reports)}</p>
      <dl className="qt-drift">
        {reports.map(report => (
          <div key={report.featureName} className={report.status === "DRIFT" ? "is-changed" : undefined}>
            <dt>{featureName(report.featureName)}</dt>
            <dd>{changeOf(report)}</dd>
          </div>
        ))}
      </dl>
      <details className="fold qt-fold">
        <summary>계산에 쓴 이름과 숫자 보기</summary>
        <div>
          <p>PSI는 값이 퍼진 모양이 얼마나 달라졌는지 재는 수예요. 0.1부터 조금, 0.25부터 많이 달라졌다고 봐요. KS는 두 기간의 분포가 가장 크게 벌어진 폭이고, p값이 작을수록 우연으로 생긴 차이로 보기 어려워요.</p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">값</th><th scope="col">PSI</th><th scope="col">KS</th><th scope="col">p값</th></tr></thead>
              <tbody>
                {reports.map(report => (
                  <tr key={report.featureName}>
                    <th scope="row">{featureName(report.featureName)}</th>
                    <td>{report.psi.toFixed(3)}</td>
                    <td>{report.ksStat.toFixed(3)}</td>
                    <td>{report.ksPvalue < 0.0001 ? "0.0001 미만" : report.ksPvalue.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </section>
  );
}
