import { todayKst } from "../../lib/day";

const KEY = "naran.diagnosis.draft.v1";

/** 질문 id마다 고른 답 id */
export type Answers = Record<string, string>;

const month = () => todayKst().slice(0, 7);

/**
 * 답하다 만 진단. 새로 고치거나 다른 화면에 다녀와도 이어서 답하도록 이 탭에만 둔다.
 * 다른 사람이나 지난달의 답은 쓰지 않고, 함께 적은 글은 저장하지 않는다고 약속했으므로 담지 않는다.
 */
export function readDraft(owner: string): Answers {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!saved || typeof saved !== "object") return {};
    const draft = saved as { owner?: unknown; month?: unknown; answers?: unknown };
    if (draft.owner !== owner || draft.month !== month() || !draft.answers || typeof draft.answers !== "object") return {};
    return Object.fromEntries(Object.entries(draft.answers).filter(([, choice]) => typeof choice === "string"));
  } catch {
    return {};
  }
}

export function saveDraft(owner: string, answers: Answers) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ owner, month: month(), answers }));
  } catch {
    /* 저장하지 못하면 이 화면에 있는 동안만 남는다. */
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* 저장소를 못 쓰면 지울 것도 없다. */
  }
}
