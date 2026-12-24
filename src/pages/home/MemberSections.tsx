import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { CertPlanToday } from "../../api/certPlan";
import type { DailySummary } from "../../api/daily";
import type { FreshBadge, GoalFocus, MyCourses, ProgressDay, ProgressSummary } from "../../api/progress";
import type { ReplaySessionSummary } from "../../api/types";
import Icon from "../../components/Icon";
import LoadError from "../../components/LoadError";
import { AcornCount } from "../../components/progress/Acorn";
import { BadgeMark } from "../../components/progress/BadgeTile";
import StudyHeatmap from "../../components/progress/StudyHeatmap";
import { Skeleton } from "../../components/Skeleton";
import IconTile from "../../components/ui/IconTile";
import ProgressBar from "../../components/ui/ProgressBar";
import SectionHead from "../../components/ui/SectionHead";
import { useProgress } from "../../context/ProgressContext";
import { useInView } from "../../hooks/useInView";
import { dayLabel, whenLabel } from "../../lib/day";
import { focusLabel } from "../../lib/goal";
import {
  CERT_LAB_PATH, CERT_STATUS_PATH, PREDICT_PATH, REPLAY_PATH, REVIEW_PATH, certLeft, dailyState, recentLines, type NextStep,
} from "../../lib/home";
import { COURSES_PATH, conceptPath, coursePath } from "../../lib/learnLinks";
import type { ContinuePick } from "../../lib/progress";

const number = (value: number) => value.toLocaleString("ko-KR");

/** 오늘: 인사, 오늘의 5문제 상태, 지금 할 한 가지, 오늘 얻은 도토리 */
export function TodayHead({ name, today, daily, failed, onRetry, step, todayPoints }: {
  name: string;
  today: string;
  daily: DailySummary | null;
  failed: boolean;
  onRetry: () => void;
  /** 오늘의 5문제를 마친 사람에게 권할 것. 아직 고르는 중이면 null */
  step: NextStep | null;
  todayPoints: number | null;
}) {
  const state = daily ? dailyState(daily) : null;
  const set = daily ? `오늘의 ${daily.total}문제` : "오늘의 5문제";
  const title = state === "done" ? `${name} 님, ${set}를 마쳤어요`
    : state === "going" ? `${name} 님, ${daily!.total - daily!.answered}문제 남았어요`
      : state === "ready" ? `${name} 님, ${set}가 준비됐어요`
        : `${name} 님, 반가워요`;
  const lead = state === "done" ? `${daily!.total}문제 중 ${daily!.correct}개를 맞혔어요. 내일 새 문제가 나와요.`
    : state === "going" ? `${daily!.total}문제 중 ${daily!.answered}문제를 풀었어요. 이어서 풀면 금방 끝나요.`
      : state === "ready" ? `${daily!.total}문제, 3분이면 끝나요.`
        : null;

  return (
    <header className="mh-today">
      <div className="mh-today-text">
        <p className="mh-date">{dayLabel(today, true)}</p>
        <h1>{title}</h1>
        {lead ? <p className="mh-lead">{lead}</p>
          : failed ? <LoadError message="오늘의 학습 기록을 불러오지 못했어요." onRetry={onRetry} />
            : <p className="mh-lead" role="status" aria-label="오늘의 학습을 불러오는 중입니다"><Skeleton width={220} height={18} /></p>}
        {todayPoints !== null && (
          todayPoints > 0 ? <p className="mh-acorns">오늘 얻은 도토리 <AcornCount value={todayPoints} size={18} /></p>
            : <p className="mh-acorns">오늘은 아직 도토리가 없어요. 문제를 풀 때마다 쌓여요.</p>
        )}
      </div>
      <div className="mh-today-act">
        {state === "done" ? (
          step ? <>
            <p className="mh-next-cap">다음은</p>
            <Link className="btn btn-primary btn-large" to={step.to}>{step.label}</Link>
            <p className="mh-next-note">{step.note}</p>
          </> : <Skeleton width={220} height={54} radius={12} />
        ) : state === null && !failed ? (
          <Skeleton width={220} height={54} radius={12} />
        ) : (
          <Link className="btn btn-primary btn-large" to="/today">
            {state === "going" ? "이어서 풀기" : state === "ready" ? `${set} 시작` : `${set} 풀기`}
          </Link>
        )}
        {state === "done" && <Link className="mh-link" to="/today">오늘의 결과 보기</Link>}
      </div>
    </header>
  );
}

