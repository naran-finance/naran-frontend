import { ApiError, api } from "../../api/client";
import type { GlossaryCategory, GlossaryTerm, GlossaryTermSummary, LearningTreeNode } from "../../api/types";

export type Level = GlossaryTermSummary["level"];

export const LEVELS: { value: Level; label: string }[] = [
  { value: "BASIC", label: "기초" },
  { value: "INTERMEDIATE", label: "중급" },
  { value: "ADVANCED", label: "심화" },
];

export const levelName = (level: Level) => LEVELS.find(item => item.value === level)?.label ?? "";

/** 용어 이름과 뜻, 분야를 한 번에 읽어 둔 것. 목록 거르기와 함께 볼 용어의 이름 찾기에 쓴다. */
export interface Catalog {
  terms: GlossaryTermSummary[];
  bySlug: Map<string, GlossaryTermSummary>;
  categories: GlossaryCategory[];
}

export async function loadCatalog(): Promise<Catalog> {
  const [{ terms }, { categories }] = await Promise.all([api.getGlossaryTerms(), api.getGlossaryCategories()]);
  return {
    terms,
    bySlug: new Map(terms.map(term => [term.slug, term])),
    categories: [...categories].sort((a, b) => a.order - b.order),
  };
}

/** 사전에 없는 주소(오래된 링크 등)는 통신 실패와 구분해 알린다. */
export async function loadTerm(slug: string): Promise<GlossaryTerm | "missing"> {
  try {
    return await api.getGlossaryTerm(slug);
  } catch (reason) {
    if (reason instanceof ApiError && reason.status === 404) return "missing";
    throw reason;
  }
}

let concepts: Promise<Map<string, LearningTreeNode>> | null = null;

/** 이어 읽을 개념의 이름. 용어를 옮겨 다닐 때마다 다시 받지 않도록 개념 목록은 한 번만 읽는다. */
export function loadConcept(slug: string): Promise<LearningTreeNode | null> {
  concepts ??= api.getLearningTree()
    .then(tree => {
      const flat = (nodes: LearningTreeNode[]): LearningTreeNode[] => nodes.flatMap(node => [node, ...flat(node.children)]);
      return new Map(flat(tree.roots).map(node => [node.slug, node]));
    })
    .catch(reason => { concepts = null; throw reason; });
  return concepts.then(map => map.get(slug) ?? null);
}

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/** 이름이 똑같은 것, 이름 앞이 맞는 것, 이름에 든 것, 뜻이나 다른 이름에 든 것 순서. */
function rank(term: GlossaryTermSummary, word: string): number {
  const names = [plain(term.term), plain(term.english ?? "")];
  if (names.includes(word)) return 0;
  if (names.some(name => name.startsWith(word))) return 1;
  return names.some(name => name.includes(word)) ? 2 : 3;
}

/**
 * 받아 둔 이름과 뜻에서 바로 찾고, 줄임말 같은 다른 이름은 서버가 찾은 것(fromServer)을 더한다.
 * 순위가 같으면 원래 순서(분야, 이름)를 지킨다.
 */
export function findTerms(all: GlossaryTermSummary[], query: string, fromServer: GlossaryTermSummary[] = []): GlossaryTermSummary[] {
  const word = plain(query);
  if (!word) return all;
  const extra = new Set(fromServer.map(term => term.slug));
  return all
    .filter(term => extra.has(term.slug) || rank(term, word) < 3 || plain(term.definition).includes(word))
    .map(term => ({ term, at: rank(term, word) }))
    .sort((a, b) => a.at - b.at)
    .map(item => item.term);
}
