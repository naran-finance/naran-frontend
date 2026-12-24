import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import { isSceneSession } from "../api/scenes";
import type { ReplayDecisionResult, ReplayReview, ReplaySessionView } from "../api/types";
import LoadError from "../components/LoadError";
import ReplayChart, { ReplayTable } from "../components/ReplayChart";
import { PageSkeleton } from "../components/Skeleton";
import Change from "../components/replay/Change";
import CostNote from "../components/replay/CostNote";
import DecisionForm from "../components/replay/DecisionForm";
import DecisionHistory from "../components/replay/DecisionHistory";
import Disclosures from "../components/replay/Disclosures";
import Review from "../components/replay/Review";
import { stockName } from "../components/replay/words";
import SceneSession from "../components/scene/SceneSession";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import { notifyActivity } from "../lib/activity";
import { won } from "../lib/format";
import { scrollBehavior } from "../lib/motion";
import "../styles/replay.css";

const BACK = { to: "/replay", label: pageLabel("/replay") };

/**
 * 차트 복기 진행과 회고.
 * 화면은 서버가 보낸 공개 구간만 가진다. 다음 구간은 판단을 확정한 응답으로만 받으므로 미리 볼 방법이 없다.
 */
export default function ReplaySessionPage() {
  const { sessionId = "" } = useParams();
  return isSceneSession(sessionId) ? <SceneSession key={sessionId} id={sessionId} /> : <Session key={sessionId} id={sessionId} />;
}

function Session({ id }: { id: string }) {
  const loaded = useLoad(id, () => api.getReplaySession(id));
  // 판단을 확정하면 다음 구간까지 담긴 응답이 온다. 처음 읽은 것보다 늘 새것이다.
  const [newer, setNewer] = useState<ReplaySessionView | null>(null);
  const [told, setTold] = useState<ReplayDecisionResult | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const view = newer ?? loaded.data;

  // 확정 단추는 화면 아래에 있다. 새로 열린 구간부터 보이게 올린다.
  useEffect(() => {
    if (!told) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }, [told]);

  if (!view) {
    return (
      <main className="page">
        <PageHead title="차트 복기" back={BACK} />
        {loaded.failed
          ? <LoadError message="이 복기를 불러오지 못했어요. 다시 시도하거나 목록에서 다시 열어 주세요." onRetry={loaded.reload} />
          : <PageSkeleton rows={4} variant="article" label="복기를 불러오는 중이에요" />}
      </main>
    );
  }

  const { scenario } = view;
  const completed = view.status === "COMPLETED";
  return (
    <main className="page rp-page">
      <PageHead
        title={scenario.title}
        lead={scenario.summary}
        back={BACK}
        actions={<><Tag>예시 자료</Tag>{view.practice && <Tag>연습</Tag>}</>}
      />
      <section className="rp-now" aria-labelledby="rp-now-title">
        <h2 id="rp-now-title" ref={heading} tabIndex={-1}>
          {completed ? "판단을 모두 마쳤어요" : `${view.totalSteps}번 중 ${view.step + 1}번째 판단`}
        </h2>
        <p>
          {completed
            ? `${scenario.totalDays}일째까지 모두 열렸어요.`
            : `지금은 ${view.visibleUntilDay}일째 장이 끝난 뒤이고, 남은 ${scenario.totalDays - view.visibleUntilDay}일은 가려져 있어요.`}
          {view.step === 0 && ` ${stockName(scenario.instrument)}의 시세는 만들어 낸 예시예요. ${won(view.costModel.initialCapital)}으로 시작해요.`}
          {view.step === 0 && view.practice && " 전에 본 시나리오라 연습으로 남아요."}
        </p>
        <div role="status">
          {told && (
            <p className="rp-told">
              {told.step + 1}번째 판단의 결과예요. {told.revealedUntilDay}일째까지 주가는 <Change value={told.stockReturnPct} />, 내 평가액은 <Change value={told.portfolioReturnPct} /> 움직였어요.
            </p>
          )}
        </div>
      </section>

      {completed ? <Finished id={id} view={view} /> : (
        <>
          <div className="split">
            <div>
              <Market view={view} />
              <Disclosures events={view.events} />
            </div>
            <DecisionForm
              title={`${view.visibleUntilDay}일째 종가로 판단하기`}
              question="얼마나 보유할까요?"
              choice="보유 비중"
              hint="지금 보이는 가격과 공시 가운데 무엇을 믿고, 어떤 위험을 받아들이는지 적어 보세요."
              step={view.step}
              last={view.step + 1 === view.totalSteps}
              positions={view.positions}
              tags={view.tags}
              onSend={async payload => {
                const next = await api.decideReplay(view.id, payload);
                setNewer(next);
                setTold(next.decisions[next.decisions.length - 1]);
                if (next.status === "COMPLETED") notifyActivity("replay");
              }}
              onStale={() => api.getReplaySession(id).then(setNewer)}
            />
          </div>
          {view.decisions.length > 0 && <DecisionHistory view={view} />}
          <CostNote model={view.costModel} />
        </>
      )}
    </main>
  );
}

function Market({ view }: { view: ReplaySessionView }) {
  const [mode, setMode] = useState<"chart" | "table">("chart");
  return (
    <section className="rp-market" aria-labelledby="rp-market-title">
      <div className="rp-market-head">
        <h2 id="rp-market-title">{view.visibleUntilDay}일째까지의 가격</h2>
        <Segmented label="가격 보기 방식" options={[{ value: "chart", label: "차트" }, { value: "table", label: "표" }]} value={mode} onChange={setMode} />
      </div>
      {mode === "chart"
        ? <div className="panel"><ReplayChart bars={view.bars} events={view.events} decisions={view.decisions} totalDays={view.scenario.totalDays} /></div>
        : <ReplayTable bars={view.bars} events={view.events} decisions={view.decisions} />}
    </section>
  );
}

/** 끝난 뒤: 수익, 모두 열린 차트, 근거 돌아보기 순서로 나눠 본다. */
function Finished({ id, view }: { id: string; view: ReplaySessionView }) {
  const loaded = useLoad(id, () => api.getReplayReview(id));
  const [saved, setSaved] = useState<ReplayReview | null>(null);
  const review = saved ?? loaded.data;
  const { portfolio } = view;
  return (
    <>
      <section aria-labelledby="rp-money-title">
        <div className="section-head"><h2 id="rp-money-title">수익</h2></div>
        <dl className="stats">
          <div><dt>내 판단</dt><dd><Change value={portfolio.totalReturnPct} /></dd><dd>비용을 빼고 {won(portfolio.value)}</dd></div>
          <div><dt>첫 판단 때 전부 샀다면</dt><dd><Change value={portfolio.buyAndHoldReturnPct} /></dd></div>
          {review && <div><dt>계속 현금으로 두었다면</dt><dd><Change value={review.cashReturnPct} /></dd></div>}
          <div><dt>낸 비용</dt><dd>{won(portfolio.totalCost)}</dd></div>
        </dl>
      </section>
      <div className="split section">
        <Market view={view} />
        <aside className="rp-side"><Disclosures events={view.events} finished /></aside>
      </div>
      {review
        ? <Review review={review} onChange={setSaved} />
        : loaded.failed
          ? <div className="section"><LoadError message="회고를 불러오지 못했어요. 판단 기록은 저장되어 있어요." onRetry={loaded.reload} /></div>
          : <div className="section"><PageSkeleton rows={4} label="회고를 불러오는 중이에요" /></div>}
      <CostNote model={view.costModel} />
    </>
  );
}
