import { request } from "./client";
import type { MockExamCriteria } from "./certExam";
import type { CertSubjectCode } from "./types";

export interface CertPlanToday {
  /** 계획을 한 번이라도 저장했는지 */
  saved: boolean;
  examDate: string | null;
  daysLeft: number | null;
  dailyGoal: number;
  solvedToday: number;
}

export interface CertDay {
  date: string;
  solved: number;
  correct: number;
}

export interface CertUnitProgress {
  code: string;
  name: string;
  subject: CertSubjectCode;
  subjectName: string;
  /** 실제 시험에서 이 단원이 차지하는 문항 수 */
  examCount: number;
  total: number;
  solved: number;
  /** 마지막에 틀린 문제 */
  wrong: number;
}

export interface CertMockScore {
  attemptId: string;
  takenAt: string;
  total: number;
  correct: number;
  percent: number;
  passed: boolean;
  subjects: { code: CertSubjectCode; name: string; total: number; correct: number; percent: number; belowMinimum: boolean }[];
}

export interface CertPlanStatus {
  today: CertPlanToday;
  totalQuestions: number;
  solvedQuestions: number;
  wrongQuestions: number;
  /** 남은 날에 안 푼 문제를 다 풀려면 하루에 몇 문제인지. 시험일이 없으면 null */
  perDay: number | null;
  days: CertDay[];
  units: CertUnitProgress[];
  mocks: CertMockScore[];
  criteria: MockExamCriteria;
}

/** 투운사 시험 계획 계약(omf-docs/contracts/cert-study-plan.md). */
export const certPlanApi = {
  status: () => request<CertPlanStatus>("/me/cert-plan"),
  today: () => request<CertPlanToday>("/me/cert-plan/today"),
  save: (plan: { examDate: string | null; dailyGoal: number }) =>
    request<CertPlanToday>("/me/cert-plan", { method: "PUT", body: JSON.stringify(plan) }),
};
