// 진행 중인 모의고사를 브라우저에 보관한다. 정답은 서버가 제출 전에 내려 주지 않으므로 여기에도 없다.

const EXAM_KEY = "naran.cert.am.mockExam.v1";

export interface SavedExam {
  token: string;
  answers: Record<string, string>;
  currentIdx: number;
}

export function readSavedExam(): SavedExam | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(EXAM_KEY) ?? "null") as Partial<SavedExam> | null;
    if (!parsed || typeof parsed.token !== "string" || !parsed.token) return null;
    const answers: Record<string, string> = {};
    if (parsed.answers && typeof parsed.answers === "object") {
      for (const [questionId, choiceId] of Object.entries(parsed.answers)) {
        if (typeof choiceId === "string") answers[questionId] = choiceId;
      }
    }
    return {
      token: parsed.token,
      answers,
      currentIdx: Number.isInteger(parsed.currentIdx) ? Math.max(0, parsed.currentIdx as number) : 0,
    };
  } catch {
    return null;
  }
}

/** 저장하지 못하면 false. 새로고침하면 답안이 사라진다는 안내를 띄울 때 쓴다. */
export function saveExam(exam: SavedExam): boolean {
  try {
    localStorage.setItem(EXAM_KEY, JSON.stringify(exam));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedExam() {
  try {
    localStorage.removeItem(EXAM_KEY);
  } catch {
    /* 저장소를 쓸 수 없으면 지울 것도 없다. */
  }
}

/**
 * 다른 창이 보관한 시험을 바꾸거나 지우면 그때 남아 있는 시험을 알려 준다. 듣기를 그만둘 때 부를 함수를 돌려준다.
 * 이 창이 직접 바꾼 것은 알리지 않는다(브라우저가 storage 이벤트를 다른 창에만 보낸다).
 */
export function watchSavedExam(onChange: (saved: SavedExam | null) => void): () => void {
  const handle = (event: StorageEvent) => {
    if (event.key === EXAM_KEY) onChange(readSavedExam());
  };
  window.addEventListener("storage", handle);
  return () => window.removeEventListener("storage", handle);
}
