import { request } from "./client";

export type Direction = "UP" | "FLAT" | "DOWN";
/** 움직임을 재는 방법. PERCENT는 비율(%), POINT는 차이(%p) */
export type Measure = "PERCENT" | "POINT";

/** 답을 고르기 전에 받는 문제. 무엇의 차트인지, 날짜, 실제 값, 뒤 구간은 들어 있지 않다. */
export interface PredictQuestion {
  /** 답을 보낼 때 쓰는 번호. 서버만 풀 수 있고, 받은 사람만 쓸 수 있다. */
  id: string;
  /** 만들어 낸 예시 시세인지. 거짓이면 실제로 있었던 기록에서 자른 구간이다. */
  sample: boolean;
  /** 차트의 한 칸이 하루인지 한 주인지 */
  step: "DAY" | "WEEK";
  measure: Measure;
  /** 이 안의 움직임은 횡보로 채점한다 */
  flatWithin: number;
  /** 답한 뒤에 열리는 칸 수 */
  reach: number;
  /** 잘린 데까지의 값. PERCENT면 지금이 100, POINT면 지금이 0이다. 마지막 값이 지금이다. */
  past: number[];
}

/** 회원의 답이 계정 기록에 어떻게 됐는지. SAVED는 적음, ALREADY는 이미 답한 문제라 처음 답을 그대로 둠, LIMIT은 오늘 남길 수 있는 답을 다 채움 */
export type PredictRecorded = "SAVED" | "ALREADY" | "LIMIT";

/** 실제 기록에서 자른 구간을 답한 뒤에 밝히는 것 */
export interface PredictReveal {
  unit: string;
  /** 보여 준 앞부분부터 맞힌 날을 지나 구간의 끝까지. 주마다 한 점이다. */
  points: { date: string; value: number }[];
  /** points에서 지금에 해당하는 자리 */
  now: number;
  /** points에서 맞힌 날의 자리 */
  judged: number;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
}

/** 답을 보낸 뒤에 받는 결과 */
export interface PredictResult {
  correct: boolean;
  actual: Direction;
  /** 움직인 크기. 등락률(%)이고, POINT로 재는 문제는 %p다 */
  changePct: number;
  code: string;
  name: string;
  from: string;
  to: string;
  /** 지금부터 맞힌 날까지의 실제 값 */
  closes: number[];
  /** 만들어 낸 예시 시세인지. 참이면 종목 이름과 날짜도 지어낸 것이다 */
  sample: boolean;
  /** 비회원의 답은 남기지 않으므로 null이다 */
  recorded: PredictRecorded | null;
  /** 실제 구간이 아니면 null이다 */
  reveal: PredictReveal | null;
}

export const predictApi = {
  /** 사람과 차례에 따라 문제가 정해진다. 같은 사람이 같은 차례를 다시 받으면 같은 문제가 나온다. */
  question: (turn: number) => request<PredictQuestion>(`/predict/rounds?turn=${turn}`),
  answer: (id: string, days: number, direction: Direction) =>
    request<PredictResult>(`/predict/rounds/${id}/answer`, { method: "POST", body: JSON.stringify({ days, direction }) }),
};
