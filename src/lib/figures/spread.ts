import { withJosa } from "../josa.ts";
import { BAD, bar, rowsOf, seg } from "./build.ts";
import { axis, axisOf, man, num, pct, range, signedPct, str, trim } from "./format.ts";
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

/** 한 해 기대수익률 mu%, 변동성 sigma%인 자산을 years년 들었을 때의 가운데 값과 폭(처음 값을 1로). 로그정규분포로 어림한다. */
export function outcome(mu: number, sigma: number, years: number): { center: number; low: number; high: number; bad: number } {
  const center = (1 + mu / 100) ** years;
  const width = (sigma / 100) * Math.sqrt(years);
  return { center, low: center * Math.exp(-width), high: center * Math.exp(width), bad: center * Math.exp(-BAD * width) };
}

const LEVELS: Record<string, { name: string; mu: number; sigma: number }> = {
  low: { name: "위험이 낮은 자산", mu: 3, sigma: 2 },
  mid: { name: "위험이 중간인 자산", mu: 5, sigma: 8 },
  high: { name: "위험이 높은 자산", mu: 7, sigma: 18 },
};

/**
 * 결과의 폭(부챗살): 가운데 선 둘레로 세 번에 두 번쯤 드는 띠가 해가 갈수록 벌어진다. 아래쪽 점선은 스무 번에 한 번쯤 나오는 나쁜 경우다.
 * level을 주면 정해 둔 세 자산 가운데 하나를, 아니면 mu와 sigma를 쓴다.
 */
export const fan: Model = vals => {
  const level = LEVELS[str(vals, "level", "")];
  const mu = level?.mu ?? num(vals, "mu", 7);
  const sigma = level?.sigma ?? num(vals, "sigma", 18);
  const start = num(vals, "start", 300);
  const years = num(vals, "years", 3);
  const span = num(vals, "span", years);
  const xs = range(0, span, span > 10 ? 1 : 0.5);
  const at = (year: number) => outcome(mu, sigma, year);
  // 고르기로 자산을 바꿔도 눈금이 그대로여야 폭의 차이가 보인다.
  const top = start * (level ? outcome(LEVELS.high.mu, LEVELS.high.sigma, span).high : at(span).high);
  const now = at(years);
  const tail = level
    ? `기대수익률이 높은 자산일수록 이 폭도 넓어요.`
    : now.low * start < start
      ? `낮은 쪽은 원금 ${man(start)}보다 적어요. 그 전에 쓸 돈이라면 견디기 어려운 폭이에요.`
      : `스무 번에 한 번쯤은 ${man(now.bad * start)} 아래로도 가요. 기간이 길어도 손실이 사라지지는 않아요.`;
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, span, range(0, span, span > 10 ? 5 : 1), value => (value === 0 ? "지금" : `${value}년`)),
      y: axis(0, top, value => (value === 0 ? "0" : man(value).replace(" 원", "")), 4, "만 원"),
      bands: [{ name: "세 번에 두 번쯤 드는 범위", tone: "a", top: xs.map((x): Pt => [x, start * at(x).high]), bottom: xs.map((x): Pt => [x, start * at(x).low]) }],
      lines: [
        { name: "가운데 값(기대수익률대로)", tone: "ink", pts: xs.map((x): Pt => [x, start * at(x).center]) },
        { name: "스무 번에 한 번쯤 나오는 나쁜 경우", tone: "down", dash: true, pts: xs.map((x): Pt => [x, start * at(x).bad]) },
      ],
      refs: [{ y: start, label: `원금 ${man(start)}` }],
      dots: [
        { at: [years, start * now.high], tone: "a", label: man(start * now.high), side: "left" },
        { at: [years, start * now.low], tone: "a", label: man(start * now.low), side: "left" },
      ],
    },
    sentence: `${level ? `${level.name}(기대수익률 ${pct(mu, 0)}, 변동성 ${pct(sigma, 0)})은 ` : ""}${years}년 뒤 가운데 값이 ${man(start * now.center)}이지만, 세 번에 두 번쯤은 ${man(start * now.low)}에서 ${man(start * now.high)} 사이예요. ${tail}`,
    table: {
      head: ["기간", "가운데 값", "세 번에 두 번쯤 드는 범위", "스무 번에 한 번쯤 나오는 나쁜 경우"],
      rows: [1, 3, 5, 10, 20].filter(year => year <= Math.max(span, years)).map(year => { const one = at(year); return [`${year}년`, man(start * one.center), `${man(start * one.low)} ~ ${man(start * one.high)}`, man(start * one.bad)]; }),
    },
  };
};

