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

/** 회원의 답이 계정 기록에 어떻게 됐는지. SAVED는 적음, ALREADY는 이미 답한 문제라 처음 답을 그대로 둠, LIMIT은 오늘 남길 수 있는 답을 다 채움 */
export type PredictRecorded = "SAVED" | "ALREADY" | "LIMIT";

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
  /** 만들어 낸 예시 시세인지. 참이면 종목 이름과 날짜도 지어낸 것이다 */
  sample: boolean;
  /** 비회원의 답은 남기지 않으므로 null이다 */
  recorded: PredictRecorded | null;
}

export const predictApi = {
  /** 몇 번째로 푸는지에 따라 문제가 정해진다. 같은 차례에는 같은 문제가 나온다. */
  question: (turn: number) => request<PredictQuestion>(`/predict/rounds?turn=${turn}`),
  answer: (id: number, days: number, direction: Direction) =>
    request<PredictResult>(`/predict/rounds/${id}/answer`, { method: "POST", body: JSON.stringify({ days, direction }) }),
};
