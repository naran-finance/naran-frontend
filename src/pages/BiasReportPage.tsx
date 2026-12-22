import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";
import { biasApi, type BiasReport, type BiasSnapshot } from "../api/bias";
import BiasIndicatorList from "../components/bias/BiasIndicatorList";
import BiasTrend from "../components/bias/BiasTrend";
import WeakUnitList from "../components/bias/WeakUnitList";
import EducationNotice from "../components/EducationNotice";
import Header from "../components/Header";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { toIndicatorViews, toTrendSeries } from "../lib/biasReport";

function message(reason: unknown, fallback: string) {
  return reason instanceof ApiError ? reason.message : fallback;
}

/** 내 투자 편향 리포트. 비회원에게는 리다이렉트 대신 로그인 안내를 보여 준다. */
export default function BiasReportPage() {
  const { user, isAuthenticated, checkingSession } = useAuth();
  return (
    <div className="app-page">
      <Header />
      <main className="my-main">
        <div className="my-hub-head">
          <div>
            <span className="eyebrow">MY BIAS REPORT</span>
            <h1>내 투자 편향 리포트</h1>
            <p className="intro-copy">차트 복기와 저장한 전략, 문제 풀이 기록으로 내 판단 습관을 스스로 점검합니다.</p>
          </div>
        </div>
        {checkingSession ? (
          <PageSkeleton rows={5} variant="cards" label="로그인 상태를 확인하는 중" />
        ) : isAuthenticated ? (
          // 계정이 바뀌면 이전 사용자의 리포트가 남지 않게 새로 만든다.
          <MemberReport key={user?.id ?? "member"} />
        ) : (
          <div className="card glossary-message">
            로그인하면 내 기록으로 만든 리포트를 볼 수 있습니다.{" "}
            <Link to="/login" state={{ from: "/me/bias-report" }}>로그인하기</Link>
          </div>
        )}
      </main>
    </div>
  );
}

function MemberReport() {
  const [report, setReport] = useState<BiasReport | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<BiasSnapshot[] | null>(null);
  const [trendError, setTrendError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // 추이는 보조 정보라 실패해도 리포트는 그대로 보여 준다.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    biasApi.getReport({ signal })
      .then(data => { if (!signal.aborted) setReport(data); })
      .catch(reason => { if (!signal.aborted) setReportError(message(reason, "편향 리포트를 불러오지 못했습니다.")); });
    biasApi.getSnapshots(30, { signal })
      .then(data => { if (!signal.aborted) setSnapshots(data.items); })
      .catch(reason => { if (!signal.aborted) setTrendError(message(reason, "날짜별 기록을 불러오지 못했습니다.")); });
    return () => controller.abort();
  }, [retry]);

  const indicators = useMemo(() => (report ? toIndicatorViews(report) : []), [report]);
  const trend = useMemo(() => (report && snapshots ? toTrendSeries(report, snapshots) : []), [report, snapshots]);

  function reload() {
    setReportError(null);
    setTrendError(null);
    setRetry(value => value + 1);
  }

  async function saveToday() {
    setSaving(true);
    setSaveMessage(null);
    try {
      const { created, snapshot } = await biasApi.saveToday();
      setSnapshots(current => [...(current ?? []).filter(item => item.date !== snapshot.date), snapshot]);
      setSaveMessage(created ? "오늘 기록을 저장했습니다." : "오늘 기록을 최신 값으로 바꿨습니다.");
      if (trendError) reload();
    } catch (reason) {
      setSaveMessage(message(reason, "오늘 기록을 저장하지 못했습니다."));
    } finally {
      setSaving(false);
    }
  }

  if (reportError) return <LoadError message={reportError} onRetry={reload} />;
  if (!report) return <PageSkeleton rows={5} variant="cards" label="편향 리포트를 계산하는 중" />;

  return (
    <>
      <EducationNotice>{report.notice}</EducationNotice>
      <section aria-labelledby="bias-indicators-title">
        <h2 id="bias-indicators-title">5지표</h2>
        <p>
          {report.readyCount === 0
            ? "아직 모든 지표의 표본이 부족합니다. 차트 복기를 끝까지 마치거나 전략을 저장하면 점수가 나옵니다."
            : `5개 중 ${report.readyCount}개 지표의 점수를 냈습니다. 점수가 높을수록 그 경향이 기록에 뚜렷합니다.`}
        </p>
        {report.readyCount < report.indicators.length && (
          <p><Link to="/replay">차트 복기 하러 가기</Link> <Link to="/studio">전략 저장하러 가기</Link></p>
        )}
        <BiasIndicatorList items={indicators} />
      </section>
      <section aria-labelledby="bias-trend-title">
        <h2 id="bias-trend-title">날짜별 변화</h2>
        <button type="button" className="btn btn-secondary btn-small" disabled={saving} onClick={saveToday}>
          {saving ? "저장하는 중" : "오늘 기록 저장"}
        </button>
        <p role="status" className="subtle">{saveMessage ?? "하루에 한 건만 남고, 같은 날 다시 저장하면 최신 값으로 바뀝니다."}</p>
        {trendError
          ? <LoadError message={trendError} onRetry={reload} />
          : snapshots === null
            ? <PageSkeleton rows={2} label="날짜별 기록을 불러오는 중" />
            : <BiasTrend series={trend} />}
      </section>
      <section aria-labelledby="bias-weak-title">
        <h2 id="bias-weak-title">다시 볼 단원</h2>
        <p className="subtle">{report.weakUnits.criteria}</p>
        <WeakUnitList units={report.weakUnits} />
      </section>
    </>
  );
}