const SETS: Record<string, { name: string; mu: number; sigma: number }[]> = {
  assets: [{ name: "예금", mu: 3, sigma: 0 }, { name: "채권", mu: 4, sigma: 6 }, { name: "주식", mu: 7, sigma: 18 }],
  products: [{ name: "예금", mu: 3, sigma: 0 }, { name: "MMF", mu: 3.2, sigma: 0.3 }, { name: "채권형 펀드", mu: 4, sigma: 6 }, { name: "주식형 펀드", mu: 7, sigma: 18 }, { name: "주식 한 종목", mu: 8, sigma: 35 }],
  styles: [{ name: "대형주", mu: 7, sigma: 16 }, { name: "중형주", mu: 8, sigma: 22 }, { name: "소형주", mu: 9, sigma: 30 }],
};
/** 5,000만 원어치를 하루에 팔 때 드는 비용(%). 숫자 실험과 같은 식: 스프레드의 절반 + 참여율의 제곱근 x 1% */
export const exitCost = (amount: number, dailyVolume: number, spread: number) => spread / 2 + Math.sqrt(amount / dailyVolume) * 1;
const STYLE_COST = [{ volume: 2_000_000, spread: 0.05 }, { volume: 50_000, spread: 0.2 }, { volume: 5_000, spread: 0.6 }];

/** 결과의 폭(범위 막대): 자산마다 결과가 벌어지는 범위를 한 눈금 위에 나란히 놓는다. 눈금은 가운데 값이다. */
export const ranges: Model = vals => {
  const set = SETS[str(vals, "set", "assets")] ?? SETS.assets;
  const years = Number(str(vals, "years", "1")) || 1;
  if (str(vals, "view", "swing") === "cost") {
    const costs = STYLE_COST.map(one => exitCost(5000, one.volume, one.spread));
    return {
      scene: rowsOf(0, 2, set.map((one, index) => bar(one.name, costs[index], "b", pct(costs[index], 2))), { ticks: [0, 0.5, 1, 1.5, 2].map(at => ({ at, label: pct(at) })) }),
      sentence: `5,000만 원어치를 하루에 팔 때 대형주는 값의 ${pct(costs[0], 2)}, 소형주는 ${pct(costs[2], 2)}를 비용으로 치러요. 거래가 적을수록 제값에 팔기 어려워요.`,
      table: { head: ["종류", "하루 거래대금", "호가 틈", "팔 때 드는 비용"], rows: set.map((one, index) => [one.name, man(STYLE_COST[index].volume), pct(STYLE_COST[index].spread, 2), pct(costs[index], 2)]) },
    };
  }
  const list = set.map(one => { const got = outcome(one.mu, one.sigma, years); return { ...one, low: (got.low - 1) * 100, high: (got.high - 1) * 100, center: (got.center - 1) * 100 }; });
  const lowest = Math.min(...list.map(one => one.low), 0);
  const highest = Math.max(...list.map(one => one.high));
  // 눈금은 0을 지나는 둥근 수(10, 20, 50의 배수)에 둔다
  const step = [10, 20, 50, 100].find(size => (highest - lowest) / size <= 4.5) ?? 200;
  const min = Math.floor(lowest / step) * step;
  const max = Math.ceil(highest / step) * step;
  const widest = list[list.length - 1];
  return {
    scene: rowsOf(min, max, list.map((one, index) => ({
      label: one.name,
      value: one.sigma === 0 ? signedPct(one.center, 0) : `${signedPct(one.low, 0)} ~ ${signedPct(one.high, 0)}`,
      segs: [seg(one.sigma === 0 ? one.center - (max - min) * 0.004 : one.low, one.sigma === 0 ? one.center + (max - min) * 0.004 : one.high, index === list.length - 1 ? "c" : "quiet")],
      mark: { at: one.center, label: `가운데 ${signedPct(one.center, 0)}` },
    })), { ticks: range(min, max, step).map(at => ({ at, label: signedPct(at, 0) })) }),
    sentence: `${years}년 뒤 결과가 세 번에 두 번쯤 드는 범위예요. ${withJosa(widest.name, "은/는")} ${signedPct(widest.low, 0)}에서 ${signedPct(widest.high, 0)}까지 벌어져요. 가운데 값이 높을수록 폭도 넓어요.`,
    table: { head: ["자산", "가운데 값", "세 번에 두 번쯤 드는 범위"], rows: list.map(one => [one.name, signedPct(one.center, 0), one.sigma === 0 ? signedPct(one.center, 0) : `${signedPct(one.low, 0)} ~ ${signedPct(one.high, 0)}`]) },
  };
};

