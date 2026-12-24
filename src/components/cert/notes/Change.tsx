import type { CertChange } from "../../../api/certNotes";
import Tag from "../../ui/Tag";

/** 앞으로 바뀌는 내용. 지금 기준의 글을 바꾸지 않고 그 아래에 함께 적는다. */
export default function Change({ change }: { change: CertChange | null }) {
  if (!change) return null;
  return <p className="cn-change"><Tag tone="warn">바뀔 내용</Tag> {change.text}</p>;
}
