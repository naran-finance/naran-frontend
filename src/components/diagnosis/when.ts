import { dayLabel, dayOf, todayKst } from "../../lib/day";

/** 진단한 날. 올해가 아니면 연도까지 적는다. */
export function diagnosedOn(instant: string): string {
  const day = dayOf(instant);
  const year = day.slice(0, 4);
  return year === todayKst().slice(0, 4) ? dayLabel(day) : `${year}년 ${dayLabel(day)}`;
}
