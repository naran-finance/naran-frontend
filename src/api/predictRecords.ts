import { request } from "./client";
import type { Direction, Measure } from "./predict";

/** 맞힌 수를 세는 한 묶음 */
interface Tally {
  total: number;
  correct: number;
}

/** 최근에 낸 답 한 줄. 종목과 문제 번호는 오지 않는다. */
export interface PredictRecent {
  /** 답한 때. 한국 시간이고 초 단위다 */
  answeredAt: string;
  days: number;
  direction: Direction;
  correct: boolean;
  /** 그 기간에 실제로 움직인 크기. measure가 POINT면 %p다 */
  changePct: number;
  measure: Measure;
  /** 예시 시세로 푼 답인지 */
  sample: boolean;
}

/** 회원이 예측 챌린지에서 낸 답의 요약(omf-docs/contracts/prediction-rounds.md). 로그인한 채로 낸 답만 센다. */
export interface PredictSummary extends Tally {
  /** 정답률(%). 답이 minForRate번이 안 되면 null */
  rate: number | null;
  /** 정답률을 보여 주기 시작하는 답의 수 */
  minForRate: number;
  /** 기록이 모두 예시 시세로 푼 것인지 */
  sampleOnly: boolean;
  /** 실제 기록으로 푼 답과 예시 시세로 푼 답. 이 순서로 늘 두 줄이다 */
  byData: (Tally & { sample: boolean })[];
  /** 고른 방향마다. 오른다, 횡보, 내린다 순서로 늘 세 줄이다 */
  byDirection: (Tally & { direction: Direction })[];
  /** 며칠 뒤를 맞혔는지에 따라. bucket은 5, 10, 15이고 늘 세 줄이다 */
  byDays: (Tally & { bucket: number })[];
  /** 최근에 낸 답 스무 줄. 가장 최근 것이 먼저다 */
  recent: PredictRecent[];
  streak: {
    /** 가장 최근 답부터 이어서 맞힌 횟수 */
    current: number;
    /** 가장 길게 이어서 맞힌 횟수 */
    best: number;
  };
}

export const predictRecordsApi = {
  summary: () => request<PredictSummary>("/me/predict/summary"),
};
