import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import { PageSkeleton } from "../components/Skeleton";
import {
  api,
  ApiError,
  type ChartLabQuotaDto,
  type ChartLabSavedDto,
  type StudioSavedRunDto,
  type WealthHoldingDto,
} from "../api/client";
import type {
  CourseView,
  LearningPathResponse,
  LearningPathStep,
  QuizAttemptSummary,
  ReplaySessionSummary,
  ReviewScheduleSummary,
  WrongAnswerSummary,
} from "../api/types";
import { useAuth } from "../context/AuthContext";
import { useMembership } from "../context/MembershipContext";
import { dailyApi, type DailySummary } from "../api/daily";
import StreakCalendar from "../components/daily/StreakCalendar";
import "../styles/daily.css";

type Tab = "review" | "wrong" | "history";

interface PredictStats {
  played: number;
  wins: number;
  streak: number;
}

const PREDICT_SCORE_KEY = "naran.predict.stats.v1";
const WEALTH_LOCAL_KEY = "naran.wealth.localHoldings.v1";

const REASON_LABEL: Record<string, string> = {
  DUE_REVIEW: "복습",
  NARRATIVE_MISMATCH: "서술, 설문 차이",
  PROFILE: "현재 성향",
  STARTER: "처음 시작",
  SHORT_HORIZON: "짧은 투자 기간",
  HIGH_CONCENTRATION: "높은 투자 비중",
  CONFLICTING_PREFERENCES: "서로 다른 답변",
  PRINCIPAL_FOCUS: "원금 보전 중시",
  SHORT_TERM_NEED: "단기 자금",
  LONG_TERM: "장기 투자",
  HIGH_RETURN: "고수익 추구",
  LOSS_EXPERIENCE: "손실 경험",
  BEGINNER: "경험 부족",
  LEVERAGE_INTEREST: "레버리지 관심",
  INCOME_FOCUS: "현금흐름 선호",
  FOMO_HERDING: "쏠림 신호",
};

function date(value: string) {
  return new Date(value).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
}

type Target = ReviewScheduleSummary["target"];

const TARGET_LABEL: Record<Target, string> = { CONCEPT: "개념", TERM: "용어", CERT: "투운사" };

/** 개념, 용어, 투운사 과목 가운데 맞는 화면으로 보낸다. 같은 slug가 둘 다 있을 수 있어 target을 따른다. */
function linkFor(target: Target, slug: string) {
  if (target === "CERT") return `/academy/cert-lab?subject=${encodeURIComponent(slug.replace(/^cert:am-/, "").toUpperCase())}`;
  return target === "TERM" ? `/glossary/${encodeURIComponent(slug)}` : `/learn?concept=${encodeURIComponent(slug)}`;
}

function readPredictStats(): PredictStats {
  try {
    const raw = localStorage.getItem(PREDICT_SCORE_KEY);
    if (!raw) return { played: 0, wins: 0, streak: 0 };
    const parsed = JSON.parse(raw) as { played?: unknown; wins?: unknown; streak?: unknown };
    const played = typeof parsed.played === "number" && Number.isFinite(parsed.played) && parsed.played >= 0 ? Math.floor(parsed.played) : 0;
    const rawWins = typeof parsed.wins === "number" && Number.isFinite(parsed.wins) && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0;
    const wins = Math.min(rawWins, played);
    const rawStreak = typeof parsed.streak === "number" && Number.isFinite(parsed.streak) && parsed.streak >= 0 ? Math.floor(parsed.streak) : 0;
    return { played, wins, streak: Math.min(rawStreak, wins) };
  } catch {
    return { played: 0, wins: 0, streak: 0 };
  }
}

