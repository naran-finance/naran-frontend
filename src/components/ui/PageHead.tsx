import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";

/**
 * 모든 화면이 같이 쓰는 머리. 제목 하나, 필요하면 한 줄 설명과 오른쪽 동작.
 * 상세 화면은 돌아갈 곳(back)을, 여러 단계 아래의 화면은 지나온 길(trail)을 준다. 둘을 함께 쓰지 않는다.
 */
export default function PageHead({ title, lead, actions, back, trail }: {
  title: string;
  lead?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
  /** 위 화면부터 차례로. 지금 화면은 넣지 않는다. */
  trail?: { to: string; label: string }[];
}) {
  return (
    <header className="page-head">
      <div>
        {trail && trail.length > 0 && (
          <nav className="page-trail" aria-label="지금 화면의 위치">
            <ol>
              {trail.map(step => <li key={step.to}><Link to={step.to}>{step.label}</Link><Icon name="next" size={14} /></li>)}
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
        )}
        {back && <Link className="page-back" to={back.to}><Icon name="prev" size={18} />{back.label}</Link>}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </header>
  );
}
