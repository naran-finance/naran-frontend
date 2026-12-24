import type { EconEvent } from "../api/econCalendar";
import { kindCopy } from "../content/econCalendar.ts";
import { eventName, whenLine } from "./econCalendar.ts";
import { icsCalendar, type IcsItem } from "./ics.ts";

/** 경제 일정을 달력 파일로 바꾼다. 달력에는 무엇을 발표하는지와 공식 주소만 적고, 예상치는 적지 않는다. */

/** 발표는 한순간이라 달력에는 30분짜리로 적는다. */
const MINUTES = 30;

export function icsItem(event: EconEvent): IcsItem {
  const copy = kindCopy(event.kind);
  const lines = [
    copy ? copy.what.join(" ") : "",
    whenLine(event, "kst"),
    event.time === null ? "" : `현지 시각: ${event.zoneName} ${event.date} ${event.time}`,
    event.note ?? "",
    `발표를 볼 곳: ${event.releaseUrl}`,
    `일정을 확인한 곳: ${event.sourceUrl} (${event.verifiedOn}에 확인)`,
    "기관이 일정을 바꾸면 이 파일은 따라 바뀌지 않아요. 중요한 날은 공식 화면에서 다시 확인해 주세요.",
  ].filter(Boolean);
  return {
    uid: `${event.id}@econ-calendar.naran`,
    summary: eventName(event),
    description: lines.join("\n"),
    url: event.releaseUrl,
    startsAt: event.startsAt,
    day: event.kstDate,
    minutes: MINUTES,
  };
}

export const econIcs = (events: EconEvent[], stamp: number) => icsCalendar(events.map(icsItem), "경제 일정", stamp);

/** 내려받는 파일 이름. 하나면 그 일정의 이름으로, 여럿이면 묶음 이름으로 */
export const icsFileName = (events: EconEvent[]) => (events.length === 1 ? `econ-${events[0].id}.ics` : "econ-calendar.ics");
