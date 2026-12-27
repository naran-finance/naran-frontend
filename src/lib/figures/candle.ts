import { axisOf, fixed, num, str, trim, won } from "./format.ts";
import type { Candle, Model, Pt } from "./types.ts";

/** 봉 하나의 해부: 종가를 밀면 몸통의 길이와 색이 바뀐다. 시가보다 높으면 양봉(빨강), 낮으면 음봉(파랑)이다. */
export const one: Model = vals => {
  const open = num(vals, "open", 20000);
  const high = num(vals, "high", 20600);
  const low = num(vals, "low", 19700);
  const close = Math.min(high, Math.max(low, num(vals, "close", 20400)));
  const body = close > open ? `종가 ${won(close)}이 시가 ${won(open)}보다 높아서 빨간 양봉이에요.` : close < open ? `종가 ${won(close)}이 시가 ${won(open)}보다 낮아서 파란 음봉이에요.` : `종가와 시가가 ${won(open)}으로 같아서 몸통이 선처럼 얇아요.`;
  return {
    scene: {
      kind: "candle",
      min: 19500,
      max: 20800,
      candles: [{ open, high, low, close }],
      focus: 0,
      ticks: [19600, 20000, 20400, 20800].map(at => ({ at, label: fixed(at) })),
    },
    sentence: `${body} 위아래로 나온 선은 그날 ${won(high)}까지 올랐고 ${won(low)}까지 내렸다는 뜻이에요.`,
    table: {
      head: ["이름", "값", "뜻"],
      rows: [
        ["시가", won(open), "그날 처음 체결된 값"],
        ["고가", won(high), "그날 가장 높았던 값"],
        ["저가", won(low), "그날 가장 낮았던 값"],
        ["종가", won(close), "그날 마지막에 체결된 값"],
        ["봉의 종류", close > open ? "양봉" : close < open ? "음봉" : "몸통 없음", close > open ? "종가가 시가보다 높아요" : close < open ? "종가가 시가보다 낮아요" : "종가와 시가가 같아요"],
      ],
    },
  };
};

/** 체결된 값들을 봉 하나(시가, 고가, 저가, 종가)로 줄인다. */
export function candleOf(trades: number[]): Candle {
  return { open: trades[0], high: Math.max(...trades), low: Math.min(...trades), close: trades[trades.length - 1] };
}

// 봉차트 읽기 개념의 본문과 같은 하루: 시가 20,000원, 고가 20,600원, 저가 19,700원, 종가 20,400원
const TRADES = [20000, 20300, 20600, 19700, 20100, 20400];

/** 봉 만들기: 체결이 하나씩 쌓이면서 봉의 몸통과 꼬리가 생긴다. 차트는 이미 이루어진 거래의 기록이다. */
export const build: Model = vals => {
  const at = Math.min(TRADES.length - 1, Math.max(0, Math.round(num(vals, "step", 0))));
  const seen = TRADES.slice(0, at + 1);
  const now = candleOf(seen);
  const last = seen[seen.length - 1];
  const text = at === 0
    ? `첫 체결 ${won(last)}이 시가예요. 아직 봉은 선 하나예요.`
    : at === TRADES.length - 1
      ? `마지막 체결 ${won(last)}이 종가예요. 여섯 번의 체결이 시가 ${won(now.open)}, 고가 ${won(now.high)}, 저가 ${won(now.low)}, 종가 ${won(now.close)}인 봉 하나로 남아요.`
      : last === now.high
        ? `${won(last)}에 체결되면 지금까지 가장 높은 값이라 고가가 ${won(last)}이 돼요. 봉의 위쪽이 그만큼 길어져요.`
        : last === now.low
          ? `${won(last)}에 체결되면 지금까지 가장 낮은 값이라 저가가 ${won(last)}이 돼요. 지금 값이 시가보다 낮아서 파란 음봉이에요.`
          : `${won(last)}에 체결되면 시가 ${won(now.open)}보다 높아서 빨간 양봉이에요. 고가 ${won(now.high)}과 저가 ${won(now.low)}은 위아래 선으로 남아요.`;
  return {
    scene: { kind: "candle", min: 19500, max: 20800, candles: [at === 0 ? { ...now, name: "아직 선 하나" } : now], focus: 0, ticks: [19600, 20000, 20400, 20800].map(value => ({ at: value, label: fixed(value) })), trail: seen },
    sentence: text,
    table: { head: ["체결 차례", "체결된 값", "그때까지의 고가", "그때까지의 저가"], rows: TRADES.map((value, index) => { const one = candleOf(TRADES.slice(0, index + 1)); return [`${index + 1}번째`, won(value), won(one.high), won(one.low)]; }) },
  };
};

