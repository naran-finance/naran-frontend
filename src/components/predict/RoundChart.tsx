import Plot from "../replay/Plot";
import { ticks } from "../../lib/chart";
import { HORIZONS } from "./round";

const FARTHEST = Math.max(...HORIZONS);
const text = (value: number) => value.toLocaleString("ko-KR", { maximumFractionDigits: 1 });

/** 지금 가격을 100으로 바꿔 그린 차트. 뒤 구간은 답을 보낸 뒤에야 서버에서 온다. */
export default function RoundChart({ values, closes, days, average }: {
  /** 지금(100)까지의 값 */
  values: number[];
  /** 지금부터 맞힌 날까지의 실제 종가. 답을 고르기 전에는 없다. */
  closes?: number[];
  /** 몇 거래일 뒤를 맞히는지 */
  days: number;
  average: boolean;
}) {
  const split = values.length - 1;
  const past = values.map((y, index) => ({ x: index - split, y }));
  const future = (closes ?? []).map((close, index, all) => ({ x: index, y: (close / all[0]) * 100 }));
  const open = future.length > 0;
  const shown = [...past, ...future.slice(1)];
  const last = shown[shown.length - 1];
  const averages = past.slice(19).map((point, index) => ({ x: point.x, y: past.slice(index, index + 20).reduce((sum, item) => sum + item.y, 0) / 20 }));

  const range: [number, number] = [Math.min(...shown.map(point => point.y)) * 0.985, Math.max(...shown.map(point => point.y)) * 1.015];
  const heights = past.map(point => point.y);
  const byDay = new Map(shown.map(point => [point.x, point.y]));
  const read = (x: number) => `${x < 0 ? `${-x}일 전` : x === 0 ? "지금" : `${x}일 뒤`} ${text(byDay.get(x) ?? 100)}`;

  return (
    <Plot
      label={`지금 가격을 100으로 본 지난 ${split}거래일 차트. 처음 ${text(heights[0])}, 가장 높을 때 ${text(Math.max(...heights))}, 가장 낮을 때 ${text(Math.min(...heights))}. ${open ? `${days}거래일 뒤 ${text(last.y)}.` : "그 뒤는 가려져 있어요."}`}
      x={[-split, FARTHEST]}
      y={range}
      lines={[
        ...(average ? [{ kind: "soft" as const, points: averages }] : []),
        { kind: "main", points: past },
        ...(open ? [{ kind: last.y >= 100 ? "up" as const : "down" as const, points: future }] : []),
      ]}
      xTicks={[
        { at: -split, label: `${split}일 전`, align: "start" },
        { at: 0, label: "지금", align: "end" },
        { at: days, label: `${days}일 뒤`, align: days === FARTHEST ? "end" : undefined },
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
