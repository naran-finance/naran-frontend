import type { ReviewStatus } from "../../api/certReview";

export const STATUS_LABELS: Record<ReviewStatus, string> = {
  WAITING: "확인 전",
  CHANGED: "내용이 바뀜",
  NEEDS_FIX: "고쳐야 함",
  APPROVED: "확인 끝",
};

export const STATUS_TONES: Record<ReviewStatus, "good" | "warn" | "danger" | undefined> = {
  WAITING: undefined,
  CHANGED: "warn",
  NEEDS_FIX: "danger",
  APPROVED: "good",
};

/** 주소의 ?status=. 비어 있으면 아직 아무도 보지 않은 문항부터, all이면 거르지 않는다. */
export function statusOf(value: string | null): ReviewStatus | null {
  if (value === "all") return null;
  return value !== null && value in STATUS_LABELS ? (value as ReviewStatus) : "WAITING";
}
