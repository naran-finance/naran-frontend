import type { MockExamCriteria } from "../../../api/certExam";
import type { CertMockScore } from "../../../api/certPlan";
import { whenLabel } from "../../../lib/day";
import Tag from "../../ui/Tag";
import { subjectNumber } from "../certText";

/** 최근 모의고사 10번. 막대의 세로선이 합격선이다. */
export default function MockHistory({ mocks, criteria, onOpenExam }: { mocks: CertMockScore[]; criteria: MockExamCriteria; onOpenExam: () => void }) {
  return (
    <section className="section" aria-labelledby="ct-mocks-title">
      <div className="section-head">
        <h2 id="ct-mocks-title">모의고사 성적</h2>
        {mocks.length > 0 && <p>막대의 세로선이 합격선 {criteria.averagePassPercent}%예요. 한 과목이라도 {criteria.subjectMinPercent}%에 못 미치면 과락이에요.</p>}
      </div>
      {mocks.length === 0 ? (
        <div className="empty">
          <p>아직 본 모의고사가 없어요. 실제 시험처럼 시간을 재며 풀면 성적이 여기에 쌓여요.</p>
          <button type="button" className="btn btn-secondary" onClick={onOpenExam}>모의고사 보러 가기</button>
        </div>
      ) : (
        <ul className="rows ct-mocks">
          {mocks.map(mock => {
            const failed = mock.subjects.filter(subject => subject.belowMinimum);
            return (
              <li key={mock.attemptId}>
                <div>
                  <p className="ct-mock-head">
                    <time dateTime={mock.takenAt}>{whenLabel(mock.takenAt)}</time>
                    <strong>{mock.percent}%</strong>
                    <span>{mock.total}문제 중 {mock.correct}개</span>
                    <Tag tone={mock.passed ? "good" : "danger"}>{mock.passed ? "합격 기준 넘음" : failed.length > 0 ? "과락" : "합격 기준 미달"}</Tag>
                  </p>
                  <div className={mock.passed ? "ct-score" : "ct-score is-failed"} aria-hidden="true">
                    <div className="bar-track"><i style={{ width: `${mock.percent}%` }} /></div>
                    <span style={{ left: `${criteria.averagePassPercent}%` }} />
                  </div>
                  <p className="ct-mock-subjects">
                    {mock.subjects.map(subject => (
                      <span key={subject.code} className={subject.belowMinimum ? "is-below" : undefined}>
                        {subjectNumber(subject.code)} {subject.percent}%{subject.belowMinimum && " (과락)"}
                      </span>
                    ))}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
