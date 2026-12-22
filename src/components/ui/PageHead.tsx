import type { ReactNode } from "react";

/** 모든 화면이 같이 쓰는 머리. 제목 하나, 필요하면 한 줄 설명과 오른쪽 동작. */
export default function PageHead({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </header>
  );
}
