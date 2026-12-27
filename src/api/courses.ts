import { request } from "./client";
import type { CourseView, LearningConceptDetail, RoadmapResponse } from "./types";

// 과정 목록, 과정 지도, 개념 화면이 쓰는 응답. 원본은 omf-docs/contracts/learning-courses.md다.

/** TRACK 주제별 과정, PATH 여러 주제를 가로지르는 입문 경로, ROADMAP 성향별 교과서 */
export type CourseKind = "TRACK" | "PATH" | "ROADMAP";

export interface CourseCard {
  id: string;
  title: string;
  summary: string;
  stageCount: number;
  conceptCount: number;
  kind: CourseKind;
  /** 화면에 그대로 보여 주는 말: 입문, 기초, 심화 */
  level: string;
  minutes: number;
  order: number;
  quizCount: number;
}

export interface CourseList {
  version: string;
  passScorePercent: number;
  courses: CourseCard[];
}

export interface NextConcept {
  slug: string;
  title: string;
  stageTitle: string;
}

export interface MyCourse extends CourseCard {
  passedCount: number;
  percent: number;
  /** 순서에서 처음으로 통과하지 못한 개념. 모두 통과했으면 null */
  nextConcept: NextConcept | null;
  /** 이 과정의 개념에서 확인 문제를 마지막으로 낸 때 */
  lastStudiedAt: string | null;
}

/** 한 개념이 여러 과정에 들어 있으므로 전체 수는 과정별 수를 더하지 않고 맨 위의 값을 쓴다. */
export interface MyCourseList {
  version: string;
  passScorePercent: number;
  conceptCount: number;
  passedCount: number;
  lastStudiedAt: string | null;
  courses: MyCourse[];
}

export interface CourseDetail extends CourseView {
  kind: CourseKind;
  level: string;
  minutes: number;
  order: number;
}

export interface Roadmap extends Omit<RoadmapResponse, "course"> {
  course: CourseDetail;
}

export interface LearningSummary {
  concepts: number;
  quizzes: number;
  /** 주제별 과정의 수 */
  courses: number;
  terms: number;
  courseKinds: Partial<Record<CourseKind, number>>;
}

export interface ConceptExample {
  title: string;
  steps: string[];
  note: string | null;
}

interface FigureBase {
  title: string;
  caption: string | null;
  /** 지어낸 예시 숫자면 true */
  synthetic: boolean;
}

export interface FigureSeries {
  name: string;
  values: number[];
}

export interface ChartFigure extends FigureBase {
  type: "BARS" | "LINE";
  unit: string | null;
  labels: string[];
  series: FigureSeries[];
}

export interface TableFigure extends FigureBase {
  type: "TABLE";
  columns: string[];
  rows: string[][];
}

export interface StepsFigure extends FigureBase {
  type: "STEPS";
  items: { title: string; body: string }[];
}

export interface CompareFigure extends FigureBase {
  type: "COMPARE";
  columns: { title: string; points: string[] }[];
}

export type ConceptFigure = ChartFigure | TableFigure | StepsFigure | CompareFigure;

export interface ConceptLink {
  slug: string;
  title: string;
}

/** 개념이 든 과정 하나와 그 안에서의 자리. position은 1부터 센다. */
export interface ConceptCourse {
  courseId: string;
  courseTitle: string;
  kind: CourseKind;
  stageTitle: string;
  position: number;
  total: number;
  prev: ConceptLink | null;
  next: ConceptLink | null;
}

export interface ConceptDetail extends Omit<LearningConceptDetail, "diagramKey"> {
  /** 미리 그려 둔 구조 그림의 종류. null이면 그리지 않는다. */
  diagramKey: string | null;
  /** 본문의 수치와 제도를 출처에서 확인한 날(YYYY-MM-DD) */
  asOf: string | null;
  example: ConceptExample | null;
  /** 모르는 type이 올 수 있어 그릴 때 한 번 더 가린다. */
  figure: ConceptFigure | null;
  /** 관련 용어의 용어 사전 slug */
  terms: string[];
  /** TRACK, PATH, ROADMAP 순서. 첫 항목이 대표 과정이다. */
  courses: ConceptCourse[];
}

const at = (path: string, id: string) => `${path}/${encodeURIComponent(id)}`;

export const coursesApi = {
  list: () => request<CourseList>("/learning/courses"),
  mine: () => request<MyCourseList>("/me/courses"),
  get: (courseId: string) => request<CourseDetail>(at("/learning/courses", courseId)),
  getMine: (courseId: string) => request<CourseDetail>(at("/me/courses", courseId)),
  roadmap: () => request<Roadmap>("/learning/roadmap"),
  myRoadmap: () => request<Roadmap>("/me/roadmap"),
  summary: () => request<LearningSummary>("/learning/summary"),
  concept: (slug: string) => request<ConceptDetail>(at("/learning/concepts", slug)),
};
