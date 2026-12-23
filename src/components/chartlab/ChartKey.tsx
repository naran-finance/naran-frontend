import "../../styles/chart-lab.css";

export interface KeyItem {
  label: string;
  stroke?: string;
  dash?: string;
  /** 면으로 칠한 범위 */
  fill?: string;
  opacity?: number;
  /** 사고판 자리의 세모 */
  shape?: "buy" | "sell";
  /** 날마다 찍은 점 */
  dot?: boolean;
}

/** 차트 아래 범례. 차트와 같은 선 모양과 색을 그대로 보여 준다. */
export default function ChartKey({ items }: { items: KeyItem[] }) {
  return (
    <ul className="cl-key">
      {items.map(item => (
        <li key={item.label}>
          <svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true">
            {item.shape ? <polygon points={item.shape === "buy" ? "10,1 15.5,11 4.5,11" : "10,11 15.5,1 4.5,1"} fill={item.fill} />
              : item.dot ? <circle cx="10" cy="6" r="4.5" fill={item.fill} stroke={item.stroke} strokeWidth="2" />
              : item.fill ? <rect width="20" height="12" rx="2" fill={item.fill} opacity={item.opacity} />
              : <line x2="20" y1="6" y2="6" stroke={item.stroke} strokeWidth="2" strokeDasharray={item.dash} />}
          </svg>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
