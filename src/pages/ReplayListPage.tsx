import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { scenesApi } from "../api/scenes";
import type { ReplaySessionSummary } from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import CostNote from "../components/replay/CostNote";
import { PRACTICES } from "../components/replay/words";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Tag from "../components/ui/Tag";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { dayLabel, dayOf } from "../lib/day";
import { withJosa } from "../lib/josa";
import { dayFull } from "../lib/marketSeries";
import "../styles/replay.css";

/** 차트 복기의 첫 화면: 시나리오를 고르거나 하던 것을 이어서 연다. */
export default function ReplayListPage() {
  const { user, checkingSession } = useAuth();
  const navigate = useNavigate();
  const catalog = useLoad("scenarios", () => api.getReplayScenarios());
  const real = useLoad("scenes", scenesApi.list);
  const records = useLoad(user ? user.id : null, () => api.getReplaySessions());
  const [starting, setStarting] = useState("");
  const { error, run } = useAction();

  // 기록을 읽기 전에 그리면 "시작"이 "이어서 하기"로 바뀌며 깜빡인다.
  const settled = !checkingSession && (!user || records.data !== null || records.failed);
  const sessions = records.data ?? [];
  const scenarios = catalog.data?.scenarios ?? [];
  const openIn = (id: string) => sessions.find(session => session.scenarioId === id && session.status === "IN_PROGRESS");
  const seen = (id: string) => sessions.some(session => session.scenarioId === id && session.step > 0);
  const scenes = real.data?.scenes ?? [];
  // 주 단추는 하나만 둔다. 하던 것이 있으면 그것, 없으면 아직 안 해 본 첫 장면이나 시나리오.
  const all = [...scenes, ...scenarios];
  const suggested = (all.find(item => openIn(item.id)) ?? all.find(item => !seen(item.id)))?.id;
  const guest = !checkingSession && !user;

  async function start(id: string) {
    setStarting(id);
    const open = scenes.some(scene => scene.id === id) ? scenesApi.start : api.startReplay;
    await run(async () => navigate(`/replay/${(await open(id)).id}`));
    setStarting("");
  }

  function action(scenario: { id: string; title: string }) {
    const look = `btn btn-small ${scenario.id === suggested ? "btn-primary" : "btn-secondary"}`;
    if (!user) return <Link className={look} to="/login" state={{ from: "/replay" }} aria-label={`로그인하고 시작: ${scenario.title}`}>로그인하고 시작</Link>;
    const open = openIn(scenario.id);
    if (open) return <Link className={look} to={`/replay/${open.id}`} aria-label={`${scenario.title} 이어서 하기`}>이어서 하기</Link>;
    const label = seen(scenario.id) ? "다시 연습" : "시작";
    return (
      <button type="button" className={look} disabled={starting !== ""} aria-label={`${scenario.title} ${label}`} onClick={() => void start(scenario.id)}>
        {starting === scenario.id ? "여는 중" : label}
      </button>
    );
  }

  return (
    <main className="page">
      <PageHead title="차트 복기" lead="뒤를 가린 차트를 보고 네 번쯤 판단하고, 다 끝나면 내 판단과 근거를 돌아봐요." />

      {error && <Notice tone="danger">{error}</Notice>}
      <section aria-labelledby="rp-real-title">
        <div className="section-head">
          <h2 id="rp-real-title" className="rp-tagged">실제로 있었던 장면 <Tag>실제 자료</Tag></h2>
          <p>
            돈을 바꾸거나 대출 금리를 고정할 때를 정해야 하는 사람의 자리에서, 그날까지의 환율과 금리만 보고 판단해요.
            {guest && " 판단과 회고를 내 계정에 저장하므로 로그인이 필요해요."}
          </p>
        </div>
        {real.failed && <LoadError message="실제 장면을 불러오지 못했어요." onRetry={real.reload} />}
        {!real.failed && (!real.data || !settled) && <PageSkeleton rows={4} label="실제 장면을 불러오는 중이에요" />}
        {real.data && settled && (scenes.length === 0 ? <p className="empty">실제 기록을 아직 받지 못했어요. 그동안 아래 예시 시나리오로 연습해 보세요.</p> : (
          <ul className="rows rp-list">
            {scenes.map(scene => (
              <li key={scene.id}>
                <div>
                  <h3>{scene.title}</h3>
                  <p>{scene.summary}</p>
                  <p>{scene.secondName ? `${withJosa(scene.seriesName, "과/와")} ${scene.secondName}` : scene.seriesName}. {dayFull(scene.firstDay)}부터 {dayFull(scene.end)}까지예요.</p>
                </div>
                {action(scene)}
              </li>
            ))}
          </ul>
        ))}
      </section>

      <section className="section" aria-labelledby="rp-list-title">
        <div className="section-head">
          <h2 id="rp-list-title" className="rp-tagged">주식 시나리오 <Tag>예시 자료</Tag></h2>
          <p>
            실제로는 없는 종목의 만들어 낸 시세예요.
            {guest && " 여기도 로그인이 필요해요."}
          </p>
        </div>
        {catalog.failed && <LoadError message="시나리오를 불러오지 못했어요." onRetry={catalog.reload} />}
        {!catalog.failed && (!catalog.data || !settled) && <PageSkeleton rows={5} label="시나리오를 불러오는 중이에요" />}
        {catalog.data && settled && (scenarios.length === 0 ? <p className="empty">지금 열려 있는 시나리오가 없어요. 나중에 다시 들러 주세요.</p> : (
          <ul className="rows rp-list">
            {scenarios.map(scenario => (
              <li key={scenario.id}>
                <div>
                  <h3>{scenario.title}</h3>
                  <p>{scenario.summary}</p>
                  <p>
                    {PRACTICES[scenario.id] && <><strong>배우는 점</strong> {PRACTICES[scenario.id]}. </>}
                    {scenario.totalDays}거래일 동안 {scenario.decisionCount}번 판단해요.
                  </p>
                </div>
                {action(scenario)}
              </li>
            ))}
          </ul>
        ))}
      </section>

      {user && settled && (
        <section className="section" aria-labelledby="rp-mine-title">
          <div className="section-head">
            <h2 id="rp-mine-title">내 기록</h2>
            <p className="rp-inline">처음 끝까지 마친 주식 시나리오만 <Link to="/me/bias-report">{pageLabel("/me/bias-report")}</Link>에 들어가요. 실제 장면은 주식을 사고파는 판단이 아니라서 넣지 않아요. 다시 하면 연습으로 남아요.</p>
          </div>
          {records.failed && <LoadError message="내 기록을 불러오지 못했어요." onRetry={records.reload} />}
          {records.data && (sessions.length === 0
            ? <p className="empty">아직 기록이 없어요. 하나를 시작하면 언제든 여기에서 이어서 볼 수 있어요.</p>
            : <ul className="rows rp-list">{sessions.map(session => <Record key={session.id} session={session} />)}</ul>)}
        </section>
      )}

      {catalog.data && <CostNote model={catalog.data.costModel} />}
    </main>
  );
}

function Record({ session }: { session: ReplaySessionSummary }) {
  const done = session.status === "COMPLETED";
  const label = done ? "회고 보기" : "이어서 보기";
  return (
    <li>
      <div>
        <h3 className="rp-tagged">{session.scenarioTitle} <Tag tone={done ? "good" : "warn"}>{done ? "마침" : "진행 중"}</Tag> <Tag>{session.dataKind === "REAL" ? "실제 자료" : "예시 자료"}</Tag></h3>
        <p>
          {done ? `${dayLabel(dayOf(session.completedAt ?? session.createdAt))}에 마침` : `${dayLabel(dayOf(session.createdAt))}에 시작, 판단 ${session.totalSteps}번 중 ${session.step}번 함`}
          {session.practice && ", 연습"}
        </p>
      </div>
      <Link className="btn btn-secondary btn-small" to={`/replay/${session.id}`} aria-label={`${session.scenarioTitle} ${label}`}>{label}</Link>
    </li>
  );
}
