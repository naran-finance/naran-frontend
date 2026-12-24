/** 학습 화면의 주소. 과정 목록 /courses, 과정 지도 /courses/<과정>, 개념 /learn/<개념>. */

/** 개념 화면. 과정 안에서 열 때는 과정을 함께 넘겨 앞뒤 개념이 그 과정의 순서를 따르게 한다. */
export function conceptPath(slug: string, courseId?: string): string {
  const path = `/learn/${encodeURIComponent(slug)}`;
  return courseId ? `${path}?course=${encodeURIComponent(courseId)}` : path;
}

export const coursePath = (courseId: string) => `/courses/${encodeURIComponent(courseId)}`;

export const COURSES_PATH = "/courses";
/** 성향 진단 결과에 맞춘 순서 */
export const MY_COURSE_PATH = "/courses/mine";

export type ReviewTarget = "CONCEPT" | "TERM" | "CERT";

/** 다시 볼 것이 개념, 용어, 투운사 과목 가운데 무엇인지에 따라 맞는 화면으로 보낸다. 같은 slug가 둘 다 있을 수 있어 target을 따른다. */
export function reviewPath(target: ReviewTarget, slug: string): string {
  if (target === "CERT") return `/academy/cert-lab?subject=${encodeURIComponent(slug.replace(/^cert:am-/, "").toUpperCase())}`;
  return target === "TERM" ? `/glossary/${encodeURIComponent(slug)}` : conceptPath(slug);
}

/**
 * 서버가 채점 응답에 실어 보내는 옛 개념 주소(/learn?concept=slug)를 지금 주소로 바꾼다. 다른 주소는 그대로 둔다.
 * 나머지 쿼리(tab 등)는 남긴다.
 */
export function currentPath(to: string): string {
  const [path, query = ""] = to.split("?", 2);
  if (path !== "/learn" || !query) return to;
  const params = new URLSearchParams(query.split("#", 1)[0]);
  const slug = params.get("concept");
  if (!slug) return to;
  params.delete("concept");
  const rest = params.toString();
  return `/learn/${encodeURIComponent(slug)}${rest ? `?${rest}` : ""}`;
}
