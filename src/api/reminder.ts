import { request } from "./client";
import type { MailFrequency } from "../lib/mailFrequency";

export interface Reminder {
  /** 이 서버에서 메일을 보낼 수 있는지 */
  available: boolean;
  emailVerified: boolean;
  /** 한국 시간 6~23시. 꺼져 있으면 null */
  hour: number | null;
  /** 꺼져 있으면 null */
  frequency: MailFrequency | null;
}

/** 학습 알림 메일 계약(omf-docs/contracts/cert-study-plan.md). */
export const reminderApi = {
  get: () => request<Reminder>("/me/reminder"),
  turnOn: (hour: number, frequency: MailFrequency) => request<Reminder>("/me/reminder", { method: "PUT", body: JSON.stringify({ hour, frequency }) }),
  turnOff: () => request<Reminder>("/me/reminder", { method: "DELETE" }),
};
