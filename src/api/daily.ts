import { request, type RequestOptions } from "./client";
import type { CertReference } from "./types";

/** 오늘의 학습 계약: omf-docs/contracts/daily-learning.md */
export type DailyTrack = "BASIC" | "CERT";

export interface DailyResult {
  /** "모르겠어요"를 골랐으면 null */
  selectedChoiceId: string | null;
  correctChoiceId: string;
  correct: boolean;
  /** 고른 보기에 대한 설명 */
  note: string | null;
  explanation: string;
  takeaway: string;
  /** 투운사 문제의 근거. 용어와 개념 문제면 빈 배열 */
  references: CertReference[];
  link: { label: string; to: string };
}

export interface DailyQuestion {
  id: string;
  kind: "TERM" | "CONCEPT" | "CERT";
  /** 예전에 푼 문제를 다시 내는 것인지 */
  review: boolean;
  topic: string;
  prompt: string;
  passage: string | null;
  choices: { id: string; text: string }[];
  /** 아직 답하지 않았으면 null */
  result: DailyResult | null;
}

export interface DailyDay {
  date: string;
  correct: number;
  total: number;
}

export interface DailyStats {
  streak: number;
  longestStreak: number;
  completedDays: number;
  days: DailyDay[];
}

export interface DailyToday {
  date: string;
  track: DailyTrack;
  questions: DailyQuestion[];
  /** 비회원이면 null */
  stats: DailyStats | null;
  notice: string;
}

export interface DailySummary {
  date: string;
  track: DailyTrack;
  total: number;
  answered: number;
  correct: number;
  completed: boolean;
  stats: DailyStats;
}

interface DailyAnswerRequest {
  date: string;
  track: DailyTrack;
  questionId: string;
  choiceId: string | null;
}

const base = (member: boolean) => (member ? "/me/daily" : "/daily");

export const dailyApi = {
  today: (member: boolean, track?: DailyTrack, options?: RequestOptions) =>
    request<DailyToday>(`${base(member)}${track ? `?track=${track}` : ""}`, options),
  answer: (member: boolean, body: DailyAnswerRequest, options?: RequestOptions) =>
    request<{ result: DailyResult; completed: boolean; stats: DailyStats | null }>(`${base(member)}/answers`, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    }),
  summary: (options?: RequestOptions) => request<DailySummary>("/me/daily/summary", options),
};
