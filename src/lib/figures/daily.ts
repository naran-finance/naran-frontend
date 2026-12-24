import { withJosa } from "../josa.ts";
import { axisOf, num, pct, range, signedPct, trim, won } from "./format.ts";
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
      ? `${day}일 뒤 지수는 100으로 제자리인데, 하루 수익률의 ${times}배를 따라간 상품은 ${withJosa(trim(product[day]), "이에요/예요")}. ${pct(100 - product[day])} 줄었어요.`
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

/** 예시로 만든 현물 지수의 길(닷새마다). 처음은 100 */
const SPOT = [100, 101.5, 99.8, 102.4, 104, 103.1, 105.2, 104.4, 106.8, 105.9, 107.5, 108.3, 109];
/** 만기까지 남은 날에 비례해 선물이 현물보다 비싼 폭(%). 만기에는 0이 된다. */
export const basisOf = (left: number, total: number, start: number) => (start * left) / total;

/** 현물과 선물: 선물 값은 현물 값을 따라 움직이고, 만기가 다가올수록 현물 값에 붙는다. */
export const basis: Model = vals => {
  const total = (SPOT.length - 1) * 5;
  const passed = num(vals, "passed", 30);
  const start = num(vals, "gap", 1.8);
  const steps = Math.round(passed / 5);
  const futuresAt = (index: number) => SPOT[index] * (1 + basisOf(total - index * 5, total, start) / 100);
  const upTo = (value: (index: number) => number): Pt[] => SPOT.slice(0, steps + 1).map((_, index): Pt => [index * 5, value(index)]);
  const spot = SPOT[steps];
  const futures = futuresAt(steps);
  const left = total - passed;
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, total, [0, 15, 30, 45, 60], value => (value === total ? "만기" : `${total - value}일 전`)),
      y: axisOf(98, 112, [100, 104, 108, 112], value => trim(value, 0), "처음 현물을 100으로"),
      lines: [
        { name: "현물", tone: "quiet", dash: true, pts: upTo(index => SPOT[index]) },
        { name: "선물", tone: "c", pts: upTo(futuresAt) },
      ],
      dots: [
        { at: [passed, spot], tone: "quiet", label: `현물 ${trim(spot)}`, side: "down" },
        { at: [passed, futures], tone: "c", label: `선물 ${trim(futures)}`, side: "up" },
      ],
    },
    sentence: left === 0
      ? `만기 날에는 선물과 현물이 ${withJosa(trim(spot), "으로/로")} 같은 값이 돼요. 선물은 끝내 현물 값으로 정산되기 때문이에요.`
      : `만기까지 ${left}일 남았을 때 선물은 ${withJosa(trim(futures), "으로/로")} 현물 ${trim(spot)}보다 ${pct(basisOf(left, total, start), 2)} 비싸요. 현물이 움직이면 선물도 따라 움직이고, 틈은 만기로 갈수록 줄어요.`,
    table: { head: ["만기까지", "현물", "선물", "틈"], rows: [0, 3, 6, 9, 12].map(index => [index === 12 ? "만기" : `${total - index * 5}일 전`, trim(SPOT[index]), trim(futuresAt(index)), pct(basisOf(total - index * 5, total, start), 2)]) },
  };
};

/** 갈아탈 때마다 다음 물건이 cost%만큼 비싸면, 같은 돈으로 살 수 있는 수량이 그만큼 줄어든다. 처음은 100 */
export const rolled = (count: number, cost: number) => 100 / (1 + cost / 100) ** count;

/** 롤오버 비용: 기초자산 값이 그대로여도 더 비싼 다음 물건으로 갈아탈 때마다 내 몫이 깎인다. */
export const roll: Model = vals => {
  const count = num(vals, "count", 3);
  const cost = num(vals, "cost", 1);
  const max = 12;
  const now = rolled(count, cost);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, max, [0, 3, 6, 9, 12], value => (value === 0 ? "처음" : `${value}번`), "갈아탄 횟수"),
      y: axisOf(85, 102, [85, 90, 95, 100], value => trim(value, 0), "처음을 100으로"),
      lines: [
        { name: "기초자산의 값", tone: "quiet", dash: true, pts: [[0, 100], [max, 100]] },
        { name: "선물로 따라가는 상품", tone: "c", pts: range(0, count, 1).map((at): Pt => [at, rolled(at, cost)]) },
      ],
      dots: [{ at: [count, now], tone: "c", label: trim(now), side: "down" }],
    },
    sentence: count === 0
      ? `처음에는 기초자산도 상품도 100이에요. 밀대로 갈아탄 횟수를 늘려 보세요.`
      : `다음 물건이 매번 ${pct(cost)} 비싸면 ${count}번 갈아탄 뒤 상품은 ${withJosa(trim(now), "이에요/예요")}. 기초자산 값은 100 그대로인데 ${pct(100 - now)}가 깎였어요.`,
    table: { head: ["갈아탄 횟수", "기초자산의 값", "선물로 따라가는 상품"], rows: [0, 1, 3, 6, 12].map(value => [value === 0 ? "처음" : `${value}번`, "100", trim(rolled(value, cost))]) },
  };
};

/** 남은 날의 제곱근에 비례해 어림한 옵션의 시간 가치. 만기에는 0이 된다. */
export const timeValue = (left: number, total: number, start: number) => start * Math.sqrt(Math.max(0, left) / total);

/** 시간 가치: 만기가 가까울수록 빠르게 사라진다. */
export const decay: Model = vals => {
  const total = num(vals, "total", 60);
  const start = num(vals, "start", 2500);
  const left = num(vals, "left", 30);
  const now = timeValue(left, total, start);
  const gone = ((start - now) / start) * 100;
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, total, [0, 15, 30, 45, 60], value => (value === total ? "만기" : `${total - value}일 전`)),
      y: axisOf(0, 3000, [0, 1000, 2000, 3000], value => won(value), "시간 가치"),
      lines: [{ name: "시간 가치", tone: "c", pts: range(0, total, 1).map((passed): Pt => [passed, timeValue(total - passed, total, start)]) }],
      dots: [{ at: [total - left, now], tone: "c", label: won(now), side: left < 12 ? "left" : "up" }],
    },
    sentence: left >= total
      ? `만기까지 ${total}일 남은 처음에는 시간 가치가 ${won(start)}이에요. 밀대로 남은 날을 줄여 보세요.`
      : left === 0
      ? `만기에는 시간 가치가 0원이에요. 주가가 그대로였다면 처음에 낸 ${won(start)}이 모두 사라졌어요.`
      : `만기까지 ${left}일 남으면 시간 가치는 ${won(now)}이에요. ${total}일 가운데 ${total - left}일이 지나는 동안 ${pct(gone, 0)}가 줄었고, 나머지는 남은 ${left}일에 사라져요.`,
    table: { head: ["만기까지", "시간 가치", "처음보다 줄어든 폭"], rows: [60, 45, 30, 15, 5, 0].map(value => [value === 0 ? "만기" : `${value}일 전`, won(timeValue(value, total, start)), pct(((start - timeValue(value, total, start)) / start) * 100, 0)]) },
  };
};
