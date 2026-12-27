import { BAD, bar, rowsOf, seg } from "./build.ts";
import { axisOf, man, num, pct, range, signedPct, str, trim } from "./format.ts";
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

/** 종목 수와 흔들림: 종목을 늘리면 흔들림이 줄지만, 종목끼리 함께 움직이는 만큼(시장 전체의 흔들림)은 남는다. */
export const spreadVol = (count: number, vol: number, corr: number) => vol * Math.sqrt(1 / count + (1 - 1 / count) * corr);

export const count: Model = vals => {
  const n = num(vals, "n", 10);
  const vol = num(vals, "vol", 30);
  const corr = num(vals, "corr", 0.3);
  const floor = vol * Math.sqrt(corr);
  const now = spreadVol(n, vol, corr);
  return {
    scene: {
      kind: "plot",
      x: axisOf(1, 30, [1, 5, 10, 15, 20, 25, 30], value => `${value}`, "고르게 나눠 담은 종목 수"),
      y: axisOf(0, 32, [0, 10, 20, 30], value => pct(value, 0), "흔들림"),
      bands: [{ name: "종목을 늘려 줄일 수 있는 흔들림", tone: "a", top: range(1, 30, 1).map((x): Pt => [x, spreadVol(x, vol, corr)]), bottom: [[1, floor], [30, floor]] }],
      lines: [{ name: "전체 흔들림", tone: "ink", pts: range(1, 30, 1).map((x): Pt => [x, spreadVol(x, vol, corr)]) }],
      refs: [{ y: floor, label: `시장 전체의 흔들림 ${pct(floor)}` }],
      dots: [{ at: [n, now], tone: "ink", label: pct(now), side: "up" }],
    },
    sentence: n === 1 ? `한 종목만 들면 흔들림이 ${pct(vol, 0)}예요. 밀대로 종목을 늘려 보세요.` : `${n}종목에 나누면 흔들림이 ${pct(vol, 0)}에서 ${pct(now)}로 줄어요. 아무리 늘려도 ${pct(floor)} 아래로는 내려가지 않아요.`,
    table: { head: ["종목 수", "흔들림"], rows: [1, 2, 5, 10, 20, 30].map(value => [`${value}`, pct(spreadVol(value, vol, corr))]) },
  };
};

/** 비중과 흔들림: 주식 비중을 밀면 기대수익과 흔들림이 곡선을 따라 함께 움직인다. 숫자 실험의 처음 값과 같다. */
export const weights: Model = vals => {
  const weight = num(vals, "weight", 60);
  const a = { mu: num(vals, "muA", 8), vol: num(vals, "volA", 20) };
  const b = { mu: num(vals, "muB", 3), vol: num(vals, "volB", 6) };
  const corr = num(vals, "corr", 0.1);
  const at = (w: number): Pt => [mixedVol(w / 100, a.vol, b.vol, corr), (w / 100) * a.mu + (1 - w / 100) * b.mu];
  const now = at(weight);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, 22, [0, 5, 10, 15, 20], value => pct(value, 0), "흔들림"),
      y: axisOf(0, 10, [0, 2, 4, 6, 8, 10], value => pct(value, 0), "기대수익률"),
      lines: [{ name: "비중을 바꾸면 지나는 길", tone: "quiet", pts: range(0, 100, 5).map(at) }],
      dots: [
        { at: at(0), tone: "quiet", label: "채권만", side: "down" },
        { at: at(100), tone: "quiet", label: "주식만", side: "left" },
        { at: now, tone: "c", label: `주식 ${weight}%`, side: "up" },
      ],
    },
    sentence: `주식 ${weight}%, 채권 ${100 - weight}%면 기대수익률은 ${pct(now[1])}, 흔들림은 ${pct(now[0])}예요. 주식을 늘리면 기대수익과 흔들림이 함께 커져요.`,
    table: { head: ["주식 비중", "기대수익률", "흔들림"], rows: [0, 20, 40, 60, 80, 100].map(value => [`${value}%`, pct(at(value)[1]), pct(at(value)[0])]) },
  };
};

