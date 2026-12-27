import { request } from "./client";

/** 공지 계약: omf-docs/contracts/usage-analytics.md 3절 */
export type AnnouncementLevel = "INFO" | "NOTICE" | "URGENT";

export interface Announcement {
  id: number;
  title: string;
  /** 일반 글이다. 태그를 풀지 않고 글자 그대로 보여 준다. */
  body: string;
  level: AnnouncementLevel;
  /** 서비스 안의 주소(/로 시작) */
  linkTo: string | null;
  /** 비어 있으면 바로 보인다 */
  startsAt: string | null;
  /** 비어 있으면 내릴 때까지 보인다 */
  endsAt: string | null;
  /** 화면 맨 위 띠에 올릴지 */
  pinned: boolean;
  createdAt: string;
}

export type AnnouncementDraft = Omit<Announcement, "id" | "createdAt">;

export const announcementsApi = {
  /** 지금 보이는 공지. 보이기 시작한 때가 늦은 것부터 온다. */
  visible: () => request<{ items: Announcement[] }>("/announcements"),
  /** 아직 시작하지 않은 것과 끝난 것까지 모두(운영 화면) */
  list: () => request<{ items: Announcement[] }>("/admin/announcements"),
  create: (draft: AnnouncementDraft) =>
    request<Announcement>("/admin/announcements", { method: "POST", body: JSON.stringify(draft) }),
  update: (id: number, draft: AnnouncementDraft) =>
    request<Announcement>(`/admin/announcements/${id}`, { method: "PUT", body: JSON.stringify(draft) }),
  remove: (id: number) => request<void>(`/admin/announcements/${id}`, { method: "DELETE" }),
};
