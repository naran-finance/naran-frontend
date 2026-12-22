import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { certPlanApi, type CertPlanToday } from "../api/certPlan";
import { api } from "../api/client";
import { dailyApi, type DailyQuestion as Question, type DailySummary, type DailyToday } from "../api/daily";
import type { CourseProgress, GlossaryTermSummary, MarketIndicator, ReplaySessionSummary } from "../api/types";
import DailyQuestion from "../components/daily/DailyQuestion";
import StreakCalendar from "../components/daily/StreakCalendar";
import LiveChart from "../components/LiveChart";
import { Skeleton } from "../components/Skeleton";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { useAuth } from "../context/AuthContext";
import { firstOpen, useDaily } from "../hooks/useDaily";
import { dayLabel, todayKst } from "../lib/day";
import "../styles/home.css";

/** 회원에게는 오늘 할 일을, 처음 온 사람에게는 바로 풀어 볼 문제를 먼저 보여 준다. */
export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  return (
    <main className="page home">
      {notice && <div className="home-notice"><Notice tone="good">{notice}</Notice></div>}
      {isAuthenticated ? <MemberHome /> : <VisitorHome />}
      <MarketLine />
      <Ways />
      <Terms />
    </main>
  );
}

function VisitorHome() {
  const { today, error, answer } = useDaily();
  return (
    <section className="home-hero">
      <div className="home-copy">
        <LiveChart className="home-chart" />
        <h1>하루 5문제로<br />배우는 금융</h1>
        <p>용어와 개념을 문제로 익히고, 가려진 차트로 내 판단을 시험해 봐요. 지금은 베타라서 모든 기능이 무료예요.</p>
        <div className="home-actions">
          <Link className="btn btn-primary" to="/login" state={{ tab: "signup" }}>무료로 시작하기</Link>
          <Link className="btn btn-secondary" to="/course">처음부터 배우기</Link>
        </div>
      </div>
      <div className="home-try">
        {today ? <TryToday key={`${today.date}:${today.track}`} today={today} onAnswer={answer} />
          : error ? <p className="home-try-error" role="alert">오늘의 문제를 불러오지 못했어요. {error}</p>
          : <TrySkeleton />}
      </div>
    </section>
  );
}

/** 오늘의 문제 가운데 아직 안 푼 첫 문제. 이어 푸는 것은 오늘의 학습 화면에서 한다. */
function TryToday({ today, onAnswer }: {
  today: DailyToday;
  onAnswer: (question: Question, choiceId: string | null) => Promise<void>;
}) {
  const navigate = useNavigate();
  const [index] = useState(() => firstOpen(today.questions));
  const question = today.questions[index];
  const total = today.questions.length;

  if (!question) {
    const correct = today.questions.filter(item => item.result?.correct).length;
    return (
      <div className="home-try-done">
        <h2>오늘 학습을 마쳤어요</h2>
        <p>{total}문제 중 {correct}개를 맞혔어요. 가입하면 기록이 남고, 틀린 문제를 잊을 때쯤 다시 내 드려요.</p>
        <div className="home-actions">
          <Link className="btn btn-primary" to="/login" state={{ from: "/today", tab: "signup" }}>가입하고 기록 남기기</Link>
          <Link className="btn btn-secondary" to="/today">해설 다시 보기</Link>
        </div>
      </div>
    );
  }
  return (
    <>
      <p className="home-try-head"><strong>오늘의 문제</strong><span>{index + 1} / {total}</span></p>
      <DailyQuestion
        question={question}
        last={index === total - 1}
        onAnswer={choiceId => onAnswer(question, choiceId)}
        onNext={() => navigate("/today")}
        onReload={() => navigate("/today")}
      />
    </>
  );
}

function TrySkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="오늘의 문제를 불러오는 중입니다">
      <Skeleton width={110} height={18} />
      <Skeleton width="80%" height={26} style={{ marginTop: 18 }} />
      {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={52} style={{ marginTop: 10 }} />)}
    </div>
  );
}

