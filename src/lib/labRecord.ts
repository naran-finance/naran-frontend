/**
 * 실험실 화면들이 함께 쓰는 말. 서버가 준 숫자, 출처, 코드를 문장과 표시로만 바꾼다. 여기서 점수를 다시 세지 않는다.
 */

/** 맞힌 수를 세는 한 묶음 */
export interface Tally {
  total: number;
  correct: number;
}

/**
 * 상품 시세를 쓰는 실험(전략 백테스트, 차트 작도)의 자료 종류. 공용 Tag 안에 넣는 글자다.
 * 출처를 아직 받지 못했으면 null을 돌려준다. 모르는 것을 예시나 실제라고 적지 않는다.
 */
export function priceKind(source: "PUBLIC_DATA" | "SAMPLE" | "NONE" | null): string | null {
  if (source === "PUBLIC_DATA") return "실제 자료";
  if (source === "SAMPLE") return "예시 자료";
  return source === "NONE" ? "자료 준비 중" : null;
}

/**
 * 실제 환율과 금리로 하는 실험(예측 챌린지, 차트 복기의 장면)의 자료 종류.
 * 받아 둔 기록이 있으면 실제 자료다. 없으면 예측 챌린지가 상품 시세로 문제를 내므로 그 종류를 적는다.
 */
export function roundKind(hasHistory: boolean | null, prices: string | null): string | null {
  if (hasHistory === null) return null;
  return hasHistory ? "실제 자료" : prices;
}

/** 시장 국면의 자료 종류. 응답을 아직 받지 못했으면 null */
export function quantKind(overview: { hasData: boolean; dataSource: string } | null): string | null {
  if (!overview) return null;
  if (!overview.hasData) return "자료 준비 중";
  return overview.dataSource === "SYNTHETIC_FIXTURE" ? "예시 자료" : "실제 자료";
}

/** 차트 복기 기록 한 줄 */
export function replayLine(sessions: { status: "IN_PROGRESS" | "COMPLETED" }[]): string {
  const done = sessions.filter(session => session.status === "COMPLETED").length;
  const open = sessions.length - done;
  if (sessions.length === 0) return "아직 해 본 적이 없어요";
  if (done === 0) return `하던 복기가 ${open}개 있어요`;
  return open > 0 ? `${done}번 마쳤고, 하던 복기가 ${open}개 있어요` : `${done}번 마쳤어요`;
}

/** 정답률 글자. 서버가 소수 첫째 자리까지 준 값을 그대로 쓴다. */
export const rateLabel = (rate: number) => `${rate.toFixed(1)}%`;

/** 예측 챌린지 기록 한 줄 */
export function predictLine({ total, rate, minForRate }: { total: number; rate: number | null; minForRate: number }): string {
  if (total === 0) return "아직 푼 적이 없어요";
  if (rate === null) return `${total}번 풀었어요. ${minForRate}번을 채우면 정답률을 보여 드려요`;
  return `${total}번 풀었고 정답률은 ${rateLabel(rate)}예요`;
}

/** "9번 중 7번". 한 번도 없으면 "아직 없음" */
export const tallyLabel = ({ total, correct }: Tally) => (total > 0 ? `${total}번 중 ${correct}번` : "아직 없음");

/**
 * 다음에 풀 차례. 회원은 계정에 남은 답의 수도 함께 봐서, 다른 기기에서 이미 푼 차례의 문제가 다시 나오지 않게 한다.
 * 이 기기에서 넘기기만 한 차례는 어디에도 남지 않으므로 다시 나올 수 있다.
 */
export function startTurn(playedHere: number, savedOnAccount = 0): number {
  return Math.max(playedHere, savedOnAccount, 0) + 1;
}

/** 예시 상품 이름 앞의 "예시"를 뗀다. 화면이 예시 표시를 따로 붙이므로 두 번 나오지 않게 한다. */
export const sampleName = (name: string) => name.replace(/^예시\s+/u, "");

/** 예시 시세는 실제 날짜가 없으니 며칠째인지로 적는다. 지금 다음 날이 1일째다. */
export const dayRange = (days: number) => (days <= 1 ? "1일째" : `1일째부터 ${days}일째까지`);

/** 예시 자료의 종목 코드(SYN-01)를 "예시 종목 1"로 바꾼다. 실제 종목 코드는 그대로 둔다. */
export function stockLabel(ticker: string): string {
  const sample = /^SYN-0*(\d+)$/i.exec(ticker);
  return sample ? `예시 종목 ${sample[1]}` : ticker;
}
