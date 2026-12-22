import { request, type RequestOptions } from "./client";

/** 개인 투자 편향 리포트 API. 계약: omf-docs/contracts/personal-bias-report.md */

export type BiasIndicatorKey = "OVERTRADING" | "DISPOSITION" | "CHASING" | "OVERFITTING" | "OVERCONFIDENCE";
export type BiasStatus = "READY" | "INSUFFICIENT_SAMPLE";
export type BiasLevel = "LOW" | "WATCH" | "HIGH";
export type BiasDataKind = "SYNTHETIC" | "SAMPLE" | "MARKET" | "MIXED" | "NONE";

export interface BiasEvidence {
  key: string;
  label: string;
  /** 계산할 수 없으면 null. 0과 구분한다. */
  value: number | null;
  unit: string;
}

export interface BiasIndicator {
  key: BiasIndicatorKey;
  name: string;
  description: string;
  status: BiasStatus;
  /** 표본이 부족하면 null */
  score: number | null;
  level: BiasLevel | null;
  formula: string;
  sample: { count: number; minimum: number; unit: string; requirement: string };
  evidence: BiasEvidence[];
  interpretation: string;
  limitation: string;
  dataKind: BiasDataKind;
  dataNotice: string;
  learnLink: { label: string; path: string } | null;
}

export interface BiasWeakUnit {
  track: "CERT" | "CONCEPT";
  key: string;
  title: string;
  questionCount: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  recentAccuracyPct: number | null;
  lowSample: boolean;
  wrongTopics: string[];
  reason: string;
  path: string;
  linkLabel: string;
}

export interface BiasReport {
  definitionVersion: string;
  generatedAt: string;
  notice: string;
  readyCount: number;
  indicators: BiasIndicator[];
  weakUnits: { criteria: string; judgedUnits: number; items: BiasWeakUnit[] };
}

export interface BiasSnapshot {
  /** 한국 시간 기준 날짜(YYYY-MM-DD) */
  date: string;
  definitionVersion: string;
  scores: { key: BiasIndicatorKey; score: number | null; sampleCount: number }[];
  updatedAt: string;
}

export const biasApi = {
  getReport: (options?: RequestOptions) => request<BiasReport>("/me/bias-report", options),
  /** 날짜 오름차순. limit는 1~90 */
  getSnapshots: (limit = 30, options?: RequestOptions) =>
    request<{ items: BiasSnapshot[] }>(`/me/bias-report/snapshots?limit=${limit}`, options),
  /** 오늘 스냅샷을 만들거나 갱신한다. 하루에 한 건만 남는다. */
  saveToday: () => request<{ created: boolean; snapshot: BiasSnapshot }>("/me/bias-report/snapshots", { method: "POST" }),
};
