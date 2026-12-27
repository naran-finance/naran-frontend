// 투자자산운용사 실전 모의고사 API.
// backend com.finmate.cert.MockExamDtos와 1:1로 맞춘 타입. 계약: omf-docs contracts/cert-mock-exam.md
import { request } from "./client";
import type { CertGradeAnswer, CertGradedItem, CertQuestionItem, CertSubjectCode } from "./types";

const BASE = "/cert/asset-manager/mock-exams";

export interface MockExamCriteria {
  subjectMinPercent: number;
  averagePassPercent: number;
}

export interface MockExamUnitPlan {
  code: string;
  name: string;
  plannedCount: number;
  paperCount: number;
}

export interface MockExamSubjectPlan {
  code: CertSubjectCode;
  name: string;
  plannedCount: number;
  paperCount: number;
  paperSharePercent: number;
  units: MockExamUnitPlan[];
}

export interface MockExamBlueprint {
  available: boolean;
  contentVersion: string;
  durationMinutes: number;
  submitGraceSeconds: number;
  lateReviewHours: number;
  criteria: MockExamCriteria;
  plannedCount: number;
  paperCount: number;
  complete: boolean;
  subjects: MockExamSubjectPlan[];
  referenceYear: string;
  lawStandardNotice: string;
  notice: string;
}

export interface MockExamQuestion extends CertQuestionItem {
  unit: string;
  unitName: string;
}

export interface MockExamPaper {
  /** 제출할 때 그대로 돌려보내는 서명 토큰. URL에 넣지 않는다. */
  token: string;
  examId: string;
  contentVersion: string;
  startedAt: string;
  endsAt: string;
  serverNow: string;
  remainingSeconds: number;
  expired: boolean;
  durationMinutes: number;
  submitGraceSeconds: number;
  criteria: MockExamCriteria;
  plannedCount: number;
  paperCount: number;
  complete: boolean;
  subjects: MockExamSubjectPlan[];
  referenceYear: string;
  lawStandardNotice: string;
  copyrightNotice: string;
  notice: string;
  questions: MockExamQuestion[];
}

export interface MockExamUnitResult {
  code: string;
  name: string;
  total: number;
  answered: number;
  correctCount: number;
  /** 답을 골랐지만 틀린 문제 */
  wrongCount: number;
  /** 답하지 않은 문제. 점수에서는 틀린 것으로 세고 오답 복습에는 넣지 않는다. */
  unansweredCount: number;
  scorePercent: number;
}

export interface MockExamSubjectResult {
  code: CertSubjectCode;
  name: string;
  plannedCount: number;
  total: number;
  answered: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  scorePercent: number;
  minimumCorrect: number;
  failed: boolean;
  units: MockExamUnitResult[];
}

export interface MockExamResult {
  examId: string;
  contentVersion: string;
  startedAt: string;
  endsAt: string;
  submittedAt: string;
  timing: "ON_TIME" | "LATE";
  verdict: "PASS" | "FAIL" | "NOT_JUDGED";
  failReasons: ("SUBJECT_MINIMUM" | "AVERAGE" | "TIME_EXCEEDED")[];
  criteria: MockExamCriteria;
  plannedCount: number;
  total: number;
  complete: boolean;
  answered: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  scorePercent: number;
  minimumCorrect: number;
  subjects: MockExamSubjectResult[];
  persisted: boolean;
  alreadySubmitted: boolean;
  /** 저장은 했지만 도토리를 적지 않은 까닭. GUEST_PAPER는 로그인하지 않고 받은 시험지다. 까닭이 없으면 null */
  rewardNote?: "GUEST_PAPER" | null;
  referenceYear: string;
  lawStandardNotice: string;
  copyrightNotice: string;
  notice: string;
  items: CertGradedItem[];
}

function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(`${BASE}${path}`, {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export const certExamApi = {
  blueprint: () => request<MockExamBlueprint>(`${BASE}/blueprint`),
  start: () => post<MockExamPaper>(""),
  /** 새로고침 뒤 같은 시험지와 서버 기준 시각을 다시 받는다. 시간은 늘어나지 않는다. */
  resume: (token: string) => post<MockExamPaper>("/resume", { token }),
  submit: (token: string, answers: CertGradeAnswer[]) => post<MockExamResult>("/submit", { token, answers }),
  /** 풀던 시험을 버린다. 서버에는 아무 기록도 남지 않고, 그 시험지는 다시 이어 풀거나 낼 수 없다. */
  abandon: (token: string) => post<void>("/abandon", { token }),
};
