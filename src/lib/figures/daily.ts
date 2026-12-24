import { axisOf, num, pct, range, signedPct, trim } from "./format.ts";
import type { Model, Pt } from "./types.ts";

/** 하루 수익률에 배수를 곱해 날마다 이어 붙인 값. 처음은 100 */
export function dailyPath(moves: number[], times: number): number[] {
  return moves.reduce<number[]>((path, move) => [...path, path[path.length - 1] * (1 + (move * times) / 100)], [100]);
}

/** 10% 오른 뒤 제자리로 돌아오는 하루(-9.09%)를 되풀이한다. */
const SWING = [10, -100 / 11, 10, -100 / 11, 10, -100 / 11];

/** 레버리지의 하루하루: 하루씩 넘기면 지수는 제자리로 돌아오는데 2배 상품은 조금씩 내려앉는다. */
export const twice: Model = vals => {
  const day = num(vals, "day", 2);
  const times = num(vals, "times", 2);
  const index = dailyPath(SWING, 1);
  const product = dailyPath(SWING, times);
  const upTo = (path: number[]): Pt[] => path.slice(0, day + 1).map((value, at): Pt => [at, value]);
  const move = day > 0 ? SWING[day - 1] : 0;
  // 두 점이 가까우면 이름표를 위아래로 갈라 겹치지 않게 한다.
  const above = product[day] - index[day] > 4;
  const sentence = day === 0
    ? `지수도 ${times}배 상품도 100에서 시작해요. 다음을 눌러 하루씩 넘겨 보세요.`
    : Math.abs(index[day] - 100) < 0.01
      ? `${day}일 뒤 지수는 100으로 제자리인데, 하루 수익률의 ${times}배를 따라간 상품은 ${trim(product[day])}이에요. ${pct(100 - product[day])} 줄었어요.`
      : `${day}일째에 지수가 ${signedPct(move, 2)} 움직여 ${trim(index[day])}이 됐고, ${times}배 상품은 ${signedPct(move * times, 2)} 움직여 ${trim(product[day])}이 됐어요.`;
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, SWING.length, range(0, SWING.length, 1), value => (value === 0 ? "처음" : `${value}일`)),
      y: axisOf(85, 125, [90, 100, 110, 120], value => trim(value, 0), "처음을 100으로"),
      lines: [
        { name: "지수", tone: "quiet", dash: true, pts: upTo(index) },
        { name: `${times}배 상품`, tone: "c", pts: upTo(product) },
      ],
      refs: [{ y: 100 }],
      dots: [
        { at: [day, index[day]], tone: "quiet", label: `지수 ${trim(index[day])}`, side: above ? "down" : "up" },
        { at: [day, product[day]], tone: "c", label: `${times}배 ${trim(product[day])}`, side: above ? "up" : "down" },
      ],
    },
    sentence,
    table: {
      head: ["날", "지수의 하루 움직임", "지수", `${times}배 상품`],
      rows: index.map((value, at) => [at === 0 ? "처음" : `${at}일`, at === 0 ? "-" : signedPct(SWING[at - 1], 2), trim(value), trim(product[at])]),
    },
  };
};