interface MemberData {
  daily: DailySummary;
  course: CourseProgress | null;
  due: number | null;
  replay: ReplaySessionSummary | null;
  cert: CertPlanToday | null;
}

const valueOf = <T,>(result: PromiseSettledResult<T>): T | null => (result.status === "fulfilled" ? result.value : null);

function MemberHome() {
  const { user } = useAuth();
  const [data, setData] = useState<MemberData | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    void Promise.allSettled([
      dailyApi.summary(), api.getCourseProgress("securities-intro"), api.getReviewSchedule(), api.getReplaySessions(), certPlanApi.today(),
    ]).then(([daily, course, schedule, replays, cert]) => {
      if (!current) return;
      if (daily.status === "rejected") { setFailed(true); return; }
      setData({
        daily: daily.value,
        course: valueOf(course)?.progress ?? null,
        due: valueOf(schedule)?.items.filter(item => item.dueNow).length ?? null,
        replay: valueOf(replays)?.find(session => session.status === "IN_PROGRESS") ?? null,
        cert: valueOf(cert),
      });
    });
    return () => { current = false; };
  }, [retry]);

  const daily = data?.daily;
  const next = data?.course?.next;
  return (
    <section>
      <PageHead title={`${user?.name ?? ""} 님, 오늘 할 일이에요`} lead={dayLabel(todayKst(), true)} />
      <div className="home-member-grid">
        {failed ? (
          <Notice tone="danger" action={<button type="button" className="btn btn-secondary btn-small" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>다시 시도</button>}>
            학습 기록을 불러오지 못했어요.
          </Notice>
        ) : !daily ? (
          <div className="home-todo" role="status" aria-busy="true" aria-label="오늘 할 일을 불러오는 중입니다">
            {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} height={76} style={{ marginBottom: 10 }} />)}
          </div>
        ) : (
          <ul className="home-todo">
            <Todo
              done={daily.completed}
              title="오늘의 학습"
              note={daily.completed ? `${daily.total}문제 중 ${daily.correct}개를 맞혔어요.`
                : daily.answered > 0 ? `${daily.total}문제 중 ${daily.answered}개를 풀었어요.` : `${daily.total}문제, 3분이면 끝나요.`}
              to="/today"
              action={daily.completed ? "결과 보기" : daily.answered > 0 ? "이어서 풀기" : "시작하기"}
              primary={!daily.completed}
            />
            {data.due !== null && data.due > 0 && (
              <Todo title="다시 볼 것" note={`틀렸던 내용 ${data.due}개를 복습할 때가 됐어요.`} to="/me?tab=review" action="복습하기" primary={daily.completed} />
            )}
            {data.cert?.saved && <CertTodo plan={data.cert} />}
            {next && (
              <Todo title={next.title} note={`학습 과정, ${next.stageTitle}. ${data.course!.total}개 중 ${data.course!.passed}개 통과`} to={`/learn?concept=${encodeURIComponent(next.slug)}`} action="이어서 배우기" />
            )}
            {data.replay && (
              <Todo title={data.replay.scenarioTitle} note={`차트 복기, 판단 ${data.replay.step}/${data.replay.totalSteps}`} to={`/replay/${data.replay.id}`} action="이어서 하기" />
            )}
          </ul>
        )}
        {daily && <aside aria-label="연속 학습일"><StreakCalendar stats={daily.stats} today={daily.date} /></aside>}
      </div>
    </section>
  );
}

/** 투운사 시험 계획을 세운 사람에게만 보인다. */
function CertTodo({ plan }: { plan: CertPlanToday }) {
  const done = plan.solvedToday >= plan.dailyGoal;
  return (
    <Todo
      done={done}
      title={plan.daysLeft === null ? "투운사 시험" : plan.daysLeft === 0 ? "오늘이 투운사 시험일" : `투운사 시험 D-${plan.daysLeft}`}
      note={done ? `오늘 ${plan.solvedToday}문제를 풀어 목표를 채웠어요.` : `오늘 ${plan.solvedToday}문제를 풀었어요. 목표는 ${plan.dailyGoal}문제예요.`}
      to={done ? "/academy/cert-lab?tab=status" : "/academy/cert-lab"}
      action={done ? "내 현황 보기" : "문제 풀기"}
    />
  );
}

