import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { certPlanApi } from "../../api/certPlan";
import { api } from "../../api/client";
import { dailyApi } from "../../api/daily";
import { progressApi, type ProgressSummary } from "../../api/progress";
import type { GlossaryTermSummary, MarketSeries } from "../../api/types";
import ThisWeek from "../../components/calendar/ThisWeek";
import ProgressBand from "../../components/progress/ProgressBand";
import { PageSkeleton } from "../../components/Skeleton";
import Notice from "../../components/ui/Notice";
import LastWeekLine from "../../components/weekly/LastWeekLine";
import { useAuth } from "../../context/AuthContext";
import { useFreshProgress } from "../../hooks/useFreshProgress";
import { useLoad } from "../../hooks/useLoad";
import { dayLabel, todayKst } from "../../lib/day";
import { copyOf } from "../../content/marketSeries";
import { DEFAULT_GOAL, hasSkippedWelcome } from "../../lib/goal";
import { nextStep, replayInProgress, reviewCounts } from "../../lib/home";
import { against, formatValue } from "../../lib/marketSeries";
import { pickContinue, withThisWeek } from "../../lib/progress";
import { CertSection, ContinueSection, GoalLine, LabSection, NewsSection, OtherRows, ReviewSection, StudyDays, TodayHead } from "./MemberSections";
import "../../styles/member-home.css";

/**
 * 회원 홈. 위에서부터 오늘 할 일, 내 진도, 이어서 배울 것, 고른 목적에 맞는 칸, 다시 볼 것, 새 소식, 이번 주 경제 일정 차례다.
 * 목표를 아직 정하지 않은 회원은 가입 직후 안내로 먼저 보낸다. 건너뛴 회원은 그대로 홈을 본다.
 */
export default function MemberHome() {
  const { user } = useAuth();
  const { summary, loading, failed, refresh } = useFreshProgress();
  if (!user || loading) return <main className="page member-home"><PageSkeleton rows={4} label="홈을 불러오는 중이에요" /></main>;
  if (summary && !summary.goal.chosen && !hasSkippedWelcome(user.id)) return <Navigate to="/welcome" replace />;
  return <Home key={user.id} userId={user.id} name={user.name} summary={summary} progressFailed={failed} onRetryProgress={() => void refresh()} />;
}

function Home({ userId, name, summary, progressFailed, onRetryProgress }: {
  userId: string;
  name: string;
  summary: ProgressSummary | null;
  progressFailed: boolean;
  onRetryProgress: () => void;
}) {
  const daily = useLoad(userId, () => dailyApi.summary());
  const courses = useLoad(userId, () => progressApi.courses());
  const cert = useLoad(userId, () => certPlanApi.today());
  const replays = useLoad(userId, () => api.getReplaySessions());
  const schedule = useLoad(userId, () => api.getReviewSchedule());
  const wrong = useLoad(userId, () => api.getWrongAnswers());
  const history = useLoad(userId, () => progressApi.history());

  const today = todayKst();
  const focus = summary?.goal.focus ?? DEFAULT_GOAL.focus;
  const pick = courses.data ? pickContinue(courses.data) : null;
  const replay = replayInProgress(replays.data);
  // 권할 것은 과정, 투운사 계획, 차트 복기를 모두 받은 뒤에 정한다. 받지 못한 것은 없는 것으로 본다.
  const settled = [courses, cert, replays].every(load => load.data !== null || load.failed);
  const step = settled ? nextStep({ focus, cert: cert.data, replay, pick }) : null;
  const review = reviewCounts(schedule.data?.items ?? null, wrong.data?.items ?? null);
  // 12주 기록을 받은 뒤에 얻은 도토리도 요약의 이번 주 값으로 채운다.
  const days = history.data && summary ? withThisWeek(history.data.days, summary.week.days) : [];

  return (
    <main className="page member-home">
      <TodayHead name={name} today={today} daily={daily.data} failed={daily.failed} onRetry={daily.reload} step={step} todayPoints={summary?.today.points ?? null} />
      {summary ? <ProgressBand summary={summary} today={today} />
        : progressFailed && (
          <Notice tone="warn" action={<button type="button" className="btn btn-secondary btn-small" onClick={onRetryProgress}>다시 시도</button>}>
            도토리와 연속 학습을 불러오지 못했어요. 나머지는 그대로 쓸 수 있어요.
          </Notice>
        )}
      {summary && !summary.goal.chosen && <GoalLine weeklyDays={summary.goal.weeklyDays} focus={summary.goal.focus} />}
      <LastWeekLine userId={userId} today={today} />

      <div className="mh-grid">
        <div className="mh-main">
          {focus === "CERT" && <CertSection plan={cert.data} failed={cert.failed} onRetry={cert.reload} />}
          {focus === "LAB" && <LabSection replay={replay} />}
          <ContinueSection courses={courses.data} failed={courses.failed} onRetry={courses.reload} pick={pick} />
          {review.due + review.wrong > 0 && <ReviewSection due={review.due} wrong={review.wrong} />}
          <OtherRows focus={focus} cert={cert.data} replay={replay} />
        </div>
        {summary && (
          <aside className="mh-side" aria-label="새 소식과 학습 기록">
            <NewsSection summary={summary} />
            {days.length > 0 && <StudyDays days={days} today={today} />}
          </aside>
        )}
      </div>

      <ThisWeek />
      <MarketLine />
      <Terms />
    </main>
  );
}

