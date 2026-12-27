import { useInView } from "../../hooks/useInView";
import type { CatTone } from "./tone";

/** 진도 막대. 보일 때 한 번 채워지고 값이 바뀌면 부드럽게 따라간다. tone을 주지 않으면 진도 색(주황)이다. */
export default function ProgressBar({ value, max = 100, label, tone, thin = false }: {
  value: number;
  max?: number;
  /** 화면 낭독기가 읽는 이름. 예: "과정 진도" */
  label: string;
  tone?: CatTone;
  /** 목록 안에 넣는 얇은 막대 */
  thin?: boolean;
}) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  return (
    <div
      ref={ref}
      className={`bar-track${thin ? " is-thin" : ""}${tone ? ` tone-${tone}` : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
    >
      <i style={{ width: `${seen ? ratio * 100 : 0}%` }} />
    </div>
  );
}
