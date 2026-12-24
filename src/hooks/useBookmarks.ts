import { useEffect, useSyncExternalStore } from "react";
import { notebookApi } from "../api/notebook";
import { useAuth } from "../context/AuthContext";
import { BookmarkBook, GUEST_BOOKMARKS_KEY, guestPlace, type Bookmark, type BookmarkView } from "../lib/bookmarks";
import { onRecordsCleared } from "../lib/personalRecords";
import type { StudyRef } from "../lib/studyItem";

const UNKNOWN: BookmarkView = { items: null, failed: false };
const nothing = () => () => undefined;

/** 지금 사람의 책갈피. 한 화면에 단추가 여러 개여도 한 번만 받고 함께 바뀐다. */
let opened: { owner: string | null; book: BookmarkBook } | null = null;

function bookOf(owner: string | null): BookmarkBook {
  if (opened?.owner !== owner || !opened) {
    const place = owner === null ? guestPlace(() => localStorage)
      : { load: () => notebookApi.bookmarks().then(result => result.items), save: (item: Bookmark, on: boolean) => notebookApi.bookmark(item, on) };
    opened = { owner, book: new BookmarkBook(place) };
    void opened.book.load();
  }
  return opened.book;
}

/** 회원은 계정의 책갈피, 비회원은 이 브라우저의 책갈피. 누가 보는지 정해지기 전에는 items가 null이다. */
export function useBookmarks() {
  const { user, checkingSession } = useAuth();
  const owner = user?.id ?? null;
  const book = owner === null && checkingSession ? null : bookOf(owner);
  const { items, failed } = useSyncExternalStore(book?.subscribe ?? nothing, book?.current ?? (() => UNKNOWN));

  // 비회원의 것은 다른 탭에서 담거나 기록을 지우면 따라 바뀐다.
  useEffect(() => {
    if (!book || owner !== null) return;
    const follow = (event: StorageEvent) => { if (event.key === GUEST_BOOKMARKS_KEY || event.key === null) void book.load(); };
    window.addEventListener("storage", follow);
    const forget = onRecordsCleared(() => void book.load());
    return () => {
      window.removeEventListener("storage", follow);
      forget();
    };
  }, [book, owner]);

  return {
    items,
    failed,
    guest: owner === null,
    reload: () => void book?.load(),
    has: (ref: StudyRef) => items?.some(item => item.type === ref.type && item.key === ref.key) ?? false,
    /** 화면을 먼저 바꾸고 저장한다. 실패하면 화면을 되돌리고 까닭을 던진다. */
    set: (item: Bookmark, on: boolean): Promise<void> => book?.set(item, on) ?? Promise.resolve(),
  };
}
