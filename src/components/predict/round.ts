import type { StudioSymbolDto } from "../../api/client";
import { fundsApi } from "../../api/funds";

export type Direction = "UP" | "FLAT" | "DOWN";
export type Product = "SPOT_1X" | "LEV_2X" | "INV_1X" | "CALL_OPT" | "PUT_OPT";

export const DIRECTIONS: { key: Direction; label: string; rule: string }[] = [
  { key: "UP", label: "오른다", rule: "1% 넘게 오름" },
  { key: "FLAT", label: "횡보", rule: "위아래 1% 안" },
  { key: "DOWN", label: "내린다", rule: "1% 넘게 내림" },
];
export const directionLabel = (key: Direction) => DIRECTIONS.find(item => item.key === key)?.label ?? "";

export interface Round {
  /** 구간이 짧아 문제로 낼 수 없으면 false */
  playable: boolean;
  name: string;
  source: string;
  points: { date: string; close: number }[];
  /** 지금에 해당하는 점의 순서. 이 뒤는 답을 고르기 전까지 어디에도 보여 주지 않는다. */
  split: number;
}

// 채권과 단기자금은 보름에 1%도 잘 움직이지 않아 답이 늘 횡보다. 레버리지와 인버스는 결과에서 견주는 상품이라 뺀다.
const TOO_QUIET_OR_GEARED = ["BOND", "MONEY_MARKET", "LEVERAGE_INVERSE"];
export const usable = (symbols: StudioSymbolDto[]) => symbols.filter(symbol => !TOO_QUIET_OR_GEARED.includes(symbol.category));

/** 회차 번호로 종목과 구간을 정한다. 같은 번호면 늘 같은 문제다. */
export async function loadRound(symbols: StudioSymbolDto[], number: number): Promise<Round> {
  const symbol = symbols[Math.abs(number) % symbols.length];
  const { points: series } = await fundsApi.history(symbol.code, 365);
  const start = (Math.abs(number) * 37) % Math.max(1, series.length - 75);
  const points = series.slice(start, start + 65).map(({ date, close }) => ({ date, close }));
  return {
    playable: points.length >= 20 && points.every(point => Number.isFinite(point.close) && point.close > 0),
    name: symbol.name,
    source: symbol.dataSource || "SAMPLE",
    points,
    split: points.length >= 26 ? Math.max(10, Math.min(45, points.length - 16)) : Math.max(1, points.length - 6),
  };
}

export interface Outcome {
  /** 지금부터 결과가 나온 날까지의 종가 */
  closes: number[];
  days: number;
  changePct: number;
  actual: Direction;
}

export function judge({ points, split }: Round, horizon: number): Outcome {
  const end = Math.min(points.length - 1, split + horizon);
  const closes = points.slice(split, end + 1).map(point => point.close);
  const changePct = ((closes[closes.length - 1] - closes[0]) / Math.max(closes[0], 1e-6)) * 100;
  return { closes, days: end - split, changePct, actual: changePct > 1 ? "UP" : changePct < -1 ? "DOWN" : "FLAT" };
}

/** 옵션을 산 값. 기초자산 가격의 3.5%로 가정한다. */
export const PREMIUM_PCT = 3.5;

/** 같은 기간에 상품별로 얼마가 됐을지. 배수 상품은 날마다 배수를 다시 맞춘다. */
export function productReturn(closes: number[], product: Product): number {
  let spot = 1;
  let double = 1;
  let inverse = 1;
  for (let i = 1; i < closes.length; i++) {
    const daily = (closes[i] - closes[i - 1]) / Math.max(closes[i - 1], 1e-6);
    spot *= Math.max(0.01, 1 + daily);
    double *= Math.max(0.01, 1 + 2 * daily);
    inverse *= Math.max(0.01, 1 - daily);
  }
  const total = (spot - 1) * 100;
  const option = (gain: number) => ((Math.max(0, gain) - PREMIUM_PCT) / PREMIUM_PCT) * 100;
  switch (product) {
    case "SPOT_1X": return total;
    case "LEV_2X": return (double - 1) * 100;
    case "INV_1X": return (inverse - 1) * 100;
    case "CALL_OPT": return option(total);
    case "PUT_OPT": return option(-total);
  }
}

export interface Score {
  played: number;
  wins: number;
  streak: number;
}

// 내 학습 화면도 같은 값을 읽는다.
const SCORE_KEY = "naran.predict.stats.v1";
const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);

export function loadScore(): Score {
  try {
    const saved = (JSON.parse(localStorage.getItem(SCORE_KEY) ?? "null") ?? {}) as Partial<Record<keyof Score, unknown>>;
    const played = whole(saved.played);
    const wins = Math.min(whole(saved.wins), played);
    return { played, wins, streak: Math.min(whole(saved.streak), wins) };
  } catch {
    return { played: 0, wins: 0, streak: 0 };
  }
}

export function addScore(before: Score, won: boolean): Score {
  const next = { played: before.played + 1, wins: before.wins + (won ? 1 : 0), streak: won ? before.streak + 1 : 0 };
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(next));
  } catch {
    // 저장이 막힌 브라우저에서는 이 화면을 여는 동안만 센다.
  }
  return next;
}
