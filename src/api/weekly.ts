import { request } from "./client";
import type { WeeklyReport } from "../lib/weekly";

export interface WeeklyResponse {
  /** 첫 리포트가 나오는(나온) 월요일 */
  firstReportOn: string;
  /** 아직 끝난 주가 없으면 null */
  report: WeeklyReport | null;
}

export interface WeeklyMail {
  /** 이 서버에서 메일을 보낼 수 있는지 */
  available: boolean;
  emailVerified: boolean;
  on: boolean;
}

/** 주간 리포트 계약(omf-docs/contracts/mail-and-weekly.md). */
export const weeklyApi = {
  /** week는 보려는 주의 월요일. 주지 않으면 가장 최근에 끝난 주다. */
  report: (week?: string | null) => request<WeeklyResponse>(`/me/weekly${week ? `?week=${encodeURIComponent(week)}` : ""}`),
  mail: () => request<WeeklyMail>("/me/weekly/mail"),
  mailOn: () => request<WeeklyMail>("/me/weekly/mail", { method: "PUT" }),
  mailOff: () => request<WeeklyMail>("/me/weekly/mail", { method: "DELETE" }),
};
