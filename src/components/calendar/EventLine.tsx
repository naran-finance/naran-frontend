import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { EconEvent } from "../../api/econCalendar";
import { categoryLabel, countryLabel } from "../../content/econCalendar";
import { dayText, eventName, timeLabel, whenOf, type TimeMode } from "../../lib/econCalendar";
import { saveIcs } from "./saveIcs";

/** 일정 한 줄: 시각, 이름, 나라와 종류, 달력 파일 받기. withDay를 주면 시각 앞에 날짜도 적는다. */
export default function EventLine({ event, mode, withDay = false, extra }: {
  event: EconEvent;
  mode: TimeMode;
  withDay?: boolean;
  /** 달력 파일 단추 옆에 놓는 것(전날 알림) */
  extra?: ReactNode;
}) {
  const when = whenOf(event, mode);
  const name = eventName(event);
  return (
    <li className="ec-event" data-testid={`econ-event-${event.id}`}>
      <p className="ec-time">
        {withDay && <time dateTime={when.day}>{dayText(when.day)}</time>}
        <strong>{timeLabel(when)}</strong>
        {mode === "local" && when.time !== null && <small>{when.zone}</small>}
        {when.localDay && <small>현지 날짜</small>}
      </p>
      <div className="ec-what">
        <Link to={`/market/calendar/${event.id}`}>{name}</Link>
        <p>{countryLabel(event.country)}, {categoryLabel(event.category)}, {event.agency}</p>
      </div>
      <div className="ec-acts">
        {extra}
        <button type="button" className="btn btn-secondary btn-small" aria-label={`${name} 달력 파일 받기`} onClick={() => saveIcs([event])}>달력 파일</button>
      </div>
    </li>
  );
}
