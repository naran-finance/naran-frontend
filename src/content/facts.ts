/**
 * 서비스에 실린 자료의 개수. 홈의 숫자 띠가 서버에서 값을 받지 못했을 때 쓴다.
 * 투운사 문항과 근거 자료 수는 서버가 따로 세어 주지 않아 늘 이 값을 쓴다. 자료를 더하면 함께 고친다.
 */
export const FACTS = {
  concepts: 117,
  terms: 247,
  certQuestions: 504,
  certSources: 215,
  /** 위 숫자를 센 날 */
  checkedOn: "2026-12-24",
} as const;
