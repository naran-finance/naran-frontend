import type { EconEvent } from "../../api/econCalendar";
import { econIcs, icsFileName } from "../../lib/econIcs";

/** 일정을 달력 파일(.ics)로 만들어 내려받게 한다. 서버를 거치지 않고 브라우저 안에서 만든다. */
export function saveIcs(events: EconEvent[]) {
  if (events.length === 0) return;
  const url = URL.createObjectURL(new Blob([econIcs(events, Date.now())], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = icsFileName(events);
  link.click();
  URL.revokeObjectURL(url);
}
