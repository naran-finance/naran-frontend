import Plot from "../replay/Plot";
import { ticks } from "../../lib/chart";
import type { Round } from "./round";

const FARTHEST = 15;
const text = (value: number) => value.toLocaleString("ko-KR", { maximumFractionDigits: 1 });

/**
 * 지금 가격을 100으로 바꿔 그린 차트.
 * 답을 고르기 전에는 가려진 값이 눈금 범위와 설명 문장에도 들어가지 않게, 보이는 구간만으로 모두 계산한다.
 */
export default function RoundChart({ round: { points, split }, days, open, average }: {
  round: Round;
  /** 몇 거래일 뒤를 맞히는지 */
  days: number;
  open: boolean;
  average: boolean;
}) {
  const scale = 100 / points[split].close;
  const shown = points.slice(0, open ? split + days + 1 : split + 1).map((point, index) => ({ x: index - split, y: point.close * scale }));
  const past = shown.slice(0, split + 1);
  const future = shown.slice(split);
  const last = future[future.length - 1];
  const averages = past.slice(19).map((point, index) => ({ x: point.x, y: past.slice(index, index + 20).reduce((sum, item) => sum + item.y, 0) / 20 }));

  const range: [number, number] = [Math.min(...shown.map(point => point.y)) * 0.985, Math.max(...shown.map(point => point.y)) * 1.015];
  const farthest = Math.min(FARTHEST, points.length - 1 - split);
  const heights = past.map(point => point.y);
  const byDay = new Map(shown.map(point => [point.x, point.y]));
  const read = (x: number) => `${x < 0 ? `${-x}일 전` : x === 0 ? "지금" : `${x}일 뒤`} ${text(byDay.get(x) ?? 100)}`;

  return (
    <Plot
      label={`지금 가격을 100으로 본 지난 ${split}거래일 차트. 처음 ${text(heights[0])}, 가장 높을 때 ${text(Math.max(...heights))}, 가장 낮을 때 ${text(Math.min(...heights))}. ${open ? `${days}거래일 뒤 ${text(last.y)}.` : "그 뒤는 가려져 있어요."}`}
      x={[-split, farthest]}
      y={range}
      lines={[
        ...(average ? [{ kind: "soft" as const, points: averages }] : []),
        { kind: "main", points: past },
        ...(open ? [{ kind: last.y >= 100 ? "up" as const : "down" as const, points: future }] : []),
      ]}
      xTicks={[
        { at: -split, label: `${split}일 전`, align: "start" },
        { at: 0, label: "지금", align: "end" },
        { at: days, label: `${days}일 뒤`, align: days === farthest ? "end" : undefined },
      ]}
      yTicks={ticks(...range).map(value => ({ at: value, label: text(value) }))}
      base={open ? 100 : undefined}
      hidden={open ? undefined : [0, days]}
      marks={[{ at: 0 }]}
      spots={[{ kind: "main", x: 0, y: 100 }, ...(open ? [{ kind: "main" as const, ...last }] : [])]}
      rest="지금 가격을 100으로 바꿔 그렸어요."
      read={read}
    />
  );
}