/** 목표를 정하지 않고 건너뛴 회원에게 남기는 한 줄 */
export function GoalLine({ weeklyDays, focus }: { weeklyDays: number; focus: GoalFocus }) {
  return (
    <p className="mh-goal-line">
      <Icon name="target" size={18} />
      <span>학습 목표를 아직 정하지 않았어요. 지금은 한 주 {weeklyDays}일, {focusLabel(focus)}로 보여 드려요. <Link to="/welcome">목표 정하기</Link></span>
    </p>
  );
}

/** 이어서 배우기: 하던 과정과 다음 개념 하나 */
export function ContinueSection({ courses, failed, onRetry, pick }: {
  courses: MyCourses | null;
  failed: boolean;
  onRetry: () => void;
  pick: ContinuePick | null;
}) {
  return (
    <section className="section" aria-labelledby="mh-continue-title">
      <SectionHead id="mh-continue-title" title={pick && !pick.started ? "첫 개념 배우기" : "이어서 배우기"} to={COURSES_PATH} linkLabel="과정 모두 보기" />
      {!courses ? (
        failed ? <LoadError message="과정 진도를 불러오지 못했어요." onRetry={onRetry} />
          : <div className="panel" role="status" aria-busy="true" aria-label="과정 진도를 불러오는 중입니다"><Skeleton width="42%" height={14} /><Skeleton width="64%" height={24} style={{ margin: "10px 0 18px" }} /><Skeleton height={8} /></div>
      ) : pick ? (
        <div className="panel mh-course">
          <div className="mh-course-text">
            <p className="mh-course-of">{pick.course.title}<span>{pick.course.level}</span></p>
            <h3>{pick.concept.title}</h3>
            <p className="mh-course-stage">
              {pick.moved ? "하던 과정을 모두 마쳤어요. 다음 과정으로 이어 가요."
                : pick.course.passedCount === 0 ? `개념 ${pick.course.conceptCount}개, ${pick.course.minutes}분쯤 걸리는 과정이에요.`
                  : `${pick.concept.stageTitle} 단계에서 이어져요.`}
            </p>
          </div>
          <div className="mh-meter">
            <ProgressBar value={pick.course.passedCount} max={pick.course.conceptCount} label={`${pick.course.title} 진도`} />
            <span>{pick.course.conceptCount}개 중 {pick.course.passedCount}개 통과</span>
          </div>
          <div className="mh-course-act">
            <Link className="btn btn-secondary" to={conceptPath(pick.concept.slug, { course: pick.course.id })}>{pick.started ? "이어서 배우기" : "시작하기"}</Link>
            <Link className="mh-link" to={coursePath(pick.course.id)}>과정 지도 보기</Link>
          </div>
          {courses.passedCount > 0 && <p className="mh-course-total">공개된 개념 {number(courses.conceptCount)}개 가운데 {number(courses.passedCount)}개를 통과했어요.</p>}
        </div>
      ) : (
        <div className="panel mh-course">
          <div className="mh-course-text">
            <h3>공개된 과정을 모두 마쳤어요</h3>
            <p className="mh-course-stage">개념 {number(courses.conceptCount)}개의 확인 문제를 모두 통과했어요. 새 과정이 열리면 여기에 보여 드려요.</p>
          </div>
          <div className="mh-course-act"><Link className="btn btn-secondary" to={COURSES_PATH}>과정 둘러보기</Link></div>
        </div>
      )}
    </section>
  );
}

function certDay(plan: CertPlanToday): string {
  if (plan.daysLeft === null) return "시험일 미정";
  return plan.daysLeft === 0 ? "오늘이 시험일" : `시험까지 ${number(plan.daysLeft)}일`;
}

