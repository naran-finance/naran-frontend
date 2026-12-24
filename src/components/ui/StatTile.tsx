import type { ReactNode } from "react";
import CountUp from "./CountUp";

/** 숫자 타일 여러 개를 묶는 목록. 안에는 StatTile만 넣는다. */
export function StatTiles({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={`stat-tiles${className ? ` ${className}` : ""}`}>{children}</dl>;
}

/** 이름, 큰 숫자, 한 줄 설명. StatTiles 안에 넣는다. countUp을 주면 보일 때 숫자가 올라간다. */
export default function StatTile({ label, value, unit, note, countUp = false }: {
  label: string;
  value: number | string;
  /** 숫자 뒤에 작게 붙는 단위. 예: "개" */
  unit?: string;
  note?: ReactNode;
  countUp?: boolean;
}) {
  return (
    <div className="stat-tile">
      <dt>{label}</dt>
      <dd className="stat-value">
        {typeof value === "number" ? (countUp ? <CountUp value={value} /> : value.toLocaleString("ko-KR")) : value}
        {unit && <small>{unit}</small>}
      </dd>
      {note && <dd className="stat-note">{note}</dd>}
    </div>
  );
}
