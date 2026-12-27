import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";

/** 구역 제목. 오른쪽에 더 보러 가는 링크나 고르기 단추를, 아래에 한 줄 설명을 둘 수 있다. */
export default function SectionHead({ title, lead, to, linkLabel = "전체 보기", id, level = 2, children }: {
  title: string;
  lead?: ReactNode;
  /** 더 보러 가는 곳. children과 함께 쓰지 않는다. */
  to?: string;
  linkLabel?: string;
  id?: string;
  level?: 2 | 3;
  /** 제목 오른쪽에 놓을 것(고르기 단추 등) */
  children?: ReactNode;
}) {
  const Heading = level === 3 ? "h3" : "h2";
  return (
    <div className="section-head">
      <Heading id={id}>{title}</Heading>
      {to ? <Link className="section-more" to={to}>{linkLabel}<Icon name="next" size={16} /></Link> : children}
      {lead && <p>{lead}</p>}
    </div>
  );
}
