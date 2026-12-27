import { TOOLS_KEY, emptyMemory, readMemory, type ToolMemory } from "../../lib/tools/recent";

/** 최근 쓴 계산기와 마지막 값을 이 브라우저의 저장소에서 읽고 쓴다. 저장소를 쓸 수 없어도 계산은 그대로 된다. */

export function loadMemory(): ToolMemory {
  try {
    return readMemory(localStorage.getItem(TOOLS_KEY));
  } catch {
    return emptyMemory();
  }
}

export function saveMemory(change: (before: ToolMemory) => ToolMemory): void {
  try {
    localStorage.setItem(TOOLS_KEY, JSON.stringify(change(loadMemory())));
  } catch {
    /* 남기지 못하면 다음에 처음 값으로 열릴 뿐이다. */
  }
}

export function forgetMemory(): void {
  try {
    localStorage.removeItem(TOOLS_KEY);
  } catch {
    /* 저장소를 쓸 수 없으면 남은 기록도 없다. */
  }
}
