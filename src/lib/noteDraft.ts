/** 저장하지 못한 메모. 이 브라우저에 남겨 두었다가 같은 곳을 다시 열면 이어서 저장한다. */
export const NOTE_DRAFTS_KEY = "naran.note.drafts.v1";
const MAX_DRAFTS = 50;

/** @property base 고치기 시작할 때 서버에 있던 메모의 version. 메모가 없었으면 null */
export interface NoteDraft { body: string; base: string | null }

type Row = NoteDraft & { id: string };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function parseDrafts(raw: string | null): Row[] {
  try {
    const rows: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(rows)) return [];
    return rows.flatMap((row: unknown): Row[] => {
      const { id, body, base } = (row ?? {}) as Record<string, unknown>;
      return typeof id === "string" && typeof body === "string" ? [{ id, body, base: typeof base === "string" ? base : null }] : [];
    });
  } catch {
    return [];
  }
}

export interface DraftPlace {
  read: () => NoteDraft | null;
  /** 남겼으면 true */
  write: (draft: NoteDraft | null) => boolean;
}

/** @param id 누구의 어느 메모인지. 같은 브라우저를 쓰는 다른 회원의 글과 섞이지 않게 회원 번호를 넣는다. */
export function draftPlace(open: () => Store, id: string): DraftPlace {
  return {
    read: () => {
      try {
        const row = parseDrafts(open().getItem(NOTE_DRAFTS_KEY)).find(item => item.id === id);
        return row ? { body: row.body, base: row.base } : null;
      } catch {
        return null;
      }
    },
    write: draft => {
      try {
        const store = open();
        const rest = parseDrafts(store.getItem(NOTE_DRAFTS_KEY)).filter(item => item.id !== id);
        const next = draft ? [{ id, ...draft }, ...rest].slice(0, MAX_DRAFTS) : rest;
        if (next.length > 0) store.setItem(NOTE_DRAFTS_KEY, JSON.stringify(next));
        else store.removeItem(NOTE_DRAFTS_KEY);
        return true;
      } catch {
        return false;
      }
    },
  };
}
