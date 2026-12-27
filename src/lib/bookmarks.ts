import { isStudyType, studyId, type StudyRef } from "./studyItem.ts";

/** 비회원의 책갈피. 이 브라우저에만 두었다가 로그인할 때 사용자가 고르면 계정으로 옮긴다(api/guestSync.ts). */
export const GUEST_BOOKMARKS_KEY = "naran.bookmarks.v1";
/** 서버가 가입할 때 한 번에 받는 수와 같다(NotebookService.MAX_GUEST_BOOKMARKS). */
export const MAX_GUEST_BOOKMARKS = 20;

/** @property label 담을 때의 이름. 비회원의 목록은 서버에 묻지 않고 이 이름으로 보여 준다. */
export interface Bookmark extends StudyRef { label?: string }

export function parseGuestBookmarks(raw: string | null): Bookmark[] {
  try {
    const rows: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(rows)) return [];
    const seen = new Set<string>();
    return rows.flatMap((row: unknown): Bookmark[] => {
      const { type, key, label } = (row ?? {}) as Record<string, unknown>;
      if (!isStudyType(type) || typeof key !== "string" || !key || seen.has(studyId({ type, key }))) return [];
      seen.add(studyId({ type, key }));
      return [{ type, key, label: typeof label === "string" ? label.slice(0, 160) : undefined }];
    }).slice(0, MAX_GUEST_BOOKMARKS);
  } catch {
    return [];
  }
}

/** 책갈피를 실제로 두는 곳. 회원은 서버, 비회원은 이 브라우저다. */
export interface BookmarkPlace {
  /** 최근에 담은 것부터 */
  load: () => Promise<Bookmark[]>;
  save: (item: Bookmark, on: boolean) => Promise<void>;
}

/** 비회원이 담는 곳. 다른 탭이 담은 것을 지우지 않게 쓸 때마다 다시 읽는다. */
export function guestPlace(open: () => Pick<Storage, "getItem" | "setItem" | "removeItem">): BookmarkPlace {
  return {
    load: async () => {
      try {
        return parseGuestBookmarks(open().getItem(GUEST_BOOKMARKS_KEY));
      } catch {
        return [];
      }
    },
    save: async (item, on) => {
      let kept = true;
      try {
        const store = open();
        const rest = parseGuestBookmarks(store.getItem(GUEST_BOOKMARKS_KEY)).filter(other => studyId(other) !== studyId(item));
        if (on && rest.length >= MAX_GUEST_BOOKMARKS) kept = false;
        else if (on || rest.length > 0) store.setItem(GUEST_BOOKMARKS_KEY, JSON.stringify(on ? [item, ...rest] : rest));
        else store.removeItem(GUEST_BOOKMARKS_KEY);
      } catch {
        throw new Error("이 브라우저에는 담을 수 없어요. 저장 공간이 막혀 있거나 꽉 찼어요.");
      }
      if (!kept) throw new Error(`이 기기에는 ${MAX_GUEST_BOOKMARKS}개까지 담을 수 있어요. 가입하면 더 담을 수 있어요.`);
    },
  };
}

export interface BookmarkView {
  /** 최근에 담은 것부터. 아직 읽지 못했으면 null */
  items: Bookmark[] | null;
  failed: boolean;
}

/**
 * 한 사람의 책갈피. 누른 순간 화면이 먼저 바뀌고, 저장하지 못하면 마지막으로 저장된 모습으로 되돌린다.
 * 같은 것을 빠르게 여러 번 눌러도 요청은 하나씩 차례로 가고, 마지막에 누른 대로 끝난다.
 */
export class BookmarkBook {
  private readonly place: BookmarkPlace;
  private saved: Bookmark[] | null = null;
  private failed = false;
  /** 눌렀지만 아직 저장되지 않은 것. 누른 차례대로 */
  private wanted = new Map<string, { item: Bookmark; on: boolean }>();
  private running = new Map<string, Promise<void>>();
  private listeners = new Set<() => void>();
  private view: BookmarkView = { items: null, failed: false };
  private loading: Promise<void> | null = null;

  constructor(place: BookmarkPlace) {
    this.place = place;
  }

  readonly current = (): BookmarkView => this.view;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  readonly load = (): Promise<void> => {
    this.loading ??= this.place.load().then(
      items => { this.saved = items; this.failed = false; },
      () => { this.failed = true; },
    ).then(() => { this.loading = null; this.show(); });
    return this.loading;
  };

  has(ref: StudyRef): boolean {
    return this.view.items?.some(item => studyId(item) === studyId(ref)) ?? false;
  }

  /** 담거나 뺀다. 저장까지 마치면 끝나고, 실패하면 화면을 되돌린 뒤 까닭을 던진다. */
  set(item: Bookmark, on: boolean): Promise<void> {
    const id = studyId(item);
    this.wanted.delete(id);
    this.wanted.set(id, { item, on });
    this.show();
    const going = this.running.get(id) ?? this.run(id).finally(() => { this.running.delete(id); });
    this.running.set(id, going);
    return going;
  }

  private async run(id: string): Promise<void> {
    try {
      if (!this.saved) await this.load();
      if (!this.saved) throw new Error("책갈피를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.");
      for (let want = this.wanted.get(id); want; want = this.wanted.get(id)) {
        if (want.on !== this.isSaved(id)) {
          await this.place.save(want.item, want.on);
          const rest: Bookmark[] = (this.saved ?? []).filter(other => studyId(other) !== id);
          this.saved = want.on ? [want.item, ...rest] : rest;
        }
        // 저장하는 사이에 다시 눌렀으면 그대로 한 번 더 돈다.
        if (this.wanted.get(id) === want) this.wanted.delete(id);
      }
    } catch (reason) {
      this.wanted.delete(id);
      throw reason;
    } finally {
      this.show();
    }
  }

  private isSaved(id: string): boolean {
    return this.saved?.some(item => studyId(item) === id) ?? false;
  }

  private show() {
    let items: Bookmark[] | null = this.saved;
    if (items) {
      for (const [id, { item, on }] of this.wanted) {
        if (on === this.isSaved(id)) continue;
        const rest: Bookmark[] = items.filter(other => studyId(other) !== id);
        items = on ? [item, ...rest] : rest;
      }
    }
    this.view = { items, failed: this.failed };
    for (const listener of this.listeners) listener();
  }
}
