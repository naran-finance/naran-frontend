import type { Direction } from "../../api/predict";

export type Product = "SPOT_1X" | "LEV_2X" | "INV_1X" | "CALL_OPT" | "PUT_OPT";

export const DIRECTIONS: { key: Direction; label: string; rule: string }[] = [
  { key: "UP", label: "오른다", rule: "1% 넘게 오름" },
  { key: "FLAT", label: "횡보", rule: "위아래 1% 안" },
  { key: "DOWN", label: "내린다", rule: "1% 넘게 내림" },
];
/** 며칠 뒤(거래일)를 맞힐지. 차트의 가로축은 늘 가장 먼 날까지 그린다. */
export const HORIZONS = [5, 10, 15];
export const directionLabel = (key: Direction) => DIRECTIONS.find(item => item.key === key)?.label ?? "";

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
