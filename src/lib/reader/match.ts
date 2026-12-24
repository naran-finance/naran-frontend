import { fold, isDigit, isHangul, isLatin, type Entry, type Lexicon } from "./lexicon.ts";
import { CUES, HEAD_OK, PARTICLES, TAIL_OK, VERBAL } from "./policy.ts";

/**
 * 글 안에서 용어 사전의 말을 찾는다. 서버를 부르지 않고 받은 글과 이름 표만 본다.
 *
 * - 왼쪽부터 보며 그 자리에서 맞는 가장 긴 이름을 고른다(국고채금리 안의 금리는 따로 잡지 않는다).
 * - 네 글자가 넘는 이름은 글자 사이의 빈칸 하나를 눈감아 준다(기준 금리, 기준금리).
 * - 이름 뒤에 조사가 붙어도 찾는다(금리가, 금리는). 두 글자 이름은 뒤에 다른 낱말이 붙으면 잡지 않는다(복리후생의 복리).
 * - 같은 용어가 여러 번 나오면 처음 것만 first다.
 */

export interface Hit {
  start: number;
  end: number;
  slug: string;
  /** 글에 적힌 그대로의 말 */
  surface: string;
  /** 이 용어가 글에서 처음 나온 자리인지 */
  first: boolean;
}

const isGap = (ch: string) => ch === " " || ch === "\u00a0" || ch === "\t";
const isWordChar = (ch: string) => isHangul(ch) || isLatin(ch) || isDigit(ch);
const CUE_WINDOW = 60;
/** 이보다 짧은 이름은 글자 사이의 빈칸을 눈감아 주지 않는다. "시장가"가 "시장 가격"을 잡으면 안 된다. */
const SPACED_FROM = 4;
/** 한글 이름이 이보다 짧으면 앞뒤에 다른 한글이 붙은 자리를 잡지 않는다. */
const LOOSE_FROM = 3;

/** i에서 이름이 맞으면 끝 자리와 빈칸을 건넜는지를, 아니면 null을 준다. */
function matchAt(text: string, lower: string, start: number, entry: Entry): { end: number; spaced: boolean } | null {
  const { key, raw, cased, breaks } = entry;
  let at = start;
  let spaced = false;
  for (let k = 0; k < key.length; k++) {
    if (k > 0 && isGap(text[at] ?? "")) {
      if (key.length < SPACED_FROM && !breaks.includes(k)) return null;
      at += 1;
      spaced = true;
    }
    if (at >= text.length || lower[at] !== key[k]) return null;
    if (cased && isLatin(text[at]) && text[at] !== raw[k]) return null;
    at += 1;
  }
  return { end: at, spaced };
}

/** 이어지는 한글 토막 */
function hangulRun(text: string, from: number): string {
  let to = from;
  while (to < text.length && isHangul(text[to])) to += 1;
  return text.slice(from, to);
}

function leftOk(text: string, start: number, entry: Entry, spaced: boolean): boolean {
  const prev = text[start - 1] ?? "";
  if (!isWordChar(prev)) {
    // 1.10년물, 1,052주처럼 숫자 한가운데서 시작하는 것은 잡지 않는다.
    return !(isDigit(text[start]) && (prev === "." || prev === ",") && isDigit(text[start - 2] ?? ""));
  }
  const first = text[start];
  if (!isHangul(first)) return isHangul(prev);
  if (!isHangul(prev)) return true;
  // 낱말 가운데에서 시작한다. 빈칸을 건너 맞춘 것은 우연이기 쉬워 받지 않는다.
  return !spaced && (entry.key.length >= LOOSE_FROM || TAIL_OK.has(entry.key));
}

function rightOk(text: string, end: number, entry: Entry): boolean {
  const next = text[end] ?? "";
  if (!isWordChar(next)) return true;
  const last = text[end - 1];
  if (isLatin(last)) {
    if (isHangul(next)) return true;
    // ETFs처럼 복수형으로 적은 것까지는 같은 말로 본다.
    return next === "s" && !isWordChar(text[end + 1] ?? "");
  }
  if (isDigit(last)) return isHangul(next);
  if (!isHangul(next)) return true;
  if (entry.key.length >= LOOSE_FROM || HEAD_OK.has(entry.key)) return true;
  const rest = hangulRun(text, end);
  return PARTICLES.has(rest) || VERBAL.test(rest);
}

