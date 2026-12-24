import { useMemo, useState } from "react";
import { certNotesApi } from "../../../api/certNotes";
import { useAuth } from "../../../context/AuthContext";
import { useLoad } from "../../../hooks/useLoad";
import { chapterByQuestion, parseRead, type ChapterRecord } from "../../../lib/certNotes";
import { useGuestWrongNotes } from "../guestWrongNotes";

/** 문항에서 단원을 찾는 표. 불러오지 못하면 비어 있고, 단원으로 가는 링크만 보이지 않는다. */
export function useChapterMap() {
  const { data } = useLoad("cert-notes", certNotesApi.index);
  return useMemo(() => chapterByQuestion(data?.subjects ?? []), [data]);
}

/** 단원마다 푼 문항과 틀린 문항. 회원은 계정의 기록, 비회원은 이 브라우저에 남은 오답이다. */
export function useChapterRecords() {
  const { isAuthenticated } = useAuth();
  const mine = useLoad(isAuthenticated ? "cert-notes-progress" : null, certNotesApi.progress);
  const guest = useGuestWrongNotes();
  const byQuestion = useChapterMap();
  return useMemo(() => {
    const records = new Map<string, ChapterRecord>();
    if (isAuthenticated) {
      for (const item of mine.data?.chapters ?? []) records.set(item.slug, item);
      return records;
    }
    for (const item of guest.items) {
      const slug = byQuestion.get(item.questionId)?.slug;
      if (slug) records.set(slug, { solved: null, wrong: (records.get(slug)?.wrong ?? 0) + 1 });
    }
    return records;
  }, [isAuthenticated, mine.data, guest.items, byQuestion]);
}

const KEY = "naran.cert.am.readNotes.v1";

function readSaved(): string[] {
  try {
    return parseRead(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

/** 다 읽었다고 표시한 단원. 이 브라우저에만 남는다. */
export function useReadChapters() {
  const [read, setRead] = useState(readSaved);
  const toggle = (slug: string) => {
    // 다른 탭에서 표시한 것을 덮지 않게 저장된 것에서 고친다.
    const before = readSaved();
    const next = read.includes(slug) ? before.filter(item => item !== slug) : [...new Set([...before, slug])];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* 저장소를 쓸 수 없으면 이 화면을 보는 동안만 남는다. */
    }
    setRead(next);
  };
  return { read, toggle };
}
