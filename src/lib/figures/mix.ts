import { axisOf, num, pct, range, trim } from "./format.ts";
import type { Model, Pt } from "./types.ts";

/** 두 자산을 섞은 것의 흔들림(표준편차). 비중은 0~1, 상관계수는 -1~1 */
export const mixedVol = (weightA: number, volA: number, volB: number, corr: number) => {
  const weightB = 1 - weightA;
  return Math.sqrt(Math.max(0, (weightA * volA) ** 2 + (weightB * volB) ** 2 + 2 * weightA * weightB * corr * volA * volB));
};

// 정해 둔 두 줄의 오르내림. 평균 0, 서로 상관 0, 크기 1로 맞춰 두어서 상관계수만큼 섞으면 그 상관이 정확히 나온다.
const RAW_A = [1.2, -0.7, 0.4, 1.6, -1.3, -0.2, 0.9, -1.5, 0.6, 1.1, -0.9, 0.3, -1.1, 1.4, 0.2, -0.6, 1.0, -1.4, 0.5, 0.8, -1.0, 0.1, 1.3, -0.8];
const RAW_C = [-0.4, 1.1, 0.9, -0.6, 0.3, -1.4, 1.2, 0.5, -1.0, 0.7, 1.3, -0.9, 0.2, -0.3, -1.2, 1.5, -0.5, 0.6, -1.3, 1.0, 0.4, -0.8, 0.1, 0.8];
const centered = (list: number[]) => { const mean = list.reduce((sum, value) => sum + value, 0) / list.length; return list.map(value => value - mean); };
const dot = (left: number[], right: number[]) => left.reduce((sum, value, index) => sum + value * right[index], 0);
const unit = (list: number[]) => { const size = Math.sqrt(dot(list, list) / list.length); return list.map(value => value / size); };
const BASE_A = unit(centered(RAW_A));
const BASE_C = (() => { const c = centered(RAW_C); const lean = dot(c, BASE_A) / dot(BASE_A, BASE_A); return unit(c.map((value, index) => value - lean * BASE_A[index])); })();

/** 두 자산의 상관: 상관계수를 밀면 두 줄이 같이 움직이거나 엇갈리고, 반반 섞은 줄의 흔들림이 달라진다. */
export const pair: Model = vals => {
  const corr = num(vals, "corr", 0.2);
  const vol = num(vals, "vol", 20);
  const monthly = vol / 100 / Math.sqrt(12);
  const drift = 0.004;
  const returnsA = BASE_A.map(value => drift + value * monthly);
  const returnsB = BASE_A.map((value, index) => drift + (corr * value + Math.sqrt(Math.max(0, 1 - corr * corr)) * BASE_C[index]) * monthly);
  const walk = (returns: number[]): Pt[] => returns.reduce<Pt[]>((points, value, index) => [...points, [index + 1, points[index][1] * (1 + value)]], [[0, 100]]);
  const both = mixedVol(0.5, vol, vol, corr);
  const months = BASE_A.length;
  const how = corr >= 0.95 ? "두 자산이 똑같이 움직여서 섞어도 흔들림이 그대로예요" : corr <= -0.95 ? "두 자산이 정반대로 움직여서 섞으면 흔들림이 거의 사라져요" : `반반 섞은 것의 흔들림은 ${pct(both)}로, 하나만 들 때(${pct(vol, 0)})보다 작아요`;
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, months, range(0, months, 6), value => (value === 0 ? "처음" : `${value}개월`)),
      y: axisOf(75, 135, [80, 100, 120], value => trim(value, 0), "처음을 100으로"),
      lines: [
        { name: "자산 가", tone: "a", thin: true, pts: walk(returnsA) },
        { name: "자산 나", tone: "b", thin: true, dash: true, pts: walk(returnsB) },
        { name: "반반 섞은 것", tone: "ink", pts: walk(returnsA.map((value, index) => (value + returnsB[index]) / 2)) },
      ],
      refs: [{ y: 100 }],
    },
    sentence: `상관계수가 ${trim(corr, 1)}이면 ${how}.`,
    table: {
      head: ["상관계수", "하나만 들 때 흔들림", "반반 섞은 것의 흔들림"],
      rows: [1, 0.5, 0, -0.5, -1].map(value => [trim(value, 1), pct(vol, 0), pct(mixedVol(0.5, vol, vol, value))]),
    },
  };
};