const isStop = (ch: string) => ch === "." || ch === "!" || ch === "?" || ch === "…";

/** 둘레의 글은 같은 문장 안에서만 본다. 옆 문장의 낱말 때문에 "감자 가격"이 용어가 되면 안 된다. */
function around(text: string, start: number, end: number): { before: string; after: string } {
  let from = Math.max(0, start - CUE_WINDOW);
  for (let at = start - 1; at > from; at--) {
    if (isStop(text[at - 1]) && isGap(text[at])) { from = at; break; }
  }
  let to = Math.min(text.length, end + CUE_WINDOW);
  for (let at = end; at < to; at++) {
    if (isStop(text[at]) && (at + 1 >= text.length || isGap(text[at + 1]))) { to = at; break; }
  }
  return { before: text.slice(from, start), after: text.slice(end, to) };
}

function cueOk(text: string, start: number, end: number, key: string): boolean {
  const cue = Object.hasOwn(CUES, key) ? CUES[key] : null;
  if (!cue) return true;
  const { before, after } = around(text, start, end);
  if (cue.notBefore?.test(before) || cue.notAfter?.test(after)) return false;
  return !cue.need || cue.need.test(`${before}\n${after}`);
}

/**
 * 글 한 토막에서 용어를 찾는다. seen은 앞 문단에서 이미 나온 용어이고, 여기서 처음 나온 용어를 더해 준다.
 */
export function findHits(text: string, lexicon: Lexicon, seen: Set<string> = new Set()): Hit[] {
  const lower = fold(text);
  const hits: Hit[] = [];
  let at = 0;
  while (at < text.length) {
    // 이름의 둘째 글자는 바로 다음이나, 빈칸 하나를 건넌 자리에 있다.
    const second = isGap(lower[at + 1] ?? "") ? lower[at + 2] : lower[at + 1];
    const bucket = second === undefined ? undefined : lexicon.byHead.get(lower[at] + second);
    let end = -1;
    if (bucket) {
      for (const entry of bucket) {
        const found = matchAt(text, lower, at, entry);
        if (!found || !leftOk(text, at, entry, found.spaced) || !rightOk(text, found.end, entry) || !cueOk(text, at, found.end, entry.key)) continue;
        hits.push({ start: at, end: found.end, slug: entry.slug, surface: text.slice(at, found.end), first: !seen.has(entry.slug) });
        seen.add(entry.slug);
        end = found.end;
        break;
      }
    }
    at = end > at ? end : at + 1;
  }
  return hits;
}

/** 문단을 그릴 조각. slug가 있으면 밑줄을 긋는 자리다. */
export interface Piece {
  text: string;
  slug?: string;
}

/** 글에 나온 용어 하나. 처음 나온 차례대로 준다. */
export interface Found {
  slug: string;
  /** 처음 나왔을 때 글에 적힌 말 */
  surface: string;
  /** 글 전체에서 나온 횟수 */
  count: number;
  /** 처음 나온 문단의 번호(0부터) */
  paragraph: number;
}

export interface Reading {
  paragraphs: Piece[][];
  found: Found[];
}

/** 문단마다 용어를 찾아 그릴 조각으로 나눈다. 밑줄은 용어마다 글 전체에서 처음 나온 자리 하나에만 긋는다. */
export function readArticle(paragraphs: readonly string[], lexicon: Lexicon): Reading {
  const seen = new Set<string>();
  const found = new Map<string, Found>();
  const out = paragraphs.map((text, paragraph) => {
    const row: Piece[] = [];
    let from = 0;
    for (const hit of findHits(text, lexicon, seen)) {
      const known = found.get(hit.slug);
      if (known) known.count += 1;
      else found.set(hit.slug, { slug: hit.slug, surface: hit.surface, count: 1, paragraph });
      if (!hit.first) continue;
      if (hit.start > from) row.push({ text: text.slice(from, hit.start) });
      row.push({ text: hit.surface, slug: hit.slug });
      from = hit.end;
    }
    if (from < text.length) row.push({ text: text.slice(from) });
    return row;
  });
  return { paragraphs: out, found: [...found.values()] };
}