function Todo({ title, note, to, action, primary, done }: {
  title: string; note: string; to: string; action: string; primary?: boolean; done?: boolean;
}) {
  return (
    <li className={done ? "is-done" : undefined}>
      <div>
        <h2>{title}{done && <span className="home-done">마침</span>}</h2>
        <p>{note}</p>
      </div>
      <Link className={`btn ${primary ? "btn-primary" : "btn-secondary"}`} to={to} aria-label={`${title}, ${action}`}>{action}</Link>
    </li>
  );
}

const DIGITS: Record<string, number> = { DEXUSEU: 4 };

/** 실제로 받은 금리와 환율이 있을 때만 한 줄로 보여 준다. 빈 표는 만들지 않는다. */
function MarketLine() {
  const [items, setItems] = useState<MarketIndicator[]>([]);
  useEffect(() => {
    let current = true;
    api.getMarketIndicators()
      .then(data => { if (current) setItems(data.indicators.filter(item => item.status === "AVAILABLE" && item.value !== null).slice(0, 4)); })
      .catch(() => undefined);
    return () => { current = false; };
  }, []);
  if (items.length === 0) return null;
  return (
    <section className="home-market" aria-labelledby="home-market-title">
      <h2 id="home-market-title">시장 지표</h2>
      <dl>
        {items.map(item => {
          const digits = DIGITS[item.id] ?? 2;
          const format = (value: number) => value.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
          return (
            <div key={item.id}>
              <dt>{item.name}</dt>
              <dd>
                {format(item.value!)}
                {item.change !== null && item.change !== 0 && <span className={item.change > 0 ? "is-up" : "is-down"}>{item.change > 0 ? "+" : ""}{format(item.change)}</span>}
              </dd>
              <dd className="home-market-date">{item.asOf ? dayLabel(item.asOf) : ""}</dd>
            </div>
          );
        })}
      </dl>
      <Link to="/market">시장 지표 모두 보기</Link>
    </section>
  );
}

const WAYS: { title: string; body: string; links: { to: string; label: string }[] }[] = [
  {
    title: "금융이 처음이에요",
    body: "증권 시장이 어떻게 돌아가는지부터 순서대로 읽고, 개념마다 확인 문제를 풀어요.",
    links: [{ to: "/course", label: "학습 과정 따라가기" }, { to: "/glossary", label: "모르는 용어 찾기" }],
  },
  {
    title: "투운사 시험을 준비해요",
    body: "세 과목 문제를 해설과 함께 풀고, 실제 시험처럼 120분 모의고사로 점검해요.",
    links: [{ to: "/academy/cert-lab", label: "투운사 문제 풀기" }],
  },
  {
    title: "내 투자 판단을 시험해 볼래요",
    body: "뒤를 가린 차트로 방향을 맞히고, 지난 장면에서 근거를 적어 판단하고, 전략을 비용까지 빼고 검증해요.",
    links: [{ to: "/predict", label: "예측 챌린지" }, { to: "/replay", label: "차트 복기" }, { to: "/studio", label: "전략 백테스트" }],
  },
  {
    title: "ETF를 고르려고 해요",
    body: "이름이 비슷한 상품의 보수와 구성을 한 표에 놓고, 가진 자산이 어디로 쏠렸는지 계산해요.",
    links: [{ to: "/compare", label: "나란히 비교" }, { to: "/wealth", label: "보유 자산 점검" }, { to: "/guide", label: "ETF 가이드 읽기" }],
  },
];

function Ways() {
  return (
    <section className="home-ways" aria-labelledby="home-ways-title">
      <h2 id="home-ways-title">어디서 시작할까요</h2>
      <ul>
        {WAYS.map(way => (
          <li key={way.title}>
            <h3>{way.title}</h3>
            <p>{way.body}</p>
            <div>{way.links.map(link => <Link key={link.to} to={link.to}>{link.label}</Link>)}</div>
          </li>
        ))}
      </ul>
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
        <Link to="/glossary">용어 사전</Link>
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
