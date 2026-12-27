import { DENY, SHORT_OK } from "./policy.ts";

/** 용어 목록 한 줄에서 이름을 찾는 데 쓰는 칸(GET /glossary/terms). */
export interface TermNames {
  slug: string;
  term: string;
  fullName?: string | null;
  english?: string | null;
  aliases?: readonly string[] | null;
}

/** 글에서 찾을 이름 하나. */
export interface Entry {
  /** 띄어쓰기를 없애고 영문을 소문자로 바꾼 꼴. 글과 견줄 때 쓴다. */
  key: string;
  /** 띄어쓰기만 없앤 꼴. 대소문자를 가릴 때 견준다. */
  raw: string;
  slug: string;
  /** 영문 대소문자까지 같아야 하는 이름(PER, ETF, Fed). 짧은 약어가 영어 낱말과 섞이지 않게 한다. */
  cased: boolean;
  /** 3은 용어 이름, 2는 풀어 쓴 이름, 1은 다른 이름 */
  trust: 1 | 2 | 3;
  /** 사전에 띄어 적힌 자리(raw에서 몇 번째 글자 앞인지). 짧은 이름도 이 자리의 빈칸은 받는다("콜 매수"). */
  breaks: readonly number[];
}

/** 첫 두 글자로 나눠 둔 이름 표. 같은 칸에서는 긴 이름이 앞에 온다. 이름이 수천 개로 늘어도 한 자리에서 견줄 이름은 몇 개뿐이다. */
export interface Lexicon {
  byHead: Map<string, Entry[]>;
  size: number;
}

export const isHangul = (ch: string) => ch >= "가" && ch <= "힣";
export const isLatin = (ch: string) => (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z");
export const isDigit = (ch: string) => ch >= "0" && ch <= "9";

/** 글자 수가 달라지지 않게 한 글자씩 소문자로 바꾼다. */
export function fold(text: string): string {
  let out = "";
  for (const ch of text) {
    const lower = ch.toLowerCase();
    out += lower.length === ch.length ? lower : ch;
  }
  return out;
}

const squeeze = (text: string) => text.normalize("NFC").replace(/\s+/g, "");
const withoutNotes = (text: string) => text.replace(/\([^)]*\)/g, " ");
/** "상한가, 하한가", "유가증권시장 / 코스피지수"처럼 여럿을 한 칸에 적은 것을 나눈다. "EV/EBITDA"의 빗금은 나누지 않는다. */
const pieces = (text: string) => withoutNotes(text).split(/\s*,\s*|\s+\/\s+/).map(part => part.trim()).filter(Boolean);

/** 짧은 영문 약어는 대소문자까지 같아야 한다. 가장 긴 영문 토막이 세 글자 이하이고 대문자가 하나라도 있을 때다. */
function isCased(raw: string): boolean {
  const runs = raw.match(/[A-Za-z]+/g);
  if (!runs) return false;
  return Math.max(...runs.map(run => run.length)) <= 3 && /[A-Z]/.test(raw);
}

/** 띄어 적힌 자리를 붙여 쓴 꼴의 글자 번호로 센다. */
function breaksOf(text: string): number[] {
  const out: number[] = [];
  let count = 0;
  for (const ch of text.normalize("NFC").trim()) {
    if (/\s/.test(ch)) { if (count > 0 && out.at(-1) !== count) out.push(count); } else count += ch.length;
  }
  return out;
}

/** 이 이름에 밑줄을 그어도 되는지. 용어 이름(trust 3)은 언제나 받고, 나머지는 policy.ts의 기본 규칙을 따른다. */
function usable(text: string, trust: 1 | 2 | 3): Entry | null {
  const raw = squeeze(text);
  const key = fold(raw);
  const chars = [...raw];
  const hangul = chars.filter(isHangul).length;
  if (key.length < 2 || hangul + chars.filter(isLatin).length < 2) return null;
  const make = (): Entry => ({ key, raw, slug: "", cased: isCased(raw), trust, breaks: breaksOf(text) });
  if (trust === 3) return make();
  if (DENY.has(key)) return null;
  if (chars.length <= 2) return SHORT_OK.has(key) ? make() : null;
  // "index", "short"처럼 소문자로만 적은 영어 낱말 하나는 영어 글의 보통 낱말과 가를 수 없다.
  if (hangul === 0 && /^[a-z]+$/.test(text.trim())) return null;
  if (isDigit(chars[0]) && hangul < 2) return null;
  return make();
}

/** 영어 이름은 두 낱말이 넘는 풀이름만 받는다. "Fund", "Options" 같은 한 낱말은 받지 않는다. */
const englishNames = (english: string) => pieces(english).filter(name => name.length >= 8 && /\s/.test(name));

/** 용어 하나에서 글에 밑줄을 그어도 되는 이름을 모두 꺼낸다. */
export function namesOf(term: TermNames): Entry[] {
  const out: Entry[] = [];
  const add = (text: string, trust: 1 | 2 | 3) => {
    const entry = usable(text, trust);
    if (entry && !out.some(other => other.key === entry.key)) out.push({ ...entry, slug: term.slug });
  };
  const listed = term.term.includes(",");
  // 용어 이름에 쉼표가 있으면 여러 말을 묶은 제목이다("시가, 고가, 저가, 종가"). 하나하나는 풀어 쓴 이름만큼만 믿는다.
  for (const name of pieces(term.term)) add(name, listed ? 2 : 3);
  for (const name of pieces(term.fullName ?? "")) add(name, 2);
  for (const alias of term.aliases ?? []) add(withoutNotes(alias), 1);
  for (const name of englishNames(term.english ?? "")) add(name, 1);
  return out;
}

/**
 * 용어 목록으로 이름 표를 만든다. 같은 이름을 두 용어가 쓰면 더 믿을 만한 쪽(용어 이름, 풀어 쓴 이름, 다른 이름 순서)을 고르고,
 * 믿는 정도까지 같으면 어느 용어인지 알 수 없으므로 그 이름은 쓰지 않는다.
 */
export function buildLexicon(terms: readonly TermNames[]): Lexicon {
  const best = new Map<string, { entry: Entry; tied: boolean }>();
  for (const term of terms) {
    for (const entry of namesOf(term)) {
      const held = best.get(entry.key);
      if (!held || entry.trust > held.entry.trust) best.set(entry.key, { entry, tied: false });
      else if (entry.trust === held.entry.trust && entry.slug !== held.entry.slug) held.tied = true;
    }
  }
  const byHead = new Map<string, Entry[]>();
  let size = 0;
  for (const { entry, tied } of best.values()) {
    if (tied) continue;
    const head = entry.key.slice(0, 2);
    const bucket = byHead.get(head);
    if (bucket) bucket.push(entry);
    else byHead.set(head, [entry]);
    size += 1;
  }
  for (const bucket of byHead.values()) bucket.sort((a, b) => b.key.length - a.key.length);
  return { byHead, size };
}