/** 홈에 한 줄로 보여 줄 넷. 환율, 짧은 금리, 긴 금리, 물가에서 하나씩 */
const MARKET_LINE = ["USD_KRW", "US_EFFR", "US_T10Y", "US_CPI_YOY"];

/** 실제로 받은 값이 있을 때만 한 줄로 보여 준다. 빈 표는 만들지 않는다. */
function MarketLine() {
  const [items, setItems] = useState<MarketSeries[]>([]);
  useEffect(() => {
    let current = true;
    api.getMarketSeries()
      .then(data => { if (current) setItems(MARKET_LINE.flatMap(id => data.series.filter(item => item.id === id && item.value !== null && item.asOf !== null))); })
      .catch(() => undefined);
    return () => { current = false; };
  }, []);
  if (items.length === 0) return null;
  return (
    <section className="home-market" aria-labelledby="home-market-title">
      <h2 id="home-market-title">시장 지표</h2>
      <dl>
        {items.map(item => {
          const digits = copyOf(item.id)?.digits ?? 2;
          const change = against(item, item.previous, digits);
          return (
            <div key={item.id}>
              <dt><Link to={`/market/${item.id}`}>{item.name}</Link></dt>
              <dd>
                {formatValue(item.value!, digits)}
                {change && change.direction !== "flat" && <span className={change.direction === "up" ? "is-up" : "is-down"}>{change.direction === "up" ? "+" : "−"}{formatValue(change.diff, digits)}</span>}
              </dd>
              <dd className="home-market-date">{item.frequency === "MONTHLY" ? `${Number(item.asOf!.slice(5, 7))}월` : dayLabel(item.asOf!)}</dd>
            </div>
          );
        })}
      </dl>
      <Link to="/market">시장 지표 모두 보기</Link>
    </section>
  );
}

const TERM_COUNT = 3;

/** 날마다 바뀌는 기초 용어 세 개. 같은 날에는 누구에게나 같은 용어가 나온다. */
function Terms() {
  const [terms, setTerms] = useState<GlossaryTermSummary[]>([]);
  useEffect(() => {
    let current = true;
    api.getGlossaryTerms({ level: "BASIC" })
      .then(data => {
        if (!current || data.terms.length === 0) return;
        const day = Math.floor(Date.parse(`${todayKst()}T00:00:00Z`) / 86_400_000);
        const step = Math.min(TERM_COUNT, data.terms.length);
        setTerms(Array.from({ length: step }, (_, index) => data.terms[(day * step + index) % data.terms.length]));
      })
      .catch(() => undefined);
    return () => { current = false; };
  }, []);
  if (terms.length === 0) return null;
  return (
    <section className="home-terms" aria-labelledby="home-terms-title">
      <div className="home-section-head">
        <h2 id="home-terms-title">오늘의 용어</h2>
        <Link to="/glossary/cards" state={{ slugs: terms.map(term => term.slug) }}>카드로 넘겨 보기</Link>
      </div>
      <ul>
        {terms.map(term => (
          <li key={term.slug}>
            <Link to={`/glossary/${term.slug}`}>
              <strong>{term.term}</strong>
              {term.english && <span>{term.english}</span>}
              <p>{term.definition}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
