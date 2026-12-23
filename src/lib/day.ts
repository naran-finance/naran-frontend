/** 날짜는 모두 한국 시간 기준 YYYY-MM-DD 문자열로 다룬다. 한국은 서머타임이 없어 9시간을 더하면 된다. */
export function todayKst(now = Date.now()): string {
  return new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** 월요일이 0, 일요일이 6. */
export function weekdayIndex(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function dayLabel(day: string, withWeekday = false): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("ko-KR", {
    timeZone: "UTC", month: "long", day: "numeric", ...(withWeekday ? { weekday: "long" } : {}),
  });
}

/** 서버가 준 시각(ISO)이 한국에서 며칠인지 */
export const dayOf = (instant: string) => todayKst(Date.parse(instant));

/** 오후 3:24. 브라우저에 따라 "오후" 대신 "PM"이 나오기도 해서 직접 적는다. */
export function clockLabel(instant: string): string {
  const [hour, minute] = new Date(Date.parse(instant) + 9 * 3_600_000).toISOString().slice(11, 16).split(":");
  return `${Number(hour) < 12 ? "오전" : "오후"} ${Number(hour) % 12 || 12}:${minute}`;
}

/** 서버가 준 시각을 읽기 좋게. 오늘과 어제는 시각까지, 그 전은 날짜만 보여 준다. */
export function whenLabel(instant: string): string {
  const day = dayOf(instant);
  const today = todayKst();
  if (day === today) return `오늘 ${clockLabel(instant)}`;
  if (day === addDays(today, -1)) return `어제 ${clockLabel(instant)}`;
  return day.slice(0, 4) === today.slice(0, 4) ? dayLabel(day) : day.replaceAll("-", ".");
}
