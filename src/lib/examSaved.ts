/** 모의고사 성적표에서 저장과 도토리에 대해 알리는 한 줄을 정하는 데 필요한 값. */
export interface ExamSavedState {
  persisted: boolean;
  alreadySubmitted: boolean;
  /** 저장은 했지만 도토리를 적지 않은 까닭. GUEST_PAPER는 로그인하지 않고 받은 시험지다. */
  rewardNote?: string | null;
}

/** 로그인하기 전에 받은 시험지는 먼저 내서 정답을 볼 수 있었으므로 도토리를 적지 않는다. 그 까닭을 그대로 말한다. */
export const GUEST_PAPER_NOTE = "로그인하기 전에 받은 시험지라 도토리는 적지 않았어요.";

/** 성적표의 저장 안내. 저장했는지와, 저장했는데 도토리를 적지 않았으면 그 까닭을 한 줄로 말한다. */
export function examSavedLine(result: ExamSavedState, isAuthenticated: boolean, guestNotesMax: number): string {
  const note = result.rewardNote === "GUEST_PAPER" ? ` ${GUEST_PAPER_NOTE}` : "";
  if (result.alreadySubmitted) return `이미 제출한 시험이라 처음 낸 답안의 결과를 보여 드려요.${note}`;
  if (result.persisted) return `내 학습 기록에 저장했어요.${note}`;
  if (isAuthenticated) return "시간이 지난 뒤 제출해 기록에는 저장하지 않았어요.";
  return `로그인하지 않아 성적은 저장하지 않았어요. 틀린 문제는 최근 ${guestNotesMax}개까지 이 브라우저의 오답 복습에 남아요.`;
}
