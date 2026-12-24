import { percentLabel } from "../../../lib/usageStats";
import { count } from "../text";

export interface ShareRow {
  id: string;
  label: string;
  value: number;
  /** 전체 가운데 비율. 표본이 적어 숨길 때는 null */
  share: number | null;
}

/**
 * 이름, 막대, 숫자가 한 줄인 목록. 막대는 모두 왼쪽 끝(0)에서 시작하고 가장 큰 값이 줄을 다 채운다.
 * 숫자가 줄마다 적혀 있어 표를 따로 두지 않는다.
 */
export default function ShareBars({ label, rows, unit }: { label: string; rows: ShareRow[]; unit: string }) {
  const most = Math.max(1, ...rows.map(row => row.value));
  return (
    <ul className="us-bars us-s1" aria-label={label}>
      {rows.map(row => (
        <li key={row.id}>
          <span className="us-bars-name">{row.label}</span>
          <span className="us-bars-track" aria-hidden="true">{row.value > 0 && <i style={{ width: `${(row.value / most) * 100}%` }} />}</span>
          <strong>{count(row.value, unit)}</strong>
          <span className="us-bars-share">{row.share !== null && percentLabel(row.share)}</span>
        </li>
      ))}
    </ul>
  );
}
