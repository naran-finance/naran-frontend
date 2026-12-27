import { Link } from "react-router-dom";
import { econCalendarApi } from "../../api/econCalendar";
import { useLoad } from "../../hooks/useLoad";
import Icon from "../Icon";
import { useEconReminders } from "../../hooks/useEconReminders";
import { rangeLabel, thisWeek, weekEnd, weekStart } from "../../lib/econCalendar";
import Notice from "../ui/Notice";
import EventLine from "./EventLine";
import RemindButton from "./RemindButton";
import "../../styles/econ-calendar.css";

/**
 * 이번 주에 남은 경제 일정 한 조각. 시장 화면과 회원 홈에 놓는다.
 * 이번 주에 일정이 없거나 일정을 받지 못했으면 자리를 차지하지 않는다.
 */
export default function ThisWeek({ level = 2 }: { level?: 2 | 3 }) {
  const { data } = useLoad("econ-calendar", econCalendarApi.calendar);
  const reminders = useEconReminders();
  const events = data ? thisWeek(data.events, data.today) : [];
  if (!data || events.length === 0) return null;
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section className="section ec-this" aria-labelledby="ec-this-title" data-testid="econ-this-week">
      <div className="section-head">
        <Heading id="ec-this-title">이번 주 경제 일정</Heading>
        <Link className="section-more" to="/market/calendar">앞으로의 일정 모두 보기<Icon name="next" size={16} /></Link>
        <p>{rangeLabel(weekStart(data.today), weekEnd(data.today))}에 남은 발표예요. 한국 시각으로 적었어요.</p>
      </div>
      <ul className="ec-events is-list">{events.map(event => <EventLine key={event.id} event={event} mode="kst" withDay extra={<RemindButton event={event} reminders={reminders} small />} />)}</ul>
      {reminders.error && <Notice tone="danger">{reminders.error}</Notice>}
    </section>
  );
}
