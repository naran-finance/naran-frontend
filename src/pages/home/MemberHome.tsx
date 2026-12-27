import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { certPlanApi } from "../../api/certPlan";
import { api } from "../../api/client";
import { dailyApi } from "../../api/daily";
import { econCalendarApi } from "../../api/econCalendar";
import { progressApi, type ProgressSummary } from "../../api/progress";
import type { GlossaryTermSummary, MarketSeries } from "../../api/types";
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
import { thisWeek } from "../../lib/econCalendar";
import { replayInProgress, reviewCounts } from "../../lib/home";
import { against, formatValue } from "../../lib/marketSeries";
import { pickContinue, withThisWeek } from "../../lib/progress";
import { todayPlan } from "../../lib/todayPlan";
import { GoalLine, NewsSection, OtherRows, PlanSection, StudyDays, TodayHead } from "./MemberSections";
import "../../styles/member-home.css";

/**
 * 회원 홈. 위에서부터 오늘 할 것 한 줄기, 그 밖의 학습, 시장 지표, 오늘의 용어 차례고 곁에 내 진도와 새 소식을 둔다.
 * 목표를 아직 정하지 않은 회원은 가입 직후 안내로 먼저 보낸다. 건너뛴 회원은 그대로 홈을 본다.
 */
export default function MemberHome() {
  const { user, loggingOut } = useAuth();
  const { summary, loading, failed, refresh } = useFreshProgress();
  // 로그아웃하는 중에 안내 화면으로 보내면, 로그인이 필요한 그 화면에서 다시 로그인 화면으로 밀려난다.
  if (!user || loading || loggingOut) return <main className="page member-home"><PageSkeleton rows={4} label="홈을 불러오는 중이에요" /></main>;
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

  const calendar = useLoad("econ-calendar", econCalendarApi.calendar);

  const today = todayKst();
  // 할 것은 모두 받은 뒤에 한 번에 정한다. 그래야 줄이 뒤바뀌지 않는다. 받지 못한 것은 없는 것으로 본다.
  const loads = [daily, courses, cert, replays, schedule, wrong, calendar];
  const settled = loads.every(load => load.data !== null || load.failed);
  const failures = loads.filter(load => load.failed && load.data === null);
  const plan = settled ? todayPlan({
    focus: summary?.goal.focus ?? DEFAULT_GOAL.focus,
    daily: daily.data,
    review: {
      ...reviewCounts(schedule.data?.items ?? null, wrong.data?.items ?? null),
      terms: schedule.data?.items.filter(item => item.dueNow && item.target === "TERM").length ?? 0,
    },
    cert: cert.data,
    pick: courses.data ? pickContinue(courses.data) : null,
    replay: replayInProgress(replays.data),
    events: calendar.data ? thisWeek(calendar.data.events, calendar.data.today) : [],
  }) : null;
  // 12주 기록을 받은 뒤에 얻은 도토리도 요약의 이번 주 값으로 채운다.
  const days = history.data && summary ? withThisWeek(history.data.days, summary.week.days) : [];

  return (
    <main className="page member-home">
      <TodayHead name={name} today={today} daily={daily.data} todayPoints={summary?.today.points ?? null} />
      <LastWeekLine userId={userId} today={today} />

      <div className="mh-grid">
        <div className="mh-main">
          <PlanSection plan={plan} failed={failures.length > 0} onRetry={() => failures.forEach(load => load.reload())} />
          {summary && !summary.goal.chosen && <GoalLine weeklyDays={summary.goal.weeklyDays} focus={summary.goal.focus} />}
          {plan && <OtherRows items={plan.more} />}
        </div>
        <aside className="mh-side" aria-label="내 진도와 새 소식">
          {summary ? <>
            <ProgressBand summary={summary} today={today} />
            <NewsSection summary={summary} />
          </> : progressFailed && (
            <Notice tone="warn" action={<button type="button" className="btn btn-secondary btn-small" onClick={onRetryProgress}>다시 시도</button>}>
              도토리와 연속 학습을 불러오지 못했어요. 나머지는 그대로 쓸 수 있어요.
            </Notice>
          )}
          {days.length > 0 && <StudyDays days={days} today={today} />}
        </aside>
      </div>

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
