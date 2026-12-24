/**
 * 개념 화면이 무엇을 어떤 차례로 보여 주고, 확인 문제를 통과한 뒤 어디로 보낼지 정한다.
 * 화면 부품 없이 계산만 한다.
 */

export type SectionId = "read" | "figure" | "example" | "data" | "points" | "myth" | "check" | "terms" | "quiz" | "try" | "more";

export interface Section {
  id: SectionId;
  label: string;
}

export type FigureType = "BARS" | "LINE" | "TABLE" | "STEPS" | "COMPARE";

const filled = (value: unknown): value is unknown[] => Array.isArray(value) && value.length > 0;
const listIn = (item: unknown, key: string): unknown[] | null => {
  const list = typeof item === "object" && item !== null ? (item as Record<string, unknown>)[key] : null;
  return Array.isArray(list) ? list : null;
};

/**
 * 그릴 수 있는 그림의 종류. 모르는 종류이거나 그릴 값이 없으면 null이고, 그때는 그림 자리를 만들지 않는다.
 * 서버 자료에 새 종류가 생겨도 화면이 깨지지 않도록 모양을 직접 확인한다.
 */
export function drawableType(figure: unknown): FigureType | null {
  if (typeof figure !== "object" || figure === null) return null;
  const { type, labels, series, columns, rows, items } = figure as Record<string, unknown>;
  if (type === "BARS" || type === "LINE") {
    if (!filled(labels) || !filled(series) || !series.every(item => listIn(item, "values"))) return null;
    return series.some(item => listIn(item, "values")?.some(value => typeof value === "number" && Number.isFinite(value))) ? type : null;
  }
  if (type === "TABLE") return filled(columns) && filled(rows) && rows.every(row => Array.isArray(row)) ? type : null;
  if (type === "STEPS") return filled(items) ? type : null;
  if (type === "COMPARE") return filled(columns) && columns.every(column => listIn(column, "points")) ? type : null;
  return null;
}

/** 본문에 딸린 자료 구역의 이름. 표를 그림이라고 부르지 않도록 자료의 종류에 맞춘다. "그림으로 보기"는 개념 그림의 이름이라 차트에는 쓰지 않는다. */
export function figureLabel(type: string | null): string {
  if (type === "TABLE") return "표로 보기";
  if (type === "STEPS") return "순서로 보기";
  if (type === "COMPARE") return "나란히 보기";
  if (type === "BARS" || type === "LINE") return "차트로 보기";
  return "그림으로 보기";
}

export interface SectionFacts {
  /** 개념 그림(프런트의 그림 표)이 있는지. 설명 첫 문단 바로 뒤에 나온다. */
  picture: boolean;
  hasExample: boolean;
  /** 본문에 딸린 자료(표, 순서, 견주기, 차트)의 종류. 옛 구조 그림만 있으면 아무 이름이나, 없으면 null */
  figure: string | null;
  keyPoints: number;
  hasMyth: boolean;
  checklist: number;
  /** 사전에서 찾은 관련 용어의 수 */
  terms: number;
  quizCount: number;
  hasExperiment: boolean;
  /** 더 자세히 볼 개념과 함께 볼 개념의 수 */
  more: number;
}

/** 화면에 나오는 구역을 읽는 차례대로. 내용이 없는 구역은 만들지 않는다. */
export function sectionsOf(facts: SectionFacts): Section[] {
  const all: (Section | false)[] = [
    { id: "read", label: "설명" },
    facts.picture && { id: "figure", label: "그림으로 보기" },
    facts.hasExample && { id: "example", label: "숫자로 보기" },
    facts.figure !== null && { id: "data", label: figureLabel(facts.figure) },
    facts.keyPoints > 0 && { id: "points", label: "기억할 점" },
    facts.hasMyth && { id: "myth", label: "자주 하는 오해" },
    facts.checklist > 0 && { id: "check", label: "실제로 확인할 것" },
    facts.terms > 0 && { id: "terms", label: "관련 용어" },
    facts.quizCount > 0 && { id: "quiz", label: `확인 문제 ${facts.quizCount}개` },
    facts.hasExperiment && { id: "try", label: "숫자로 실험" },
    facts.more > 0 && { id: "more", label: "이어서 볼 개념" },
  ];
  return all.filter((section): section is Section => section !== false);
}

/** 옛 주소의 ?tab= 값이 가리키던 구역. 탭이 없어져 같은 화면의 구역으로 보낸다. */
export function sectionOfTab(tab: string | null): SectionId | null {
  return tab === "quiz" || tab === "try" ? tab : null;
}

/** YYYY-MM-DD를 "2026년 12월 24일"로 적는다. 날짜 꼴이 아니면 null. */
export function dayText(day: string | null | undefined): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? "");
  if (!match) return null;
  const [year, month, date] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || date < 1 || date > 31) return null;
  return `${year}년 ${month}월 ${date}일`;
}

interface Target {
  slug: string;
  title: string;
}

export type AfterPass =
  /** 과정 순서의 다음 개념으로 */
  | { kind: "next"; slug: string; title: string }
  /** 순서로는 마지막이지만 통과하지 않은 개념이 남았다 */
  | { kind: "resume"; slug: string; title: string; left: number }
  /** 과정의 개념을 모두 통과했다 */
  | { kind: "finished" }
  /** 순서의 마지막 개념이고 진도는 알 수 없다(로그인하지 않았거나 과정이 없다) */
  | { kind: "end" };

/**
 * 확인 문제를 통과한 사람을 보낼 곳.
 *
 * @param next     과정 순서에서 이 개념 다음에 오는 개념
 * @param progress 채점한 뒤에 다시 받은 과정 진도. 로그인하지 않았으면 null
 */
export function afterPass(
  next: Target | null,
  progress: { passed: number; total: number; next: Target | null } | null,
): AfterPass {
  if (progress && progress.total > 0 && progress.passed >= progress.total) return { kind: "finished" };
  if (next) return { kind: "next", slug: next.slug, title: next.title };
  if (progress?.next) return { kind: "resume", slug: progress.next.slug, title: progress.next.title, left: progress.total - progress.passed };
  return { kind: "end" };
}
