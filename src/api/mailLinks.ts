import { request } from "./client";
import type { MailFrequency } from "../lib/mailFrequency";

/** 메일의 끄기 링크가 가리키는 알림 하나. 누구의 것인지는 서버가 알려 주지 않는다. */
export interface MailLink {
  kind: "STUDY_REMINDER" | "WEEKLY_REPORT";
  on: boolean;
  /** 꺼져 있을 때 이 화면에서 바로 다시 켤 수 있는지 */
  resumable: boolean;
  /** 간격을 고를 수 없는 메일이면 null */
  frequency: MailFrequency | null;
  hour: number | null;
}

const post = (path: string, body: object) => request<MailLink>(path, { method: "POST", body: JSON.stringify(body), skipAuthHandler: true });

/** 로그인 없이 알림 메일을 끄는 링크 계약(omf-docs/contracts/mail-and-weekly.md). */
export const mailLinkApi = {
  read: (token: string) => post("/mail/links/read", { token }),
  change: (token: string, on: boolean, frequency?: MailFrequency) => post("/mail/links/change", { token, on, frequency }),
};
