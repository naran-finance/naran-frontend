import { request } from "./client";

export type ContentType = "POST" | "COMMENT" | "CHAT";
export type ReportReason = "AD" | "ABUSE" | "PRIVACY" | "FALSE_INFO" | "ILLEGAL" | "OTHER";

export interface BlockedMember {
  id: string;
  name: string;
  createdAt: string;
}

/** 신고와 차단 계약(omf-docs/contracts/community-safety.md). 글쓴이의 회원 번호는 받지 않으므로 글을 가리켜 차단한다. */
export const safetyApi = {
  /** 신고한 글은 곧바로 보이지 않게 되어 뒤에 따로 차단할 수 없다. 함께 차단하려면 block을 켠다. */
  report: (targetType: ContentType, targetId: string, reason: ReportReason, detail: string, block: boolean) =>
    request<{ alreadyReported: boolean }>("/community/reports", {
      method: "POST",
      body: JSON.stringify({ targetType, targetId, reason, detail: detail || undefined, block }),
    }),
  blocks: () => request<{ items: BlockedMember[] }>("/community/blocks"),
  block: (targetType: ContentType, targetId: string) =>
    request<BlockedMember>("/community/blocks", { method: "POST", body: JSON.stringify({ targetType, targetId }) }),
  unblock: (id: string) => request<void>(`/community/blocks/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
