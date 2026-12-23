import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";

/** 모든 화면이 같이 쓰는 머리. 제목 하나, 필요하면 한 줄 설명과 오른쪽 동작, 상세 화면은 돌아갈 곳. */
export default function PageHead({ title, lead, actions, back }: {
  title: string;
  lead?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
}) {
  return (
    <header className="page-head">
      <div>
        {back && <Link className="page-back" to={back.to}><Icon name="prev" size={18} />{back.label}</Link>}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </header>
  );
}
