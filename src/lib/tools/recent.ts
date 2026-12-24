/**
 * 최근 쓴 계산기와 마지막으로 넣은 값. 이 브라우저의 저장소에만 두고 서버로 보내지 않는다.
 * 넣은 금액은 사람의 기록이라 로그아웃하거나 탈퇴하면 지운다(lib/personalRecords.ts).
 * 여기에는 저장소를 읽고 쓰는 코드가 없다. 글자를 받아 다듬은 값을 돌려주기만 한다.
 */

export const TOOLS_KEY = "naran.tools.v1";

export interface ToolMemory {
  /** 최근에 연 계산기의 id. 가장 최근 것이 앞이다. */
  recent: string[];
  /** 계산기마다 마지막으로 넣은 값(주소의 물음표 뒤 글자). 처음 값 그대로면 없다. */
  last: Record<string, string>;
}

/** 목록에 보여 주는 최근 계산기의 수 */
export const RECENT_LIMIT = 6;
const LAST_LIMIT = 30;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const okId = (value: unknown): value is string => typeof value === "string" && value.length <= 60 && ID.test(value);
const okQuery = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 800;

export const emptyMemory = (): ToolMemory => ({ recent: [], last: {} });

/** 저장소에서 꺼낸 글자를 읽는다. 모양이 다르거나 깨졌으면 빈 기록으로 본다. */
export function readMemory(text: string | null | undefined): ToolMemory {
  if (!text) return emptyMemory();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return emptyMemory();
  }
  if (typeof parsed !== "object" || parsed === null) return emptyMemory();
  const { recent, last } = parsed as { recent?: unknown; last?: unknown };
  const ids = Array.isArray(recent) ? [...new Set(recent.filter(okId))].slice(0, RECENT_LIMIT) : [];
  const values = typeof last === "object" && last !== null && !Array.isArray(last)
    ? Object.entries(last as Record<string, unknown>).filter((entry): entry is [string, string] => okId(entry[0]) && okQuery(entry[1])).slice(0, LAST_LIMIT)
    : [];
  return { recent: ids, last: Object.fromEntries(values) };
}

/** 계산기를 열었다고 적는다. 맨 앞으로 올리고 오래된 것은 밀어낸다. */
export function opened(memory: ToolMemory, id: string): ToolMemory {
  if (!okId(id)) return memory;
  return { ...memory, recent: [id, ...memory.recent.filter(other => other !== id)].slice(0, RECENT_LIMIT) };
}

/** 마지막으로 넣은 값을 적는다. 처음 값 그대로(빈 글자)면 지운다. */
export function keepValues(memory: ToolMemory, id: string, query: string): ToolMemory {
  if (!okId(id)) return memory;
  const last = { ...memory.last };
  if (okQuery(query)) last[id] = query;
  else delete last[id];
  return { ...memory, last };
}
