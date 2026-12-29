/**
 * 이용자가 쓰는 AI에 붙여 넣을 질문. 나란은 만들어 보여 주고 복사만 해 준다. 어디에도 보내지 않는다.
 * 화면에 누구에게나 똑같이 보이는 내용만 넣는다. 이름, 점수, 고른 답, 보유 자산처럼 그 사람의 것은 넣지 않는다.
 */
const ASK = "특정 상품을 사거나 팔라고 권하지 말고, 확실하지 않은 내용은 모른다고 말해 줘.";

/** 붙여 넣기 좋은 길이로 자른다. 문장이 끊긴 자리는 줄임표로 알린다. */
const short = (text: string, max = 600) => (text.length > max ? `${text.slice(0, max).trimEnd()}…` : text);

export function conceptPrompt(concept: { title: string; summary: string; keyPoints: string[] }): string {
  return [
    `투자를 처음 배우는 사람에게 말하듯 "${concept.title}"을(를) 설명해 줘.`,
    "",
    "내가 읽은 내용:",
    short(concept.summary),
    ...concept.keyPoints.map(point => `- ${short(point, 200)}`),
    "",
    "1. 위 내용을 더 쉬운 말로 풀어 줘.",
    "2. 숫자가 든 예를 하나 들어 줘.",
    "3. 사람들이 자주 헷갈리는 점을 알려 줘.",
    ASK,
  ].join("\n");
}

export function termPrompt(term: { term: string; definition: string }): string {
  return [
    `투자를 처음 배우는 사람에게 말하듯 "${term.term}"이라는 말을 설명해 줘.`,
    "",
    `내가 읽은 뜻: ${short(term.definition)}`,
    "",
    "이 말이 쓰이는 상황을 예로 들고, 비슷해서 헷갈리는 말과 어떻게 다른지 알려 줘.",
    ASK,
  ].join("\n");
}

/** 채점한 뒤에만 쓴다. 정답과 해설이 들어 있다. 이용자가 무엇을 골랐는지는 넣지 않는다. */
export function questionPrompt(
  question: { prompt: string; choices: { id: string; text: string }[] },
  result: { correctChoiceId: string; explanation: string },
): string {
  const answer = question.choices.findIndex(choice => choice.id === result.correctChoiceId) + 1;
  return [
    "투자자산운용사 시험을 준비하고 있어. 이 문제를 이해할 수 있게 설명해 줘.",
    "",
    `문제: ${question.prompt}`,
    ...question.choices.map((choice, index) => `${index + 1}) ${choice.text}`),
    ...(answer > 0 ? [`정답: ${answer}번`] : []),
    `해설: ${short(result.explanation)}`,
    "",
    "정답이 왜 맞는지, 다른 보기는 왜 틀리는지 하나씩 짚어 줘. 해설이 틀렸다고 보이면 까닭과 함께 말해 줘.",
  ].join("\n");
}

/** 진단 결과 화면. 내 결과라고 적지 않고 그 성향이 어떤 뜻인지만 묻는다. */
export function profilePrompt(label: string): string {
  return [
    `투자 성향을 나눌 때 쓰는 "${label}"이 어떤 뜻인지 쉽게 설명해 줘.`,
    "",
    "1. 다른 성향과 무엇이 다른지 비교해 줘.",
    "2. 이 성향인 사람이 놓치기 쉬운 위험을 알려 줘.",
    ASK,
  ].join("\n");
}
