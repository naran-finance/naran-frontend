import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, ApiError, type ChartLabSavedDto, type StudioSavedRunDto, type WealthHoldingDto } from "../api/client";
import { dailyApi, type DailySummary } from "../api/daily";
import type {
  CourseView,
  LearningPathResponse,
  LearningPathStep,
  QuizAttemptSummary,
  ReplaySessionSummary,
  ReviewScheduleSummary,
  WrongAnswerSummary,
} from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import StreakCalendar from "../components/daily/StreakCalendar";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import { useAuth } from "../context/AuthContext";
import "../styles/daily.css";
import "../styles/my.css";

type Tab = "review" | "wrong" | "history";
const TABS: { value: Tab; label: string }[] = [
  { value: "review", label: "복습 일정" },
  { value: "wrong", label: "틀린 문제" },
  { value: "history", label: "풀이 기록" },
];

type Target = ReviewScheduleSummary["target"];
const TARGET_LABEL: Record<Target, string> = { CONCEPT: "개념", TERM: "용어", CERT: "투운사" };

const date = (value: string) => new Date(value).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

/** 개념, 용어, 투운사 과목 가운데 맞는 화면으로 보낸다. 같은 slug가 둘 다 있을 수 있어 target을 따른다. */
function linkFor(target: Target, slug: string) {
  if (target === "CERT") return `/academy/cert-lab?subject=${encodeURIComponent(slug.replace(/^cert:am-/, "").toUpperCase())}`;
  return target === "TERM" ? `/glossary/${encodeURIComponent(slug)}` : `/learn?concept=${encodeURIComponent(slug)}`;
}

interface Records {
  path: LearningPathResponse;
  attempts: QuizAttemptSummary[];
  wrong: WrongAnswerSummary[];
  schedule: ReviewScheduleSummary[];
}

/** 진도, 다시 볼 것, 실험실에서 한 일을 한곳에 모은다. */
export default function MyPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<Records | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  // 아래 둘은 보조 정보라 실패해도 나머지 화면은 그대로 보여 준다.
  const [course, setCourse] = useState<CourseView | null>(null);
  const [daily, setDaily] = useState<DailySummary | null>(null);

  useEffect(() => {
    let current = true;
    const keep = <T,>(set: (value: T) => void) => (value: T) => { if (current) set(value); };
    api.getCourseProgress("securities-intro").then(keep(setCourse)).catch(() => undefined);
    dailyApi.summary().then(keep(setDaily)).catch(() => undefined);
    Promise.all([api.getLearningPath(), api.getQuizAttempts(), api.getWrongAnswers(), api.getReviewSchedule()])
      .then(([path, attempts, wrong, schedule]) => keep(setRecords)({ path, attempts: attempts.items, wrong: wrong.items, schedule: schedule.items }))
      .catch(reason => keep(setError)(reason instanceof ApiError ? reason.message : "학습 기록을 불러오지 못했어요."));
    return () => { current = false; };
  }, [retry]);

  const progress = course?.progress;
  return (
    <main className="page">
      <PageHead
        title="내 학습"
        lead={`${user?.name ?? ""} 님이 배운 것과 다시 볼 것을 모았어요.`}
        actions={<Link className="btn btn-primary" to="/today">{daily?.completed ? "오늘 결과 보기" : "오늘의 학습 풀기"}</Link>}
      />

      <div className="my-top">
        {daily && <section className="panel" aria-label="연속 학습일"><StreakCalendar stats={daily.stats} today={daily.date} /></section>}
        {course && progress && (
          <section className="panel my-course" aria-labelledby="my-course-title">
            <h2 id="my-course-title">{course.title}</h2>
            <p className="my-course-count"><strong>{progress.passed}</strong> / {progress.total}개 통과</p>
            <div className="bar-track" role="progressbar" aria-label="학습 과정 진도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
              <i style={{ width: `${progress.percent}%` }} />
            </div>
            {progress.next
              ? <p>다음은 <Link to={`/learn?concept=${encodeURIComponent(progress.next.slug)}`}>{progress.next.title}</Link>예요.</p>
              : <p>모든 개념을 통과했어요. <Link to="/replay">차트 복기</Link>로 판단을 연습해 보세요.</p>}
            <Link className="btn btn-secondary btn-small" to="/course">과정 전체 보기</Link>
          </section>
        )}
        {records && (
          <dl className="panel my-counts">
            <div><dt>지금 복습할 것</dt><dd>{records.schedule.filter(item => item.dueNow).length}개</dd></div>
            <div><dt>아직 틀린 문제</dt><dd>{records.wrong.length}개</dd></div>
            <div><dt>푼 확인 문제</dt><dd>{records.attempts.length}회</dd></div>
          </dl>
        )}
      </div>

      {error && <LoadError message={error} onRetry={() => { setError(null); setRetry(value => value + 1); }} />}
      {!records && !error && <PageSkeleton rows={4} variant="list" label="학습 기록을 불러오는 중" />}
      {records && <>
        <NextUp path={records.path} />
        <RecordTabs records={records} />
      </>}
      <LabRecords />
    </main>
  );
}

