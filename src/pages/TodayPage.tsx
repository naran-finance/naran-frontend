import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";
import { dailyApi, type DailyQuestion, type DailyToday, type DailyTrack } from "../api/daily";
import Header from "../components/Header";
import LoadError from "../components/LoadError";
import SiteFooter from "../components/SiteFooter";
import { Skeleton } from "../components/Skeleton";
import StreakCalendar from "../components/daily/StreakCalendar";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import { useAuth } from "../context/AuthContext";
import { dayLabel } from "../lib/day";
import { guestTrack, saveGuestAnswer, withGuestAnswers } from "../lib/guestDaily";
import "../styles/daily.css";

const TRACKS: { value: DailyTrack; label: string }[] = [
  { value: "BASIC", label: "금융 기초" },
  { value: "CERT", label: "투운사 시험" },
];

const KIND_LABEL: Record<DailyQuestion["kind"], string> = { TERM: "용어", CONCEPT: "개념", CERT: "투운사" };

const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.";

/** 하루 5문제를 한 문제씩 풀고 바로 해설을 본다. 회원은 서버에, 비회원은 이 브라우저에 기록한다. */
export default function TodayPage() {
  const { isAuthenticated } = useAuth();
  const [track, setTrack] = useState<DailyTrack | undefined>(() => (isAuthenticated ? undefined : guestTrack()));
  const [today, setToday] = useState<DailyToday | null>(null);
  const [index, setIndex] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    dailyApi.today(isAuthenticated, track, { signal: controller.signal })
      .then(data => {
        const next = isAuthenticated ? data : withGuestAnswers(data);
        setToday(next);
        setIndex(firstOpen(next.questions));
      })
      .catch(error => {
        if (!controller.signal.aborted) setLoadError(messageOf(error));
      });
    return () => controller.abort();
  }, [isAuthenticated, track, retry]);

  const clear = () => { setToday(null); setLoadError(null); };
  const reload = () => { clear(); setRetry(value => value + 1); };
  const answered = today?.questions.filter(question => question.result).length ?? 0;
  const current = today?.questions[index];

  return (
    <div className="app-page">
      <Header />
      <main className="page">
        <PageHead
          title="오늘의 학습"
          lead={today ? `${dayLabel(today.date, true)}. ${today.questions.length}문제를 풀고 바로 해설을 봐요.` : "하루 5문제를 풀고 바로 해설을 봐요."}
          actions={today && (
            <Segmented
              label="과목"
              options={TRACKS}
              value={today.track}
              onChange={value => { clear(); setTrack(value); }}
              disabled={answered > 0}
            />
          )}
        />
        {loadError && !today && <LoadError message={loadError} onRetry={reload} />}
        {!today && !loadError && <DailySkeleton />}
        {today && (
          <div className="daily-layout">
            <div className="daily-main">
              <Progress questions={today.questions} index={index} onSelect={setIndex} />
              {current ? (
                <Question
                  key={current.id}
                  question={current}
                  last={answered === today.questions.length}
                  onAnswer={async choiceId => {
                    const response = await dailyApi.answer(isAuthenticated, {
                      date: today.date, track: today.track, questionId: current.id, choiceId,
                    });
                    const stats = isAuthenticated ? response.stats : saveGuestAnswer(today, current.id, response.result);
                    setToday({
                      ...today,
                      stats,
                      questions: today.questions.map(item => (item.id === current.id ? { ...item, result: response.result } : item)),
                    });
                  }}
                  onNext={() => {
                    setIndex(nextOpen(today.questions, index));
                    window.scrollTo({ top: 0, behavior: scrollBehavior() });
                  }}
                  onReload={reload}
                />
              ) : (
                <Finished today={today} member={isAuthenticated} />
              )}
            </div>
            <aside className="daily-aside" aria-label="학습 기록">
              {today.stats && <StreakCalendar stats={today.stats} today={today.date} />}
              {!isAuthenticated && (
                <p className="daily-aside-note">
                  지금은 이 브라우저에만 기록돼요. <Link to="/login" state={{ from: "/today" }}>로그인</Link>하면 오늘 푼 답을 계정으로 옮기고,
                  틀린 문제를 날짜에 맞춰 다시 내 드려요.
                </p>
              )}
              {answered > 0 && answered < today.questions.length && (
                <p className="daily-aside-note">과목은 첫 문제를 풀기 전에만 바꿀 수 있어요.</p>
              )}
            </aside>
          </div>
        )}
        {today && <p className="page-note">{today.notice}</p>}
      </main>
      <SiteFooter />
    </div>
  );
}

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/** 아직 안 푼 첫 문제. 다 풀었으면 문제 수를 돌려주고, 그 자리는 결과 화면이다. */
function firstOpen(questions: DailyQuestion[]): number {
  const found = questions.findIndex(question => !question.result);
  return found === -1 ? questions.length : found;
}