// 한 해 동안의 달마다 오르내림(평균 0, 크기 1로 맞춘 정해 둔 줄)
const WIGGLE = [0.9, -1.4, 0.3, 1.2, -0.6, -1.7, 1.5, 0.4, -0.9, 1.1, -0.2, -0.6];

/** 세 가지 길: 예금, MMF, 주식형 펀드가 한 해 동안 걸어가는 모습. 고른 것이 굵게 보인다. */
export const paths: Model = vals => {
  const pick = str(vals, "pick", "mmf");
  const months = range(0, 12, 1);
  const walk = (yearly: number, monthlySwing: number): Pt[] => months.reduce<Pt[]>((list, month) => (month === 0 ? [[0, 100]] : [...list, [month, list[month - 1][1] * (1 + yearly / 1200 + (WIGGLE[month - 1] * monthlySwing) / 100)]]), []);
  const lines = [
    { key: "deposit", name: "예금", tone: "quiet" as const, pts: walk(3, 0), text: "예금은 약속한 이자만큼 곧게 올라요. 원금과 이자를 돌려받기로 한 계약이에요." },
    { key: "mmf", name: "MMF", tone: "c" as const, pts: walk(3.2, 0.02), text: "MMF는 만기가 짧은 채권에 넣어 예금처럼 잔잔하게 오르지만, 원금을 약속하지 않고 예금자보호도 없어요." },
    { key: "stock", name: "주식형 펀드", tone: "b" as const, pts: walk(7, 5.2), text: "주식형 펀드는 같은 한 해에도 크게 오르내려요. MMF와는 흔들림의 크기가 달라요." },
  ];
  const chosen = lines.find(line => line.key === pick) ?? lines[1];
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, 12, [0, 3, 6, 9, 12], value => (value === 0 ? "처음" : `${value}개월`)),
      y: axisOf(85, 115, [90, 100, 110], value => trim(value, 0), "처음을 100으로"),
      lines: lines.map(line => ({ name: line.name, tone: line.tone, pts: line.pts, thin: line.key !== chosen.key, dash: line.key === "deposit" })),
      refs: [{ y: 100 }],
      dots: [{ at: chosen.pts[12], tone: chosen.tone, label: `${chosen.name} ${trim(chosen.pts[12][1])}`, side: "left" }],
    },
    sentence: chosen.text,
    table: { head: ["상품", "6개월 뒤", "12개월 뒤", "예금자보호"], rows: lines.map(line => [line.name, trim(line.pts[6][1]), trim(line.pts[12][1]), line.key === "deposit" ? "1억 원까지" : "없음"]) },
  };
};
