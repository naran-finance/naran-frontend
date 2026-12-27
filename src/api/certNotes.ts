import { request } from "./client";
import type { CertQuestionFormat, CertQuestionItem, CertReference, CertSubjectCode } from "./types";

/** 앞으로 바뀌는 내용. 지금 기준의 글 옆에 함께 보여 준다. */
export interface CertChange {
  from: string;
  text: string;
}

export interface CertChapterSummary {
  slug: string;
  name: string;
  unit: string;
  unitName: string;
  /** 무엇을 묻는지 두 문장 */
  asks: string[];
  pointCount: number;
  formulaCount: number;
  hasChange: boolean;
  /** 이 단원의 문항. 문항에서 단원을 찾을 때도 쓴다. */
  questionIds: string[];
}

export interface CertSubjectChapters {
  code: CertSubjectCode;
  name: string;
  shortName: string;
  chapters: CertChapterSummary[];
}

interface NotesBase {
  /** 전문가 검수를 마쳤는지 */
  reviewed: boolean;
  lawStandardNotice: string;
  checkedOn: string;
}

export interface CertNotesIndex extends NotesBase {
  chapterCount: number;
  formulaCount: number;
  subjects: CertSubjectChapters[];
}

/** 외울 것 하나나 함정 하나. text의 [[와 ]] 사이가 가리는 말이다. */
export interface CertPoint {
  text: string;
  basis: CertReference[];
  change: CertChange | null;
}

export interface CertTable {
  title: string;
  head: string[];
  rows: string[][];
  basis: CertReference[];
}

export interface CertFormula {
  id: string;
  name: string;
  expression: string;
  chapter: string;
  chapterName: string;
  subject: CertSubjectCode;
  symbols: { symbol: string; meaning: string }[];
  when: string;
  example: { prompt: string; steps: string[]; answerText: string };
  pitfalls: string[];
  basis: CertReference[];
  questionIds: string[];
}

export interface CertChapterRef {
  slug: string;
  name: string;
}

export interface CertChapter extends NotesBase, CertChapterRef {
  subject: CertSubjectCode;
  subjectName: string;
  unit: string;
  unitName: string;
  change: CertChange | null;
  asks: string[];
  points: CertPoint[];
  tables: CertTable[];
  traps: CertPoint[];
  formulas: CertFormula[];
  questions: { id: string; topic: string; format: CertQuestionFormat; difficulty: CertQuestionItem["difficulty"] }[];
  previous: CertChapterRef | null;
  next: CertChapterRef | null;
}

export interface CertFormulaBook extends NotesBase {
  formulaCount: number;
  subjects: { code: CertSubjectCode; name: string; shortName: string; chapters: (CertChapterRef & { formulas: CertFormula[] })[] }[];
}

export interface CertNoteHit {
  kind: "CHAPTER" | "FORMULA" | "POINT" | "TABLE" | "TRAP";
  chapter: string;
  chapterName: string;
  subject: CertSubjectCode;
  title: string | null;
  text: string;
  formulaId: string | null;
}

export interface CertChapterProgress {
  slug: string;
  total: number;
  solved: number;
  /** 마지막에 틀린 문항 */
  wrong: number;
  accuracyPercent: number | null;
}

export interface CertOneQuestion {
  question: CertQuestionItem;
  chapter: CertChapterRef;
  contentVersion: string;
  lawStandardNotice: string;
  educationNotice: string;
}

const BASE = "/cert/asset-manager";
let index: Promise<CertNotesIndex> | null = null;

/** 핵심 정리와 공식집, 문항 하나의 계약(omf-docs/contracts/cert-notes.md). */
export const certNotesApi = {
  /** 단원 목록. 해설마다 단원을 찾는 데 쓰여, 한 번 받은 것을 이 탭에서 함께 쓴다. */
  index: () => {
    index ??= request<CertNotesIndex>(`${BASE}/notes`).catch(error => { index = null; throw error; });
    return index;
  },
  chapter: (slug: string) => request<CertChapter>(`${BASE}/notes/${encodeURIComponent(slug)}`),
  formulas: () => request<CertFormulaBook>(`${BASE}/formulas`),
  search: (q: string) => request<{ query: string; total: number; hits: CertNoteHit[] }>(`${BASE}/notes/search?q=${encodeURIComponent(q.slice(0, 50))}`),
  progress: () => request<{ chapters: CertChapterProgress[] }>(`${BASE}/notes/progress`),
  question: (id: string) => request<CertOneQuestion>(`${BASE}/questions/${encodeURIComponent(id)}`),
};