function readLocalWealthCount(): number {
  try {
    const raw = localStorage.getItem(WEALTH_LOCAL_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export default function MyPage() {
  const { user } = useAuth();
  const { xp, level, hasProAccess } = useMembership();
  const [tab, setTab] = useState<Tab>("review");
  const [path, setPath] = useState<LearningPathResponse | null>(null);
  const [attempts, setAttempts] = useState<QuizAttemptSummary[]>([]);
  const [wrong, setWrong] = useState<WrongAnswerSummary[]>([]);
  const [schedule, setSchedule] = useState<ReviewScheduleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  // 입문 과정, 차트 복기, 실험실 요약은 보조 정보라 실패해도 나머지 화면은 그대로 보여 준다.
  const [course, setCourse] = useState<CourseView | null>(null);
  const [daily, setDaily] = useState<DailySummary | null>(null);
  const [replays, setReplays] = useState<ReplaySessionSummary[] | null>(null);
  const [studioRuns, setStudioRuns] = useState<StudioSavedRunDto[] | null>(null);
  const [chartQuota, setChartQuota] = useState<ChartLabQuotaDto | null>(null);
  const [chartSaved, setChartSaved] = useState<ChartLabSavedDto[] | null>(null);
  const [wealthHoldings, setWealthHoldings] = useState<WealthHoldingDto[] | null>(null);
  const [predictStats] = useState<PredictStats>(readPredictStats);
  const [localWealthCount] = useState<number>(readLocalWealthCount);

  useEffect(() => {
    let current = true;
    api.getCourseProgress("securities-intro").then(d => { if (current) setCourse(d); }).catch(() => { if (current) setCourse(null); });
    dailyApi.summary().then(d => { if (current) setDaily(d); }).catch(() => { if (current) setDaily(null); });
    api.getReplaySessions().then(d => { if (current) setReplays(d); }).catch(() => { if (current) setReplays(null); });
    api.getStudioRuns().then(d => { if (current) setStudioRuns(d.items); }).catch(() => { if (current) setStudioRuns(null); });
    api.getChartLabStatus().then(d => { if (current) setChartQuota(d); }).catch(() => { if (current) setChartQuota(null); });
    api.getChartLabSaved().then(d => { if (current) setChartSaved(d.items); }).catch(() => { if (current) setChartSaved(null); });
    api.getWealthHoldings().then(d => { if (current) setWealthHoldings(d.items); }).catch(() => { if (current) setWealthHoldings(null); });
    return () => { current = false; };
  }, [retry]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(null);
    Promise.all([api.getLearningPath(), api.getQuizAttempts(), api.getWrongAnswers(), api.getReviewSchedule()])
      .then(([pathData, attemptData, wrongData, scheduleData]) => {
        if (!current) return;
        setPath(pathData);
        setAttempts(attemptData.items);
        setWrong(wrongData.items);
        setSchedule(scheduleData.items);
      })
      .catch(reason => {
        if (current) setError(reason instanceof ApiError ? reason.message : "학습 기록을 불러오지 못했습니다.");
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [retry]);

  const dueCount = schedule.filter(item => item.dueNow).length;

  const studioStatus = studioRuns === null
    ? "규칙 백테스트"
    : `저장 전략 ${studioRuns.length}건`;
  const studioDetail = studioRuns && studioRuns.length > 0
    ? `최근 저장: ${studioRuns[0].name} (${studioRuns[0].symbolName})`
    : "이동평균, RSI, 모멘텀 전략과 예측 모델을 시뮬레이션합니다.";

  const chartRemaining = chartQuota
    ? chartQuota.remainingCount ?? Math.max(0, chartQuota.freeLimit - chartQuota.usedCount)
    : null;
  const chartStatus = chartQuota === null
    ? "작도 백테스트"
    : chartQuota.isPro
      ? "Pro 무제한"
      : `무료 잔여 ${chartRemaining}/${chartQuota.freeLimit}회`;
  const chartDetail = chartSaved && chartSaved.length > 0
    ? `저장된 작도 ${chartSaved.length}건 (최근 ${chartSaved[0].symbolName})`
    : "추세선, 피보나치, 목표가와 손절가를 그려 손익비를 검증합니다.";

  const predictStatus = predictStats.played > 0
    ? `참여 ${predictStats.played}회 (연속 ${predictStats.streak})`
    : "미참여";
  const predictDetail = predictStats.played > 0
    ? `누적 적중 ${predictStats.wins}회, 현물과 레버리지 2배, 옵션 손익 차이를 점검합니다.`
    : "차트를 보고 방향과 상품 구조(현물, 2x, 옵션)를 골라 편향을 점검합니다.";

  const wealthStatus = wealthHoldings && wealthHoldings.length > 0
    ? `서버 저장 ${wealthHoldings.length}종목`
    : localWealthCount > 0
      ? `브라우저 저장 ${localWealthCount}종목`
      : "비중, 보수 진단";
  const wealthDetail = "보유 비중, HHI 집중도, 연간 총보수 잠식과 균등 배분 모델을 비교합니다.";

  return (
    <div className="app-page">
      <Header />
      <main className="my-main">
        <div className="my-hub-head">
          <div>
            <span className="eyebrow">MY LEARNING &amp; LAB HUB</span>
            <h1>한 번 맞히는 것보다, 다시 설명할 수 있게.</h1>
            <p className="intro-copy">진단 결과와 학습 기록, 실험실 도구를 한곳에서 이어갑니다. 모든 추천 항목에는 사유가 함께 표시됩니다.</p>
          </div>
          <div className="card my-account-strip" aria-label="내 계정 및 학습 등급">
            <div className="my-account-meta">
              <strong>{user ? `${user.name} 님` : "내 학습 계정"}</strong>
              <div className="my-account-badges">
                <span className={`badge ${hasProAccess ? "badge-primary" : "badge-muted"}`}>
                  {hasProAccess ? "PRO (베타/XP 해금)" : "FREE"}
                </span>
                <span className="badge badge-muted">Lv.{level} ({xp} XP)</span>
              </div>
            </div>
            <div className="my-account-actions">
              <Link className="btn btn-secondary btn-small" to="/start">성향 진단</Link>
              <Link className="btn btn-secondary btn-small" to="/settings">계정 설정</Link>
            </div>
          </div>
        </div>

        <p className="replay-notice"><Link to="/roadmap">성향별 교과서 목차와 진척 보기 →</Link> 공통 기초부터 단계별로 학습하고 확인 문제를 풀 수 있습니다.</p>

        <section className="my-hub-section" aria-labelledby="my-lab-hub-title">
          <div className="my-hub-section-head">
            <div>
              <span className="eyebrow">INVESTMENT LAB HUB</span>
              <h2 id="my-lab-hub-title">내 투자 실험실 바로가기</h2>
            </div>
            <Link to="/academy" className="my-hub-more">증권 아카데미 Lv.{level} →</Link>
          </div>
          <div className="my-hub-grid">
            <Link to="/studio" className="card my-hub-card">
              <div className="my-hub-card-top">
                <span className="my-hub-kicker">BACKTEST</span>
                <span className="badge badge-muted">{studioStatus}</span>
              </div>
              <h3>전략 스튜디오</h3>
              <p>{studioDetail}</p>
              <span className="my-hub-link">스튜디오 열기 →</span>
            </Link>
            <Link to="/chart-lab" className="card my-hub-card">
              <div className="my-hub-card-top">
                <span className="my-hub-kicker">DRAWING</span>
                <span className="badge badge-muted">{chartStatus}</span>
              </div>
              <h3>차트 작도 랩</h3>
              <p>{chartDetail}</p>
              <span className="my-hub-link">작도 랩 열기 →</span>
            </Link>
            <Link to="/predict" className="card my-hub-card">
              <div className="my-hub-card-top">
                <span className="my-hub-kicker">BEHAVIORAL</span>
                <span className="badge badge-muted">{predictStatus}</span>
              </div>
              <h3>예측 편향 실험</h3>
              <p>{predictDetail}</p>
              <span className="my-hub-link">편향 실험 열기 →</span>
            </Link>
            <Link to="/wealth" className="card my-hub-card">
              <div className="my-hub-card-top">
                <span className="my-hub-kicker">ALLOCATION</span>
                <span className="badge badge-muted">{wealthStatus}</span>
              </div>
              <h3>자산 계산기</h3>
              <p>{wealthDetail}</p>
              <span className="my-hub-link">자산 계산기 열기 →</span>
            </Link>
          </div>
          <div className="card my-hub-foot-bar">
            <div>
              <strong>계정 보안과 이용 내역 관리</strong>
              <p>비밀번호 변경, 로그아웃 및 탈퇴는 계정 설정에서 바로 진행할 수 있습니다.</p>
            </div>
            <div className="my-hub-foot-actions">
              <Link className="btn btn-secondary btn-small" to="/me/bias-report">내 투자 편향 리포트</Link>
              <Link className="btn btn-secondary btn-small" to="/history">진단 이력</Link>
              <Link className="btn btn-secondary btn-small" to="/settings">계정 설정 →</Link>
            </div>
          </div>
        </section>

        {error && <div className="card glossary-message" role="alert">{error} <button type="button" className="btn btn-secondary" onClick={() => setRetry(value => value + 1)}>다시 시도</button></div>}
        {loading ? <PageSkeleton rows={4} variant="cards" label="학습 기록을 불러오는 중" /> : !error && <>
          <div className="my-tracks">
            {daily && <DailyTrackCard daily={daily} />}
            {course?.progress && <CourseCard course={course} />}
            {replays && <ReplayCard sessions={replays} />}
          </div>
          {path && <LearningPath path={path} />}

          <div className="my-stats">
            <div className="card"><span>확인 문제 풀이</span><strong>{attempts.length}</strong><small>회</small></div>
            <div className="card"><span>다시 볼 문항</span><strong>{wrong.length}</strong><small>개</small></div>
            <div className="card"><span>오늘 복습</span><strong>{dueCount}</strong><small>항목</small></div>
          </div>
          <div className="glossary-tabs" role="tablist" aria-label="내 학습 기록">
            {(["review", "wrong", "history"] as const).map(value => (
              <button type="button" role="tab" key={value} className={tab === value ? "is-active" : ""} aria-selected={tab === value} onClick={() => setTab(value)}>
                {{ review: "복습 일정", wrong: "틀린 문제", history: "풀이 기록" }[value]}
              </button>
            ))}
          </div>
          {tab === "review" && <div className="my-list">
            {schedule.length === 0 ? <Empty title="아직 복습 일정이 없습니다." /> : schedule.map(item => <article key={`${item.target}-${item.slug}`} className="card my-item">
              <div><span className={`badge ${item.dueNow ? "badge-warn" : "badge-muted"}`}>{item.dueNow ? "복습할 때" : "예정"}</span> <span className="badge badge-muted">{TARGET_LABEL[item.target]}</span><h2>{item.title}</h2><p>{item.incorrectCount}개 오답, {item.questionCount}개 문항, 다음 복습 {date(item.dueAt)}</p></div>
              <Link className="btn btn-secondary" to={linkFor(item.target, item.slug)}>{item.target === "CERT" ? "문제 풀기" : `${TARGET_LABEL[item.target]} 보기`}</Link>
            </article>)}
          </div>}
          {tab === "wrong" && <div className="my-list">
            {wrong.length === 0 ? <Empty title="기록된 오답이 없습니다." /> : wrong.map(item => <article key={`${item.slug}-${item.questionId}`} className="card my-item my-wrong">
              <div><span className="eyebrow">{item.title}, {date(item.lastAttemptedAt)}</span><h2>{item.prompt}</h2><p>{item.takeaway}</p><div className="my-answer-note"><span>선택한 답: {item.selectedRationale}</span><span>확인할 답: {item.correctRationale}</span></div></div>
              <div className="my-wrong-actions">
                <span className="badge badge-muted">연속 정답 {item.streak}회</span>
                <Link className="btn btn-secondary btn-small" to={linkFor(item.target, item.slug)}>다시 공부하기</Link>
              </div>
            </article>)}
          </div>}
          {tab === "history" && <div className="my-list">
            {attempts.length === 0 ? <Empty title="아직 푼 확인 문제가 없습니다." /> : attempts.map(item => <article key={item.id} className="card my-item">
              <div><span className="eyebrow">{date(item.attemptedAt)}</span><h2>{item.title ?? (item.slug === "glossary" ? "주식 용어 확인 문제" : item.slug)}</h2><p>{item.answered}개 응답, {item.correctCount} / {item.total}개 정답</p></div>
              <strong>{item.scorePercent}점</strong>
            </article>)}
          </div>}
          <div className="my-next-links"><Link to="/glossary">주식 용어 복습 →</Link><Link to="/learn">개념 학습으로 돌아가기 →</Link></div>
        </>}
      </main>
    </div>
  );
}

function DailyTrackCard({ daily }: { daily: DailySummary }) {
  return (
    <section className="card my-track" aria-labelledby="my-daily-title">
      <h2 id="my-daily-title">오늘의 학습</h2>
      <StreakCalendar stats={daily.stats} today={daily.date} />
      <Link className="btn btn-secondary btn-small" to="/today">
        {daily.completed ? "오늘 결과 보기" : daily.answered > 0 ? `이어서 풀기 (${daily.answered}/${daily.total})` : "오늘 문제 풀기"}
      </Link>
    </section>
  );
}

function CourseCard({ course }: { course: CourseView }) {
  const progress = course.progress!;
  return (
    <section className="card my-track" aria-labelledby="my-course-title">
      <span className="eyebrow">입문 과정</span>
      <h2 id="my-course-title">{course.title}</h2>
      <div className="my-track-meter">
        <strong>{progress.passed} / {progress.total}</strong>
        <span className="subtle">개념 통과</span>
      </div>
      <div className="bar-track" role="progressbar" aria-label="입문 과정 진척" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
        <i style={{ width: `${progress.percent}%` }} />
      </div>
      {progress.next ? (
        <p>다음: <Link to={`/learn?concept=${encodeURIComponent(progress.next.slug)}`}>{progress.next.title}</Link></p>
      ) : (
        <p>모든 개념을 통과했습니다.</p>
      )}
      <Link className="btn btn-secondary btn-small" to="/course">과정 전체 보기</Link>
    </section>
  );
}

const REPLAY_STATUS: Record<ReplaySessionSummary["status"], string> = { IN_PROGRESS: "진행 중", COMPLETED: "회고 가능" };

function ReplayCard({ sessions }: { sessions: ReplaySessionSummary[] }) {
  const recent = sessions.slice(0, 3);
  return (
    <section className="card my-track" aria-labelledby="my-replay-title">
      <span className="eyebrow">차트 복기</span>
      <h2 id="my-replay-title">최근 판단 연습</h2>
      {recent.length === 0 ? (
        <p className="subtle">아직 기록이 없습니다. 그 시점까지의 정보만 보고 판단해 보세요.</p>
      ) : (
        <ul className="my-track-list">
          {recent.map(session => (
            <li key={session.id}>
              <Link to={`/replay/${session.id}`}>{session.scenarioTitle}</Link>
              <span className="subtle">
                {REPLAY_STATUS[session.status]}{session.status === "IN_PROGRESS" ? `, 판단 ${session.step}/${session.totalSteps}` : ""}
                {session.practice ? ", 연습" : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link className="btn btn-secondary btn-small" to="/replay">{recent.length === 0 ? "차트 복기 시작하기" : "기록 전체 보기"}</Link>
    </section>
  );
}

function LearningPath({ path }: { path: LearningPathResponse }) {
  const basis = path.basis;
  return (
    <section className="home-section" aria-labelledby="path-title">
      <span className="eyebrow">나에게 맞춘 다음 학습</span>
      <h2 id="path-title">지금 보면 좋은 것</h2>
      <div className="card path-basis">
        {basis ? <>
          <span>최근 진단 <strong>{basis.profileLabel ?? "결과 없음"}</strong>{basis.assessedAt && `, ${date(basis.assessedAt)}`}</span>
          {basis.narrativeTags.length > 0 && <span className="tag-row">{basis.narrativeTags.map(tag => <span key={tag.code} className="tag-chip">{tag.label}</span>)}</span>}
          {basis.narrativeMismatch && <span className="badge badge-warn">서술과 설문이 다른 방향</span>}
          <Link to={`/result/${basis.assessmentId}`}>진단 결과 보기 →</Link>
        </> : <>
          <span>아직 진단 기록이 없어 처음 배우는 분을 위한 순서로 안내합니다.</span>
          <Link to="/start">성향 진단하기 →</Link>
        </>}
      </div>
      <div className="path-grid" style={{ marginTop: 14 }}>
        <PathColumn title="복습할 때가 된 항목" steps={path.reviews} empty="지금 복습할 항목이 없습니다." />
        <PathColumn title="다음 학습 개념" steps={path.concepts} empty="추천할 개념이 없습니다. 모두 확인했어요!" />
        <PathColumn title="함께 볼 용어" steps={path.terms} empty="추천할 용어가 없습니다." />
      </div>
      <p className="subtle" style={{ marginTop: 10 }}>{path.notice}, 규칙 {path.rulesVersion}</p>
    </section>
  );
}

function PathColumn({ title, steps, empty }: { title: string; steps: LearningPathStep[]; empty: string }) {
  return (
    <div className="card path-column">
      <h3>{title}</h3>
      {steps.length === 0 ? <p className="subtle" style={{ margin: 0 }}>{empty}</p> : steps.map(step => (
        <Link key={`${step.kind}-${step.target}-${step.slug}`} className="path-step" to={linkFor(step.target, step.slug)}>
          <em>{REASON_LABEL[step.reasonCode] ?? "관심사"}</em>
          <strong>{step.title}</strong>
          <span>{step.reason}</span>
        </Link>
      ))}
    </div>
  );
}

function Empty({ title }: { title: string }) {
  return <div className="card glossary-message">{title} <Link to="/learn">개념 학습 시작하기 →</Link></div>;
}
