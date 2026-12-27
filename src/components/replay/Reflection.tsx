import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { ReplayReview, ReplayReviewDecision } from "../../api/types";
import { won } from "../../lib/format";
import { conceptPath } from "../../lib/learnLinks";
import Change from "./Change";
import ReflectionForm from "./ReflectionForm";
import { plain, VERDICTS } from "./words";

/** 판단 하나를 결과와 나란히 놓고 근거가 맞았는지 스스로 고르는 칸 */
export default function Reflection({ sessionId, item, options, onChange }: {
  sessionId: string;
  item: ReplayReviewDecision;
  options: ReplayReview["reflections"];
  onChange: (next: ReplayReview) => void;
}) {
  const { decision } = item;

  return (
    <article className="panel rp-review" aria-labelledby={`rp-review-${decision.step}`}>
      <div>
        <h3 id={`rp-review-${decision.step}`}>{decision.step + 1}번째 판단, {decision.decisionDay}일째에 {plain(decision.positionLabel)}</h3>
        <p className="rp-quote">{decision.rationale}</p>
        <dl className="facts">
          <div><dt>보고 정한 것</dt><dd>{decision.tags.map(tag => plain(tag.label)).join(", ")}</dd></div>
          <div><dt>확신</dt><dd>5점 중 {decision.confidence}점</dd></div>
          <div><dt>{decision.revealedUntilDay}일째까지 주가</dt><dd><Change value={decision.stockReturnPct} /></dd></div>
          <div><dt>그동안 내 평가액</dt><dd><Change value={decision.portfolioReturnPct} /></dd></div>
          {decision.cost > 0 && <div><dt>낸 비용</dt><dd>{won(decision.cost)}</dd></div>}
          <div><dt>결과</dt><dd>{decision.favorable ? "유리했어요" : "불리했어요"}</dd></div>
        </dl>
      </div>
      <ReflectionForm
        step={decision.step}
        question="결과를 보고 나니 근거는 어땠나요?"
        options={options}
        reflection={item.reflection}
        reflectionNote={item.reflectionNote}
        verdict={VERDICTS[item.quadrant]}
        onSave={async (reflection, note) => onChange(await api.reflectReplay(sessionId, decision.step, reflection, note))}
      >
        {item.concepts.length > 0 && (
          <p className="rp-concepts">
            <strong>이어서 볼 개념</strong>
            {item.concepts.map(concept => <Link key={concept.slug} to={conceptPath(concept.slug)}>{concept.title}</Link>)}
          </p>
        )}
      </ReflectionForm>
    </article>
  );
}
