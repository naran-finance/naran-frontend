import { Link } from "react-router-dom";
import type { DailyStats } from "../../api/daily";
import { progressApi } from "../../api/progress";
import { useAuth } from "../../context/AuthContext";
import { useProgress } from "../../context/ProgressContext";
import { useLoad } from "../../hooks/useLoad";
import { withThisWeek } from "../../lib/progress";
import StudyHeatmap from "../progress/StudyHeatmap";
import { Skeleton } from "../Skeleton";
import StreakCalendar from "./StreakCalendar";

/**
 * 회원의 학습 기록. 연속 학습일과 최근 12주를 도토리 기준으로 보여 준다. 홈, 내 학습과 같은 숫자다.
 * 진도를 받지 못하면 오늘의 학습만으로 센 기록을 대신 보여 준다.
 */
export default function DailyRecord({ stats, today }: { stats: DailyStats | null; today: string }) {
  const userId = useAuth().user?.id ?? null;
  const { summary, failed } = useProgress();
  const history = useLoad(userId, () => progressApi.history());

  if (!summary) {
    if (failed && stats) return <StreakCalendar stats={stats} today={today} />;
    return <div role="status" aria-busy="true" aria-label="학습 기록을 불러오는 중입니다"><Skeleton height={190} /></div>;
  }
  const { streak } = summary;
  const fresh = streak.current === 0 && streak.longest === 0;
  return (
    <div>
      {fresh ? (
        <>
          <p className="streak-now">오늘이 첫날이에요</p>
          <p className="streak-meta">첫 문제를 풀면 오늘 칸이 채워져요.</p>
        </>
      ) : (
        <>
          <p className="streak-now"><strong>{streak.current}</strong>일 연속</p>
          <p className="streak-meta">
            {streak.doneToday ? "오늘도 이어 갔어요." : streak.current > 0 ? "오늘 풀면 하루가 더해져요." : "오늘 풀면 다시 1일부터 이어져요."}
            {streak.longest > streak.current ? ` 가장 길게는 ${streak.longest}일이에요.` : ""}
          </p>
        </>
      )}
      {history.data ? <StudyHeatmap days={withThisWeek(history.data.days, summary.week.days)} today={today} compact />
        : history.failed ? <p className="streak-meta">최근 12주 기록을 불러오지 못했어요.</p>
          : <Skeleton height={130} />}
      <p className="daily-record-more"><Link to="/me">내 학습에서 자세히 보기</Link></p>
    </div>
  );
}
