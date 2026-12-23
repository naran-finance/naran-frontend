import Tag from "../ui/Tag";
import { isPublic, type Publishable } from "./publish";

/** 공개 중이고 초안도 없으면 알릴 것이 없다. full이면 공개 중이라는 것도 적는다. */
export default function StateTags({ item, full }: { item: Publishable; full?: boolean }) {
  if (!full && isPublic(item) && !item.hasDraft) return null;
  return (
    <span className="ad-tags">
      {isPublic(item) ? full && <Tag tone="good">공개</Tag> : <Tag>비공개</Tag>}
      {item.hasDraft && <Tag tone="warn">게시할 초안</Tag>}
    </span>
  );
}