function nextOpen(questions: DailyQuestion[], from: number): number {
  const later = questions.findIndex((question, position) => position > from && !question.result);
  return later === -1 ? firstOpen(questions) : later;
}

function Progress({ questions, index, onSelect }: { questions: DailyQuestion[]; index: number; onSelect: (index: number) => void }) {
  return (
    <ol className="daily-progress" aria-label="문제 진행">
      {questions.map((question, position) => {
        const state = !question.result ? "" : question.result.correct ? " is-correct" : " is-wrong";
        const spoken = !question.result ? "안 풂" : question.result.correct ? "맞음" : "틀림";
        return (
          <li key={question.id}>
            <button
              type="button"
              className={`daily-step${state}`}
              aria-label={`${position + 1}번 문제, ${spoken}`}
              aria-current={position === index ? "step" : undefined}
              onClick={() => onSelect(position)}
            >
              {position + 1}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Question({ question, last, onAnswer, onNext, onReload }: {
  question: DailyQuestion;
  /** 이 문제까지 모두 풀었는지 */
  last: boolean;
  onAnswer: (choiceId: string | null) => Promise<void>;
  onNext: () => void;
  onReload: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ message: string; stale: boolean } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const justAnswered = useRef(false);
  const { result } = question;

  const choose = async (choiceId: string | null) => {
    if (sending || result) return;
    setSending(true);
    setError(null);
    try {
      justAnswered.current = true;
      await onAnswer(choiceId);
    } catch (reason) {
      justAnswered.current = false;
      setError({ message: messageOf(reason), stale: reason instanceof ApiError && (reason.status === 409 || reason.status === 404) });
    } finally {
      setSending(false);
    }
  };

  // 답을 고르면 Enter로 바로 넘어갈 수 있게 다음 단추에 초점을 두고, 해설이 화면 안에 들어오는 만큼만 내린다.
  useEffect(() => {
    if (!result || !justAnswered.current) return;
    nextRef.current?.focus({ preventScroll: true });
    feedbackRef.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [result]);

  // 숫자 키로 보기를 고른다.
  useEffect(() => {
    if (result) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
      const choice = question.choices[Number(event.key) - 1];
      if (choice) void choose(choice.id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <article className="daily-question">
      <p className="daily-topic">
        <strong>{KIND_LABEL[question.kind]}</strong>
        {question.topic !== KIND_LABEL[question.kind] && <span>{question.topic}</span>}
        {question.review && <span>다시 보는 문제</span>}
      </p>
      <h2>{question.prompt}</h2>
      {question.passage && <p className="daily-passage">{question.passage}</p>}
      <ul className="daily-choices">
        {question.choices.map((choice, position) => {
          const isAnswer = result?.correctChoiceId === choice.id;
          const isMine = result?.selectedChoiceId === choice.id;
          const state = !result ? "" : isAnswer ? " is-correct" : isMine ? " is-wrong" : " is-muted";
          return (
            <li key={choice.id}>
              <button type="button" className={`daily-choice${state}`} disabled={!!result || sending} onClick={() => void choose(choice.id)}>
                <span className="daily-choice-num" aria-hidden="true">{position + 1}</span>
                <span className="daily-choice-text">{choice.text}</span>
                {result && (isAnswer || isMine) && <span className="daily-choice-mark">{isAnswer ? (isMine ? "내 답, 정답" : "정답") : "내 답"}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {error && (
        <div className="daily-error" role="alert">
          <span>{error.message}</span>
          {error.stale && <button type="button" className="btn btn-secondary btn-small" onClick={onReload}>다시 불러오기</button>}
        </div>
      )}

      {!result && (
        <button type="button" className="daily-skip" disabled={sending} onClick={() => void choose(null)}>
          {sending ? "채점하는 중" : "모르겠어요, 해설 볼게요"}
        </button>
      )}

      <div ref={feedbackRef} className="daily-feedback">
        <div aria-live="polite">
          {result && (
            <section className={`daily-result${result.correct ? " is-correct" : " is-wrong"}`}>
              <h3>{result.correct ? "맞았어요" : result.selectedChoiceId === null ? "이번에 알아 두면 돼요" : "다른 답이에요"}</h3>
              {result.note && <p><strong>고른 보기</strong> {result.note}</p>}
              <p>{result.explanation}</p>
              {result.takeaway && <p><strong>기억할 점</strong> {result.takeaway}</p>}
              {result.basis && <p className="daily-basis">근거: {result.basis}</p>}
            </section>
          )}
        </div>
        {result && (
          <div className="daily-next">
            <button ref={nextRef} type="button" className="btn btn-primary" onClick={onNext}>{last ? "결과 보기" : "다음 문제"}</button>
            <Link to={result.link.to}>{result.link.label}</Link>
          </div>
        )}
      </div>
    </article>
  );
}

function Finished({ today, member }: { today: DailyToday; member: boolean }) {
  const correct = today.questions.filter(question => question.result?.correct).length;
  const total = today.questions.length;
  const missed = total - correct;
  return (
    <section className="daily-finished" aria-labelledby="daily-finished-title">
      <h2 id="daily-finished-title">{total}문제 중 {correct}개를 맞혔어요</h2>
      <p>
        {missed === 0 ? "모두 맞혔어요. 시간이 지나 잊을 때쯤 같은 문제로 다시 확인해요."
          : member ? `놓친 ${missed}문제는 내일부터 다시 나와요. 해설을 한 번 더 보고 마무리하세요.`
          : `놓친 ${missed}문제의 해설을 한 번 더 보고 마무리하세요.`}
      </p>
      <ul className="daily-recap">
        {today.questions.map(question => question.result && (
          <li key={question.id} className={question.result.correct ? "is-correct" : "is-wrong"}>
            <span className="daily-recap-mark">{question.result.correct ? "맞음" : question.result.selectedChoiceId === null ? "모름" : "틀림"}</span>
            <div>
              <strong>{question.choices.find(choice => choice.id === question.result?.correctChoiceId)?.text}</strong>
              <p>{question.passage ?? question.prompt}</p>
            </div>
            <Link to={question.result.link.to}>더 보기</Link>
          </li>
        ))}
      </ul>
      {member ? (
        <div className="daily-next">
          <Link className="btn btn-primary" to={today.track === "CERT" ? "/academy/cert-lab" : "/learn"}>{today.track === "CERT" ? "투운사 문제 더 풀기" : "개념 하나 더 배우기"}</Link>
          <Link to="/me">틀린 문제 모아 보기</Link>
        </div>
      ) : (
        <div className="daily-next">
          <Link className="btn btn-primary" to="/login" state={{ from: "/today", tab: "signup" }}>가입하고 기록 남기기</Link>
          <Link to="/login" state={{ from: "/today" }}>이미 계정이 있어요</Link>
        </div>
      )}
    </section>
  );
}

function DailySkeleton() {
  return (
    <div className="daily-layout" role="status" aria-busy="true" aria-label="오늘의 문제를 불러오는 중입니다">
      <div className="daily-main">
        <Skeleton width={220} height={32} />
        <Skeleton width="70%" height={28} style={{ marginTop: 28 }} />
        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={54} style={{ marginTop: 10 }} />)}
      </div>
      <div className="daily-aside"><Skeleton height={190} /></div>
    </div>
  );
}
