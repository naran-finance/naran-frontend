/** 용어와 학습 개념이 함께 쓰는 공개 상태. 공개 중인 항목을 고치면 게시할 때까지 초안이 따로 남는다. */
export interface Publishable {
  status: string;
  hasDraft: boolean;
}

export const isPublic = (item: Publishable) => item.status === "PUBLISHED";

export type Show = "all" | "draft" | "hidden" | "public";

export const SHOWS: { value: Show; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "draft", label: "게시할 초안" },
  { value: "hidden", label: "비공개" },
  { value: "public", label: "공개" },
];

export const showOf = (value: string | null, fallback: Show): Show => SHOWS.find(item => item.value === value)?.value ?? fallback;

export function shows(show: Show, item: Publishable): boolean {
  if (show === "draft") return item.hasDraft;
  if (show === "hidden") return !isPublic(item);
  return show === "all" || isPublic(item);
}
