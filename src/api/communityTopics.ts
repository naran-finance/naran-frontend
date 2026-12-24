import { ApiError, request } from "./client";
import type { TopicKey, TopicType } from "../lib/communityTopic";

export interface TopicPostLine {
  id: string;
  title: string;
  commentCount: number;
  createdAt: string;
}

/** 주제 하나에 묶인 글. 수와 최근 글은 보는 사람에게 보이는 것만 센다. */
export interface TopicSummary {
  type: TopicType;
  key: string;
  /** 지금의 주제 이름. 서버가 채운다. */
  label: string;
  total: number;
  /** 최근 글. 세 줄까지 */
  recent: TopicPostLine[];
}

/** 주제 계약(omf-docs/contracts/community-safety.md의 "주제") */
export const topicsApi = {
  /** 지금 없는 주제(없는 slug, 공개하지 않은 용어)는 통신 실패와 구분해 알린다. */
  summary: async ({ type, key }: TopicKey) => {
    try {
      return await request<TopicSummary>(`/community/topics/${type}/${encodeURIComponent(key)}`);
    } catch (reason) {
      if (reason instanceof ApiError && (reason.status === 404 || reason.status === 400)) return "missing" as const;
      throw reason;
    }
  },
};
