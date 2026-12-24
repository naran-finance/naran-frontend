import type { Direction, Measure, PredictQuestion, PredictResult } from "../api/predict.ts";

/**
 * 예측 챌린지의 계산과 말. 예시 시세는 거래일로, 실제 기록은 주로 세고, 환율은 비율(%)로, 금리는 차이(%p)로 잰다.
 * 화면 부품 없이 계산만 한다.
 */

/** 서버에는 늘 거래일 수로 보낸다. 한 주는 5거래일이다. */
const DAYS_PER_WEEK = 5;
export type Step = PredictQuestion["step"];

/** 차트의 몇 칸 뒤를 맞히는지 */
export const stepsOf = (days: number, step: Step) => (step === "WEEK" ? days / DAYS_PER_WEEK : days);
export const stepText = (steps: number, step: Step) => `${steps}${step === "WEEK" ? "주" : "일"}`;
/** "2주 뒤", "10일 뒤" */
export const aheadText = (days: number, step: Step) => `${stepText(stepsOf(days, step), step)} 뒤`;

const plain = (value: number, digits: number) => value.toLocaleString("ko-KR", { maximumFractionDigits: digits });

/** 방향 단추 아래에 적는 채점 기준 */
export function ruleText(direction: Direction, measure: Measure, flatWithin: number): string {
  const size = `${plain(flatWithin, 2)}${measure === "POINT" ? "%p" : "%"}`;
  return direction === "UP" ? `${size} 넘게 오름` : direction === "DOWN" ? `${size} 넘게 내림` : `위아래 ${size} 안`;
}

/** "3.21% 올랐어요", "0.15%p 내렸어요", "그대로였어요" */
export function movedText(change: number, measure: Measure): string {
  const size = Math.abs(change).toFixed(2);
  if (Number(size) === 0) return "그대로였어요";
  return `${size}${measure === "POINT" ? "%p" : "%"} ${change > 0 ? "올랐어요" : "내렸어요"}`;
}

/** 기록의 한 줄에 적는 부호 붙은 크기 */
export function signedChange(change: number, measure: Measure): string {
  const size = Math.abs(change).toFixed(2);
  const sign = Number(size) === 0 ? "" : change > 0 ? "+" : "−";
  return `${sign}${size}${measure === "POINT" ? "%p" : "%"}`;
}

/** 지금을 기준으로 바꾼 값. 비율로 재면 지금이 100, 차이로 재면 지금이 0이다. */
export const scaled = (value: number, now: number, measure: Measure) => (measure === "POINT" ? value - now : (value / now) * 100);
/** 바꾼 값을 실제 값으로 되돌린다. */
export const unscaled = (value: number, now: number, measure: Measure) => (measure === "POINT" ? value + now : (value * now) / 100);
export const baseOf = (measure: Measure) => (measure === "POINT" ? 0 : 100);

/** 지금부터의 실제 값(지금을 기준으로 바꾼 것). 실제 구간은 맞힌 날을 지나 구간의 끝까지다. */
export function futureOf(result: PredictResult, measure: Measure): number[] {
  const values = result.reveal ? result.reveal.points.slice(result.reveal.now).map(point => point.value) : result.closes;
  return values.map(value => scaled(value, values[0], measure));
}

/** 뒤 구간을 여는 빠르기. 맞힌 날까지는 천천히, 잠깐 멈췄다가, 그 뒤는 빠르게 연다. */
export const REVEAL_MS = { toJudged: 1500, hold: 500, toEnd: 1100 };

/** 열기 시작한 지 ms가 지났을 때 몇 칸까지 열렸는지. 칸 사이도 이어서 센다. */
export function openedAt(ms: number, judged: number, end: number): number {
  const { toJudged, hold, toEnd } = REVEAL_MS;
  if (ms <= 0) return 0;
  if (ms < toJudged) return (judged * ms) / toJudged;
  if (ms < toJudged + hold || end <= judged) return judged;
  return Math.min(end, judged + ((end - judged) * (ms - toJudged - hold)) / toEnd);
}

/** opened칸까지 열린 선. 칸 사이에서 멈춘 때는 두 값을 이은 선 위의 점까지 그린다. */
export function openedPoints(future: number[], opened: number): { x: number; y: number }[] {
  const whole = Math.min(Math.floor(opened), future.length - 1);
  const points = future.slice(0, whole + 1).map((y, x) => ({ x, y }));
  const part = opened - whole;
  if (part > 0 && whole + 1 < future.length) points.push({ x: opened, y: future[whole] + (future[whole + 1] - future[whole]) * part });
  return points;
}

/** 세로축의 범위. 보이는 값만으로 정한다. 아직 가려진 값이 크다는 것을 빈칸으로 귀띔하지 않으려는 것이다. */
export function heightRange(shown: number[], measure: Measure): [number, number] {
  const low = Math.min(...shown);
  const high = Math.max(...shown);
  const pad = Math.max((high - low) * 0.1, measure === "POINT" ? 0.1 : 1);
  return [low - pad, high + pad];
}

/** 뒤따라오는 평균선. 그때까지의 값만으로 구하므로 앞쪽 window-1칸에는 없다. */
export function trailing(values: number[], window: number): { index: number; y: number }[] {
  return values.slice(window - 1).map((_, at) => ({ index: at + window - 1, y: values.slice(at, at + window).reduce((sum, value) => sum + value, 0) / window }));
}

const monthOf = (day: string) => day.split("-").map(Number);

/** "2008년 9월부터 석 달". 지금부터 구간의 끝까지다. */
export function periodText(from: string, to: string): string {
  const [year, month] = monthOf(from);
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  const months = Math.max(1, Math.round(days / 30.4));
  const length = ["", "한 달", "두 달", "석 달", "넉 달"][months] ?? `${months}개월`;
  return `${year}년 ${month}월부터 ${length}`;
}

/** 그날이 지금에서 몇 주 떨어졌는지. 차트에 사건을 얹을 자리다. */
export const weeksFrom = (now: string, day: string) => (Date.parse(day) - Date.parse(now)) / (7 * 86_400_000);
