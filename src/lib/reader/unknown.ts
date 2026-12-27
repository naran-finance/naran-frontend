import { fold, isHangul, type Lexicon } from "./lexicon.ts";
import { findHits } from "./match.ts";
import { PARTICLES } from "./policy.ts";

/**
 * 글에 여러 번 나왔지만 용어 사전에 없는, 금융 용어로 보이는 말을 고른다.
 * 사용자에게 "이 말을 사전에 넣어 달라고 알려 줄까요?"라고 권할 후보일 뿐이고, 보낼지는 사용자가 정한다.
 */

export interface Candidate {
  word: string;
  count: number;
}

/** 사용자가 직접 적어 보내는 낱말 하나의 길이 */
export const MAX_WORD = 30;
/** 한 번에 보내는 낱말 수 */
export const MAX_WORDS = 10;

/** 금융 용어가 흔히 이렇게 끝난다. 이 꼬리가 붙은 말만 후보로 본다. */
const TAILS = [
  "금리", "환율", "지수", "수지", "채권", "국채", "회사채", "증권", "펀드", "계좌", "세율", "과세", "공제", "대출", "예금", "적금",
  "보험", "연금", "이익", "손실", "적자", "흑자", "자산", "부채", "자본", "주가", "배당", "선물", "옵션", "통화", "경기", "이자",
  "비율", "비용", "잔고", "한도", "등급", "수익률", "성장률", "상승률", "증가율", "이익률", "보상률", "가산세", "소득세", "법인세",
];
/** 꼬리만 있거나 금융 용어라고 하기에는 너무 넓은 말 */
const PLAIN = new Set([
  ...TAILS, "영업이익", "순이익", "기대수익률", "예상수익률", "목표수익률", "올해경기", "국내경기", "세계경기", "금융자산", "보유자산",
  "총자산", "순자산", "투자자산", "가계부채", "국가부채", "기준등급", "최고등급", "신용대출", "주택대출", "가계대출", "은행대출",
  "은행예금", "정기예금", "정기적금", "국민연금", "건강보험", "고용보험", "자동차보험", "실손보험", "생명보험", "미국주가", "회사주가",
]);
/** 뜻이 널리 알려졌거나 금융 용어가 아닌 영문 약어 */
const KNOWN_CAPS = new Set([
  "AI", "IT", "CEO", "CFO", "CTO", "COO", "TV", "PC", "SNS", "USA", "US", "UK", "EU", "UN", "OK", "AD", "PR", "URL", "DNA",
  "LG", "SK", "KT", "CJ", "GS", "LS", "HD", "NH", "KB", "IBK", "KBS", "MBC", "SBS", "YTN", "JTBC", "FAQ", "APP", "ID", "VS",
  "BTS", "OTT", "LED", "OLED", "LCD", "SUV", "VIP", "MZ", "KOREA", "NEWS", "HTML", "PDF", "API", "IOS",
]);

/** 낱말 끝의 조사를 뗀다. 떼고 남는 말이 두 글자가 안 되면 떼지 않는다. */
function stem(word: string): string {
  for (let cut = Math.min(4, word.length - 2); cut >= 1; cut--) {
    if (PARTICLES.has(word.slice(-cut))) return word.slice(0, -cut);
  }
  return word;
}

/**
 * 사전에 없는 말의 후보. 영문 대문자 약어와 금융 용어 꼬리가 붙은 한글 낱말 가운데 두 번 넘게 나온 것을 많이 나온 순서로 준다.
 * 사전의 용어로 이미 찾은 말은 뺀다.
 */
export function unknownWords(paragraphs: readonly string[], lexicon: Lexicon, limit = 6): Candidate[] {
  const counts = new Map<string, number>();
  const add = (word: string) => counts.set(word, (counts.get(word) ?? 0) + 1);
  for (const text of paragraphs) {
    const hits = findHits(text, lexicon);
    // 낱말이 통째로 사전의 말일 때만 뺀다. 가산금리 안의 금리처럼 한 토막만 겹치는 것은 다른 말이다.
    const covered = (from: number, to: number) => hits.some(hit => hit.start <= from && to <= hit.end);

    for (const match of text.matchAll(/[A-Z][A-Z0-9&]{1,7}/g)) {
      const at = match.index;
      const word = match[0];
      const before = text[at - 1] ?? "";
      const after = text[at + word.length] ?? "";
      if (/[A-Za-z0-9]/.test(before) || /[A-Za-z0-9]/.test(after)) continue;
      if (!KNOWN_CAPS.has(word) && !covered(at, at + word.length)) add(word);
    }

    let at = 0;
    while (at < text.length) {
      if (!isHangul(text[at])) { at += 1; continue; }
      let end = at;
      while (end < text.length && isHangul(text[end])) end += 1;
      const word = stem(text.slice(at, end));
      if (word.length >= 3 && word.length <= 10 && !PLAIN.has(word) && TAILS.some(tail => word.endsWith(tail)) && !covered(at, at + word.length)) add(word);
      at = end;
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word, "ko"))
    .slice(0, limit);
}

/** 사용자가 적은 낱말을 보낼 수 있는 꼴로 다듬는다. 줄바꿈과 겹친 빈칸을 없애고 길이를 맞춘다. 쓸 수 없으면 빈 글자다. */
export function tidyWord(input: string): string {
  const word = input.replace(/\s+/g, " ").trim().slice(0, MAX_WORD).trim();
  return /[가-힣A-Za-z]/.test(word) ? word : "";
}

/** 같은 말을 한 번만, 정해 둔 수까지만 남긴다. 대소문자와 띄어쓰기만 다른 것은 같은 말로 본다. */
export function uniqueWords(words: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of words) {
    const word = tidyWord(raw);
    const key = fold(word).replace(/\s+/g, "");
    if (!word || seen.has(key)) continue;
    seen.add(key);
    out.push(word);
    if (out.length >= MAX_WORDS) break;
  }
  return out;
}

/** 의견 보내기에 적는 글. 붙여 넣은 글은 들어가지 않고 낱말만 들어간다(omf-docs/contracts/feedback.md). */
export const suggestionMessage = (words: readonly string[]) => `[용어 제안] ${uniqueWords(words).join(", ")}`;
