import { useState } from "react";
import { api } from "../../api/client";
import type { GlossaryTermSummary } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";

export type SavedTerms = ReturnType<typeof useSavedTerms>;

/** 내가 저장한 용어. 저장하거나 빼면 전체를 다시 받지 않고 받아 둔 목록만 고친다. */
export function useSavedTerms() {
  const { user, checkingSession } = useAuth();
  const { data, failed, reload } = useLoad(user && !checkingSession ? user.id : null, api.getGlossaryBookmarks);
  const [edited, setEdited] = useState<{ from: typeof data; terms: GlossaryTermSummary[] } | null>(null);
  const terms = edited !== null && edited.from === data ? edited.terms : data?.terms ?? null;
  const has = (slug: string) => terms?.some(term => term.slug === slug) ?? false;

  async function toggle(term: GlossaryTermSummary) {
    const saved = has(term.slug);
    await (saved ? api.removeGlossaryBookmark(term.slug) : api.addGlossaryBookmark(term.slug));
    setEdited(before => {
      const now = before !== null && before.from === data ? before.terms : data?.terms ?? [];
      const rest = now.filter(item => item.slug !== term.slug);
      return { from: data, terms: saved ? rest : [term, ...rest] };
    });
  }

  return { terms, failed, reload, has, toggle };
}
