import { bar, rowsOf, seg } from "./build.ts";
import { axisOf, man, num, pct, range, signed, signedPct, str, trim, wonMan } from "./format.ts";
import type { Model, Pt } from "./types.ts";

const toneOf = (value: number) => (value > 0 ? "up" : value < 0 ? "down" : "quiet");

/** 선물: 계약 금액의 일부(증거금)만 맡기고 계약 금액 전체의 손익을 진다. 돈은 만 원 */
export const futures: Model = vals => {
  const notional = num(vals, "notional", 8750);
  const rate = num(vals, "rate", 10);
  const move = num(vals, "move", -3);
  const deposit = (notional * rate) / 100;
  const profit = (notional * move) / 100;
  const onMine = (profit / deposit) * 100;
  return {
    scene: rowsOf(-notional * 0.16, notional, [
      bar("계약 금액", notional, "quiet", man(notional)),
      bar(`맡긴 증거금(${pct(rate, 0)})`, deposit, "a", man(deposit)),
      bar("손익", profit, toneOf(profit), signed(profit * 10000, wonMan), { strong: true }),
    ], { big: { label: "맡긴 돈에 견준 손익", value: signedPct(onMine, 0), tone: toneOf(onMine) } }),
    sentence: move === 0
      ? `지수가 그대로면 손익도 0이에요. 밀대로 지수를 움직여 보세요.`
      : `지수가 ${pct(Math.abs(move), 0)} ${move < 0 ? "내리면" : "오르면"} 계약 금액 ${man(notional)}의 ${pct(Math.abs(move), 0)}인 ${wonMan(Math.abs(profit) * 10000)}을 ${profit < 0 ? "잃어요" : "벌어요"}. 맡긴 증거금 ${man(deposit)}의 ${pct(Math.abs(onMine), 0)}예요.${onMine < -100 ? " 맡긴 돈을 다 잃고도 모자라서 더 갚아야 해요." : onMine === -100 ? " 맡긴 돈을 다 잃어요." : ""}`,
    table: { head: ["지수의 움직임", "손익", "맡긴 돈에 견준 손익"], rows: [-10, -3, -1, 1, 3, 10].map(value => [signedPct(value, 0), signed(notional * value * 100, wonMan), signedPct((value * 100) / rate, 0)]) },
  };
};

/** 증거금과 추가 납입: 손실이 쌓여 예탁금이 유지증거금 아래로 내려가면 돈을 더 넣어야 하고, 0 아래로 가면 빚이 된다. 돈은 만 원 */
export const call: Model = vals => {
  const deposit = num(vals, "deposit", 2000);
  const keep = num(vals, "keep", 612.5);
  const loss = num(vals, "loss", 1500);
  const left = deposit - loss;
  const keepText = wonMan(keep * 10000);
  return {
    scene: rowsOf(-600, deposit, [
      bar("처음 예탁금", deposit, "quiet", man(deposit)),
      { label: left < 0 ? "갚아야 할 돈" : "남은 예탁금", value: left < 0 ? man(-left) : man(left), strong: true, segs: [seg(0, left, left < 0 ? "down" : left < keep ? "b" : "a")], mark: { at: keep, label: `유지증거금 ${keepText}` } },
    ], { ticks: [0, 1000, 2000].map(at => ({ at, label: at === 0 ? "0" : man(at) })) }),
    sentence: left < 0
      ? `손실이 ${man(loss)}이면 예탁금 ${man(deposit)}을 다 쓰고도 ${man(-left)}이 모자라요. 이 돈은 갚아야 할 빚이에요. 증거금은 손실의 끝이 아니에요.`
      : left < keep
        ? `손실이 ${man(loss)}이면 예탁금이 ${man(left)}으로 유지증거금 ${keepText} 아래예요. 돈을 더 넣지 않으면 계약이 강제로 정리돼요.`
        : loss === 0
          ? `아직 손실이 없으면 예탁금 ${man(deposit)}이 그대로예요. 밀대로 손실을 쌓아 보세요.`
          : `손실이 ${man(loss)}이면 예탁금이 ${man(left)} 남아요. 유지증거금 ${keepText}보다 많아서 계약을 그대로 들고 있을 수 있어요.`,
    table: { head: ["쌓인 손실", "남은 예탁금", "일어나는 일"], rows: [500, 1000, 1500, 2000, 2500].map(value => [man(value), deposit - value < 0 ? `-${man(value - deposit)}` : man(deposit - value), deposit - value < 0 ? "모자란 돈을 갚아야 해요" : deposit - value < keep ? "돈을 더 넣으라는 요구를 받아요" : "그대로 들고 있어요"]) },
  };
};

