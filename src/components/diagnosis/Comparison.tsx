import type { AssessmentResultResponse } from "../../api/types";
import { plain } from "./plain";
import { diagnosedOn } from "./when";

interface Change { label: string; before: string; after: string }

/** 진단 두 개에서 달라진 점. 질문이나 판정 기준이 다르면 점수를 직접 비교하지 않는다. */
export default function Comparison({ newer, older, more }: {
  newer: AssessmentResultResponse;
  older: AssessmentResultResponse;
  /** 고르지 않은 진단이 더 있는지 */
  more: boolean;
}) {
  const changes = changesOf(newer, older);
  if (!changes) return <p className="dg-text">두 진단은 질문이나 판정 기준이 다르거나 답변 기록이 없어서 점수를 직접 비교하지 않아요. 결과를 하나씩 열어 이유를 확인해 주세요.</p>;
  const [before, after] = [diagnosedOn(older.createdAt), diagnosedOn(newer.createdAt)];
  return (
    <>
      <dl className="dg-changes">
        {changes.map(change => (
          <div key={change.label}>
            <dt>{change.label}</dt>
            <dd><small>{before}</small>{change.before}</dd>
            <dd><small>{after}</small>{change.after}</dd>
          </div>
        ))}
      </dl>
      {changes.length === 2 && <p className="dg-aside">고른 답은 모두 같아요.</p>}
      {more && <p className="dg-aside">다른 진단과 비교하려면 고른 것 하나를 먼저 빼 주세요.</p>}
    </>
  );
}

/** 성향과 점수는 늘 보여 주고, 질문은 답이 달라진 것만 보여 준다. 비교할 수 없으면 null이다. */
function changesOf(newer: AssessmentResultResponse, older: AssessmentResultResponse): Change[] | null {
  if (!newer.evidence || !older.evidence || !newer.profile || !older.profile
    || newer.evidence.ruleVersion !== older.evidence.ruleVersion
    || newer.evidence.questionnaireVersion !== older.evidence.questionnaireVersion) return null;
  const gap = newer.profile.totalScore - older.profile.totalScore;
  const answers = older.evidence.answers;
  return [
    { label: "성향", before: older.profile.profileLabel, after: newer.profile.profileLabel },
    { label: "성향 점수", before: `${older.profile.totalScore}점`, after: `${newer.profile.totalScore}점${gap === 0 ? "" : ` (${Math.abs(gap)}점 ${gap > 0 ? "높아짐" : "낮아짐"})`}` },
    ...newer.evidence.answers.flatMap(({ questionId, question, answer }) => {
      const before = answers.find(old => old.questionId === questionId)?.answer;
      return before && before !== answer ? [{ label: plain(question), before: plain(before), after: plain(answer) }] : [];
    }),
  ];
}