const DAYS = ["첫째 날", "둘째 날", "셋째 날", "넷째 날", "다섯째 날"];
const VOLUMES = [120, 95, 310, 140, 105];

/** 닷새의 거래량: 막대는 얼마나 많이 거래됐는지만 알려 준다. 고른 날을 닷새 평균과 견준다. 단위는 만 주 */
export const volume: Model = vals => {
  const day = Math.min(VOLUMES.length - 1, Math.max(0, Number(str(vals, "day", "2")) || 0));
  const average = VOLUMES.reduce((sum, value) => sum + value, 0) / VOLUMES.length;
  const now = VOLUMES[day];
  const times = now / average;
  return {
    scene: {
      kind: "plot",
      x: axisOf(-0.6, 4.6, [0, 1, 2, 3, 4], value => DAYS[value]),
      y: axisOf(0, 350, [0, 100, 200, 300], value => (value === 0 ? "0" : `${value}만`), "거래량(주)"),
      bars: VOLUMES.map((value, index) => ({ at: index, from: 0, to: value, tone: index === day ? "c" as const : "quiet" as const, width: 0.5 })),
      refs: [{ y: average, label: `닷새 평균 ${fixed(average)}만 주`, start: day > 2 }],
      dots: [{ at: [day, now], tone: "c", label: `${fixed(now)}만 주`, side: "up" }],
    },
    sentence: `${DAYS[day]} 거래량 ${fixed(now)}만 주는 닷새 평균 ${fixed(average)}만 주의 ${times >= 1 ? `${trim(times)}배` : `${trim(times * 100, 0)}%`}예요. 막대는 얼마나 많이 거래됐는지만 알려 줘요. 그날 값이 올랐는지 내렸는지는 막대만으로 알 수 없어요.`,
    table: { head: ["날", "거래량", "닷새 평균과 견주면"], rows: VOLUMES.map((value, index) => [DAYS[index], `${fixed(value)}만 주`, `${trim(value / average)}배`]) },
  };
};

/** 이동평균: 마지막 날까지 window일의 평균. 날이 모자란 앞쪽은 비운다. */
export function movingAverage(values: number[], window: number): (number | null)[] {
  return values.map((_, index) => (index + 1 < window ? null : values.slice(index + 1 - window, index + 1).reduce((sum, value) => sum + value, 0) / window));
}

const CLOSES = [10000, 10200, 10100, 10400, 10300, 10800, 11000, 11200, 10900, 10500, 10200, 10000];

/** 종가와 5일 이동평균: 평균은 지난 닷새를 함께 담아서 값보다 늦게 움직인다. */
export const average: Model = vals => {
  const day = Math.min(CLOSES.length, Math.max(5, Math.round(num(vals, "day", 8))));
  const line = movingAverage(CLOSES, 5);
  const close = CLOSES[day - 1];
  const mean = line[day - 1] ?? close;
  const peakClose = CLOSES.indexOf(Math.max(...CLOSES)) + 1;
  const means = line.map(value => value ?? 0);
  const peakMean = means.indexOf(Math.max(...means)) + 1;
  const gap = close - mean;
  return {
    scene: {
      kind: "plot",
      x: axisOf(1, 12, [1, 3, 5, 7, 9, 11], value => `${value}일째`),
      y: axisOf(9800, 11400, [10000, 10400, 10800, 11200], value => fixed(value), "값(원)"),
      lines: [
        { name: "종가", tone: "quiet", pts: CLOSES.map((value, index): Pt => [index + 1, value]) },
        { name: "5일 이동평균", tone: "c", pts: line.flatMap((value, index): Pt[] => (value === null ? [] : [[index + 1, value]])) },
      ],
      dots: [
        { at: [day, close], tone: "quiet", label: `종가 ${fixed(close)}`, side: gap >= 0 ? "up" : "down" },
        { at: [day, mean], tone: "c", label: `평균 ${fixed(mean)}`, side: gap >= 0 ? "down" : "up" },
      ],
    },
    sentence: `${day}일째 종가는 ${won(close)}, 지난 닷새의 평균은 ${won(mean)}이에요. ${gap === 0 ? "둘이 같아요." : `종가가 평균보다 ${won(Math.abs(gap))} ${gap > 0 ? "높아요" : "낮아요"}.`} 종가는 ${peakClose}일째에, 평균은 ${peakMean}일째에 가장 높았어요. 평균은 지난 닷새를 함께 담아서 언제나 값보다 늦게 움직여요.`,
    table: { head: ["날", "종가", "5일 이동평균"], rows: CLOSES.map((value, index) => [`${index + 1}일째`, won(value), line[index] === null ? "-" : won(line[index] ?? 0)]) },
  };
};
