/**
 * 붙여 넣은 글을 읽기 좋게 다듬는다. 글은 브라우저 안에서만 다루고 어디에도 보내거나 남기지 않는다.
 */

/** 한 번에 읽는 글의 길이. 넘는 부분은 자르고 화면에서 알린다. */
export const MAX_CHARS = 20_000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", middot: "\u00b7", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? whole;
    const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

/** 줄을 나누는 태그. 닫히거나 열릴 때 줄을 바꾼다. */
const BLOCKS = "p|div|br|li|ul|ol|h[1-6]|tr|table|section|article|header|footer|blockquote|figure|figcaption|pre|hr|dd|dt";

/**
 * HTML에서 글자만 꺼낸다. 태그를 화면에 그리지 않고 글자로만 다루므로 붙여 넣은 글에 든 코드가 실행될 길이 없다.
 * 스크립트, 스타일, 주석의 내용은 버리고 문단을 나누는 태그는 줄바꿈으로 바꾼다.
 */
export function textFromHtml(html: string): string {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template|svg|iframe|head)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(new RegExp(`<\\/?(${BLOCKS})\\b[^>]*>`, "gi"), "\n")
    .replace(/<[^>]*>/g, "");
  return decodeEntities(text);
}

/** 글자로 붙여 넣었지만 HTML 원문인 글인지. 태그가 둘 이상 있을 때만 그렇게 본다. */
export function looksLikeHtml(text: string): boolean {
  const tags = text.match(/<\/?(p|div|br|span|a|h[1-6]|li|ul|ol|table|tr|td|img|strong|em|b|i|section|article)\b[^>]*>/gi);
  return (tags?.length ?? 0) >= 2;
}

/** 붙여 넣은 것에서 쓸 글자를 고른다. 글자 꼴이 있으면 그것을, 없으면 HTML에서 글자만 꺼낸다. */
export function pastedText(plain: string, html: string): string {
  if (plain.trim()) return looksLikeHtml(plain) ? textFromHtml(plain) : plain;
  return html.trim() ? textFromHtml(html) : "";
}

/** 기사를 긁어 올 때 함께 딸려 오는 단추 글과 안내 줄. 줄 전체가 이것일 때만 뺀다. */
const BUTTON_LINE = new RegExp(`^(${[
  "광고", "\\[광고\\]", "AD", "ADVERTISEMENT", "Sponsored", "스폰서\\s*링크", "프리미엄\\s*링크",
  "공유(하기)?", "스크랩", "인쇄(하기)?", "프린트", "글자\\s*크기(\\s*(설정|변경))?", "가\\s*가", "본문\\s*듣기", "음성으로\\s*듣기",
  "번역(하기)?", "요약(\\s*보기)?", "댓글(\\s*\\d+)?", "좋아요(\\s*\\d+)?", "추천(\\s*\\d+)?", "구독(하기)?", "북마크", "URL\\s*복사",
  "기사\\s*(저장|공유|제보)", "닫기", "이전", "다음", "목록", "TOP", "맨\\s*위로", "더\\s*보기", "페이스북", "트위터", "카카오톡", "네이버\\s*밴드",
].join("|")})$`, "i");
const RIGHTS_LINE = /무단\s*전재|재배포\s*금지|저작권자|ⓒ|©|all rights reserved|copyright/i;
const PROMO_LINE = /^[▶▷☞→\u00b7\-*\s]*(관련\s*(기사|뉴스)|많이\s*본\s*(뉴스|기사)|인기\s*기사|추천\s*기사|이\s*기사를?\s*추천|함께\s*볼\s*만한|당신이\s*좋아할)/;
const LINK_LINE = /^[▶▷☞]\s*.*(바로\s*가기|구독|채널|제보|앱\s*다운|더\s*보기)/;
const STAMP_LINE = /^(입력|수정|기사\s*입력|최종\s*수정|등록|업데이트)\s*[:|]?\s*\d{4}\s*[.\-/]/;
const SYMBOL_LINE = /^[\s\d\-_=*\u00b7\u2022|/\\<>()[\]{}~.,:;'"“”‘’!?+#%]*$/;

/** 딸려 온 줄인지. 긴 줄은 저작권 안내가 아니면 본문으로 본다. */
export function isClutter(line: string): boolean {
  if (SYMBOL_LINE.test(line)) return true;
  if (line.length > 80) return false;
  return BUTTON_LINE.test(line) || RIGHTS_LINE.test(line) || PROMO_LINE.test(line) || LINK_LINE.test(line) || STAMP_LINE.test(line);
}

const ENDS_SENTENCE = /[.!?…。"'”’)\]]$/;

export interface Cleaned {
  paragraphs: string[];
  /** 광고나 안내로 보고 뺀 줄 수 */
  removed: number;
  /** 길어서 자른 글자 수 */
  cut: number;
}

/**
 * 붙여 넣은 글을 문단으로 나눈다. 빈 줄과 겹친 빈칸을 정리하고, tidy가 참이면 광고나 단추 글로 보이는 줄을 뺀다.
 * PDF에서 긁어 와 문장 가운데서 줄이 끊긴 글은 빈 줄로 나뉜 덩어리를 한 문단으로 잇는다.
 */
export function cleanArticle(raw: string, tidy = true): Cleaned {
  const whole = raw.replace(/\r\n?/g, "\n").replace(/[\u200b-\u200d\ufeff]/g, "");
  const kept = whole.slice(0, MAX_CHARS);
  const lines = kept.split("\n").map(line => line.replace(/[\u00a0\t\u3000]/g, " ").replace(/ {2,}/g, " ").trim());

  let removed = 0;
  const blocks: string[][] = [[]];
  for (const line of lines) {
    if (line === "") {
      if (blocks.at(-1)!.length > 0) blocks.push([]);
    } else if (tidy && isClutter(line)) {
      removed += 1;
    } else {
      blocks.at(-1)!.push(line);
    }
  }
  const filled = blocks.filter(block => block.length > 0);
  const all = filled.flat();
  // 줄 대부분이 문장 끝이 아닌 곳에서 끊겼으면 폭에 맞춰 잘린 글이다.
  const broken = all.filter(line => line.length >= 20 && !ENDS_SENTENCE.test(line)).length;
  const wrapped = all.length >= 6 && broken / all.length > 0.5;
  const paragraphs = wrapped ? filled.map(block => block.join(" ")) : all;
  return { paragraphs, removed, cut: Math.max(0, whole.length - MAX_CHARS) };
}

/** 문단을 모두 더한 글자 수 */
export const charCount = (paragraphs: readonly string[]) => paragraphs.reduce((sum, text) => sum + text.length, 0);
