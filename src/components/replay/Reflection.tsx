import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { ReplayReview, ReplayReviewDecision } from "../../api/types";
import { useAction } from "../../hooks/useAction";
import { won } from "../../lib/format";
import { conceptPath } from "../../lib/learnLinks";
import Change from "./Change";
import { plain, VERDICTS } from "./words";

/** 판단 하나를 결과와 나란히 놓고 근거가 맞았는지 스스로 고르는 칸 */
export default function Reflection({ sessionId, item, options, onChange }: {
  sessionId: string;
  item: ReplayReviewDecision;
  options: ReplayReview["reflections"];
  onChange: (next: ReplayReview) => void;
}) {
  const { decision } = item;
  const [picked, setPicked] = useState(item.reflection ?? "");
  const [note, setNote] = useState(item.reflectionNote ?? "");
  const [saved, setSaved] = useState(false);
  const { busy, error, setError, run } = useAction();
  const noteId = `rp-note-${decision.step}`;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!picked) {
      setError("근거가 어땠는지 하나 골라 주세요.");
      return;
    }
    setSaved(await run(async () => onChange(await api.reflectReplay(sessionId, decision.step, picked, note))));
  }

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
      <form onSubmit={save}>
        <fieldset disabled={busy}>
          <legend>결과를 보고 나니 근거는 어땠나요?</legend>
          <div className="rp-choices">
            {options.map(option => (
              <label key={option.value} className="rp-choice">
                <input type="radio" name={`rp-reflection-${decision.step}`} value={option.value} checked={picked === option.value} onChange={() => { setPicked(option.value); setSaved(false); }} />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="field-label" htmlFor={noteId}>메모(선택)</label>
          <textarea id={noteId} className="field-input" rows={2} maxLength={500} value={note} onChange={event => { setNote(event.target.value); setSaved(false); }} />
        </div>
        <div className="rp-save">
          {error && <p className="error-text" role="alert">{error}</p>}
          <button className="btn btn-secondary btn-small" type="submit" disabled={busy}>{busy ? "저장하는 중" : item.reflection ? "다시 저장" : "저장"}</button>
          <span role="status">{saved && "저장했어요."}</span>
        </div>
        {item.reflection && item.reflection === picked && <p className="rp-verdict">{VERDICTS[item.quadrant]}</p>}
        {item.concepts.length > 0 && (
          <p className="rp-concepts">
            <strong>이어서 볼 개념</strong>
            {item.concepts.map(concept => <Link key={concept.slug} to={conceptPath(concept.slug)}>{concept.title}</Link>)}
          </p>
        )}
      </form>
    </article>
  );
}
