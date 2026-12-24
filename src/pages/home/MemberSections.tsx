import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { DailySummary } from "../../api/daily";
import type { FreshBadge, GoalFocus, ProgressDay, ProgressSummary } from "../../api/progress";
import Icon from "../../components/Icon";
import LoadError from "../../components/LoadError";
import { AcornCount } from "../../components/progress/Acorn";
import { BadgeMark } from "../../components/progress/BadgeTile";
import StudyHeatmap from "../../components/progress/StudyHeatmap";
import { Skeleton } from "../../components/Skeleton";
import ProgressBar from "../../components/ui/ProgressBar";
import SectionHead from "../../components/ui/SectionHead";
import { useProgress } from "../../context/progressValue";
import { useInView } from "../../hooks/useInView";
import { dayLabel, whenLabel } from "../../lib/day";
import { focusLabel } from "../../lib/goal";
import { dailyState, recentLines } from "../../lib/home";
import { myTabPath } from "../../lib/my";
import { PLAN_MAX, type PlanItem, type TodayPlan } from "../../lib/todayPlan";
import { WEEKLY_PATH } from "../../lib/weekly";

const number = (value: number) => value.toLocaleString("ko-KR");

/** 오늘의 인사. 할 일은 바로 아래 "오늘 할 것"에 있다. */
export function TodayHead({ name, today, daily, todayPoints }: {
  name: string;
  today: string;
  daily: DailySummary | null;
  todayPoints: number | null;
}) {
  const state = daily ? dailyState(daily) : null;
  const title = state === "done" ? `${name} 님, 오늘의 ${daily!.total}문제를 마쳤어요`
    : state === "going" ? `${name} 님, 이어서 풀어 볼까요?`
      : `${name} 님, 반가워요`;
  return (
    <header className="mh-today">
      <p className="mh-date">{dayLabel(today, true)}</p>
      <h1>{title}</h1>
      {todayPoints !== null && (
        todayPoints > 0 ? <p className="mh-acorns">오늘 얻은 도토리 <AcornCount value={todayPoints} size={18} /></p>
          : <p className="mh-acorns">오늘은 아직 도토리가 없어요. 문제를 풀 때마다 쌓여요.</p>
      )}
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

/** 오늘 할 것 한 줄기. 첫째가 가장 먼저 권하는 일이라 단추 색이 다르다. plan이 null이면 아직 고르는 중이다. */
export function PlanSection({ plan, failed, onRetry }: { plan: TodayPlan | null; failed: boolean; onRetry: () => void }) {
  return (
    <section className="section mh-plan" aria-labelledby="mh-plan-title">
      <SectionHead id="mh-plan-title" title="오늘 할 것" />
      {!plan ? (
        <div role="status" aria-busy="true" aria-label="오늘 할 것을 고르는 중이에요">
          {Array.from({ length: PLAN_MAX }, (_, index) => <div key={index} className="mh-step is-wait"><Skeleton width={90} height={16} /><Skeleton width="62%" height={22} /></div>)}
        </div>
      ) : <>
        <ol className="mh-steps">
          {plan.now.map((item, index) => (
            <li key={item.id} className="mh-step" data-testid={`plan-${item.id}`}>
              <p className="mh-step-kind">{item.kind}</p>
              <div className="mh-step-text">
                <h3>{item.title}</h3>
                <p>{item.note}{item.also && <> <Link to={item.also.to}>{item.also.label}</Link></>}</p>
                {item.meter && <div className="mh-step-meter"><ProgressBar value={item.meter.value} max={item.meter.max} label={`${item.kind} 진도`} thin /><span>{number(item.meter.value)} / {number(item.meter.max)}</span></div>}
              </div>
              <Link className={`btn ${index === 0 ? "btn-primary" : "btn-secondary"}`} to={item.to} aria-label={`${item.kind}, ${item.action}`}>{item.action}</Link>
            </li>
          ))}
        </ol>
        {plan.done.length > 0 && (
          <details className="mh-finished">
            <summary>끝낸 것 {plan.done.length}개<Icon name="down" size={16} /></summary>
            <ul>
              {plan.done.map(item => (
                <li key={item.id}><Icon name="check" size={18} /><span>{item.kind}, {item.title}</span><Link to={item.to} aria-label={`${item.kind}, ${item.action}`}>{item.action}</Link></li>
              ))}
            </ul>
          </details>
        )}
        {failed && <LoadError message="기록 일부를 불러오지 못했어요. 할 것이 더 있을 수 있어요." onRetry={onRetry} />}
      </>}
    </section>
  );
}

/** 오늘 할 것에 들지 못한 학습. 작게 한 줄씩 남긴다. */
export function OtherRows({ items }: { items: PlanItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="section" aria-labelledby="mh-others-title">
      <SectionHead id="mh-others-title" title="그 밖의 학습" />
      <ul className="rows mh-others">
        {items.map(item => (
          <li key={item.id}>
            <Link to={item.to}><strong>{item.kind}</strong><span>{item.title}</span></Link>
            <Icon name="next" size={18} />
          </li>
        ))}
      </ul>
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
      <p className="mh-days-links"><Link to={WEEKLY_PATH}>주간 리포트</Link><Link to={myTabPath("notes")}>내 노트</Link></p>
    </section>
  );
}