/** 빌려서 사기(신용거래): 주가가 내리면 빌린 돈은 그대로라서 내 몫이 더 빨리 줄고, 담보비율이 선 아래로 가면 강제로 팔린다. 돈은 만 원 */
export function creditState(mine: number, borrowed: number, move: number): { worth: number; left: number; onMine: number; ratio: number } {
  const worth = (mine + borrowed) * (1 + move / 100);
  const left = worth - borrowed;
  return { worth, left, onMine: (left / mine - 1) * 100, ratio: (worth / borrowed) * 100 };
}
export const credit: Model = vals => {
  const mine = num(vals, "mine", 500);
  const borrowed = num(vals, "borrowed", 500);
  const line = num(vals, "line", 140);
  const move = num(vals, "move", -20);
  const now = creditState(mine, borrowed, move);
  const lineAt = (borrowed * line) / 100;
  const under = now.ratio < line;
  return {
    scene: rowsOf(0, (mine + borrowed) * 1.3, [
      { label: "산 날", value: man(mine + borrowed), segs: [seg(0, borrowed, "quiet", "빌린 돈"), seg(borrowed, mine + borrowed, "a", "내 몫")] },
      { label: "지금", value: man(now.worth), strong: true, segs: [seg(0, Math.min(borrowed, now.worth), "quiet"), seg(borrowed, Math.max(borrowed, now.worth), under ? "b" : "a")], mark: { at: lineAt, label: `담보비율 ${pct(line, 0)} 선` } },
    ], { big: { label: "내 돈의 변화", value: signedPct(now.onMine, 0), tone: toneOf(now.onMine) } }),
    sentence: `주가가 ${move === 0 ? "그대로면" : `${pct(Math.abs(move), 0)} ${move < 0 ? "내리면" : "오르면"}`} 주식은 ${man(now.worth)}어치이고, 빌린 ${man(borrowed)}을 빼면 내 몫은 ${man(now.left)}이에요. 내 돈 ${man(mine)}은 ${now.onMine === 0 ? "그대로예요" : `${pct(Math.abs(now.onMine), 0)} ${now.onMine < 0 ? "줄었어요" : "늘었어요"}`}. 담보비율은 ${pct(now.ratio, 0)}${under ? `로 ${pct(line, 0)} 선 아래라서, 돈을 더 넣지 않으면 증권회사가 주식을 강제로 팔아요.` : "예요."}`,
    table: { head: ["주가의 변화", "주식의 값", "내 몫", "내 돈의 변화", "담보비율"], rows: [-40, -30, -20, -10, 0, 10, 20].map(value => { const one = creditState(mine, borrowed, value); return [signedPct(value, 0), man(one.worth), man(one.left), signedPct(one.onMine, 0), pct(one.ratio, 0)]; }) },
  };
};

/** 레버리지: 기초자산의 움직임이 배수만큼 커지고, 내 돈이 0이 되면 그 뒤의 회복은 내 것이 아니다. */
export const times: Model = vals => {
  const lever = Number(str(vals, "lever", "2")) || 2;
  const move = num(vals, "move", -20);
  const raw = lever * move;
  const mine = Math.max(-100, raw);
  const gone = raw <= -100;
  return {
    scene: rowsOf(-100, 150, [
      bar("기초자산", move, toneOf(move), signedPct(move, 0)),
      bar(`내 돈(${trim(lever, 0)}배)`, mine, toneOf(mine), gone ? "-100%" : signedPct(mine, 0), { strong: true }),
    ], { ticks: [-100, -50, 0, 50, 100].map(at => ({ at, label: signedPct(at, 0) })), big: { label: "남은 내 돈", value: gone ? "없어요" : pct(100 + mine, 0), tone: gone ? "down" : undefined } }),
    sentence: gone
      ? `${trim(lever, 0)}배에서 기초자산이 ${pct(-move, 0)} 내리면 손실이 ${pct(-raw, 0)}라서 내 돈이 다 사라져요. 그 뒤에 값이 다시 올라도 되돌릴 것이 남아 있지 않아요.`
      : move === 0
        ? `기초자산이 그대로면 내 돈도 그대로예요. 빌린 돈의 이자는 그사이에도 나가요.`
        : `${trim(lever, 0)}배에서 기초자산이 ${pct(Math.abs(move), 0)} ${move < 0 ? "내리면" : "오르면"} 내 돈은 ${pct(Math.abs(raw), 0)} ${move < 0 ? "줄어요" : "늘어요"}. ${move < 0 ? "손실도" : "이익이 커지는 만큼 손실도"} 같은 배수로 커져요.`,
    table: { head: ["기초자산의 움직임", "1배", "2배", "3배"], rows: [-50, -34, -20, -10, 10, 20].map(value => [signedPct(value, 0), ...[1, 2, 3].map(each => (each * value <= -100 ? "내 돈이 다 사라져요" : signedPct(each * value, 0)))]) },
  };
};

/** 내 돈이 다 사라지는 하락 폭(%). 배수가 높을수록 가깝다. */
export const wipeout = (lever: number) => 100 / lever;

/** 강제 청산까지의 거리: 배수를 올릴수록 버틸 수 있는 하락 폭이 빠르게 줄어든다. */
export const liquidate: Model = vals => {
  const lever = num(vals, "lever", 5);
  const room = wipeout(lever);
  return {
    scene: {
      kind: "plot",
      x: axisOf(1, 10, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], value => `${value}배`, "배수"),
      y: axisOf(0, 100, [0, 25, 50, 75, 100], value => pct(value, 0), "내 돈이 다 사라지는 하락 폭"),
      lines: [{ name: "버틸 수 있는 하락 폭", tone: "c", pts: range(1, 10, 0.25).map((x): Pt => [x, wipeout(x)]) }],
      dots: [{ at: [lever, room], tone: "c", label: pct(room), side: lever < 3 ? "right" : "up" }],
    },
    sentence: lever === 1
      ? `빌리지 않으면(1배) 값이 100% 내려 0이 될 때까지 강제로 정리되지 않아요.`
      : `${trim(lever, 0)}배면 값이 ${pct(room)}만 내려도 내 돈이 다 사라져요. 실제로는 그 전에 정해진 선에서 강제로 정리되고, 그 뒤에 값이 올라도 내 것이 아니에요.`,
    table: { head: ["배수", "내 돈이 다 사라지는 하락 폭"], rows: [1, 2, 3, 5, 10].map(value => [`${value}배`, pct(wipeout(value))]) },
  };
};
