import { request } from "./client";

export interface NotificationItem {
  id: string;
  kind: "COMMENT" | "FEEDBACK_REPLY" | "MODERATION" | "ECON_EVENT";
  title: string;
  body: string | null;
  linkPath: string | null;
  createdAt: string;
  read: boolean;
}

/** 알림함 계약(omf-docs/contracts/community-safety.md). */
export const notificationApi = {
  inbox: () => request<{ unread: number; items: NotificationItem[] }>("/me/notifications"),
  /** 화면을 옮길 때마다 뒤에서 묻는다. 로그인이 끝났어도 여기서 로그인 화면으로 보내지 않는다. */
  unread: () => request<{ unread: number }>("/me/notifications/unread", { skipAuthHandler: true }),
  /** ids를 비우면 모두 읽은 것으로 바꾼다. */
  read: (ids: string[]) =>
    request<{ unread: number }>("/me/notifications/read", { method: "POST", body: JSON.stringify({ ids }) }),
};
