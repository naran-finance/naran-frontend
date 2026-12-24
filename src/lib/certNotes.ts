/** 투운사 핵심 정리와 공식집의 주소, 가리는 말, 약한 단원을 고르는 규칙. 계약은 omf-docs/contracts/cert-notes.md. */

export const CERT_PATH = "/academy/cert-lab";
export const NOTES_PATH = `${CERT_PATH}/notes`;
export const FORMULAS_PATH = `${CERT_PATH}/formulas`;

export const notePath = (slug: string) => `${NOTES_PATH}/${encodeURIComponent(slug)}`;
export const questionPath = (id: string) => `${CERT_PATH}/questions/${encodeURIComponent(id)}`;
/** 공식 카드의 id. 공식집을 이 자리에서 펼쳐 연다. */
export const formulaAnchor = (id: string) => `formula-${id}`;
export const formulaPath = (id: string) => `${FORMULAS_PATH}#${formulaAnchor(id)}`;
/** 그 단원의 문항만 푸는 화면 */
export const chapterPracticePath = (slug: string) => `${CERT_PATH}?tab=practice&chapter=${encodeURIComponent(slug)}`;

/** 책갈피한 문제만 모아 푸는 주소 */
export const savedPracticePath = `${CERT_PATH}?tab=practice&saved=1`;

export interface TextPart {
  text: string;
  /** 가리고 외우는 말인지 */
  key: boolean;
}

/** [[와 ]] 사이의 말을 나눈다. 짝이 맞지 않는 표시는 글자로 둔다. */
export function splitKeys(text: string): TextPart[] {
  return text.split(/(\[\[.+?\]\])/).filter(Boolean).map(part =>
    part.startsWith("[[") && part.endsWith("]]") ? { text: part.slice(2, -2), key: true } : { text: part, key: false });
}

export const withoutKeys = (text: string) => splitKeys(text).map(part => part.text).join("");

interface ChapterLike {
  slug: string;
  name: string;
  questionIds: string[];
}

/** 문항 ID에서 그 문항이 든 단원을 찾는 표 */
export function chapterByQuestion<T extends ChapterLike>(subjects: { chapters: T[] }[]): Map<string, T> {
  return new Map(subjects.flatMap(subject => subject.chapters).flatMap(chapter => chapter.questionIds.map(id => [id, chapter] as const)));
}

/** 틀린 문항이 많은 단원부터. 같으면 먼저 틀린 단원이 앞에 온다. 어느 단원인지 모르는 문항은 뺀다. */
export function chaptersToReview<T extends ChapterLike>(wrongIds: string[], byQuestion: Map<string, T>): { chapter: T; wrong: number }[] {
  const found = new Map<string, { chapter: T; wrong: number }>();
  for (const id of new Set(wrongIds)) {
    const chapter = byQuestion.get(id);
    if (!chapter) continue;
    const entry = found.get(chapter.slug) ?? { chapter, wrong: 0 };
    entry.wrong += 1;
    found.set(chapter.slug, entry);
  }
  return [...found.values()].sort((a, b) => b.wrong - a.wrong);
}

export interface ChapterRecord {
  /** 푼 문항 수. 비회원은 이 브라우저에 틀린 문항만 남아 알 수 없다(null). */
  solved: number | null;
  wrong: number;
}

/**
 * 약한 단원부터 늘어놓는다. 틀린 문항이 있는 단원, 아직 풀지 않은 단원, 모두 맞힌 단원 순서다.
 * 한 문제 풀어 틀린 단원이 스무 문제 풀어 열 개 틀린 단원보다 늘 앞서지 않게, 몇 문제 안 푼 정답률은 가운데로 당겨 견준다.
 */
export function weakFirst<T extends { slug: string }>(chapters: T[], records: Map<string, ChapterRecord>): T[] {
  const rank = ({ slug }: T): [number, number] => {
    const record = records.get(slug);
    if (record && record.wrong > 0) {
      return [0, record.solved === null ? -record.wrong : (record.solved - record.wrong + 1) / (record.solved + 2)];
    }
    return [record?.solved ? 2 : 1, 0];
  };
  return chapters.map(chapter => ({ chapter, at: rank(chapter) }))
    .sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1])
    .map(item => item.chapter);
}

/** 찾은 것이 있는 자리. 공식은 공식집의 그 카드로, 나머지는 단원 정리로 간다. */
export const hitPath = (hit: { chapter: string; formulaId: string | null }) => (hit.formulaId ? formulaPath(hit.formulaId) : notePath(hit.chapter));

/** 전체 검색에 넣을 결과. 한 단원에서 여러 줄이 걸리면 맨 앞의 하나만 보인다. */
export function searchHits(hits: { chapter: string; chapterName: string; title: string | null; text: string; formulaId: string | null }[], limit: number) {
  const seen = new Map<string, { to: string; title: string; note: string }>();
  for (const hit of hits) {
    const to = hitPath(hit);
    if (!seen.has(to)) seen.set(to, { to, title: hit.formulaId ? hit.title ?? hit.chapterName : hit.chapterName, note: withoutKeys(hit.text) });
  }
  return [...seen.values()].slice(0, limit);
}

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/** 공식집 안에서 찾기. 이름, 식, 기호의 뜻, 언제 쓰는지에서 띄어쓰기를 무시하고 찾는다. */
export function formulaMatches(formula: { name: string; expression: string; when: string; symbols: { symbol: string; meaning: string }[] }, query: string): boolean {
  const needle = plain(query);
  return needle === "" || plain([formula.name, formula.expression, formula.when, ...formula.symbols.flatMap(item => [item.symbol, item.meaning])].join("\n")).includes(needle);
}

/** 저장해 둔 읽은 단원. 모양이 다르면 빈 목록이다. */
export function parseRead(raw: string | null): string[] {
  try {
    const saved: unknown = JSON.parse(raw ?? "null");
    return Array.isArray(saved) ? [...new Set(saved.filter((slug): slug is string => typeof slug === "string"))] : [];
  } catch {
    return [];
  }
}
