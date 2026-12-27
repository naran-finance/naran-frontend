import { Link } from "react-router-dom";
import { progressApi, type MyCourses, type ProgressSummary } from "../../api/progress";
import LoadError from "../../components/LoadError";
import ProgressBand from "../../components/progress/ProgressBand";
import StudyHeatmap from "../../components/progress/StudyHeatmap";
import { Skeleton } from "../../components/Skeleton";
import Notice from "../../components/ui/Notice";
import SectionHead from "../../components/ui/SectionHead";
import StatTile, { StatTiles } from "../../components/ui/StatTile";
import { useLoad } from "../../hooks/useLoad";
import { focusLabel } from "../../lib/goal";
import { groupCourses, myTabPath } from "../../lib/my";
import { heatWeeks, pickContinue, withThisWeek } from "../../lib/progress";
import { WEEKLY_PATH } from "../../lib/weekly";
import CourseRows, { StartNotice } from "./CourseRows";

interface Load<T> {
  data: T | null;
  failed: boolean;
  reload: () => void;
}

const number = (value: number) => value.toLocaleString("ko-KR");

function streakNote({ current, longest }: ProgressSummary["streak"]): string {
  if (longest === 0) return "아직 기록이 없어요.";
  if (current >= longest) return "지금 이어 가는 기록이에요.";
  return current > 0 ? `지금은 ${number(current)}일째예요.` : "오늘 풀면 다시 1일부터 이어져요.";
}

/** 요약: 레벨과 도토리, 연속 학습, 이번 주, 최근 12주, 과정 진도 */
export default function MySummary({ userId, summary, failed, onRetry, courses, today }: {
  userId: string;
  summary: ProgressSummary | null;
  failed: boolean;
  onRetry: () => void;
  courses: Load<MyCourses>;
  today: string;
}) {
  const history = useLoad(userId, () => progressApi.history());

  if (!summary) {
    return failed
      ? <LoadError message="도토리와 연속 학습을 불러오지 못했어요." onRetry={onRetry} />
      : <div role="status" aria-busy="true" aria-label="내 진도를 불러오는 중이에요"><Skeleton height={200} radius={16} /></div>;
  }

  const days = history.data ? withThisWeek(history.data.days, summary.week.days) : null;
  const weeks = days ? heatWeeks(days, today) : null;
  const studied = weeks?.reduce((sum, week) => sum + week.studied, 0) ?? null;
  const points = weeks?.reduce((sum, week) => sum + week.points, 0) ?? null;
  const going = courses.data ? groupCourses(courses.data.courses).going.slice(0, 3) : [];
  const pick = courses.data ? pickContinue(courses.data) : null;

  return (
    <>
      <ProgressBand summary={summary} today={today} />
      <p className="my-goal">
        {summary.goal.chosen
          ? <>한 주 {summary.goal.weeklyDays}일, {focusLabel(summary.goal.focus)}로 정했어요. <Link to="/welcome">목표 바꾸기</Link></>
          : <>학습 목표를 아직 정하지 않았어요. 지금은 한 주 {summary.goal.weeklyDays}일, {focusLabel(summary.goal.focus)}로 보여 드려요. <Link to="/welcome">목표 정하기</Link></>}
      </p>

      <StatTiles className="my-stats">
        <StatTile label="가장 긴 연속 학습" value={summary.streak.longest} unit="일" note={streakNote(summary.streak)} />
        <StatTile label="받은 배지" value={summary.badges.earned} unit={`/ ${number(summary.badges.total)}개`} note={<Link to={myTabPath("badges")}>배지 보기</Link>} />
        {courses.data ? (
          <StatTile label="통과한 개념" value={courses.data.passedCount} unit={`/ ${number(courses.data.conceptCount)}개`} note={<Link to={myTabPath("courses")}>과정 보기</Link>} />
        ) : (
          <div className="stat-tile"><dt>통과한 개념</dt><dd className="stat-note">{courses.failed ? "불러오지 못했어요." : <Skeleton width={90} height={36} />}</dd></div>
        )}
        {studied !== null && points !== null ? (
          <StatTile label="최근 12주에 학습한 날" value={studied} unit="일" note={studied > 0 ? `도토리 ${number(points)}개를 얻었어요.` : undefined} />
        ) : (
          <div className="stat-tile"><dt>최근 12주에 학습한 날</dt><dd className="stat-note">{history.failed ? "불러오지 못했어요." : <Skeleton width={90} height={36} />}</dd></div>
        )}
      </StatTiles>

      <section className="section" aria-labelledby="my-heat-title">
        <SectionHead id="my-heat-title" title="최근 12주" lead="도토리를 하나라도 얻은 날이 학습한 날이에요. 많이 얻은 날일수록 칸이 짙어요." to={WEEKLY_PATH} linkLabel="주간 리포트" />
        {days ? <StudyHeatmap days={days} today={today} />
          : history.failed ? <LoadError message="최근 12주 기록을 불러오지 못했어요." onRetry={history.reload} />
            : <div role="status" aria-busy="true" aria-label="최근 12주 기록을 불러오는 중이에요"><Skeleton height={170} /></div>}
      </section>

      <section className="section" aria-labelledby="my-going-title">
        <SectionHead id="my-going-title" title="과정 진도" to={myTabPath("courses")} linkLabel="과정 모두 보기" />
        {!courses.data ? (
          courses.failed ? <LoadError message="과정 진도를 불러오지 못했어요." onRetry={courses.reload} />
            : <div role="status" aria-busy="true" aria-label="과정 진도를 불러오는 중이에요"><Skeleton height={96} /></div>
        ) : going.length > 0 ? (
          <CourseRows courses={going} level={3} />
        ) : pick ? (
          <StartNotice pick={pick} />
        ) : (
          <Notice tone="good">공개된 과정을 모두 마쳤어요.</Notice>
        )}
      </section>
    </>
  );
}
