import { Link } from "react-router-dom";
import { scenesApi, type SceneDecision, type SceneView } from "../../api/scenes";
import { SERIES_COPY } from "../../content/marketSeries";
import { changeFrom, dayFull, sinceText } from "../../lib/marketSeries";
import { extremes, knownAt } from "../../lib/scene";
import ReflectionForm from "../replay/ReflectionForm";
import { eventsShown, moveText, valueText } from "./words";

/** 끝난 뒤 돌아보는 자리. 그날 알 수 있던 것과 나중에 안 것을 나눠 놓고, 근거는 앞의 것으로만 따지게 한다. */
export default function SceneReview({ view, onChange }: { view: SceneView; onChange: (next: SceneView) => void }) {
  const copy = SERIES_COPY.find(item => item.id === view.scene.seriesId);
  return (
    <>
      <section className="section" aria-labelledby="sc-review-title">
        <div className="section-head">
          <h2 id="sc-review-title">근거 돌아보기</h2>
          <p>나중에 안 것으로 그날의 나를 채점하지 않아요. 그날 알 수 있던 것만 놓고 근거가 어땠는지 골라 보세요.</p>
        </div>
        {view.lesson && <div className="rp-lesson"><h3>이 장면에서 볼 점</h3><p>{view.lesson}</p></div>}
        <div className="rp-reviews">
          {view.decisions.map(decision => <Item key={decision.step} view={view} decision={decision} onChange={onChange} />)}
        </div>
      </section>
      <section className="section" aria-labelledby="sc-next-title">
        <div className="section-head"><h2 id="sc-next-title">다음에 할 것</h2></div>
        <ul className="rows">
          <li><Link to="/replay"><strong>다른 장면 하기</strong><span>차트 복기 목록에서 골라요.</span></Link></li>
          <li><Link to={`/market/${view.scene.seriesId}?range=max`}><strong>{view.scene.seriesName} 전체 기록</strong><span>이 장면의 앞뒤가 어땠는지 이어서 봐요.</span></Link></li>
          {copy?.concepts.map(concept => <li key={concept.to}><Link to={concept.to}><strong>{concept.label}</strong><span>이 장면에 나온 개념이에요.</span></Link></li>)}
        </ul>
      </section>
    </>
  );
}

function Item({ view, decision, onChange }: { view: SceneView; decision: SceneDecision; onChange: (next: SceneView) => void }) {
  const { points, scene } = view;
  const { at, step } = decision;
  const last = points.length - 1;
  const now = points[at];
  const copy = SERIES_COPY.find(item => item.id === scene.seriesId);
  const known = knownAt(points, at);
  const text = (value: number) => valueText(scene.seriesId, value);
  const before = eventsShown(points, at);
  const after = eventsShown(points).slice(before.length);
  const next = view.decisions[step + 1];
  const { low, high } = extremes(points, Math.min(at + 1, last), last);
  return (
    <article className="panel rp-review" aria-labelledby={`sc-review-${step}`}>
      <div>
        <h3 id={`sc-review-${step}`}>{step + 1}번째 판단, {dayFull(decision.date)}에 {decision.positionLabel}</h3>
        <p className="rp-quote">{decision.rationale}</p>
        <p className="rp-hint">보고 정한 것 {decision.tags.map(tag => tag.label).join(", ")}. 확신 5점 중 {decision.confidence}점.</p>
        <h4>그날 알 수 있던 것</h4>
        <ul className="sc-points">
          <li>{scene.seriesName} {text(now.value)}{scene.secondId && now.second !== null && `, ${scene.secondName} ${valueText(scene.secondId, now.second)}`}</li>
          {known.yearAgo && copy && <li>{sinceText("1년 전", changeFrom(now.value, known.yearAgo.value, copy.digits), copy)}</li>}
          <li>지난 1년에는 {text(known.low)}에서 {text(known.high)} 사이였어요</li>
          {before.slice(-2).map(event => <li key={event.date}>{dayFull(event.date)}, {event.text}</li>)}
        </ul>
        <h4>나중에 안 것</h4>
        <ul className="sc-points">
          {next && <li>다음 판단을 한 {dayFull(next.date)}까지 {moveText(scene, now.value, points[next.at].value)}</li>}
          <li>끝나는 날까지 {moveText(scene, now.value, points[last].value)}</li>
          <li>그 사이 가장 낮을 때 {text(points[low].value)}, 가장 높을 때 {text(points[high].value)}</li>
          {after.slice(0, 2).map(event => <li key={event.date}>{dayFull(event.date)}, {event.text}</li>)}
        </ul>
      </div>
      <ReflectionForm
        step={step}
        question="그날 알 수 있던 것만 놓고 보면 근거는 어땠나요?"
        options={view.reflections}
        reflection={decision.reflection}
        reflectionNote={decision.reflectionNote}
        onSave={async (reflection, note) => onChange(await scenesApi.reflect(view.id, step, reflection, note))}
      />
    </article>
  );
}
