/** 학습 알림을 얼마나 자주 받을지. 서버의 MailFrequency와 같은 값이다. */
export type MailFrequency = "DAILY" | "THREE_A_WEEK" | "WEEKLY";

export const FREQUENCIES: { value: MailFrequency; label: string; days: string }[] = [
  { value: "DAILY", label: "매일", days: "매일" },
  { value: "THREE_A_WEEK", label: "주 3번", days: "월, 수, 금요일" },
  { value: "WEEKLY", label: "주 1번", days: "월요일" },
];

export const hourLabel = (hour: number) => (hour < 12 ? `오전 ${hour}시` : `오후 ${hour === 12 ? 12 : hour - 12}시`);

/** 예: "매일 오후 8시", "월, 수, 금요일 오전 7시" */
export function scheduleLabel(frequency: MailFrequency | null, hour: number | null): string {
  const days = FREQUENCIES.find(item => item.value === frequency)?.days ?? "월요일";
  return hour === null ? days : `${days} ${hourLabel(hour)}`;
}
