import { axisOf, man, num, pct, range, signedPct } from "./format.ts";
import type { Model, Pt } from "./types.ts";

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
      big: { label: "본전까지 필요한 수익률", value: signedPct(up), tone: "up" },
      rows: [
        { label: "처음", value: man(start), segs: [{ from: 0, to: start, tone: "quiet" }] },
        { label: `${pct(drop, 0)} 떨어진 뒤`, value: man(left), segs: [{ from: 0, to: left, tone: "quiet" }, { from: left, to: start, tone: "down", name: `잃은 돈 ${man(start - left)}`, soft: true }] },
        { label: "본전까지", value: signedPct(up), strong: true, segs: [{ from: 0, to: left, tone: "quiet" }, { from: left, to: start, tone: "up", name: `남은 ${man(left)}이 ${pct(up)} 올라야 해요` }] },
      ],
    },
    sentence: `${pct(drop, 0)} 떨어지면 남은 ${man(left)}이 ${pct(up)} 올라야 본전이에요. 떨어진 폭보다 올라야 할 폭이 더 커요.`,
    table: {
      head: ["떨어진 폭", "남은 돈", "본전까지 필요한 수익률"],
      rows: [10, 20, 30, 40, 50, 60, 70, 80].map(value => [`-${pct(value, 0)}`, man(start * (1 - value / 100)), signedPct(needed(value), 0)]),
    },
  };
};

/** 느끼는 크기: 같은 금액이라도 손실을 이익의 두 배쯤으로 느낀다고 둔 그림(손실 회피). 배수 2는 설명을 위한 예시다. */
export const felt: Model = vals => {
  const amount = num(vals, "amount", 50);
  const times = num(vals, "times", 2);
  const xs = range(-100, 100, 10);
  const feel = (x: number) => (x >= 0 ? x : x * times);
  return {
    scene: {
      kind: "plot",
      x: axisOf(-100, 100, [-100, -50, 0, 50, 100], value => (value === 0 ? "0" : `${value > 0 ? "+" : "-"}${Math.abs(value)}만`), "잃거나 번 돈(원)"),
      y: axisOf(-200, 200, [-200, -100, 0, 100, 200], value => (value === 0 ? "0" : `${value > 0 ? "+" : ""}${value}`), "느끼는 크기"),
      lines: [
        { name: "느끼는 크기", tone: "ink", pts: xs.map((x): Pt => [x, feel(x)]) },
        { name: "돈의 크기 그대로", tone: "quiet", dash: true, thin: true, pts: [[-100, -100], [100, 100]] },
      ],
      dots: [
        { at: [amount, feel(amount)], tone: "up", label: `기쁨 ${amount}`, side: "up" },
        { at: [-amount, feel(-amount)], tone: "down", label: `아픔 ${amount * times}`, side: "down" },
      ],
    },
    sentence: `${man(amount)}을 벌 때의 기쁨이 ${amount}이라면 ${man(amount)}을 잃을 때의 아픔은 ${amount * times}쯤이에요. 그래서 손실 난 종목은 못 팔고, 이익 난 종목은 서둘러 팔게 돼요.`,
    table: { head: ["금액", "벌 때 느끼는 크기", "잃을 때 느끼는 크기"], rows: [10, 30, 50, 100].map(value => [man(value), `+${value}`, `-${value * times}`]) },
  };
};
