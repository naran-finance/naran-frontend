import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLexicon } from "./lexicon.ts";
import { MAX_WORD, MAX_WORDS, suggestionMessage, tidyWord, uniqueWords, unknownWords } from "./unknown.ts";
import { TERMS } from "./terms.fixture.ts";

const lexicon = buildLexicon(TERMS);
const words = (...paragraphs: string[]) => unknownWords(paragraphs, lexicon).map(item => item.word);

test("두 번 넘게 나온 영문 약어 가운데 사전에 없는 것을 고른다", () => {
  assert.deepEqual(words("CDS 프리미엄이 올랐다. CDS는 부도 위험을 나타낸다. PER과 PER, ETF와 ETF."), ["CDS"]);
});

test("한 번만 나온 말과 널리 아는 약어는 고르지 않는다", () => {
  assert.deepEqual(words("MBS가 늘었다. AI와 AI, CEO와 CEO, TV와 TV."), []);
});

test("금융 용어처럼 끝나는 한글 낱말을 조사를 떼고 센다", () => {
  assert.deepEqual(
    unknownWords(["가산금리가 올랐다. 은행은 가산금리를 다시 정한다. 가산금리는 은행마다 다르다."], lexicon),
    [{ word: "가산금리", count: 3 }],
  );
});

test("사전에 있는 말과 겹치면 고르지 않는다", () => {
  assert.deepEqual(words("기준금리가 올랐다. 기준금리는 한국은행이 정한다. 국고채금리와 국고채금리."), []);
});

test("꼬리만 있거나 너무 넓은 말은 고르지 않는다", () => {
  assert.deepEqual(words("영업이익과 영업이익, 가계부채와 가계부채, 국민연금과 국민연금, 자산과 자산."), []);
});

test("많이 나온 순서로 정해 둔 수까지만 준다", () => {
  const text = "근원물가지수 근원물가지수 근원물가지수. 실효환율 실효환율. LTV LTV LTV LTV.";
  assert.deepEqual(unknownWords([text], lexicon), [{ word: "LTV", count: 4 }, { word: "근원물가지수", count: 3 }, { word: "실효환율", count: 2 }]);
  assert.equal(unknownWords([text], lexicon, 1).length, 1);
});

test("보낼 낱말은 줄바꿈을 없애고 길이를 맞춘다", () => {
  assert.equal(tidyWord("  가산\n금리  "), "가산 금리");
  assert.equal(tidyWord("가".repeat(80)).length, MAX_WORD);
  assert.equal(tidyWord("1234 !!"), "");
  assert.equal(tidyWord(""), "");
});

test("같은 말은 한 번만, 정해 둔 수까지만 보낸다", () => {
  assert.deepEqual(uniqueWords(["CDS", "cds", " 가산금리", "가산 금리", "", "MBS"]), ["CDS", "가산금리", "MBS"]);
  assert.equal(uniqueWords(Array.from({ length: 30 }, (_, index) => `낱말${index}번`)).length, MAX_WORDS);
});

test("의견 보내기에 적는 글에는 낱말만 들어간다", () => {
  assert.equal(suggestionMessage(["CDS", "가산금리"]), "[용어 제안] CDS, 가산금리");
});
