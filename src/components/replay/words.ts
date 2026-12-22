import type { ReplayReviewDecision } from "../../api/types";

/** 서버 이름표에 섞인 가운뎃점을 화면 표기에 맞춘다. */
export const plain = (text: string) => text.replace(/\s*·\s*/g, ", ");

/** "가상전자(SYN-A)"에서 내부 기호를 뺀다. */
export const stockName = (instrument: string) => instrument.replace(/\s*\([^)]*\)\s*$/, "");

/** 시나리오마다 연습하는 것. 뒤에 나올 사건을 미리 알려 주지 않는 말로만 적는다. */
export const PRACTICES: Record<string, string> = {
  "earnings-shock": "실적 발표를 앞두고 얼마나 보유할지 정하는 법",
  "range-breakout": "공시를 보고 따라 사기 전에 확인할 것",
  "crash-rebound": "크게 흔들릴 때 손실 한도를 지키는 법",
  "rights-offering": "회사가 새 주식을 낼 때 기존 주주에게 생기는 일",
  "rate-hike-bank": "금리 뉴스가 은행 이익에 미치는 두 가지 영향",
};

/** 근거 평가와 결과를 겹쳐 본 한마디 */
export const VERDICTS: Record<ReplayReviewDecision["quadrant"], string> = {
  ALIGNED: "근거도 맞았고 결과도 좋았어요.",
  UNLUCKY: "근거는 맞았지만 결과가 나빴어요. 운이 따르지 않았을 수 있어요.",
  LUCKY: "근거는 틀렸는데 결과가 좋았어요. 운이 도운 판단으로 따로 기억해 두세요.",
  REVISIT: "근거도 결과도 아쉬웠어요. 무엇을 놓쳤는지 다시 살펴보세요.",
  PENDING: "근거를 조금 더 확인해 볼 판단이에요.",
};
