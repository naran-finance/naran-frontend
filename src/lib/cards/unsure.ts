/**
 * 비회원이 단어 카드에서 "헷갈려요"를 고른 용어. 서버로 보내지 않고 이 브라우저에만 두었다가,
 * 로그인할 때 사용자가 고르면 계정의 복습 일정으로 옮긴다(api/guestSync.ts).
 */
export const UNSURE_KEY = "naran.glossary.unsure.v1";
/** 서버가 한 번에 받는 수와 같다(GlossaryQuizProgressService.MAX_UNSURE). */
export const MAX_UNSURE = 200;

/** @property day 고른 날(한국 시간, YYYY-MM-DD) */
export interface UnsureTerm { slug: string; day: string }

export function parseUnsure(raw: string | null): UnsureTerm[] {
  try {
    const rows: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(rows)) return [];
    const seen = new Set<string>();
    return rows.flatMap((row: unknown) => {
      const { slug, day } = (row ?? {}) as { slug?: unknown; day?: unknown };
      if (typeof slug !== "string" || !slug || seen.has(slug)) return [];
      seen.add(slug);
      return [{ slug, day: typeof day === "string" ? day : "" }];
    }).slice(0, MAX_UNSURE);
  } catch {
    return [];
  }
}

/** 카드 한 장의 답을 반영한다. 헷갈리면 오늘 날짜로 맨 앞에 넣고, 알면 전날까지 헷갈렸던 것만 뺀다. */
export function applyAnswer(list: UnsureTerm[], slug: string, known: boolean, today: string): UnsureTerm[] {
  // 방금 헷갈렸던 말을 같은 날 다시 넘기며 알아요를 고른 것은 아직 외운 것이 아니라서 남겨 둔다.
  if (known) return list.filter(item => item.slug !== slug || item.day >= today);
  return [{ slug, day: today }, ...list.filter(item => item.slug !== slug)].slice(0, MAX_UNSURE);
}

/** 오늘 다시 볼 것. 회원의 복습 일정처럼 고른 다음 날부터 나오고, 오래된 것이 앞에 온다. */
export const dueUnsure = (list: UnsureTerm[], today: string): string[] =>
  list.filter(item => item.day < today).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)).map(item => item.slug);

export function readUnsure(): UnsureTerm[] {
  try {
    return parseUnsure(localStorage.getItem(UNSURE_KEY));
  } catch {
    return [];
  }
}

/** 남겼으면 true. 저장소를 쓸 수 없으면 false이고, 지금 화면에서는 계속 넘길 수 있다. */
export function writeUnsure(list: UnsureTerm[]): boolean {
  try {
    if (list.length > 0) localStorage.setItem(UNSURE_KEY, JSON.stringify(list));
    else localStorage.removeItem(UNSURE_KEY);
    return true;
  } catch {
    return false;
  }
}
