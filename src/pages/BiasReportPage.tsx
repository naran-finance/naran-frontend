import { Link } from "react-router-dom";
import { biasApi } from "../api/bias";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import BiasIndicatorList from "../components/bias/BiasIndicatorList";
import BiasTrend from "../components/bias/BiasTrend";
import WeakUnitList from "../components/bias/WeakUnitList";
import { missing, replaysLeft, TENDENCIES } from "../components/bias/words";
import PageHead from "../components/ui/PageHead";
import Tag from "../components/ui/Tag";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { useToast } from "../hooks/useToast";
import { toIndicatorViews, toTrendSeries, type IndicatorView } from "../lib/biasReport";
import "../styles/bias-report.css";

/** 편향 리포트. 로그인하지 않아도 무엇을 살펴보는지 볼 수 있다. */
export default function BiasReportPage() {
  const { user, checkingSession } = useAuth();
  return (
    <main className="page">
      <PageHead title="편향 리포트" lead="진단이 아니라, 지금까지의 내 기록에서 판단이 어느 쪽으로 쏠렸는지 보여 드려요." />
      {checkingSession
        ? <PageSkeleton rows={4} label="로그인 상태를 확인하는 중이에요" />
        // 계정이 바뀌면 앞사람의 리포트가 남지 않게 새로 만든다.
        : user ? <MemberReport key={user.id} /> : <GuestReport />}
    </main>
  );
}

function GuestReport() {
  return (
    <>
      <section className="panel br-start" aria-labelledby="br-start-title">
        <div>
          <h2 id="br-start-title">로그인하면 내 기록으로 만들어 드려요</h2>
          <p>차트 복기를 두 번 끝내면 첫 점수가 나와요. 저장한 전략과 문제 풀이 기록도 함께 살펴봐요.</p>
        </div>
        <div className="br-actions">
          <Link className="btn btn-primary" to="/login" state={{ from: "/me/bias-report" }}>로그인</Link>
          <Link className="btn btn-secondary" to="/replay">{pageLabel("/replay")}</Link>
        </div>
      </section>
      <section className="section" aria-labelledby="br-five-title">
        <div className="section-head"><h2 id="br-five-title">살펴보는 다섯 가지</h2></div>
        <ul className="rows">
          {Object.entries(TENDENCIES).map(([key, item]) => <li key={key}><div><h3>{item.title}</h3><p>{item.question}</p></div></li>)}
        </ul>
      </section>
    </>
  );
}

function MemberReport() {
  const report = useLoad("report", () => biasApi.getReport());
  // 날짜별 기록은 곁들이는 정보라 못 읽어도 나머지는 그대로 보여 준다.
  const history = useLoad("history", async () => (await biasApi.getSnapshots(30)).items);
  const toast = useToast();
  const { busy, error, run } = useAction();

  if (!report.data) {
    return report.failed
      ? <LoadError message="편향 리포트를 불러오지 못했어요." onRetry={report.reload} />
      : <PageSkeleton rows={5} label="편향 리포트를 계산하는 중이에요" />;
  }

  const views = toIndicatorViews(report.data);
  const ready = views.filter(item => item.score !== null);
  const waiting = views.filter(item => item.score === null);
  const madeUp = ready.some(item => item.source.dataKind !== "MARKET");

  const saveToday = () => run(async () => {
    const { created } = await biasApi.saveToday();
    history.reload();
    toast.show(created ? "오늘 기록을 저장했어요." : "오늘 기록을 새 값으로 바꿨어요.");
  });

  return (
    <>
      {ready.length === 0 && <NotYet items={waiting} />}
      {ready.length > 0 && (
        <section aria-labelledby="br-ready-title">
          <div className="section-head">
            <h2 id="br-ready-title" className="br-tagged">지금까지 보이는 경향 {madeUp && <Tag>예시 데이터</Tag>}</h2>
            <p>
              점수가 높을수록 그 경향이 기록에 뚜렷해요. 막대의 금은 20점과 40점 자리이고, 40점부터 뚜렷한 편으로 봐요.
              {madeUp && " 만들어 낸 시세에서 한 판단은 실제 투자와 다를 수 있어요."}
            </p>
          </div>
          <BiasIndicatorList items={ready} />
        </section>
      )}
      {waiting.length > 0 && (
        <section className="section" aria-labelledby="br-wait-title">
          <div className="section-head">
            <h2 id="br-wait-title">기록이 더 필요한 경향</h2>
            {ready.length > 0 && (
              <span className="br-where">
                {waiting.some(item => item.key !== "OVERFITTING") && <Link to="/replay">{pageLabel("/replay")}</Link>}
                {waiting.some(item => item.key === "OVERFITTING") && <Link to="/studio">{pageLabel("/studio")}</Link>}
              </span>
            )}
            <p>차트 복기는 시나리오마다 처음 끝까지 마친 것만 세요.</p>
          </div>
          <ul className="rows br-waiting">
            {waiting.map(item => (
              <li key={item.key}>
                <div>
                  <h3>{TENDENCIES[item.key].title}</h3>
                  <p>{TENDENCIES[item.key].question}</p>
                  <p>{missing(item.source)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(ready.length > 0 || (history.data?.length ?? 0) > 0) && (
        <section className="section" aria-labelledby="br-trend-title">
          <div className="section-head">
            <h2 id="br-trend-title">날짜별 변화</h2>
            <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void saveToday()}>{busy ? "저장하는 중" : "오늘 기록 저장"}</button>
            <p>저장한 날의 점수를 이어서 보여 드려요. 하루에 하나만 남고, 같은 날 다시 저장하면 새 값으로 바뀌어요.</p>
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
          {history.data
            ? <BiasTrend series={toTrendSeries(report.data, history.data)} />
            : history.failed
              ? <LoadError message="날짜별 기록을 불러오지 못했어요." onRetry={history.reload} />
              : <PageSkeleton rows={2} label="날짜별 기록을 불러오는 중이에요" />}
        </section>
      )}
      <section className="section" aria-labelledby="br-weak-title">
        <div className="section-head">
          <h2 id="br-weak-title">다시 볼 단원</h2>
          <p>문제 풀이에서 자주 틀린 단원이에요.</p>
        </div>
        <WeakUnitList units={report.data.weakUnits} />
      </section>
      {toast.node}
    </>
  );
}

function NotYet({ items }: { items: IndicatorView[] }) {
  const left = Math.max(1, ...items.map(item => replaysLeft(item.source) ?? 0));
  return (
    <section className="panel br-start" aria-labelledby="br-start-title">
      <div>
        <h2 id="br-start-title">아직 점수를 낼 만큼 기록이 없어요</h2>
        <p>차트 복기를 {left}번 {left < 2 && "더 "}끝내면 첫 점수가 나와요. 전략 백테스트에 저장한 전략도 함께 살펴봐요.</p>
      </div>
      <div className="br-actions">
        <Link className="btn btn-primary" to="/replay">{pageLabel("/replay")}</Link>
        <Link className="btn btn-secondary" to="/studio">{pageLabel("/studio")}</Link>
      </div>
    </section>
  );
}
