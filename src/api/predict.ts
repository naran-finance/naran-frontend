import { request } from "./client";

export type Direction = "UP" | "FLAT" | "DOWN";

/** 답을 고르기 전에 받는 문제. 종목, 날짜, 실제 가격, 뒤 구간은 들어 있지 않다. */
export interface PredictQuestion {
  id: number;
  /** 만들어 낸 예시 시세인지 */
  sample: boolean;
  /** 지금 가격을 100으로 바꾼 지난 종가. 마지막 값이 지금이다. */
  past: number[];
}

/** 답을 보낸 뒤에 받는 결과 */
export interface PredictResult {
  correct: boolean;
  actual: Direction;
  changePct: number;
  code: string;
  name: string;
  from: string;
  to: string;
  /** 지금부터 맞힌 날까지의 실제 종가 */
  closes: number[];
}

export const predictApi = {
  /** 몇 번째로 푸는지에 따라 문제가 정해진다. 같은 차례에는 같은 문제가 나온다. */
  question: (turn: number) => request<PredictQuestion>(`/predict/rounds?turn=${turn}`),
  answer: (id: number, days: number, direction: Direction) =>
    request<PredictResult>(`/predict/rounds/${id}/answer`, { method: "POST", body: JSON.stringify({ days, direction }) }),
};
