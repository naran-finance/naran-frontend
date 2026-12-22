import { Link } from "react-router-dom";
import { certPlanApi } from "../../../api/certPlan";
import { useLoad } from "../../../hooks/useLoad";
import LoadError from "../../LoadError";
import { PageSkeleton } from "../../Skeleton";
import DayColumns from "./DayColumns";
import MockHistory from "./MockHistory";
import PlanSummary from "./PlanSummary";
import UnitProgress from "./UnitProgress";
import "../../../styles/cert-status.css";

/** 시험까지 남은 날, 최근에 푼 양, 단원별 진도, 모의고사 성적을 한 화면에 모은다. */
export default function StudyStatus({ isAuthenticated, onOpenExam }: { isAuthenticated: boolean; onOpenExam: () => void }) {
  const { data, failed, reload } = useLoad(isAuthenticated ? "cert-plan" : null, certPlanApi.status);

  if (!isAuthenticated) return (
    <div className="ct-tab">
      <div className="empty">
        <p>로그인하면 시험까지 남은 날, 단원별 진도, 모의고사 성적을 여기에 모아 드려요.</p>
        <Link className="btn btn-primary" to="/login" state={{ from: "/academy/cert-lab?tab=status" }}>로그인</Link>
      </div>
    </div>
  );
  if (failed && !data) return <div className="ct-tab"><LoadError message="공부한 기록을 불러오지 못했어요." onRetry={reload} /></div>;
  if (!data) return <div className="ct-tab"><PageSkeleton variant="article" label="공부한 기록을 불러오는 중입니다" /></div>;
  return (
    <div className="ct-tab">
      <PlanSummary status={data} onSaved={reload} />
      <DayColumns days={data.days} goal={data.today.dailyGoal} />
      <UnitProgress units={data.units} />
      <MockHistory mocks={data.mocks} criteria={data.criteria} onOpenExam={onOpenExam} />
    </div>
  );
}
