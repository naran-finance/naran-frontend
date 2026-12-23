import { useState } from "react";
import { Link } from "react-router-dom";
import type { DailyQuestion as Question, DailyToday, DailyTrack } from "../api/daily";
import DailyQuestion from "../components/daily/DailyQuestion";
import StreakCalendar from "../components/daily/StreakCalendar";
import LoadError from "../components/LoadError";
import { Skeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import { useAuth } from "../context/AuthContext";
import { firstOpen, useDaily } from "../hooks/useDaily";
import { useToast } from "../hooks/useToast";
import { dayLabel } from "../lib/day";
import { scrollBehavior } from "../lib/motion";
import { share } from "../lib/share";
import "../styles/daily.css";

const TRACKS: { value: DailyTrack; label: string }[] = [
  { value: "BASIC", label: "금융 기초" },
  { value: "CERT", label: "투운사 시험" },
];

/** 하루 5문제를 한 문제씩 풀고 바로 해설을 본다. */
export default function TodayPage() {
  const { today, error, reload, changeTrack, answer } = useDaily();
  const started = today?.questions.some(question => question.result) ?? false;

  return (
    <main className="page">
      <PageHead
        title="오늘의 학습"
        lead={today ? `${dayLabel(today.date, true)}. ${today.questions.length}문제를 풀고 바로 해설을 봐요.` : "하루 5문제를 풀고 바로 해설을 봐요."}
        actions={today && (
          <Segmented label="과목" options={TRACKS} value={today.track} onChange={changeTrack} disabled={started} />
        )}
      />
      {error && !today && <LoadError message={error} onRetry={reload} />}
      {!today && !error && <DailySkeleton />}
      {today && <DailySet key={`${today.date}:${today.track}`} today={today} onAnswer={answer} onReload={reload} />}
      {today && <p className="page-note">{today.notice}</p>}
    </main>
  );
}

function DailySet({ today, onAnswer, onReload }: {
  today: DailyToday;
  onAnswer: (question: Question, choiceId: string | null) => Promise<void>;
  onReload: () => void;
}) {
  const { isAuthenticated } = useAuth();
  const [index, setIndex] = useState(() => firstOpen(today.questions));
  const answered = today.questions.filter(question => question.result).length;
  const current = today.questions[index];

  return (
    <div className="daily-layout">
      <div className="daily-main">
        <Progress questions={today.questions} index={index} onSelect={setIndex} />
        {current ? (
          <DailyQuestion
            key={current.id}
            question={current}
            last={answered === today.questions.length}
            onAnswer={choiceId => onAnswer(current, choiceId)}
            onNext={() => {
              setIndex(nextOpen(today.questions, index));
              window.scrollTo({ top: 0, behavior: scrollBehavior() });
            }}
            onReload={onReload}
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
  );
}

function nextOpen(questions: Question[], from: number): number {
  const later = questions.findIndex((question, position) => position > from && !question.result);
  return later === -1 ? firstOpen(questions) : later;
}

function Progress({ questions, index, onSelect }: { questions: Question[]; index: number; onSelect: (index: number) => void }) {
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

/** 문제와 정답은 넣지 않는다. 받은 사람도 같은 문제를 풀 수 있다. */
function shareText(today: DailyToday, correct: number): string {
  const marks = today.questions.map(question => (question.result?.correct ? "🟢" : "⚪")).join("");
  const streak = today.stats && today.stats.streak > 1 ? `, ${today.stats.streak}일째 이어 가는 중` : "";
  return `나란 오늘의 학습, ${dayLabel(today.date)}\n${marks} ${today.questions.length}문제 중 ${correct}개${streak}`;
}

function Finished({ today, member }: { today: DailyToday; member: boolean }) {
  const toast = useToast();
  const correct = today.questions.filter(question => question.result?.correct).length;
  const total = today.questions.length;
  const missed = total - correct;
  const shareResult = async () => {
    const message = await share(shareText(today, correct), "/today");
    if (message) toast.show(message);
  };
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
          <button type="button" className="btn btn-secondary" onClick={shareResult}>결과 공유하기</button>
          <Link to="/me?tab=wrong">틀린 문제 모아 보기</Link>
        </div>
      ) : (
        <div className="daily-next">
          <Link className="btn btn-primary" to="/login" state={{ from: "/today", tab: "signup" }}>가입하고 기록 남기기</Link>
          <button type="button" className="btn btn-secondary" onClick={shareResult}>결과 공유하기</button>
          <Link to="/login" state={{ from: "/today" }}>이미 계정이 있어요</Link>
        </div>
      )}
      {toast.node}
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
