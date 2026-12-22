import type { AdminInquiry } from "../../api/types";
import Tag from "../ui/Tag";
import { reached } from "./inquiry";

/** 의견의 지금 상태. brief면 이미 상태로 거른 목록이라 전하지 못한 답만 표시한다. */
export default function InquiryTag({ item, brief }: { item: AdminInquiry; brief?: boolean }) {
  if (item.status === "REPLIED" && !reached(item)) return <Tag tone="danger">답을 전하지 못함</Tag>;
  if (brief) return null;
  if (item.status === "PENDING") return <Tag tone="warn">답하지 않음</Tag>;
  return item.status === "REPLIED" ? <Tag tone="good">답함</Tag> : <Tag>보관</Tag>;
}
