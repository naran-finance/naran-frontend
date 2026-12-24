import { useRef, useState } from "react";
import { scenesApi, type SceneView } from "../../api/scenes";
import { pageLabel } from "../../content/nav";
import { useLoad } from "../../hooks/useLoad";
import { useOpening } from "../../hooks/useOpening";
import { useSceneTerms } from "../../hooks/useSceneTerms";
import { notifyActivity } from "../../lib/activity";
import { withJosa } from "../../lib/josa";
import { dayFull } from "../../lib/marketSeries";
import { scrollBehavior } from "../../lib/motion";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import DecisionForm from "../replay/DecisionForm";
import PageHead from "../ui/PageHead";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import SceneChart, { SceneTable } from "./SceneChart";
import { SceneEvents, SceneSources } from "./SceneEvents";
import { MoneyNow, MoneyResult, TermsForm } from "./SceneMoney";
import SceneReview from "./SceneReview";
import { eventsShown, moveText, valueText } from "./words";
import "../../styles/replay.css";

const BACK = { to: "/replay", label: pageLabel("/replay") };

/**
 * 실제 장면의 진행과 회고. 화면은 서버가 보낸, 판단하는 날까지의 값만 가진다.
 * 다음 값은 판단을 확정한 응답으로만 온다.
 */
export default function SceneSession({ id }: { id: string }) {
  const loaded = useLoad(id, () => scenesApi.get(id));
  if (loaded.data) return <Scene first={loaded.data} />;
  return (
    <main className="page">
      <PageHead title="차트 복기" back={BACK} />
      {loaded.failed
        ? <LoadError message="이 복기를 불러오지 못했어요. 다시 시도하거나 목록에서 다시 열어 주세요." onRetry={loaded.reload} />
        : <PageSkeleton rows={4} variant="article" label="복기를 불러오는 중이에요" />}
    </main>
  );
}

function Scene({ first }: { first: SceneView }) {
  const [view, setView] = useState(first);
  /** 방금 확정해서 열린 구간이 시작하는 자리. 다시 들어왔을 때는 없다. */
  const [from, setFrom] = useState<number | null>(null);
  const [opening, setOpening] = useState(false);
  const { opened, start, finish } = useOpening();
  const { terms, change, valid } = useSceneTerms(view.scene);
  const heading = useRef<HTMLHeadingElement>(null);
  const { scene, points, decisions } = view;
  const last = points.length - 1;
  const completed = view.status === "COMPLETED";
  const upto = opening && from !== null ? Math.min(from + opened, last) : last;
  const events = eventsShown(points, Math.floor(upto));

  function decided(next: SceneView) {
    const end = next.points.length - points.length;
    setFrom(last);
    setOpening(true);
    setView(next);
    if (next.status === "COMPLETED") notifyActivity("replay");
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    start(end, end, () => setOpening(false));
  }

  return (
    <main className="page rp-page">
      <PageHead title={scene.title} lead={scene.summary} back={BACK} actions={<><Tag>실제 자료</Tag>{view.practice && <Tag>연습</Tag>}</>} />
      <section className="rp-now" aria-labelledby="rp-now-title">
        <h2 id="rp-now-title" ref={heading} tabIndex={-1}>
          {opening ? "그 뒤를 여는 중이에요" : completed ? `${dayFull(scene.end)}까지 모두 열렸어요` : `${scene.decisionCount}번 중 ${view.step + 1}번째 판단, ${dayFull(points[last].date)}`}
        </h2>
        {!opening && !completed && (
          <p>
            오늘까지의 값만 보여요. 기한은 {dayFull(scene.end)}이에요.
            {view.step === 0 && " 이미 아는 때라도 그날 알 수 있던 것만으로 정해 보세요. 결말을 아는 채로 하는 연습이라, 잘된 결과가 실력이라는 뜻은 아니에요."}
            {view.step === 0 && view.practice && " 전에 해 본 장면이라 연습으로 남아요."}
          </p>
        )}
        {opening && <button type="button" className="btn btn-secondary btn-small sc-skip" onClick={finish}>바로 다 보기</button>}
        <div role="status">
          {!opening && from !== null && (
            <p className="rp-told">
              {decisions.length}번째 판단 뒤 {dayFull(points[last].date)}까지 {withJosa(scene.seriesName, "이/가")} {moveText(scene, points[from].value, points[last].value)}. 지금은 {valueText(scene.seriesId, points[last].value)}예요.
            </p>
          )}
        </div>
      </section>

      {completed && !opening && <div className="sc-result"><MoneyResult view={view} terms={terms} valid={valid} /></div>}
      <div className="split">
        <div>
          <Market view={view} upto={upto} opening={opening} />
          {!opening && !completed && <MoneyNow view={view} terms={terms} valid={valid} />}
          {!completed && <SceneEvents events={events} finished={false} />}
        </div>
        {completed || opening
          ? <aside className="rp-side">{completed && <SceneEvents events={events} finished={!opening} />}</aside>
          : (
            <DecisionForm
              key={view.step}
              title={`${dayFull(points[last].date)}까지 보고 판단하기`}
              question={scene.kind === "FIX_LOAN" ? "얼마나 고정할까요?" : "얼마나 바꿀까요?"}
              choice={scene.kind === "FIX_LOAN" ? "고정할 몫" : "바꿀 몫"}
              hint="지금 보이는 값 가운데 무엇을 믿는지, 틀렸을 때 얼마나 감당할 수 있는지 적어 보세요."
              step={view.step}
              last={view.step + 1 === scene.decisionCount}
              positions={view.positions}
              tags={view.tags}
              onSend={async payload => decided(await scenesApi.decide(view.id, payload))}
              onStale={() => scenesApi.get(view.id).then(next => { setFrom(null); setView(next); })}
            />
          )}
      </div>
      {!opening && (
        <>
          <TermsForm scene={scene} terms={terms} onChange={change} />
          {completed ? <SceneReview view={view} onChange={setView} /> : decisions.length > 0 && <Past view={view} />}
        </>
      )}
      <SceneSources scene={scene} />
    </main>
  );
}

function Market({ view, upto, opening }: { view: SceneView; upto: number; opening: boolean }) {
  const [mode, setMode] = useState<"chart" | "table">("chart");
  return (
    <section className="rp-market" aria-labelledby="sc-market-title">
      <div className="rp-market-head">
        <h2 id="sc-market-title">{view.scene.seriesName}</h2>
        <Segmented label="값 보기 방식" options={[{ value: "chart", label: "차트" }, { value: "table", label: "표" }]} value={mode} onChange={setMode} disabled={opening} />
      </div>
      {mode === "chart" || opening ? <div className="panel"><SceneChart view={view} upto={upto} /></div> : <SceneTable view={view} />}
    </section>
  );
}

/** 지금까지 내린 판단 */
function Past({ view }: { view: SceneView }) {
  return (
    <section className="section" aria-labelledby="sc-past-title">
      <div className="section-head"><h2 id="sc-past-title">지난 판단</h2></div>
      <ol className="rows rp-history">
        {view.decisions.map(decision => (
          <li key={decision.step}>
            <div>
              <h3>{decision.step + 1}번째 판단, {dayFull(decision.date)}에 {decision.positionLabel}</h3>
              <p className="rp-quote">{decision.rationale}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
