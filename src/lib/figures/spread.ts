import { axisOf, pct, range, signedPct, num } from "./format.ts";
import type { Model, Pt } from "./types.ts";

const density = (x: number, mean: number, sigma: number) => Math.exp(-((x - mean) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));

/**
 * 결과의 폭(종 모양). 한 해 수익률이 가운데(기대수익률) 둘레에 퍼진 모습이고, 색칠한 곳이 세 번에 두 번쯤 드는 범위다.
 * 정규분포로 어림한 그림이라 실제 시장의 큰 손실은 이보다 자주 나온다.
 */
export const bell: Model = vals => {
  const mean = num(vals, "mean", 7);
  const sigma = num(vals, "sigma", 20);
  const xs = range(-60, 80, 2);
  const curve: Pt[] = xs.map(x => [x, density(x, mean, sigma)]);
  const inside = xs.filter(x => x >= mean - sigma && x <= mean + sigma);
  const low = mean - sigma;
  const high = mean + sigma;
  return {
    scene: {
      kind: "plot",
      x: axisOf(-60, 80, [-60, -40, -20, 0, 20, 40, 60, 80], value => signedPct(value, 0), "한 해 수익률"),
      y: { min: 0, max: 0.042, ticks: [] },
      bands: [{ name: "세 번에 두 번쯤 드는 범위", tone: "a", top: [[low, density(low, mean, sigma)], ...inside.map((x): Pt => [x, density(x, mean, sigma)]), [high, density(high, mean, sigma)]], bottom: [[low, 0], ...inside.map((x): Pt => [x, 0]), [high, 0]] }],
      lines: [{ name: "결과가 나올 가능성", tone: "ink", pts: curve }],
      refs: [{ x: 0, label: "본전" }],
      dots: [
        { at: [low, 0], tone: "a", label: signedPct(low, 0), side: "up" },
        { at: [high, 0], tone: "a", label: signedPct(high, 0), side: "up" },
      ],
    },
    sentence: `변동성이 ${pct(sigma, 0)}면 한 해 수익률이 세 번에 두 번쯤 ${signedPct(low, 0)}에서 ${signedPct(high, 0)} 사이에 놓여요. 나머지 한 번은 그 바깥이에요.`,
    table: {
      head: ["변동성", "가운데 값", "세 번에 두 번쯤 드는 범위", "스무 번에 열아홉 번쯤 드는 범위"],
      rows: [10, 20, 30, 40].map(value => [pct(value, 0), signedPct(mean, 0), `${signedPct(mean - value, 0)} ~ ${signedPct(mean + value, 0)}`, `${signedPct(mean - 2 * value, 0)} ~ ${signedPct(mean + 2 * value, 0)}`]),
    },
  };
};
