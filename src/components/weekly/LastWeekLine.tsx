import { Link } from "react-router-dom";
import { weeklyApi } from "../../api/weekly";
import { useLoad } from "../../hooks/useLoad";
import { WEEKLY_PATH, isLookBackDay } from "../../lib/weekly";
import Icon from "../Icon";

/** 월요일과 화요일의 홈에 나오는 한 줄. 지난주에 한 것이 없거나 받지 못했으면 아무것도 보여 주지 않는다. */
export default function LastWeekLine({ userId, today }: { userId: string; today: string }) {
  const { data } = useLoad(isLookBackDay(today) ? `${userId} ${today}` : null, () => weeklyApi.report());
  if (!data?.report?.studied) return null;
  return (
    <p className="mh-goal-line">
      <Icon name="calendar" size={18} />
      <span>{data.report.headline} <Link to={WEEKLY_PATH}>지난주 돌아보기</Link></span>
    </p>
  );
}
