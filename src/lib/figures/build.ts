import type { Row, RowsScene, Seg, Tone } from "./types.ts";

export const seg = (from: number, to: number, tone: Tone, name?: string, soft?: boolean): Seg => ({ from, to, tone, ...(name ? { name } : {}), ...(soft ? { soft } : {}) });

/** 0에서 값까지 뻗는 막대 한 줄 */
export const bar = (label: string, value: number, tone: Tone, text: string, more: Partial<Row> = {}): Row => ({ label, value: text, segs: [seg(0, value, tone)], ...more });

export const rowsOf = (min: number, max: number, list: Row[], more: Partial<RowsScene> = {}): RowsScene => ({ kind: "rows", min, max, rows: list, ...more });

export interface FallStep {
  label: string;
  /** 첫 줄에서는 처음 값, 그 뒤로는 더하거나(+) 빼는(-) 값 */
  delta?: number;
  /** 그때까지 남은 값을 보여 주는 줄 */
  total?: boolean;
  tone?: Tone;
}

/**
 * 폭포(다리): 처음 값에서 차례로 빼고 더해 끝에 남는 값까지 한 줄씩 그린다.
 * 빼는 줄은 내림 색, 더하는 줄은 오름 색이고 값 앞에 부호를 붙인다. shown보다 뒤의 줄은 흐리게 둔다(한 줄씩 넘기기).
 */
export function fall(steps: FallStep[], text: (value: number) => string, shown = steps.length): { rows: Row[]; end: number; min: number; max: number } {
  let running = 0;
  let min = 0;
  let max = 0;
  const rows = steps.map((step, index): Row => {
    const dim = index >= shown;
    if (index === 0 || step.total) {
      if (index === 0) running = step.delta ?? 0;
      min = Math.min(min, running);
      max = Math.max(max, running);
      return { label: step.label, value: text(running), segs: [seg(0, running, step.tone ?? (index === 0 ? "quiet" : "a"))], strong: step.total === true && index === steps.length - 1 && !dim, dim };
    }
    const delta = step.delta ?? 0;
    const before = running;
    running += delta;
    min = Math.min(min, running);
    max = Math.max(max, running);
    return { label: step.label, value: `${delta > 0 ? "+" : delta < 0 ? "-" : ""}${text(Math.abs(delta))}`, segs: [seg(before, running, step.tone ?? (delta < 0 ? "down" : "up"))], dim };
  });
  return { rows, end: running, min, max };
}

/** 표준정규분포에서 아래쪽 5%가 시작되는 곳. "스무 번에 한 번쯤 나오는 나쁜 경우"에 쓴다. */
export const BAD = 1.645;
