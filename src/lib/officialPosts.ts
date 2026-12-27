import type { OfficialDraft, OfficialPost } from "../api/communityOfficial";

export const pinnedIds = (items: OfficialPost[]) => items.filter(item => item.pinned).map(item => item.id);

/** 고정한 글을 한 칸 위(-1)나 아래(1)로 옮긴 순서. 더 갈 데가 없으면 그대로다. */
export function movedPin(ids: string[], id: string, step: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** 고치거나 새로 쓴 글 하나를 목록에 넣는다. 고정한 글은 순서를 지키고 나머지는 최신순으로 둔다. */
export function withOfficial(items: OfficialPost[], post: OfficialPost): OfficialPost[] {
  const next = items.some(item => item.id === post.id) ? items.map(item => (item.id === post.id ? post : item)) : [...items, post];
  return [
    ...next.filter(item => item.pinned),
    ...next.filter(item => !item.pinned).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
  ];
}

export const draftOf = ({ category, title, body }: OfficialDraft): OfficialDraft => ({ category, title, body });

export const sameDraft = (a: OfficialDraft, b: OfficialDraft) => a.category === b.category && a.title === b.title && a.body === b.body;
