/**
 * 배우기 영역의 주소와, 여러 과정 가운데 하나를 고르는 규칙.
 * 과정 목록 /courses, 과정 지도 /courses/:courseId, 개념 /learn/:slug, 전체 개념 /learn.
 */

/** 성향 진단에 맞춘 순서의 주소에 쓰는 이름(/courses/mine) */
export const MINE = "mine";
/** 처음 온 사람에게 권하는 입문 경로 */
export const INTRO_COURSE = "securities-intro";

/** 과정 목록 */
export const COURSES_PATH = "/courses";

export function coursePath(courseId: string): string {
  return `/courses/${encodeURIComponent(courseId)}`;
}

/**
 * 개념 화면 주소. course를 주면 그 과정의 순서로 앞뒤 개념을 잇는다.
 * section은 화면 안의 구역 이름이다(확인 문제는 "quiz").
 */
export function conceptPath(slug: string, options: { course?: string | null; section?: string | null } = {}): string {
  const query = options.course ? `?course=${encodeURIComponent(options.course)}` : "";
  const hash = options.section ? `#${options.section}` : "";
  return `/learn/${encodeURIComponent(slug)}${query}${hash}`;
}

/** 옛 주소 /learn?concept=x&tab=quiz를 /learn/x?tab=quiz로 바꾼다. concept 값이 없으면 null. */
export function legacyConceptPath(search: string): string | null {
  const params = new URLSearchParams(search);
  const slug = params.get("concept")?.trim();
  if (!slug) return null;
  params.delete("concept");
  const rest = params.toString();
  return `/learn/${encodeURIComponent(slug)}${rest ? `?${rest}` : ""}`;
}

/** 서버가 채점 응답에 실어 보내는 옛 개념 주소(/learn?concept=x)만 지금 주소로 바꾼다. 다른 주소는 그대로 둔다. */
export function currentPath(to: string): string {
  const [path, query = ""] = to.split("?", 2);
  return (path === "/learn" ? legacyConceptPath(query.split("#", 1)[0]) : null) ?? to;
}

export type ReviewTarget = "CONCEPT" | "TERM" | "CERT";

/** 다시 볼 것이 개념, 용어, 투운사 과목 가운데 무엇인지에 따라 맞는 화면으로 보낸다. 같은 slug가 둘 다 있을 수 있어 target을 따른다. */
export function reviewPath(target: ReviewTarget, slug: string): string {
  if (target === "CERT") return `/academy/cert-lab?subject=${encodeURIComponent(slug.replace(/^cert:am-/, "").toUpperCase())}`;
  return target === "TERM" ? `/glossary/${encodeURIComponent(slug)}` : conceptPath(slug);
}

interface CourseSpot {
  courseId: string;
  kind: string;
}

/**
 * 개념 화면이 따를 과정. 주소에 적힌 과정에 이 개념이 들어 있으면 그것을,
 * 아니면 첫 주제별 과정을, 그것도 없으면 응답의 첫 과정을 쓴다.
 */
export function pickCourse<T extends CourseSpot>(courses: T[], wanted?: string | null): T | null {
  return courses.find(course => course.courseId === wanted)
    ?? courses.find(course => course.kind === "TRACK")
    ?? courses[0]
    ?? null;
}

/** 과정으로 돌아가는 주소. 성향별 교과서는 내게 맞춘 순서 화면에서 본다. */
export function courseHome(course: CourseSpot): string {
  return course.kind === "ROADMAP" ? coursePath(MINE) : coursePath(course.courseId);
}

interface CourseProgressRow {
  id: string;
  kind: string;
  order: number;
  passedCount: number;
  percent: number;
  nextConcept: unknown;
  lastStudiedAt: string | null;
}

const KIND_RANK: Record<string, number> = { TRACK: 0, PATH: 1, ROADMAP: 2 };
const studiedAt = (course: CourseProgressRow) => (course.lastStudiedAt ? Date.parse(course.lastStudiedAt) || 0 : 0);
/** 성향별 교과서는 여섯 권 가운데 내 것만 견준다. */
const counts = (course: CourseProgressRow, mineId: string | null) => course.kind !== "ROADMAP" || course.id === mineId;

/**
 * 이어서 배울 과정. 하나라도 통과했고 아직 남은 과정 가운데 가장 최근에 공부한 것을 고른다.
 * 한 개념이 여러 과정에 들어 있어 공부한 때가 같을 수 있다. 그때는 더 많이 채운 과정, 주제별 과정, 앞 순서의 차례로 고른다.
 */
export function pickResume<T extends CourseProgressRow>(courses: T[], mineId: string | null = null): T | null {
  const going = courses.filter(course => counts(course, mineId) && course.passedCount > 0 && course.nextConcept !== null);
  if (going.length === 0) return null;
  return [...going].sort((a, b) =>
    studiedAt(b) - studiedAt(a)
    || b.percent - a.percent
    || (KIND_RANK[a.kind] ?? 9) - (KIND_RANK[b.kind] ?? 9)
    || a.order - b.order)[0];
}

/**
 * 새로 시작할 과정. 아무것도 통과하지 않았으면 입문 경로를, 아니면 아직 손대지 않은 과정 가운데 맨 앞을 권한다.
 * 남은 과정이 없으면 null.
 */
export function pickStart<T extends CourseProgressRow>(courses: T[], mineId: string | null = null): T | null {
  const open = courses.filter(course => counts(course, mineId) && course.nextConcept !== null);
  if (open.every(course => course.passedCount === 0)) {
    const intro = open.find(course => course.id === INTRO_COURSE);
    if (intro) return intro;
  }
  return open.find(course => course.passedCount === 0) ?? open[0] ?? null;
}
