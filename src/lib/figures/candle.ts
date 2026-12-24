import { fixed, num, won } from "./format.ts";
import type { Model } from "./types.ts";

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
