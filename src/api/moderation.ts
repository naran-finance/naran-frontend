import { request } from "./client";
import type { ContentType, ReportReason } from "./communitySafety";

/** 신고된 글, 댓글, 대화 하나. 같은 것에 들어온 신고는 서버가 모아서 준다. */
export interface ReportedItem {
  targetType: ContentType;
  typeLabel: string;
  targetId: string;
  /** 글이거나 댓글이면 그 글, 대화면 null */
  postId: string | null;
  title: string | null;
  body: string;
  /** 탈퇴했으면 null */
  authorId: string | null;
  authorName: string;
  authorEmail: string | null;
  restricted: boolean;
  hidden: boolean;
  /** REPORTS는 신고가 모여 자동으로, OPERATOR는 운영자가 가린 것 */
  hiddenBy: "REPORTS" | "OPERATOR" | null;
  writtenAt: string;
  reports: number;
  reasons: { reason: ReportReason; label: string; count: number }[];
  /** 신고한 사람이 적은 설명 */
  details: string[];
  lastReportedAt: string | null;
  resolution: "HIDDEN" | "KEPT" | null;
  resolvedAt: string | null;
}

export interface Restriction {
  userId: string;
  name: string;
  email: string | null;
  until: string;
  reason: string;
  createdAt: string;
}

/** 운영자의 신고 처리 계약(omf-docs/contracts/community-safety.md) */
export const moderationApi = {
  reports: (waiting: boolean) => request<{ items: ReportedItem[] }>(`/admin/community/reports?waiting=${waiting}`).then(data => data.items),
  /** @param message 쓴 사람에게 알림으로 보일 말 */
  resolve: (item: ReportedItem, resolution: "HIDDEN" | "KEPT", message: string) =>
    request<void>("/admin/community/reports/resolve", {
      method: "POST",
      body: JSON.stringify({ targetType: item.targetType, targetId: item.targetId, resolution, message: message || undefined }),
    }),
  restrictions: () => request<{ items: Restriction[] }>("/admin/community/restrictions").then(data => data.items),
  restrict: (userId: string, days: number, reason: string) =>
    request<void>("/admin/community/restrictions", { method: "POST", body: JSON.stringify({ userId, days, reason }) }),
  lift: (userId: string) => request<void>(`/admin/community/restrictions/${encodeURIComponent(userId)}`, { method: "DELETE" }),
};
