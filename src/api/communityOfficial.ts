import { request } from "./client";

/**
 * 운영팀 글 표시와 고정(omf-docs/contracts/community-safety.md의 "운영팀 글").
 * 커뮤니티 관리 권한이 있어야 하고, 운영 API를 켠 곳에서만 된다. 표시를 끄면 고정도 풀린다.
 */
export const officialApi = {
  mark: (postId: string, official: boolean, pinned: boolean) =>
    request<{ id: string; isOfficial: boolean; pinned: boolean }>(`/admin/community/posts/${encodeURIComponent(postId)}/official`, {
      method: "PUT",
      body: JSON.stringify({ official, pinned }),
    }),
};