function NextUp({ path }: { path: LearningPathResponse }) {
  const { basis } = path;
  const groups: { title: string; steps: LearningPathStep[] }[] = [
    { title: "복습할 때가 됐어요", steps: path.reviews },
    { title: "다음에 배울 개념", steps: path.concepts },
    { title: "함께 볼 용어", steps: path.terms },
  ].filter(group => group.steps.length > 0);
  if (groups.length === 0) return null;
  return (
    <section className="section" aria-labelledby="my-next-title">
      <div className="section-head">
        <h2 id="my-next-title">이어서 보면 좋아요</h2>
        <p>
          {basis ? <>
            {basis.assessedAt && `${date(basis.assessedAt)} 진단 `}{basis.profileLabel ? `${basis.profileLabel}에 맞춰 골랐어요.` : "결과에 맞춰 골랐어요."}{" "}
            {basis.narrativeMismatch && "적어 준 글과 설문 답이 서로 달라 기초부터 넣었어요. "}
            <Link to={`/result/${basis.assessmentId}`}>진단 결과</Link>
          </> : <>처음 배우는 순서로 골랐어요. <Link to="/start">성향 진단</Link>을 하면 나에게 맞춰 드려요.</>}
        </p>
      </div>
      <div className="my-next">
        {groups.map(group => (
          <div key={group.title} className="panel">
            <h3>{group.title}</h3>
            <ul>
              {group.steps.map(step => (
                <li key={`${step.target}-${step.slug}`}>
                  <Link to={linkFor(step.target, step.slug)}>{step.title}</Link>
                  <span>{step.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function RecordTabs({ records: { attempts, wrong, schedule } }: { records: Records }) {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(item => item.value === params.get("tab"))?.value ?? "review";
  return (
    <section className="section" aria-labelledby="my-records-title">
      <div className="section-head">
        <h2 id="my-records-title">기록</h2>
        <Segmented label="기록 종류" options={TABS} value={tab} onChange={value => setParams({ tab: value }, { replace: true, preventScrollReset: true })} />
      </div>

      {tab === "review" && (schedule.length === 0 ? <Empty text="틀린 문제가 생기면 잊을 때쯤 다시 볼 날짜를 정해 드려요." /> : (
        <ul className="rows">
          {schedule.map(item => (
            <li key={`${item.target}-${item.slug}`}>
              <div>
                <h3>{item.title} {item.dueNow && <Tag tone="warn">복습할 때</Tag>}</h3>
                <p>{TARGET_LABEL[item.target]}, {item.questionCount}문제 중 {item.incorrectCount}개 틀림{item.dueNow ? "" : `, ${date(item.dueAt)}에 복습`}</p>
              </div>
              <Link className="btn btn-secondary btn-small" to={linkFor(item.target, item.slug)}>{item.target === "CERT" ? "문제 풀기" : "다시 보기"}</Link>
            </li>
          ))}
        </ul>
      ))}

      {tab === "wrong" && (wrong.length === 0 ? <Empty text="아직 틀린 문제가 없어요." /> : (
        <ul className="rows my-wrong">
          {wrong.map(item => (
            <li key={`${item.slug}-${item.questionId}`}>
              <div>
                <p>{item.title}, {date(item.lastAttemptedAt)}</p>
                <h3>{item.prompt}</h3>
                <dl>
                  <div><dt>내가 고른 답</dt><dd>{item.selectedRationale}</dd></div>
                  <div><dt>맞는 답</dt><dd>{item.correctRationale}</dd></div>
                </dl>
                <p>{item.takeaway}</p>
              </div>
              <Link className="btn btn-secondary btn-small" to={linkFor(item.target, item.slug)}>다시 공부하기</Link>
            </li>
          ))}
        </ul>
      ))}

      {tab === "history" && (attempts.length === 0 ? <Empty text="아직 푼 확인 문제가 없어요." /> : (
        <ul className="rows">
          {attempts.map(item => (
            <li key={item.id}>
              <div>
                <h3>{item.title ?? (item.slug === "glossary" ? "용어 확인 문제" : item.slug)}</h3>
                <p>{date(item.attemptedAt)}, {item.total}문제 중 {item.correctCount}개 맞음</p>
              </div>
              <strong className="my-score">{item.scorePercent}점</strong>
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="empty"><p>{text}</p><Link className="btn btn-secondary btn-small" to="/learn">개념 배우기</Link></div>;
}

const PREDICT_KEY = "naran.predict.stats.v1";
const WEALTH_KEY = "naran.wealth.localHoldings.v1";

function readStored<T>(key: string, pick: (value: unknown) => T, fallback: T): T {
  try {
    return pick(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return fallback;
  }
}

const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

interface LabData {
  replays: ReplaySessionSummary[];
  runs: StudioSavedRunDto[];
  drawings: ChartLabSavedDto[];
  holdings: WealthHoldingDto[];
}

/** 실험실에서 남긴 기록. 한 가지를 못 불러와도 나머지는 보여 준다. */
function LabRecords() {
  const [data, setData] = useState<LabData | null>(null);
  const [predict] = useState(() => readStored(PREDICT_KEY, value => {
    const saved = (value ?? {}) as { played?: unknown; wins?: unknown };
    return { played: count(saved.played), wins: Math.min(count(saved.wins), count(saved.played)) };
  }, { played: 0, wins: 0 }));
  const [localHoldings] = useState(() => readStored(WEALTH_KEY, value => (Array.isArray(value) ? value.length : 0), 0));

  useEffect(() => {
    let current = true;
    const items = <T,>(result: PromiseSettledResult<{ items: T[] }>) => (result.status === "fulfilled" ? result.value.items : []);
    void Promise.allSettled([api.getReplaySessions(), api.getStudioRuns(), api.getChartLabSaved(), api.getWealthHoldings()])
      .then(([replays, runs, drawings, holdings]) => {
        if (current) setData({ replays: replays.status === "fulfilled" ? replays.value : [], runs: items(runs), drawings: items(drawings), holdings: items(holdings) });
      });
    return () => { current = false; };
  }, []);

  if (!data) return null;
  const open = data.replays.find(session => session.status === "IN_PROGRESS");
  const owned = data.holdings.length || localHoldings;
  const rows = [
    {
      title: "예측 챌린지", to: "/predict",
      note: predict.played > 0 ? `${predict.played}번 중 ${predict.wins}번 맞혔어요.` : "뒤를 가린 차트의 방향을 맞혀 보세요.",
    },
    {
      title: "차트 복기", to: open ? `/replay/${open.id}` : "/replay",
      note: open ? `${open.scenarioTitle}, 판단 ${open.step}/${open.totalSteps}까지 했어요.`
        : data.replays.length > 0 ? `${data.replays.length}번 해 봤어요. 최근에는 ${data.replays[0].scenarioTitle}.` : "지난 차트를 보며 판단과 근거를 적어 보세요.",
    },
    {
      title: "전략 백테스트", to: "/studio",
      note: data.runs.length > 0 ? `${data.runs.length}개를 저장했어요. 최근에는 ${data.runs[0].name}.` : "매매 규칙을 비용까지 빼고 검증해 보세요.",
    },
    {
      title: "차트 작도", to: "/chart-lab",
      note: data.drawings.length > 0 ? `${data.drawings.length}개를 저장했어요. 최근에는 ${data.drawings[0].symbolName}.` : "그린 추세선이 실제로 맞았는지 확인해 보세요.",
    },
    {
      title: "보유 자산 점검", to: "/wealth",
      note: owned > 0 ? `${owned}개 종목을 적어 두었어요.` : "가진 자산이 어디로 쏠렸는지 계산해 보세요.",
    },
    { title: "편향 리포트", to: "/me/bias-report", note: "위 기록에서 내 판단이 쏠리는 방향을 보여 드려요." },
  ];
  return (
    <section className="section" aria-labelledby="my-lab-title">
      <div className="section-head"><h2 id="my-lab-title">투자 실험실</h2></div>
      <ul className="rows">
        {rows.map(row => (
          <li key={row.to}>
            <div><h3>{row.title}</h3><p>{row.note}</p></div>
            <Link className="btn btn-secondary btn-small" to={row.to} aria-label={`${row.title} 열기`}>열기</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
