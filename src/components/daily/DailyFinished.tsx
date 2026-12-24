import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { certPlanApi } from "../../api/certPlan";
import { api } from "../../api/client";
import type { DailyToday } from "../../api/daily";
import { progressApi } from "../../api/progress";
import { useAuth } from "../../context/AuthContext";
import { useProgress } from "../../context/ProgressContext";
import { useLoad } from "../../hooks/useLoad";
import { useToast } from "../../hooks/useToast";
import { finishLead, streakNote, tomorrowLine, weekNote } from "../../lib/dailyFinish";
import { recapOf } from "../../lib/dailyRecap";
import { dayLabel } from "../../lib/day";
import { DEFAULT_GOAL, hasSkippedWelcome } from "../../lib/goal";
import { REVIEW_PATH, nextStep, replayInProgress, tomorrowReviews } from "../../lib/home";
import { currentPath } from "../../lib/learnLinks";
import { pickContinue } from "../../lib/progress";
import { share } from "../../lib/share";
import Icon from "../Icon";
import Acorn from "../progress/Acorn";
import { Skeleton } from "../Skeleton";
import CountUp from "../ui/CountUp";
import Notice from "../ui/Notice";
import StatTile, { StatTiles } from "../ui/StatTile";
import "../../styles/today.css";

/** 문제와 정답은 넣지 않는다. 받은 사람도 같은 문제를 풀 수 있다. */
function shareText(today: DailyToday, correct: number, streak: number): string {
  const marks = today.questions.map(question => (question.result?.correct ? "🟢" : "⚪")).join("");
  const going = streak > 1 ? `, ${streak}일째 이어 가는 중` : "";
  return `나란 오늘의 학습, ${dayLabel(today.date)}\n${marks} ${today.questions.length}문제 중 ${correct}개${going}`;
}

/**
 * 오늘의 문제를 다 푼 화면. 회원에게는 오늘 쌓은 것과 지금 이어서 할 한 가지를, 비회원에게는 가입하면 쌓이는 것을 보여 준다.
 * arrived는 방금 마지막 문제를 풀고 넘어온 것인지다. 그때는 제목으로 초점을 옮겨 화면이 바뀐 것을 알린다.
 */
