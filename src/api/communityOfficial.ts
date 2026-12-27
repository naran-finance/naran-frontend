import { request, type PostCategory } from "./client";

/** 운영 화면에 보이는 운영팀 글. hidden이면 내린 글이라 커뮤니티에 보이지 않는다. */
export interface OfficialPost {
  id: string;
  category: PostCategory;
  title: string;
  body: string;
  authorName: string;
  pinned: boolean;
  hidden: boolean;
  createdAt: string;
  editedAt: string | null;
}

/** 고정한 글이 정한 순서대로 앞에 오고, 나머지는 최신순이다. */
export interface OfficialPosts {
  items: OfficialPost[];
  maxPinned: number;
}

export type OfficialDraft = Pick<OfficialPost, "category" | "title" | "body">;

const BASE = "/admin/community/posts";
const pathOf = (id: string) => `${BASE}/${encodeURIComponent(id)}`;

/**
 * 운영팀 글을 쓰고, 고치고, 내리고, 고정한다(omf-docs/contracts/community-safety.md의 "운영팀 글").
 * 커뮤니티 관리 권한이 있어야 하고, 운영 API를 켠 곳에서만 된다. 표시를 끄면 고정도 풀린다.
 */
export const officialApi = {
  list: () => request<OfficialPosts>(BASE),
  write: (draft: OfficialDraft) => request<OfficialPost>(BASE, { method: "POST", body: JSON.stringify(draft) }),
  edit: (id: string, draft: OfficialDraft) => request<OfficialPost>(pathOf(id), { method: "PUT", body: JSON.stringify(draft) }),
  /** 내리면 고정도 풀린다. 다시 올려도 고정은 따로 한다. */
  hide: (id: string, hidden: boolean) => request<OfficialPost>(`${pathOf(id)}/hidden`, { method: "PUT", body: JSON.stringify({ hidden }) }),
  /** 고정할 글을 위에서부터 보낸다. 빠진 글은 고정이 풀린다. */
  pin: (ids: string[]) => request<OfficialPosts>(`${BASE}/pinned`, { method: "PUT", body: JSON.stringify({ ids }) }),
  mark: (postId: string, official: boolean, pinned: boolean) =>
    request<{ id: string; isOfficial: boolean; pinned: boolean }>(`${pathOf(postId)}/official`, {
      method: "PUT",
      body: JSON.stringify({ official, pinned }),
    }),
};
