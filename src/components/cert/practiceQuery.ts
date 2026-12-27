import type { CertUnitSummary } from "../../api/types";

const SUBJECTS = ["ALL", "S1", "S2", "S3"] as const;
const FORMATS = ["ALL", "OX", "CHOICE"] as const;
const DIFFICULTIES = ["ALL", "BASIC", "INTERMEDIATE", "ADVANCED"] as const;
export const SIZES = [10, 20, 50];

/** 답을 고를 때마다 채점하거나(each) 다 풀고 한꺼번에 채점한다(end). */
export type Grading = "each" | "end";

export interface PracticeQuery {
  subject: (typeof SUBJECTS)[number];
  unit: string;
  /** 핵심 정리의 단원(slug). 전체면 "ALL" */
  chapter: string;
  /** 책갈피한 문제만 */
  saved: boolean;
  format: (typeof FORMATS)[number];
  difficulty: (typeof DIFFICULTIES)[number];
  size: number;
  grading: Grading;
  /** 몇 번째 묶음인지. 1부터 센다. */
  page: number;
  /** 문제 순서를 정하는 번호. 주소에 없으면 화면이 정한다. */
  seed: number | null;
}

function pick<T extends string>(allowed: readonly T[], value: string | null): T {
  return allowed.find(item => item === value?.toUpperCase()) ?? allowed[0];
}

function positive(value: string | null): number | null {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

/** 주소에서 문제 조건을 읽는다. 모르는 값이나 고른 과목에 없는 단원은 전체로 본다. */
export function readPracticeQuery(params: URLSearchParams, units?: CertUnitSummary[]): PracticeQuery {
  const subject = pick(SUBJECTS, params.get("subject"));
  const wanted = params.get("unit")?.toUpperCase() || "ALL";
  const found = units?.find(unit => unit.code === wanted);
  const fits = !units || (found && (subject === "ALL" || found.subject === subject));
  const size = Number(params.get("size"));
  return {
    subject,
    unit: fits ? wanted : "ALL",
    chapter: params.get("chapter") || "ALL",
    saved: params.get("saved") === "1",
    format: pick(FORMATS, params.get("format")),
    difficulty: pick(DIFFICULTIES, params.get("difficulty")),
    size: SIZES.includes(size) ? size : SIZES[0],
    grading: params.get("grading") === "end" ? "end" : "each",
    page: positive(params.get("page")) ?? 1,
    seed: positive(params.get("seed")),
  };
}

/** 주소에서 보는 탭을 뺀 문제 조건. 아무 조건이 없으면 빈 글이다. */
export function conditionsOf(params: URLSearchParams): string {
  const rest = new URLSearchParams(params);
  rest.delete("tab");
  return rest.toString();
}

/** 조건을 바꾼 주소. 첫 묶음부터 다시 시작하고, 기본값인 "ALL"은 주소에 남기지 않는다. */
export function withConditions(params: URLSearchParams, changes: Record<string, string>): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete("page");
  next.delete("seed");
  // 과목이나 단원을 새로 고르면 정리에서 넘어올 때 정한 단원은 푼다. 함께 두면 맞는 문제가 없기 쉽다.
  if ("subject" in changes || "unit" in changes) next.delete("chapter");
  // 책갈피한 문제는 조건을 나누지 않고 모두 푼다. 조건을 고르면 전체 문제로 돌아간다.
  if (Object.keys(changes).length > 0) next.delete("saved");
  for (const [name, value] of Object.entries(changes)) {
    if (value === "ALL") next.delete(name);
    else next.set(name, value);
  }
  return next;
}
