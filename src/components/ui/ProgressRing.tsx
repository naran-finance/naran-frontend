import type { ReactNode } from "react";
import { useInView } from "../../hooks/useInView";
import type { CatTone } from "./tone";

/** 진도 고리. 보일 때 한 번 그려진다. 가운데에는 숫자나 짧은 글을 넣는다. tone을 주지 않으면 진도 색(주황)이다. */
export default function ProgressRing({ value, max = 100, label, size = 72, stroke = 7, tone, children }: {
  value: number;
  max?: number;
  /** 화면 낭독기가 읽는 이름. 예: "과정 진도" */
  label: string;
  size?: number;
  stroke?: number;
  tone?: CatTone;
  children?: ReactNode;
}) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const radius = (size - stroke) / 2;

  return (
    <div
      ref={ref}
      className={`ring${tone ? ` tone-${tone}` : ""}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" focusable="false">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
        {ratio > 0 && (
          <circle
            className="ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={stroke}
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={seen ? 100 - ratio * 100 : 100}
          />
        )}
      </svg>
      {children !== undefined && <span className="ring-label">{children}</span>}
    </div>
  );
}