/** 투운사 시험 준비를 고른 회원의 자리: 시험까지 남은 날과 오늘 목표 */
export function CertSection({ plan, failed, onRetry }: { plan: CertPlanToday | null; failed: boolean; onRetry: () => void }) {
  const left = certLeft(plan);
  return (
    <section className="section" aria-labelledby="mh-cert-title">
      <SectionHead id="mh-cert-title" title="투운사 시험 준비" to={CERT_STATUS_PATH} linkLabel="내 현황 보기" />
      {!plan ? (
        failed ? <LoadError message="투운사 시험 계획을 불러오지 못했어요." onRetry={onRetry} />
          : <div className="panel" role="status" aria-busy="true" aria-label="투운사 시험 계획을 불러오는 중입니다"><Skeleton width="36%" height={24} /><Skeleton height={8} style={{ marginTop: 18 }} /></div>
      ) : left === null ? (
        <div className="panel mh-cert">
          <div className="mh-cert-text">
            <h3>시험일을 아직 정하지 않았어요</h3>
            <p>시험일과 하루 목표를 정하면 남은 날에 맞춰 날마다 풀 문제 수를 알려 드려요.{plan.solvedToday > 0 ? ` 오늘은 ${number(plan.solvedToday)}문제를 풀었어요.` : ""}</p>
          </div>
          <div className="mh-course-act">
            <Link className="btn btn-secondary" to={CERT_STATUS_PATH}>시험일 정하기</Link>
            <Link className="mh-link" to={CERT_LAB_PATH}>문제 풀기</Link>
          </div>
        </div>
      ) : (
        <div className="panel mh-cert">
          <div className="mh-cert-text">
            <p className="mh-course-of">{certDay(plan)}{plan.examDate && <span>{dayLabel(plan.examDate)}</span>}</p>
            <h3>오늘 {number(plan.solvedToday)} / {number(plan.dailyGoal)}문제</h3>
          </div>
          <div className="mh-meter">
            <ProgressBar value={plan.solvedToday} max={plan.dailyGoal} label="오늘 푼 투운사 문제" />
            <span>{left > 0 ? `${number(left)}문제를 더 풀면 오늘 목표를 채워요.` : "오늘 목표를 채웠어요."}</span>
          </div>
          <div className="mh-course-act">
            <Link className="btn btn-secondary" to={CERT_LAB_PATH}>문제 풀기</Link>
            {plan.examDate === null && <Link className="mh-link" to={CERT_STATUS_PATH}>시험일 정하기</Link>}
          </div>
        </div>
      )}
    </section>
  );
}

/** 차트로 판단 연습을 고른 회원의 자리: 하던 차트 복기와 예측 챌린지 */
export function LabSection({ replay }: { replay: ReplaySessionSummary | null }) {
  return (
    <section className="section" aria-labelledby="mh-lab-title">
      <SectionHead id="mh-lab-title" title="차트로 판단 연습" />
      <ul className="rows">
        <li>
          <IconTile icon="replay" tone="ochre" />
          <div>
            <h3>{replay ? replay.scenarioTitle : "차트 복기"}</h3>
            <p>{replay ? `차트 복기, 판단 ${replay.step}/${replay.totalSteps}까지 했어요.` : "지난 장면에서 근거를 적고 살지 팔지 정해 봐요."}</p>
          </div>
          <Link className="btn btn-secondary btn-small" to={replay ? `${REPLAY_PATH}/${encodeURIComponent(replay.id)}` : REPLAY_PATH} aria-label={replay ? `${replay.scenarioTitle}, 이어서 하기` : "차트 복기, 시작하기"}>
            {replay ? "이어서 하기" : "시작하기"}
          </Link>
        </li>
        <li>
          <IconTile icon="line" tone="ochre" />
          <div>
            <h3>예측 챌린지</h3>
            <p>뒤를 가린 차트를 보고 오를지 내릴지 맞혀 봐요.</p>
          </div>
          <Link className="btn btn-secondary btn-small" to={PREDICT_PATH} aria-label="예측 챌린지, 도전하기">도전하기</Link>
        </li>
      </ul>
    </section>
  );
}

