import { bar, rowsOf, seg } from "./build.ts";
import { axisOf, fixed, man, num, pct, signedPct, str, trim } from "./format.ts";
import type { Model, Pt } from "./types.ts";

/** 경제 읽기 과정의 본문과 같은 만기별 금리 */
export const TERMS = ["3개월", "1년", "2년", "3년", "5년", "10년", "30년"];
export const CURVES: Record<string, number[]> = { usual: [2.4, 2.6, 2.8, 2.9, 3.1, 3.3, 3.5], flipped: [3.6, 3.5, 3.5, 3.4, 3.3, 3.2, 3.2] };

/** 만기별 금리: 보통은 오른쪽으로 갈수록 올라가고, 뒤집히면 내려간다. 2년과 10년 금리의 차이를 읽는다. */
export const curve: Model = vals => {
  const shape = str(vals, "shape", "usual") === "flipped" ? "flipped" : "usual";
  const now = CURVES[shape];
  const other = CURVES[shape === "usual" ? "flipped" : "usual"];
  const gap = now[5] - now[2];
  const points = (list: number[]): Pt[] => list.map((value, index): Pt => [index, value]);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, 6, [0, 1, 2, 3, 4, 5, 6], value => TERMS[value], "만기"),
      y: axisOf(2, 4, [2, 2.5, 3, 3.5, 4], value => pct(value), "금리"),
      lines: [
        { name: shape === "usual" ? "뒤집힌 때" : "보통 때", tone: "quiet", thin: true, dash: true, pts: points(other) },
        { name: shape === "usual" ? "보통 때" : "뒤집힌 때", tone: "c", pts: points(now) },
      ],
      dots: [{ at: [2, now[2]], tone: "c", label: `2년 ${pct(now[2])}`, side: shape === "usual" ? "down" : "up" }, { at: [5, now[5]], tone: "c", label: `10년 ${pct(now[5])}`, side: shape === "usual" ? "up" : "down" }],
    },
    sentence: shape === "usual"
      ? `보통 때는 10년 금리 ${pct(now[5])}가 2년 금리 ${pct(now[2])}보다 ${trim(gap)}%p 높아요. 오래 빌려줄수록 더 받는 모양이에요.`
      : `뒤집히면 10년 금리 ${pct(now[5])}가 2년 금리 ${pct(now[2])}보다 ${trim(-gap)}%p 낮아요. 이 모양을 금리 역전이라고 해요.`,
    table: { head: ["만기", "보통 때", "뒤집힌 때"], rows: TERMS.map((term, index) => [term, pct(CURVES.usual[index]), pct(CURVES.flipped[index])]) },
  };
};

/** 금리 쌓기: 대출금리는 지표금리에 가산금리를 얹은 값이다. */
export const loan: Model = vals => {
  const base = num(vals, "base", 3.2);
  const add = num(vals, "add", 1.5);
  const total = base + add;
  return {
    scene: rowsOf(0, 8, [
      bar("지표금리", base, "c", pct(base)),
      { label: "가산금리", value: `+${trim(add)}%p`, segs: [seg(base, total, "b")] },
      { label: "대출금리", value: pct(total), strong: true, segs: [seg(0, base, "c", "지표금리"), seg(base, total, "b", "가산금리")] },
    ], { ticks: [0, 2, 4, 6, 8].map(at => ({ at, label: pct(at, 0) })) }),
    sentence: `지표금리 ${pct(base)}에 가산금리 ${trim(add)}%p를 더해 대출금리는 ${pct(total)}예요. 지표금리가 내려도 가산금리가 더 오르면 대출금리는 올라요.`,
    table: { head: ["지표금리", "가산금리", "대출금리"], rows: [[3.2, 1.5], [3.1, 1.8], [base, add]].map(([one, two]) => [pct(one), `${trim(two)}%p`, pct(one + two)]) },
  };
};

/** 금리와 이자: 기준금리가 바뀌고 변동금리 대출이 그대로 따라 움직인다고 두면 한 해 이자가 얼마나 달라지는지 본다. */
export const policy: Model = vals => {
  const change = num(vals, "change", -0.25);
  const debt = num(vals, "debt", 10000);
  const before = num(vals, "before", 4.7);
  const was = (debt * before) / 100;
  const now = (debt * (before + change)) / 100;
  const gap = now - was;
  return {
    scene: rowsOf(0, 600, [
      bar(`바뀌기 전(대출금리 ${pct(before)})`, was, "quiet", man(was)),
      bar(`바뀐 뒤(대출금리 ${pct(before + change, 2)})`, now, gap > 0 ? "up" : gap < 0 ? "down" : "quiet", man(now), { strong: true }),
    ], { big: { label: "한 해 이자의 변화", value: gap === 0 ? "그대로" : `${gap > 0 ? "+" : "-"}${man(Math.abs(gap))}`, tone: gap > 0 ? "up" : "down" } }),
    sentence: change === 0 ? `기준금리가 그대로면 이자도 그대로예요. 밀대를 움직여 보세요.` : `기준금리가 ${trim(Math.abs(change), 2)}%p ${change < 0 ? "내리고" : "오르고"} 대출금리가 그대로 따라 움직이면, 변동금리 대출 ${man(debt)}의 한 해 이자가 ${man(Math.abs(gap))} ${gap < 0 ? "줄어요" : "늘어요"}.`,
    table: { head: ["기준금리의 변화", "한 해 이자", "달라진 금액"], rows: [-1, -0.5, -0.25, 0.25, 0.5, 1].map(value => [`${value > 0 ? "+" : ""}${value}%p`, man((debt * (before + value)) / 100), `${value > 0 ? "+" : "-"}${man(Math.abs((debt * value) / 100))}`]) },
  };
};