export default function DailyFinished({ today, member, arrived, onReview }: {
  today: DailyToday;
  member: boolean;
  arrived: boolean;
  /** 그 문제의 해설을 다시 본다 */
  onReview: (position: number) => void;
}) {
  const toast = useToast();
  const { summary } = useProgress();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (arrived) title.current?.focus({ preventScroll: true });
  }, [arrived]);

  const total = today.questions.length;
  const correct = today.questions.filter(question => question.result?.correct).length;
  const streak = member ? summary?.streak.current ?? 0 : today.stats?.streak ?? 0;
  const shareResult = async () => {
    const message = await share(shareText(today, correct, streak), "/today");
    if (message) toast.show(message);
  };

  return (
    <section className="daily-finished" aria-labelledby="daily-finished-title">
      <h2 id="daily-finished-title" ref={title} tabIndex={-1}>오늘의 {total}문제를 마쳤어요</h2>
      <p>{finishLead({ total, correct, member })}</p>

      {member ? <MemberFinish today={today} correct={correct} /> : <GuestFinish />}

      <h3 className="df-recap-title">오늘 푼 문제</h3>
      <ul className="daily-recap">
        {today.questions.map((question, position) => {
          const { result } = question;
          if (!result) return null;
          const recap = recapOf(question);
          return (
            <li key={question.id} className={result.correct ? "is-correct" : "is-wrong"}>
              <span className="daily-recap-mark">{result.correct ? "맞음" : result.selectedChoiceId === null ? "모름" : "틀림"}</span>
              <div>
                <strong>{recap.title}</strong>
                <p>{recap.detail}</p>
              </div>
              <div className="df-recap-act">
                <button type="button" aria-label={`${position + 1}번 문제, 해설 보기`} onClick={() => onReview(position)}>해설 보기</button>
                <Link to={currentPath(result.link.to)} aria-label={`${recap.title}, ${result.link.label}`}>{result.link.label}</Link>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="daily-next">
        <button type="button" className="btn btn-secondary" onClick={shareResult}>결과 공유하기</button>
        {member && correct < total && <Link to={REVIEW_PATH}>틀린 문제 모아 보기</Link>}
      </div>
      {toast.node}
    </section>
  );
}

const GOAL_STEP = { label: "학습 목표 정하기", to: "/welcome", note: "무엇을 한 주에 며칠 할지 정하면 홈을 거기에 맞춰 드려요." };

/** 회원: 오늘 쌓은 것, 내일 나올 것, 지금 이어서 할 한 가지 */
function MemberFinish({ today, correct }: { today: DailyToday; correct: number }) {
  const userId = useAuth().user?.id ?? null;
  const { summary, failed, refresh } = useProgress();
  const courses = useLoad(userId, () => progressApi.courses());
  const cert = useLoad(userId, () => certPlanApi.today());
  const replays = useLoad(userId, () => api.getReplaySessions());
  const schedule = useLoad(userId, () => api.getReviewSchedule());
  const wrong = useLoad(userId, () => api.getWrongAnswers());

  const total = today.questions.length;
  const needsGoal = summary !== null && !summary.goal.chosen;
  // 가입하고 바로 온 회원에게는 목표를 정하는 것이 다음 한 가지다. 안내를 건너뛴 회원에게는 한 줄만 남긴다.
  const askGoal = needsGoal && userId !== null && !hasSkippedWelcome(userId);
  // 권할 것은 과정, 투운사 계획, 차트 복기를 모두 받은 뒤에 정한다. 받지 못한 것은 없는 것으로 본다.
  const settled = [courses, cert, replays].every(load => load.data !== null || load.failed);
  const step = askGoal ? GOAL_STEP
    : settled ? nextStep({
      focus: summary?.goal.focus ?? DEFAULT_GOAL.focus,
      cert: cert.data,
      replay: replayInProgress(replays.data),
      pick: courses.data ? pickContinue(courses.data) : null,
      track: today.track,
    }) : null;
  const reviews = schedule.data && wrong.data ? tomorrowReviews(schedule.data.items, wrong.data.items, today.date, today.track) : null;

  return (
    <>
      <StatTiles className="df-stats">
        <StatTile label="맞힌 문제" value={correct} unit={`/ ${total}`} />
        {summary && (
          <>
            <div className="stat-tile">
              <dt>오늘 얻은 도토리</dt>
              <dd className="stat-value df-acorns"><Acorn size={26} /><CountUp value={summary.today.points} /></dd>
            </div>
            <StatTile label="연속 학습" value={summary.streak.current} unit="일" note={streakNote(summary.streak)} />
            <StatTile label="이번 주 목표" value={summary.week.doneDays} unit={`/ ${summary.week.goalDays}일`} note={weekNote(summary.week, today.date)} />
          </>
        )}
      </StatTiles>
      {!summary && failed && (
        <Notice tone="warn" action={<button type="button" className="btn btn-secondary btn-small" onClick={() => void refresh()}>다시 시도</button>}>
          도토리와 연속 학습을 불러오지 못했어요. 오늘 푼 기록은 그대로 남아 있어요.
        </Notice>
      )}

      <p className="df-tomorrow"><Icon name="calendar" size={18} /><span>{tomorrowLine(reviews, total)}</span></p>

      <div className="df-step">
        {step ? (
          <>
            <div>
              <p className="df-step-cap">지금 이어서 할 것</p>
              <p className="df-step-note">{step.note}</p>
            </div>
            <Link className="btn btn-primary btn-large" to={step.to}>{step.label}</Link>
          </>
        ) : (
          <div role="status" aria-busy="true" aria-label="이어서 할 것을 고르는 중입니다"><Skeleton width={260} height={20} /></div>
        )}
      </div>
      {needsGoal && !askGoal && (
        <p className="df-goal">학습 목표를 아직 정하지 않았어요. <Link to="/welcome">목표 정하기</Link></p>
      )}
    </>
  );
}

/** 비회원: 가입하면 쌓이는 것 */
function GuestFinish() {
  return (
    <div className="df-step">
      <div>
        <p className="df-step-note">가입하면 도토리와 연속 학습이 쌓여요</p>
        <p className="df-step-more">오늘 푼 답을 계정으로 옮기고, 틀린 문제를 날짜에 맞춰 다시 내 드려요.</p>
      </div>
      <div className="df-step-act">
        <Link className="btn btn-primary btn-large" to="/login" state={{ from: "/today", tab: "signup" }} data-cta="daily-signup">가입하고 기록 남기기</Link>
        <Link to="/login" state={{ from: "/today" }}>이미 계정이 있어요</Link>
      </div>
    </div>
  );
}