/** 고르지 않은 학습. 작게 한 줄씩 남긴다. */
export function OtherRows({ focus, cert, replay }: { focus: GoalFocus; cert: CertPlanToday | null; replay: ReplaySessionSummary | null }) {
  const rows: { to: string; title: string; note: string }[] = [];
  if (focus !== "CERT") {
    const left = certLeft(cert);
    rows.push({
      to: CERT_LAB_PATH,
      title: "투운사 시험 준비",
      note: cert && left !== null ? `${certDay(cert)}, 오늘 ${number(cert.solvedToday)} / ${number(cert.dailyGoal)}문제`
        : cert && cert.solvedToday > 0 ? `오늘 ${number(cert.solvedToday)}문제를 풀었어요.`
          : "세 과목 문제를 해설과 함께 풀고 모의고사로 확인해요.",
    });
  }
  if (focus !== "LAB") {
    rows.push(replay
      ? { to: `${REPLAY_PATH}/${encodeURIComponent(replay.id)}`, title: replay.scenarioTitle, note: `하던 차트 복기, 판단 ${replay.step}/${replay.totalSteps}` }
      : { to: REPLAY_PATH, title: "차트 복기", note: "지난 장면에서 근거를 적고 살지 팔지 정해 봐요." });
    rows.push({ to: PREDICT_PATH, title: "예측 챌린지", note: "뒤를 가린 차트를 보고 오를지 내릴지 맞혀 봐요." });
  }
  return (
    <section className="section" aria-labelledby="mh-others-title">
      <SectionHead id="mh-others-title" title="그 밖의 학습" />
      <ul className="rows mh-others">
        {rows.map(row => (
          <li key={row.to}>
            <Link to={row.to}><strong>{row.title}</strong><span>{row.note}</span></Link>
            <Icon name="next" size={18} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 다시 볼 것. 둘 다 0이면 부모가 그리지 않는다. */
export function ReviewSection({ due, wrong }: { due: number; wrong: number }) {
  return (
    <section className="section" aria-labelledby="mh-review-title">
      <SectionHead id="mh-review-title" title="다시 볼 것" />
      <div className="panel mh-review">
        <dl>
          <div><dt>복습할 때가 된 것</dt><dd>{number(due)}<small>개</small></dd></div>
          <div><dt>아직 틀린 문제</dt><dd>{number(wrong)}<small>개</small></dd></div>
        </dl>
        <Link className="btn btn-secondary" to={REVIEW_PATH}>다시 보기</Link>
      </div>
    </section>
  );
}

const NEWS_BADGES = 4;

function joinBadges(kept: FreshBadge[], fresh: FreshBadge[]): FreshBadge[] {
  const added = fresh.filter(badge => !kept.some(other => other.code === badge.code));
  return added.length > 0 ? [...kept, ...added] : kept;
}

/** 새 소식: 아직 보지 않은 배지와 최근 활동 다섯 줄 */
export function NewsSection({ summary }: { summary: ProgressSummary }) {
  const { markBadgesSeen } = useProgress();
  // 봤다고 적으면 요약의 새 배지에서 빠진다. 이 화면에 머무는 동안에는 계속 보이게 따로 들고 있는다.
  const [kept, setKept] = useState<FreshBadge[]>(summary.badges.fresh);
  const badges = joinBadges(kept, summary.badges.fresh);
  if (badges !== kept) setKept(badges);

  // 여기에 그린 배지만 봤다고 적는다. 줄여서 그리지 않은 나머지는 배지 탭에서 새 배지로 보인다.
  const shownCodes = badges.slice(0, NEWS_BADGES).map(badge => badge.code).join(",");
  const [ref, seen] = useInView<HTMLElement>();
  useEffect(() => {
    if (seen && shownCodes) markBadgesSeen(shownCodes.split(","));
  }, [seen, shownCodes, markBadgesSeen]);

  const lines = recentLines(summary.recent);
  return (
    <section ref={ref} className="section" aria-labelledby="mh-news-title">
      <SectionHead id="mh-news-title" title="새 소식" />
      {badges.length > 0 && (
        <div className="mh-news-badges">
          <h3>새 배지 {number(badges.length)}개</h3>
          <ul className="mh-badge-list">
            {badges.slice(0, NEWS_BADGES).map(badge => (
              <li key={badge.code}>
                <BadgeMark code={badge.code} size={36} />
                <div><strong>{badge.title}</strong><span>{badge.description}</span></div>
              </li>
            ))}
          </ul>
          <Link className="mh-link" to="/me?tab=badges">
            {badges.length > NEWS_BADGES ? `나머지 ${number(badges.length - NEWS_BADGES)}개와 배지 모두 보기` : "배지 모두 보기"}
          </Link>
        </div>
      )}
      {lines.length > 0 ? (
        <ol className="mh-recent" aria-label="최근 활동">
          {lines.map((line, index) => (
            <li key={index}>
              <span className="mh-recent-what">{line.label}{line.count > 1 ? ` ${number(line.count)}번` : ""}{line.more ? " 이상" : ""}</span>
              <span className="mh-recent-points"><span className="sr-only">도토리 </span>+{number(line.points)}{line.more ? " 이상" : ""}</span>
              <span className="mh-recent-when">{whenLabel(line.at)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mh-news-empty">아직 활동이 없어요. 오늘의 5문제를 풀면 여기에 쌓여요.</p>
      )}
    </section>
  );
}

/** 최근 12주에 학습한 날. 자세한 숫자는 내 학습에 있다. */
export function StudyDays({ days, today }: { days: ProgressDay[]; today: string }) {
  return (
    <section className="section" aria-labelledby="mh-days-title">
      <SectionHead id="mh-days-title" title="최근 12주" to="/me" linkLabel="내 학습" />
      <StudyHeatmap days={days} today={today} compact />
    </section>
  );
}