/** 비중과 나쁜 해: 주식 비중을 밀면 스무 번에 한 번쯤 나오는 나쁜 해의 손실이 커지고, 견딜 수 있는 선과 견줘 본다. */
export const capacity: Model = vals => {
  const weight = num(vals, "weight", 60);
  const limit = Number(str(vals, "limit", "10")) || 10;
  const stock = { mu: num(vals, "mu", 7), vol: num(vals, "vol", 18) };
  const safe = num(vals, "safe", 3);
  const at = (w: number) => ({ usual: (w / 100) * stock.mu + (1 - w / 100) * safe, bad: (w / 100) * (stock.mu - BAD * stock.vol) + (1 - w / 100) * safe });
  const now = at(weight);
  const over = now.bad < -limit;
  return {
    scene: rowsOf(-30, 10, [
      bar("보통 해", now.usual, "up", signedPct(now.usual)),
      { label: "나쁜 해(스무 번에 한 번쯤)", value: signedPct(now.bad), strong: true, segs: [seg(0, now.bad, now.bad < 0 ? "down" : "up")], mark: { at: -limit, label: `견딜 수 있는 선 -${limit}%` } },
    ], { ticks: [-30, -20, -10, 0, 10].map(tick => ({ at: tick, label: signedPct(tick, 0) })) }),
    sentence: now.bad >= 0 ? `주식 비중이 ${weight}%면 나쁜 해에도 원금이 줄지 않아요. 대신 보통 해의 수익은 ${pct(now.usual)}예요.` : `주식 비중이 ${weight}%면 나쁜 해에 ${pct(-now.bad)}를 잃을 수 있어요. ${over ? `견딜 수 있는 선 ${limit}%를 넘으니 이 비중은 나에게 과해요.` : `견딜 수 있는 선 ${limit}% 안이에요.`}`,
    table: { head: ["주식 비중", "보통 해", "나쁜 해"], rows: [0, 20, 40, 60, 80, 100].map(value => [`${value}%`, signedPct(at(value).usual), signedPct(at(value).bad)]) },
  };
};

/** 비중 되돌리기: 60:40으로 시작해 주식이 올라 75:25가 되면, 주식을 덜어 채권을 채워 60:40으로 되돌린다. */
export const rebalance: Model = vals => {
  const step = Math.min(2, Math.max(0, num(vals, "step", 0)));
  const states = [
    { stock: 600, bond: 400, text: "주식 600만 원, 채권 400만 원으로 60 대 40에서 시작해요." },
    { stock: 1200, bond: 400, text: "주식이 두 배로 올라 주식 1,200만 원, 채권 400만 원이 됐어요. 비중은 75 대 25로, 처음 정한 것보다 위험해졌어요." },
    { stock: 960, bond: 640, text: "주식 240만 원어치를 팔아 채권을 사서 60 대 40으로 되돌려요. 오른 것을 덜어 내는 일이라 마음과는 반대 방향이에요." },
  ];
  const now = states[step];
  const total = now.stock + now.bond;
  return {
    scene: rowsOf(0, 1600, [
      { label: "내 자산", value: man(total), strong: true, segs: [seg(0, now.stock, "c", `주식 ${man(now.stock)} (${trim((now.stock / total) * 100, 0)}%)`), seg(now.stock, total, "a", `채권 ${man(now.bond)} (${trim((now.bond / total) * 100, 0)}%)`)] },
      { label: "처음 정한 비중", value: "60 대 40", segs: [seg(0, total * 0.6, "c", "주식 60%", true), seg(total * 0.6, total, "a", "채권 40%", true)] },
    ]),
    sentence: now.text,
    table: { head: ["차례", "주식", "채권", "비중"], rows: states.map((one, index) => [["처음", "주식이 오른 뒤", "되돌린 뒤"][index], man(one.stock), man(one.bond), `${trim((one.stock / (one.stock + one.bond)) * 100, 0)} 대 ${trim((one.bond / (one.stock + one.bond)) * 100, 0)}`]) },
  };
};

/** 목적별 주머니: 한 덩어리로 주식에 두었을 때와 쓸 날에 맞춰 나눴을 때, 주가가 30% 떨어지면 주머니마다 얼마가 남는지 견준다. */
export const pockets: Model = vals => {
  const way = str(vals, "way", "split");
  const drop = num(vals, "drop", 30);
  const list = [
    { name: "비상자금(언제든 쓸 돈)", amount: 1000, stock: 0 },
    { name: "1년 뒤 여행비", amount: 500, stock: 0 },
    { name: "5년 뒤 주택자금", amount: 4000, stock: 50 },
    { name: "30년 뒤 노후자금", amount: 4500, stock: 100 },
  ].map(one => { const share = way === "one" ? 100 : one.stock; return { ...one, share, left: one.amount * (1 - (share / 100) * (drop / 100)) }; });
  return {
    scene: rowsOf(0, 4500, list.map(one => ({
      label: one.name,
      value: one.left === one.amount ? `${man(one.amount)} 그대로` : man(one.left),
      segs: [seg(0, one.left, one.left === one.amount ? "a" : "quiet"), ...(one.left < one.amount ? [seg(one.left, one.amount, "down", `줄어든 돈 ${man(one.amount - one.left)}`, true)] : [])],
    }))),
    sentence: way === "one"
      ? `한 덩어리로 주식에 두면 주가가 ${drop}% 떨어질 때 당장 쓸 비상자금 ${man(list[0].amount)}도 ${man(list[0].left)}이 돼요.`
      : `쓸 날에 맞춰 나누면 주가가 ${drop}% 떨어져도 곧 쓸 비상자금과 여행비는 그대로예요. 줄어든 것은 회복을 기다릴 시간이 있는 돈이에요.`,
    table: { head: ["주머니", "처음", "주식에 둔 몫", `주가가 ${drop}% 떨어진 뒤`], rows: list.map(one => [one.name, man(one.amount), `${one.share}%`, man(one.left)]) },
  };
};
