import { useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import type { Answer } from "../../lib/cards/deck";
import { applyAnswer, readUnsure, writeUnsure } from "../../lib/cards/unsure";
import { todayKst } from "../../lib/day";

export type SaveState = "idle" | "saving" | "saved" | "failed";

/**
 * 카드의 답을 모아 두었다가 한 묶음이 끝나거나 화면을 떠날 때 남긴다. 그 전에는 되돌릴 수 있다.
 * 회원의 "헷갈려요"는 계정의 복습 일정에, 비회원의 것은 이 브라우저에 남는다. "알아요"는 정답 기록이 아니라서 서버로 보내지 않는다.
 */
export function useUnsure(onSaved: () => void) {
  const { user } = useAuth();
  const me = user?.id ?? null;
  /** by: 답할 때의 회원. 로그아웃한 뒤에 회원의 답이 이 브라우저의 기록으로 남지 않게 한다. */
  const waiting = useRef<(Answer & { by: string | null })[]>([]);
  const [state, setState] = useState<SaveState>("idle");

  async function flush(leaving = false) {
    const answers = waiting.current.filter(answer => answer.by === me);
    waiting.current = [];
    if (answers.length === 0) return;
    if (!user) {
      const today = todayKst();
      const kept = writeUnsure(answers.reduce((list, answer) => applyAnswer(list, answer.slug, answer.known, today), readUnsure()));
      setState(kept ? "saved" : "failed");
      return;
    }
    const slugs = [...new Set(answers.filter(answer => !answer.known).map(answer => answer.slug))];
    if (slugs.length === 0) return;
    setState("saving");
    try {
      await api.addUnsureTerms(slugs, leaving);
      setState("saved");
      onSaved();
    } catch {
      // 다시 보낼 수 있게 되돌려 놓는다. 그사이 새로 고른 답이 있으면 함께 보낸다.
      waiting.current = [...answers, ...waiting.current];
      setState("failed");
    }
  }

  const latest = useRef(flush);
  useEffect(() => { latest.current = flush; });
  useEffect(() => {
    const leave = () => void latest.current(true);
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);

  return {
    state,
    add: (answer: Answer) => { waiting.current = [...waiting.current, { ...answer, by: me }]; },
    undo: () => { waiting.current = waiting.current.slice(0, -1); },
    flush: () => void flush(),
  };
}
