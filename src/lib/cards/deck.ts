import type { GlossaryTermSummary, WrongAnswerSummary } from "../../api/types";
import { dayOf } from "../day.ts";

/** 한 번에 넘기는 카드 수 */
export const ROUND = 10;
const TERM_PREFIX = "glossary:";
const LEVELS = ["BASIC", "INTERMEDIATE", "ADVANCED"] as const;

/** 카드 묶음. 주소(?deck=)에 적는 꼴과 서로 바꾼다. picked는 다른 화면에서 골라 온 말이라 주소에 무엇인지 적지 않는다. */
export type Deck =
  | { kind: "review" }
  | { kind: "saved" }
  | { kind: "picked" }
  | { kind: "all" }
  | { kind: "level"; level: GlossaryTermSummary["level"] }
  | { kind: "category"; id: string };

export function parseDeck(value: string | null): Deck | null {
  if (value === "review" || value === "saved" || value === "picked" || value === "all") return { kind: value };
  const level = LEVELS.find(item => value === `level-${item.toLowerCase()}`);
  if (level) return { kind: "level", level };
  const id = /^category-(.+)$/.exec(value ?? "")?.[1];
  return id ? { kind: "category", id } : null;
}

export const deckValue = (deck: Deck): string =>
  deck.kind === "level" ? `level-${deck.level.toLowerCase()}` : deck.kind === "category" ? `category-${deck.id}` : deck.kind;

export function shuffled<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

/** 회원의 복습할 용어. due는 오늘까지 복습할 날이 된 것, later는 아직 날이 되지 않은 것이다. 서버가 준 차례(복습 날이 빠른 것부터)를 지킨다. */
export function reviewTerms(wrong: WrongAnswerSummary[], today: string): { due: string[]; later: string[] } {
  const due: string[] = [];
  const later: string[] = [];
  for (const item of wrong) {
    if (item.target !== "TERM" || !item.questionId.startsWith(TERM_PREFIX)) continue;
    (dayOf(item.dueAt) <= today ? due : later).push(item.questionId.slice(TERM_PREFIX.length));
  }
  return { due, later };
}

/** 다른 화면이 넘긴 값(history state)에서 용어만 꺼낸다. 새로 고침 뒤에도 남는 값이라 모양을 믿지 않는다. */
export function pickedSlugs(state: unknown): string[] {
  const slugs = (state as { slugs?: unknown } | null)?.slugs;
  return Array.isArray(slugs) ? [...new Set(slugs.filter((slug): slug is string => typeof slug === "string"))] : [];
}

export interface Answer { slug: string; known: boolean }

/** 카드 앞면의 뜻에 답이 그대로 적혀 있으면 가린다. */
export function hideName(definition: string, names: (string | null | undefined)[]): string {
  return names
    .filter((name): name is string => !!name && name.length > 1)
    .sort((a, b) => b.length - a.length)
    .reduce((text, name) => text.split(name).join("○○"), definition);
}
