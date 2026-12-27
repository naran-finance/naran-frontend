/**
 * 앞말의 받침에 맞는 조사를 고른다. 화면 문구에 이름이나 금액을 끼워 넣을 때 쓴다.
 *
 *   withJosa("구분", "이에요/예요")      → "구분이에요"
 *   withJosa("30,000,000원", "와/과")    → "30,000,000원과"
 *   withJosa("ETF", "은/는")             → "ETF는"
 *   withJosa("서울", "으로/로")          → "서울로"
 *
 * pair는 "받침 있을 때/없을 때" 또는 그 반대 순서로 적어도 된다. 둘 가운데 맞는 쪽을 찾아 쓴다.
 */
export type JosaPair =
  | "이/가" | "은/는" | "을/를" | "와/과" | "과/와" | "으로/로" | "이에요/예요" | "이었어요/였어요"
  | "이라고/라고" | "이라서/라서" | "이나/나" | "이란/란" | "아/야";

/** 받침이 있을 때 쓰는 꼴이 앞, 없을 때 쓰는 꼴이 뒤. */
const FORMS: Record<JosaPair, [string, string]> = {
  "이/가": ["이", "가"],
  "은/는": ["은", "는"],
  "을/를": ["을", "를"],
  "와/과": ["과", "와"],
  "과/와": ["과", "와"],
  "으로/로": ["으로", "로"],
  "이에요/예요": ["이에요", "예요"],
  "이었어요/였어요": ["이었어요", "였어요"],
  "이라고/라고": ["이라고", "라고"],
  "이라서/라서": ["이라서", "라서"],
  "이나/나": ["이나", "나"],
  "이란/란": ["이란", "란"],
  "아/야": ["아", "야"],
};

/** 숫자를 읽었을 때의 끝소리 받침. 0은 없음, 8은 ㄹ, 그 밖의 값은 다른 받침. */
const DIGIT_FINAL: Record<string, number> = { "0": 21, "1": 8, "2": 0, "3": 16, "4": 0, "5": 0, "6": 1, "7": 8, "8": 8, "9": 0 };
/** 이름으로 읽었을 때 받침이 있는 영문자(엘, 엠, 엔, 알). */
const LATIN_FINAL: Record<string, number> = { l: 8, m: 16, n: 4, r: 8 };

/** 마지막 글자의 받침 번호. 0이면 받침이 없다. 8은 ㄹ이다. 알 수 없으면 null. */
export function finalConsonant(word: string): number | null {
  // 3%, 12.5%는 퍼센트로 읽으니 받침이 없다.
  if (/%[\s)\]}’”'"!?.,:;~]*$/u.test(word)) return 0;
  const text = word.replace(/[\s)\]}’”'"!?.,:;~%]+$/u, "");
  if (!text) return null;
  const last = text[text.length - 1];
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  if (last >= "0" && last <= "9") {
    // 10, 100, 1,000처럼 0으로 끝나면 십, 백, 천, 만으로 읽으니 받침이 있다.
    if (last === "0" && /[1-9]/.test(text)) return 21;
    return DIGIT_FINAL[last];
  }
  const lower = last.toLowerCase();
  if (lower >= "a" && lower <= "z") return LATIN_FINAL[lower] ?? 0;
  return null;
}

/** 조사만 돌려준다. */
export function josa(word: string, pair: JosaPair): string {
  const [closed, open] = FORMS[pair];
  const final = finalConsonant(word);
  if (final === null) return closed;
  // "으로/로"는 받침이 없거나 ㄹ 받침이면 "로"를 쓴다.
  if (pair === "으로/로") return final === 0 || final === 8 ? open : closed;
  return final === 0 ? open : closed;
}

/** 앞말에 조사를 붙여 돌려준다. */
export function withJosa(word: string, pair: JosaPair): string {
  return word + josa(word, pair);
}
