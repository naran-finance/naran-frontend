import { api } from "../../api/client";
import type { AdminGlossaryDraft, AdminGlossaryTerm, GlossaryCategory, LearningTreeNode } from "../../api/types";

/** 입력칸에 적힌 그대로의 용어. 빈칸은 빈 글자로 두고, 검색용 이름은 쉼표까지 적힌 대로 들고 있다가 저장할 때 나눈다. */
export interface TermForm {
  term: string;
  categoryId: string;
  level: AdminGlossaryTerm["level"];
  english: string;
  fullName: string;
  aliases: string;
  definition: string;
  explanation: string;
  formula: string;
  example: string;
  caution: string;
  related: string[];
  conceptSlug: string;
  sourceName: string;
  sourceUrl: string;
}

export const BLANK_TERM: TermForm = {
  term: "", categoryId: "", level: "BASIC", english: "", fullName: "", aliases: "", definition: "", explanation: "",
  formula: "", example: "", caution: "", related: [], conceptSlug: "", sourceName: "", sourceUrl: "",
};

export const termForm = (term: AdminGlossaryTerm): TermForm => ({
  term: term.term,
  categoryId: term.categoryId,
  level: term.level,
  english: term.english ?? "",
  fullName: term.fullName ?? "",
  aliases: term.aliases.join(", "),
  definition: term.definition,
  explanation: term.explanation,
  formula: term.formula ?? "",
  example: term.example ?? "",
  caution: term.caution ?? "",
  related: term.related,
  conceptSlug: term.conceptSlug ?? "",
  sourceName: term.sourceName,
  sourceUrl: term.sourceUrl,
});

export const termContent = (form: TermForm): AdminGlossaryDraft => ({
  ...form,
  fullName: form.fullName || null,
  aliases: form.aliases.split(",").map(name => name.trim()).filter(Boolean),
  formula: form.formula || null,
  example: form.example || null,
  caution: form.caution || null,
});

/** 용어를 고치는 데 필요한 자료. 분야와 이어 볼 개념은 이름으로 고르게 한다. */
export interface Words {
  terms: AdminGlossaryTerm[];
  categories: GlossaryCategory[];
  concepts: LearningTreeNode[];
}

export async function loadWords(): Promise<Words> {
  const [{ items }, { categories }, { roots }] = await Promise.all([api.getAdminGlossaryTerms(), api.getGlossaryCategories(), api.getLearningTree()]);
  return { terms: items, categories: [...categories].sort((a, b) => a.order - b.order), concepts: roots };
}
