import { dayOf, todayKst } from "../../lib/day";

const SEOUL = { timeZone: "Asia/Seoul" } as const;

export const count = (value: number, unit = "") => `${value.toLocaleString("ko-KR")}${unit}`;

/** 2026. 12. 21. 15:24. 기록을 맞춰 볼 때 쓰므로 오래된 것도 시각까지 적는다. */
export const stampLabel = (instant: string) =>
  new Date(instant).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", ...SEOUL });

/** 오늘, 어제, 5일 전. 한 달이 넘으면 날짜로 적는다. */
export function agoLabel(instant: string): string {
  const days = Math.round((Date.parse(todayKst()) - Date.parse(dayOf(instant))) / 86_400_000);
  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  return days <= 30 ? `${days}일 전` : new Date(instant).toLocaleDateString("ko-KR", SEOUL);
}
