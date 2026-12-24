import type { DailyQuestion } from "../api/daily";

const MASK = "○";

/**
 * 서버가 용어 문제의 뜻풀이에서 답을 가리는 규칙과 같다(백엔드 DailyQuestionBank.masked).
 * 용어 이름과 이름을 이루는 두 글자 이상의 낱말을 ○로 바꾸고, ○는 많아야 네 개다.
 */
export function maskTerm(text: string, term: string): string {
  const hide = (value: string, word: string) => (word ? value.replaceAll(word, MASK.repeat(Math.min(4, word.length))) : value);
  let masked = hide(text, term);
  for (const word of term.split(/[^\p{L}\p{N}&]+/u)) {
    if (word.length >= 2) masked = hide(masked, word);
  }
  return masked;
}

const firstSentence = (text: string) => /^.*?[.?!](?=\s|$)/u.exec(text)?.[0] ?? text;

/**
 * 가려진 뜻풀이와 해설에서 용어 이름과 원래 뜻풀이를 되찾는다.
 * 해설은 "‘용어’: 뜻풀이 설명" 꼴이다. 뜻풀이가 어디서 끝나는지는 적혀 있지 않아, 앞에서부터 잘라 가며
 * 같은 규칙으로 가렸을 때 받은 글과 똑같아지는 자리를 찾는다. 못 찾으면 첫 문장을 쓴다. 해설 꼴이 다르면 null.
 */
export function unmaskTerm(masked: string, explanation: string): { term: string; definition: string } | null {
  const head = /^‘(.+?)’: /u.exec(explanation);
  if (!head) return null;
  const term = head[1];
  if (!masked.includes(MASK)) return { term, definition: masked };
  const rest = explanation.slice(head[0].length);
  const longest = Math.min(rest.length, masked.length + 120);
  for (let end = masked.length; end <= longest; end += 1) {
    const candidate = rest.slice(0, end);
    if (maskTerm(candidate, term) === masked) return { term, definition: candidate };
  }
  return { term, definition: firstSentence(rest) };
}

/**
 * 다 푼 뒤 결과 목록에 적을 한 줄. 용어 문제는 가린 글자 없이 용어 이름과 뜻풀이를, 나머지는 정답과 문제를 보여 준다.
 */
export function recapOf(question: DailyQuestion): { title: string; detail: string } {
  const { result } = question;
  const answer = question.choices.find(choice => choice.id === result?.correctChoiceId)?.text ?? "";
  const plain = { title: answer, detail: question.passage ?? question.prompt };
  if (question.kind !== "TERM" || !result) return plain;
  // 뜻을 고르는 문제는 정답 보기가, 용어를 고르는 문제는 지문이 가려진 뜻풀이다.
  const found = unmaskTerm(question.passage ?? answer, result.explanation);
  return found ? { title: found.term, detail: found.definition } : plain;
}
