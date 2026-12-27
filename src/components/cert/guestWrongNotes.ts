import { useCallback, useState } from "react";
import type { CertGradedItem } from "../../api/types";
import { mergeWrongNotes, restoreWrongNotes } from "./gradedItems";

const KEY = "naran.cert.am.wrongNotes.v1";
/** 이 브라우저에 남기는 오답 수 */
export const GUEST_NOTES_MAX = 60;

function read(): CertGradedItem[] {
  try {
    return restoreWrongNotes(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return [];
  }
}

function merge(before: CertGradedItem[], graded: CertGradedItem[]): CertGradedItem[] {
  const merged = mergeWrongNotes(before, graded, GUEST_NOTES_MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    /* 저장소를 쓸 수 없으면 이 화면을 보는 동안만 남는다. */
  }
  return merged;
}

/** 로그인하지 않은 사람의 오답. 이 브라우저에만 남고 같은 문제를 다시 맞히면 빠진다. 답하지 않고 낸 문제는 들어가지 않는다. */
export function useGuestWrongNotes() {
  const [items, setItems] = useState(read);
  const record = useCallback((graded: CertGradedItem[]) => setItems(before => merge(before, graded)), []);
  return { items, record };
}