/** 금리 빼기 물가: 실질금리는 금리에서 물가상승률을 뺀 값이고, 물가가 더 높으면 0 아래로 내려간다. */
export const realRate: Model = vals => {
  const rate = num(vals, "rate", 2.5);
  const inflation = num(vals, "inflation", 2);
  const real = rate - inflation;
  return {
    scene: rowsOf(-3, 5, [
      bar("금리", rate, "a", pct(rate)),
      bar("물가상승률", inflation, "b", pct(inflation)),
      bar("실질금리", real, real >= 0 ? "up" : "down", signedPct(real), { strong: true }),
    ], { ticks: [-2, 0, 2, 4].map(at => ({ at, label: signedPct(at, 0) })) }),
    sentence: `금리 ${pct(rate)}에서 물가상승률 ${pct(inflation)}를 빼면 실질금리는 ${signedPct(real)}예요.${real < 0 ? " 돈을 맡겨 두어도 살 수 있는 양이 줄어요." : real === 0 ? " 살 수 있는 양이 제자리예요." : ""}`,
    table: { head: ["금리", "물가상승률", "실질금리"], rows: [1, 2, 3, 4].map(value => [pct(rate), pct(value, 0), signedPct(rate - value)]) },
  };
};

/** 금리가 바뀐 폭을 '%'로 읽으면 몇 %p가 되는지: rate%의 cut% */
export const misreadCut = (rate: number, cut: number) => (rate * cut) / 100;
const rate2 = (value: number) => `${fixed(value, 2)}%`;

/** %p와 %: 기준금리가 내린 폭은 %p나 bp로 말한다. '%'로 읽으면 전혀 다른 크기가 된다. 눈금은 금리 수준이다. */
export const step: Model = vals => {
  const before = num(vals, "before", 4);
  const cut = num(vals, "cut", 0.25);
  const after = before - cut;
  const wrong = misreadCut(before, cut);
  const bp = Math.round(cut * 100);
  return {
    scene: rowsOf(before - 1.1, before + 0.1, [
      { label: "바뀌기 전", value: rate2(before), segs: [], mark: { at: before, label: rate2(before) } },
      { label: `${trim(cut, 2)}%p(${bp}bp) 내리면`, value: rate2(after), strong: true, segs: cut > 0 ? [seg(after, before, "down")] : [], mark: { at: after, label: rate2(after) } },
      { label: `'${trim(cut, 2)}%'로 잘못 읽으면`, value: rate2(before - wrong), segs: cut > 0 ? [seg(before - wrong, before, "down", undefined, true)] : [], mark: { at: before - wrong, label: rate2(before - wrong) } },
    ], { big: { label: "내린 폭", value: cut === 0 ? "없음" : `${trim(cut, 2)}%p = ${bp}bp` }, ticks: [1, 0.75, 0.5, 0.25, 0].map(down => ({ at: before - down, label: rate2(before - down) })) }),
    sentence: cut === 0
      ? `기준금리가 ${rate2(before)} 그대로예요. 밀대를 움직여 내린 폭을 정해 보세요.`
      : `기준금리가 연 ${rate2(before)}에서 ${rate2(after)}로 내리면 폭은 ${trim(cut, 2)}%p이고, ${bp}bp라고도 적어요. '${trim(cut, 2)}% 내렸다'고 쓰면 ${rate2(before)}의 ${trim(cut, 2)}%인 ${trim(wrong, 2)}%p로도 읽혀서, 폭을 말할 때는 %p나 bp를 써요.`,
    table: { head: ["내린 폭", "bp로 적으면", "바뀐 기준금리", "'%'로 읽었을 때의 폭"], rows: [0.25, 0.5, 0.75, 1].map(value => [`${trim(value, 2)}%p`, `${Math.round(value * 100)}bp`, rate2(before - value), `${trim(misreadCut(before, value), 2)}%p`]) },
  };
};
