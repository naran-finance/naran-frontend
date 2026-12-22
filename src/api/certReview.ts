import { request } from "./client";
import type { CertChoiceItem, CertQuestionFormat, CertQuestionItem, CertReference } from "./types";

/** 투운사 문항 검수 계약(omf-docs/contracts/cert-mock-exam.md). 정답이 들어 있어 검수 권한이 있어야 부를 수 있다. */
export type ReviewStatus = "WAITING" | "CHANGED" | "NEEDS_FIX" | "APPROVED";
export type ReviewVerdict = "APPROVED" | "NEEDS_FIX";

export interface ReviewRow {
  id: string;
  unit: string;
  unitName: string;
  topic: string;
  prompt: string;
  status: ReviewStatus;
  reviewedAt: string | null;
}

export interface ReviewPage {
  /** 거르기 전 전체를 센 값 */
  summary: { total: number; waiting: number; changed: number; needsFix: number; approved: number };
  units: { code: string; name: string; subjectName: string; total: number; approved: number }[];
  items: ReviewRow[];
  page: number;
  totalPages: number;
  totalMatched: number;
}

export interface ReviewDetail {
  id: string;
  subjectName: string;
  unitName: string;
  format: CertQuestionFormat;
  difficulty: CertQuestionItem["difficulty"];
  topic: string;
  prompt: string;
  choices: CertChoiceItem[];
  correctChoiceId: string;
  explanation: string;
  keyTakeaway: string;
  lawBasis: string;
  references: CertReference[];
  /** 정답을 프로그램이 따로 계산해 맞춰 본 계산 문항인지 */
  calculation: boolean;
  /** 판정을 보낼 때 그대로 돌려준다. 그사이 문항이 바뀌었으면 서버가 409로 거절한다. */
  contentHash: string;
  status: ReviewStatus;
  /** 최근 것부터 */
  history: { verdict: ReviewVerdict; note: string | null; reviewer: string; createdAt: string; current: boolean }[];
}

export interface ReviewFilter {
  status: ReviewStatus | null;
  unit: string | null;
  find: string | null;
  page: number;
}

const BASE = "/admin/cert/questions";

export const certReviewApi = {
  list: ({ status, unit, find, page }: ReviewFilter) => {
    const query = new URLSearchParams({ page: String(page) });
    if (status) query.set("status", status);
    if (unit) query.set("unit", unit);
    if (find) query.set("q", find);
    return request<ReviewPage>(`${BASE}?${query}`);
  },
  detail: (id: string) => request<ReviewDetail>(`${BASE}/${encodeURIComponent(id)}`),
  review: (id: string, body: { contentHash: string; verdict: ReviewVerdict; note: string | null }) =>
    request<ReviewDetail>(`${BASE}/${encodeURIComponent(id)}/reviews`, { method: "POST", body: JSON.stringify(body) }),
};
