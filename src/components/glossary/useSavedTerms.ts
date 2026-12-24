import type { GlossaryTermSummary } from "../../api/types";
import { useBookmarks } from "../../hooks/useBookmarks";
import type { Catalog } from "./terms";

export type SavedTerms = ReturnType<typeof useSavedTerms>;

/** 책갈피한 용어. 최근에 담은 것부터 준다. 비회원은 이 기기에 담은 것이다. 사전에서 없어진 용어는 뺀다. */
export function useSavedTerms(catalog: Catalog | null) {
  const { items, failed, reload, has, set } = useBookmarks();
  const terms = items && catalog ? items.flatMap(item => (item.type === "TERM" && catalog.bySlug.get(item.key)) || []) : null;
  return {
    terms,
    failed,
    reload,
    has: (slug: string) => has({ type: "TERM", key: slug }),
    add: (term: GlossaryTermSummary) => set({ type: "TERM", key: term.slug, label: term.term }, true),
  };
}
