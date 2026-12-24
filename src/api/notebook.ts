import type { Bookmark } from "../lib/bookmarks";
import type { Note } from "../lib/noteWriter";
import type { StudyRef, StudyType } from "../lib/studyItem";
import { ApiError, request } from "./client";

/** 메모와 책갈피 계약(omf-docs/contracts/notebook.md). 모두 로그인한 사람의 것만 주고받는다. */
export interface NotebookItem extends StudyRef {
  /** 지금 이름. 원래 것이 없어졌으면 담거나 적을 때의 이름 */
  title: string;
  summary: string | null;
  /** 원래 것이 없어졌거나 지금은 볼 수 없다 */
  gone: boolean;
  saved: boolean;
  note: Note | null;
  addedAt: string;
}

export type NotebookSort = "UPDATED" | "ADDED";
export type NotebookHas = "ALL" | "NOTE" | "BOOKMARK";

export interface NotebookQuery {
  type: StudyType | "ALL";
  has: NotebookHas;
  q: string;
  sort: NotebookSort;
}

export interface NotebookPage {
  items: NotebookItem[];
  total: number;
  /** 종류마다의 수. 찾는 말과 거르기에 상관없이 전체를 센다 */
  counts: Partial<Record<StudyType, number>>;
  nextCursor: string | null;
}

const at = ({ type, key }: StudyRef) => `${type}/${encodeURIComponent(key)}`;

export const notebookApi = {
  bookmarks: () => request<{ items: Bookmark[] }>("/me/bookmarks"),
  bookmark: (ref: StudyRef, on: boolean) => request<void>(`/me/bookmarks/${at(ref)}`, { method: on ? "PUT" : "DELETE" }),
  note: (ref: StudyRef) => request<{ note: Note | null }>(`/me/notes/${at(ref)}`).then(result => result.note),
  /** 고치기 전에 받은 version을 함께 보낸다. 그 사이 다른 기기에서 고쳤으면 "conflict"이고 아무것도 바꾸지 않는다. */
  saveNote: (ref: StudyRef, body: string, version: string | null, leaving = false) =>
    request<{ note: Note | null }>(`/me/notes/${at(ref)}`, { method: "PUT", body: JSON.stringify({ body, version }), keepalive: leaving })
      .then(result => result.note, (error: unknown) => {
        if (error instanceof ApiError && error.code === "NOTE_CONFLICT") return "conflict" as const;
        throw error;
      }),
  notes: () => request<{ items: NotebookItem[] }>("/me/notes").then(result => result.items),
  page: ({ type, has, q, sort }: NotebookQuery, after?: string) => {
    const params = new URLSearchParams({ has, sort });
    if (type !== "ALL") params.set("type", type);
    if (q) params.set("q", q);
    if (after) params.set("after", after);
    return request<NotebookPage>(`/me/notebook?${params}`);
  },
};
