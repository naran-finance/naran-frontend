import { request } from "./client";

export type FeedbackKind = "BUG" | "SUGGESTION" | "INQUIRY" | "AD";

export interface MyFeedback {
  id: string;
  kind: FeedbackKind;
  kindLabel: string;
  pagePath: string | null;
  message: string;
  createdAt: string;
  replyBody: string | null;
  repliedAt: string | null;
}

/** 의견 보내기 계약(omf-docs/contracts/feedback.md). 회원의 이름과 이메일은 서버가 계정에서 읽는다. */
export const feedbackApi = {
  send: (body: { kind: FeedbackKind; message: string; pagePath?: string; senderEmail?: string }) =>
    request<{ id: string; createdAt: string }>("/inquiries", { method: "POST", body: JSON.stringify(body) }),
  mine: () => request<{ items: MyFeedback[] }>("/me/inquiries"),
};
