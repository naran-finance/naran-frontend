import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";
import { biasApi, type BiasReport, type BiasSnapshot } from "../api/bias";
import BiasIndicatorList from "../components/bias/BiasIndicatorList";
import BiasTrend from "../components/bias/BiasTrend";
import WeakUnitList from "../components/bias/WeakUnitList";
import EducationNotice from "../components/EducationNotice";
import Header from "../components/Header";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import Mascot from "../components/platform/Mascot";
import { PageSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { toIndicatorViews, toTrendSeries } from "../lib/biasReport";
import "../styles/bias-report.css";

function message(reason: unknown, fallback: string) {
  return reason instanceof ApiError ? reason.message : fallback;
}

function formatGeneratedAt(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 내 투자 편향 리포트. 비회원에게는 리다이렉트 대신 로그인 안내를 보여 준다. */
export default function BiasReportPage() {
  const { user, isAuthenticated, checkingSession } = useAuth();
  return (
    <div className="app-page bias-page">
      <Header />
      <main className="bias-main">
        <nav className="bias-breadcrumb" aria-label="현재 위치">
          <ol>
            <li><Link to="/">홈</Link></li>
            <li><Link to="/me">내 학습</Link></li>
            <li aria-current="page">내 투자 편향 리포트</li>
          </ol>
        </nav>
        <div className="bias-head">
          <div className="bias-head-copy">
            <span className="eyebrow">MY BIAS REPORT</span>
            <h1>내 투자 편향 리포트</h1>
            <p className="intro-copy">차트 복기와 저장한 전략, 문제 풀이 기록을 나란히 놓고 내 판단 습관을 스스로 점검합니다.</p>
          </div>
          <div className="bias-head-actions">
            <Link className="btn btn-secondary btn-small" to="/me">내 학습으로 돌아가기</Link>
          </div>
        </div>
        {checkingSession ? (
          <PageSkeleton rows={5} variant="cards" label="로그인 상태를 확인하는 중" />
        ) : isAuthenticated ? (
          // 계정이 바뀌면 이전 사용자의 리포트가 남지 않게 새로 만든다.
          <MemberReport key={user?.id ?? "member"} />
        ) : (
          <section className="bias-guest-card" aria-labelledby="bias-guest-title">
            <div className="bias-guest-art">
              <Mascot pose="hello" width={116} />
            </div>
            <div className="bias-guest-copy">
              <div className="bias-guest-badges">
                <span className="bias-badge is-market">회원 전용 자기 점검</span>
                <span className="bias-badge is-synthetic">합성 데이터 기반 포함</span>
              </div>
              <h2 id="bias-guest-title">로그인하면 내 기록으로 만든 리포트를 볼 수 있습니다</h2>
              <p>
                차트 복기 첫 시도와 저장한 전략, 확인 문제 풀이 기록을 바탕으로 5가지 판단 습관 지표와 날짜별 변화를 정리합니다.
                심리나 성격을 진단하지 않으며 교육용 자기 점검 화면입니다.
              </p>
              <div className="bias-guest-actions">
                <Link className="btn btn-primary" to="/login" state={{ from: "/me/bias-report" }}>
                  로그인하고 리포트 보기
                </Link>
                <Link className="btn btn-secondary" to="/replay">
                  차트 복기 둘러보기
                </Link>
              </div>
            </div>
          </section>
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

  if (reportError) {
    return (
      <div className="bias-state-box">
        <LoadError message={reportError} onRetry={reload} />
      </div>
    );
  }
  if (!report) return <PageSkeleton rows={5} variant="cards" label="편향 리포트를 계산하는 중" />;

  const syntheticCount = report.indicators.filter(item => item.dataKind === "SYNTHETIC").length;

  return (
    <>
      <div className="bias-disclosure-stack">
        <EducationNotice>{report.notice}</EducationNotice>
        <aside className="bias-provenance-bar" aria-label="합성 데이터 및 산출 기준 안내">
          <div className="bias-provenance-main">
            <div className="bias-provenance-tags">
              <span className="bias-badge is-synthetic">
                <Icon name="alert" size={14} />
                합성 데이터 기반 표기
              </span>
              {syntheticCount > 0 && (
                <span className="bias-badge">차트 복기 지표 {syntheticCount}개 합성 시장 기준</span>
              )}
            </div>
            <p>
              차트 복기 기반 지표는 합성 시장 시나리오의 첫 복기 기록으로 계산합니다. 실제 시장 투자 행동과 다를 수 있으며,
              표본이 부족한 지표는 0점이 아니라 미산출 상태로 구분해 표시합니다.
            </p>
          </div>
          <div className="bias-provenance-meta">
            <span className="bias-meta-chip">
              산출 지표 <strong>{report.readyCount} / {report.indicators.length}</strong>
            </span>
            <span className="bias-meta-chip">
              기준 버전 <strong>{report.definitionVersion}</strong>
            </span>
            <span className="bias-meta-chip">
              계산 시각 <strong>{formatGeneratedAt(report.generatedAt)}</strong>
            </span>
          </div>
        </aside>
      </div>

      <section className="bias-section" aria-labelledby="bias-indicators-title">
        <div className="bias-section-head">
          <div className="bias-section-title-group">
            <h2 id="bias-indicators-title">5지표 점검</h2>
            <p className="bias-section-desc">
              {report.readyCount === 0
                ? "아직 모든 지표의 표본이 부족합니다. 차트 복기를 끝까지 마치거나 전략을 저장하면 점수가 나옵니다."
                : `5개 중 ${report.readyCount}개 지표의 점수를 냈습니다. 점수가 높을수록 그 경향이 기록에 뚜렷하게 나타났음을 뜻합니다.`}
            </p>
          </div>
          {report.readyCount < report.indicators.length && (
            <div className="bias-section-actions">
              <Link className="btn btn-secondary btn-small" to="/replay">차트 복기 하러 가기</Link>
              <Link className="btn btn-secondary btn-small" to="/studio">전략 저장하러 가기</Link>
            </div>
          )}
        </div>

        {report.readyCount === 0 && (
          <div className="bias-empty-banner" role="status">
            <div className="bias-empty-art">
              <Mascot pose="empty" width={92} />
            </div>
            <div className="bias-empty-copy">
              <strong>아직 계산할 기록이 충분하지 않습니다</strong>
              <p>
                표본 부족 상태는 0점이 아니라 최소 판단 횟수나 전략 수가 채워지지 않았다는 뜻입니다.
                아래 지표별 최소 표본 기준을 확인하고 차트 복기나 전략 스튜디오에서 기록을 쌓아 보세요.
              </p>
            </div>
          </div>
        )}

        <BiasIndicatorList items={indicators} />
      </section>

      <section className="bias-section" aria-labelledby="bias-trend-title">
        <div className="bias-section-head">
          <div className="bias-section-title-group">
            <h2 id="bias-trend-title">날짜별 변화</h2>
            <p role="status" className="bias-trend-status">
              {saveMessage ?? "하루에 한 건만 남고, 같은 날 다시 저장하면 최신 값으로 바뀝니다."}
            </p>
          </div>
          <div className="bias-section-actions">
            <button type="button" className="btn btn-secondary btn-small" disabled={saving} onClick={saveToday}>
              {saving ? "저장하는 중" : "오늘 기록 저장"}
            </button>
          </div>
        </div>
        {trendError
          ? <LoadError message={trendError} onRetry={reload} />
          : snapshots === null
            ? <PageSkeleton rows={2} label="날짜별 기록을 불러오는 중" />
            : <BiasTrend series={trend} />}
      </section>

      <section className="bias-section" aria-labelledby="bias-weak-title">
        <div className="bias-section-head">
          <div className="bias-section-title-group">
            <h2 id="bias-weak-title">다시 볼 단원</h2>
            <p className="bias-section-desc">{report.weakUnits.criteria}</p>
          </div>
        </div>
        <WeakUnitList units={report.weakUnits} />
      </section>
    </>
  );
}
