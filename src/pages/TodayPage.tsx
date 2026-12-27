import { useState } from "react";
import { Link } from "react-router-dom";
import type { DailyQuestion as Question, DailyToday, DailyTrack } from "../api/daily";
import DailyFinished from "../components/daily/DailyFinished";
import DailyQuestion from "../components/daily/DailyQuestion";
import DailyRecord from "../components/daily/DailyRecord";
import StreakCalendar from "../components/daily/StreakCalendar";
import LoadError from "../components/LoadError";
import { Skeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import { useAuth } from "../context/AuthContext";
import { useCelebrationHold } from "../hooks/useCelebrationHold";
import { firstOpen, useDaily } from "../hooks/useDaily";
import { useFreshProgress } from "../hooks/useFreshProgress";
import { TRACK_LABEL, trackLockNote } from "../lib/dailyFinish";
import { dayLabel } from "../lib/day";
import { scrollBehavior } from "../lib/motion";
import "../styles/daily.css";
import "../styles/today.css";

const TRACKS: { value: DailyTrack; label: string }[] = [
  { value: "BASIC", label: TRACK_LABEL.BASIC },
  { value: "CERT", label: TRACK_LABEL.CERT },
];

/** 하루 5문제를 한 문제씩 풀고 바로 해설을 본다. */
export default function TodayPage() {
  const { today, error, reload, changeTrack, answer } = useDaily();
  // 다 푼 화면과 학습 기록이 도토리와 연속 학습을 보여 준다. 열 때 한 번 다시 받는다.
  useFreshProgress();
  const started = today?.questions.some(question => question.result) ?? false;

  return (
    <main className="page">
      <PageHead
        title="오늘의 학습"
        lead={today ? `${dayLabel(today.date, true)}. ${today.questions.length}문제를 풀고 바로 해설을 봐요.` : "하루 5문제를 풀고 바로 해설을 봐요."}
        actions={today && (
          <div className="today-track">
            <Segmented label="과목" options={TRACKS} value={today.track} onChange={changeTrack} disabled={started} />
            {started && <p className="today-track-note">{trackLockNote(today.track)}</p>}
          </div>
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
  // 이 화면에서 문제를 옮겨 다닌 적이 있는지. 그 뒤에 다 푼 화면이 뜨면 제목으로 초점을 옮긴다.
  const [moved, setMoved] = useState(false);
  const answered = today.questions.filter(question => question.result).length;
  const current = today.questions[index];
  // 문제와 해설을 보는 동안에는 축하 창을 미룬다. 다 푼 화면으로 넘어가면 차례로 뜬다.
  useCelebrationHold(current !== undefined);

  const go = (position: number) => {
    setIndex(position);
    setMoved(true);
  };

  return (
    <div className="daily-layout">
      <div className="daily-main">
        <Progress questions={today.questions} index={index} onSelect={go} />
        {current ? (
          <DailyQuestion
            key={current.id}
            question={current}
            last={answered === today.questions.length}
            arrived={moved}
            onAnswer={choiceId => onAnswer(current, choiceId)}
            onNext={() => {
              go(nextOpen(today.questions, index));
              window.scrollTo({ top: 0, behavior: scrollBehavior() });
            }}
            onReload={onReload}
          />
        ) : (
          <DailyFinished
            today={today}
            member={isAuthenticated}
            arrived={moved}
            onReview={position => {
              go(position);
              window.scrollTo({ top: 0, behavior: scrollBehavior() });
            }}
          />
        )}
      </div>
      <aside className="daily-aside" aria-label="학습 기록">
        {isAuthenticated ? <DailyRecord stats={today.stats} today={today.date} />
          : today.stats && <StreakCalendar stats={today.stats} today={today.date} />}
        {!isAuthenticated && (
          <p className="daily-aside-note">
            지금은 이 브라우저에만 기록돼요. <Link to="/login" state={{ from: "/today" }}>로그인</Link>하면 오늘 푼 답을 계정으로 옮기고,
            틀린 문제를 날짜에 맞춰 다시 내 드려요.
          </p>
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

function DailySkeleton() {
  return (
    <div className="daily-layout" role="status" aria-busy="true" aria-label="오늘의 문제를 불러오는 중이에요">
      <div className="daily-main">
        <Skeleton width={220} height={32} />
        <Skeleton width="70%" height={28} style={{ marginTop: 28 }} />
        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={54} style={{ marginTop: 10 }} />)}
      </div>
      <div className="daily-aside"><Skeleton height={190} /></div>
    </div>
  );
}
