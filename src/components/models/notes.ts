interface Score { key: string; label: string; meaning: string }

interface ModelNote {
  learned: string;
  /** 먼저 보여 줄 점수와 접어 두는 점수. 값은 서버의 모델 카드에서 가져온다. */
  scores: Score[];
  moreScores: Score[];
  /** 같은 시험에서 다른 방법이 받은 점수 */
  rivals: { title: string; mine: string; others: { key: string; label: string }[] }[];
  mistakes: string[];
  use: string;
}

/** 모델 카드를 처음 보는 사람도 알 수 있게 풀어 쓴 설명 */
export const NOTES: Record<"style-signal" | "term-retrieval", ModelNote> = {
  "style-signal": {
    learned: "규칙에 따라 만든 투자 문장과 사람이 쓴 문장으로 배웠어요. 글을 두 글자에서 네 글자씩 잘라, 어떤 조각이 어느 성향의 글에 자주 나오는지 외웠어요. 글의 뜻을 이해하지는 못해요. 이용자가 쓴 글은 배우는 데 쓰지 않았어요.",
    scores: [
      { key: "accuracy", label: "성향을 맞힌 비율", meaning: "판단을 미룬 글도 틀린 것으로 셌어요." },
      { key: "withinOneGrade", label: "한 단계 안으로 맞힌 비율", meaning: "틀려도 대부분 바로 옆 성향이었어요." },
      { key: "tagMicroF1", label: "관심사를 읽은 점수", meaning: "빠뜨리거나 잘못 붙이면 깎여요. 아직 약한 부분이에요." },
      { key: "offTopicRejection", label: "관계없는 글을 거른 비율", meaning: "투자 이야기가 아니면 판단하지 않아야 맞아요. 시험한 글이 적어서 실제로는 놓치는 때도 있어요." },
    ],
    moreScores: [
      { key: "coverage", label: "판단을 내린 비율", meaning: "나머지는 확신이 낮아 판단을 미뤘어요." },
      { key: "accuracyWhenEmitted", label: "판단을 내렸을 때 맞힌 비율", meaning: "미룬 글을 빼고 센 값이에요." },
      { key: "macroF1", label: "다섯 성향의 평균 점수(macro F1)", meaning: "자주 나오는 성향만 잘 맞혀서는 오르지 않아요." },
      { key: "expectedCalibrationError", label: "확신과 실제의 차이(ECE)", meaning: "작을수록 모델이 말하는 확신을 믿을 수 있어요." },
    ],
    rivals: [{
      title: "성향을 맞힌 비율",
      mine: "accuracy",
      others: [
        { key: "v1NaiveBayes40", label: "문장 40개로 배운 첫 모델" },
        { key: "keywordRules", label: "사람이 정한 낱말 규칙" },
        { key: "majorityClass", label: "늘 한 성향으로만 답하기" },
      ],
    }],
    mistakes: [
      "글자가 비슷하면 뜻이 달라도 헷갈려요. ‘직장이 안정적이라 손실이 나도 괜찮다’는 글을 안정형으로 읽기도 해요.",
      "‘손실이 무섭지 않다고 하면 거짓말’처럼 돌려 말하거나 뒤집어 말하는 문장을 잘 못 읽어요.",
      "짧은 잡담을 투자 이야기로 알아듣는 때가 있어요.",
      "배운 글도 시험한 글도 실제 이용자의 글이 아니에요. 실제로 쓰는 말투에서는 점수가 더 낮을 수 있어요.",
    ],
    use: "성향 진단 마지막에 적는 글을 읽고, 설문 답과 많이 다르면 다시 확인해 보라고 알려요. 성향 등급을 정하거나 상품을 고르는 데는 쓰지 않아요.",
  },
  "term-retrieval": {
    learned: "용어 사전의 설명에서 어떤 글자 조각이 드물게 나오는지 배웠어요. 질문과 용어 설명에 드문 조각이 많이 겹칠수록 위에 보여 드려요. 질문의 뜻을 이해하지는 못해요.",
    scores: [
      { key: "top1", label: "맨 위 결과가 맞은 비율", meaning: "찾던 용어가 첫 번째로 나왔어요." },
      { key: "top5", label: "다섯 번째 안에 맞은 비율", meaning: "맨 위가 아니어도 조금만 내려 보면 있어요." },
      { key: "paraphraseTop1", label: "이름 없이 물었을 때 맨 위", meaning: "용어 이름을 쓰지 않고 뜻만 풀어서 물은 경우예요." },
      { key: "paraphraseTop5", label: "이름 없이 물었을 때 다섯 번째 안", meaning: "이름을 몰라도 대부분 찾을 수 있어요." },
    ],
    moreScores: [
      { key: "mrr", label: "맞는 용어가 얼마나 위에 나오는지(MRR)", meaning: "늘 맨 위에 나오면 100%예요." },
    ],
    rivals: [
      { title: "맨 위 결과가 맞은 비율", mine: "top1", others: [{ key: "v1ConcatenatedTop1", label: "예전 검색 방식" }] },
      { title: "이름 없이 물었을 때 맨 위가 맞은 비율", mine: "paraphraseTop1", others: [{ key: "v1ConcatenatedParaphraseTop1", label: "예전 검색 방식" }] },
    ],
    mistakes: [
      "뜻이 아니라 글자를 비교하기 때문에, 사전 설명에 없는 낱말로 물으면 놓칠 수 있어요.",
      "사전에 새로 더한 용어는 모델이 다시 배우기 전까지 순서가 덜 정확해요.",
    ],
    use: "용어 사전에서 이름을 모르는 용어를 찾을 때 써요. 종목을 권하거나 시세를 맞히는 데는 쓰지 않아요.",
  },
};
