import { useState } from "react";
import type { ActivityItem } from "../../api/security";
import { whenLabel } from "../../lib/day";

const SHORT = 5;

/** 로그인과 비밀번호 변경처럼 계정에서 일어난 일. 90일 동안 남는다. */
export default function ActivitySetting({ items }: { items: ActivityItem[] }) {
  const [all, setAll] = useState(false);

  return (
    <section className="set-row">
      <h3>최근 보안 활동</h3>
      <div className="set-body">
        {items.length === 0 && <p className="set-hint">아직 남은 활동이 없어요.</p>}
        {items.length > 0 && (
          <ul className="set-activity">
            {items.slice(0, all ? undefined : SHORT).map((item, index) => (
              <li key={`${item.at}-${index}`}>
                <strong>{item.label}</strong>
                <span>{[whenLabel(item.at), item.device, item.detail].filter(Boolean).join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
        {items.length > SHORT && !all && (
          <div className="set-actions"><button type="button" className="btn btn-secondary btn-small" onClick={() => setAll(true)}>{items.length - SHORT}개 더 보기</button></div>
        )}
      </div>
    </section>
  );
}
