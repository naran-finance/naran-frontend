/** 공지를 고르고 보여 주는 데 쓰는 작은 규칙들. 계약: omf-docs/contracts/usage-analytics.md 3절 */

/** 닫은 공지 번호는 최근 것만 남긴다. 오래된 공지는 서버가 이미 내렸다. */
const KEEP_CLOSED = 30;

/** 공지 종류의 이름과 태그 색. 종류는 색만이 아니라 이름으로도 알 수 있어야 한다. */
export const ANNOUNCEMENT_LEVELS = {
  INFO: { label: "안내", tone: undefined },
  NOTICE: { label: "공지", tone: "warn" },
  URGENT: { label: "긴급", tone: "danger" },
} as const;

/**
 * 맨 위 띠에 올릴 공지. 목록에서 처음 나오는 고정 공지 하나다.
 * 방문자가 그것을 닫았으면 띠를 비운다. 더 오래된 고정 공지로 넘어가지 않는다.
 */
export function pickBanner<T extends { id: number; pinned: boolean }>(items: readonly T[] | null | undefined, closed: readonly number[]): T | null {
  const first = (Array.isArray(items) ? items : []).find(item => item?.pinned === true && Number.isInteger(item.id));
  return first && !closed.includes(first.id) ? first : null;
}

/** 저장해 둔 글에서 닫은 공지 번호를 읽는다. 읽지 못하면 닫은 것이 없는 것으로 본다. */
export function parseClosed(saved: string | null): number[] {
  try {
    const parsed: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is number => Number.isInteger(id)).slice(-KEEP_CLOSED) : [];
  } catch {
    return [];
  }
}

/** 닫은 공지 번호를 더해 저장할 글로 만든다. */
export function addClosed(saved: string | null, id: number): string {
  return JSON.stringify([...parseClosed(saved).filter(kept => kept !== id), id].slice(-KEEP_CLOSED));
}

/** 공지에 붙은 주소가 서비스 안의 주소일 때만 돌려준다. 서버가 막지만 화면에서도 한 번 더 본다. */
export function insideLink(linkTo: string | null | undefined): string | null {
  if (!linkTo || !linkTo.startsWith("/") || linkTo.startsWith("//") || /[\\\s]/.test(linkTo)) return null;
  return linkTo;
}

/**
 * 받은 공지를 지금 띠로 올려도 되는지. 화면을 읽는 중에 위에서 띠가 끼어들면 내용이 아래로 밀린다.
 * 화면을 연 직후에 왔거나 급한 공지면 바로 올리고, 늦게 온 것은 다음 화면으로 옮길 때 올린다.
 */
export function showsNow(level: string, waitedMs: number, graceMs: number): boolean {
  return level === "URGENT" || waitedMs <= graceMs;
}
