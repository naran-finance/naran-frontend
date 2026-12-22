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
