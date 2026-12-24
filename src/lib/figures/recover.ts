import { man, num, pct, signedPct } from "./format.ts";
import type { Model } from "./types.ts";

/** 잃은 뒤 본전까지 필요한 수익률. 50%를 잃으면 100%가 올라야 한다. */
export const needed = (drop: number) => (drop >= 100 ? Infinity : (drop / (100 - drop)) * 100);

/** 낙폭과 회복: 떨어진 폭을 밀면 남은 돈과 본전까지 올라야 할 폭이 함께 바뀐다. */
export const need: Model = vals => {
  const drop = num(vals, "drop", 50);
  const start = num(vals, "start", 100);
  const left = start * (1 - drop / 100);
  const up = needed(drop);
  return {
    scene: {
      kind: "rows",
      min: 0,
      max: start,
      big: { label: "본전까지 필요한 수익률", value: signedPct(up, 0), tone: "up" },
      rows: [
        { label: "처음", value: man(start), segs: [{ from: 0, to: start, tone: "quiet" }] },
        { label: `${pct(drop, 0)} 떨어진 뒤`, value: man(left), segs: [{ from: 0, to: left, tone: "quiet" }, { from: left, to: start, tone: "down", name: `잃은 돈 ${man(start - left)}`, soft: true }] },
        { label: "본전까지", value: signedPct(up, 0), strong: true, segs: [{ from: 0, to: left, tone: "quiet" }, { from: left, to: start, tone: "up", name: `남은 ${man(left)}이 ${pct(up, 0)} 올라야 해요` }] },
      ],
    },
    sentence: `${pct(drop, 0)} 떨어지면 남은 ${man(left)}이 ${pct(up, 0)} 올라야 본전이에요. 떨어진 폭보다 올라야 할 폭이 더 커요.`,
    table: {
      head: ["떨어진 폭", "남은 돈", "본전까지 필요한 수익률"],
      rows: [10, 20, 30, 40, 50, 60, 70, 80].map(value => [`-${pct(value, 0)}`, man(start * (1 - value / 100)), signedPct(needed(value), 0)]),
    },
  };
};
