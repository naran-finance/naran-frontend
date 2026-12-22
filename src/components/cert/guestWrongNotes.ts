import { useCallback, useState } from "react";
import type { CertGradedItem } from "../../api/types";

const KEY = "naran.cert.am.wrongNotes.v1";
/** 이 브라우저에 남기는 오답 수 */
export const GUEST_NOTES_MAX = 60;

function read(): CertGradedItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    // 근거를 함께 받기 전에 틀린 문제에는 references가 없다.
    return Array.isArray(saved) ? (saved as CertGradedItem[]).map(item => ({ ...item, references: item.references ?? [] })) : [];
  } catch {
    return [];
  }
}

function merge(before: CertGradedItem[], graded: CertGradedItem[]): CertGradedItem[] {
  const notes = new Map(before.map(item => [item.questionId, item]));
  for (const item of graded) {
    // 다시 틀린 문제는 맨 뒤로 옮겨, 한도를 넘으면 오래된 오답부터 지운다.
    notes.delete(item.questionId);
    if (!item.correct) notes.set(item.questionId, item);
  }
  const merged = [...notes.values()].slice(-GUEST_NOTES_MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    /* 저장소를 쓸 수 없으면 이 화면을 보는 동안만 남는다. */
  }
  return merged;
}

/** 로그인하지 않은 사람의 오답. 이 브라우저에만 남고 같은 문제를 다시 맞히면 빠진다. */
export function useGuestWrongNotes() {
  const [items, setItems] = useState(read);
  const record = useCallback((graded: CertGradedItem[]) => setItems(before => merge(before, graded)), []);
  return { items, record };
}
