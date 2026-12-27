import type { GoalFocus } from "../api/progress";
import type { NavSection } from "../content/nav";

/**
 * 휴대폰 아래 고정 메뉴에 놓을 네 구역. 다섯 번째 자리는 언제나 "전체"다.
 * 자리가 넷뿐이라 공부하지 않는 구역이 한 자리를 버리지 않게 학습 목표를 따른다.
 */
const DOCKS: Record<GoalFocus, readonly NavSection["id"][]> = {
  BASICS: ["today", "learn", "tools", "market"],
  CERT: ["today", "cert", "learn", "tools"],
  NEWS: ["today", "market", "tools", "learn"],
  LAB: ["today", "learn", "lab", "market"],
};

/** 비회원과 목표를 아직 모르는 회원, 이 화면이 모르는 새 목표는 기초의 차례를 쓴다. */
export const dockFor = (focus: string | null | undefined): readonly NavSection["id"][] => DOCKS[focus as GoalFocus] ?? DOCKS.BASICS;

/** 이 브라우저가 마지막으로 본 차례. 달라졌을 때 한 번만 알리려고 적어 둔다. */
export const DOCK_KEY = "naran.dock.v1";
export const dockMark = (ids: readonly string[]) => ids.join(",");

/** 바뀌었다고 알려야 하는지. 적어 둔 것이 없으면 비회원의 차례를 보던 사람으로 본다. */
export const dockChanged = (seen: string | null, ids: readonly string[]): boolean => (seen ?? dockMark(DOCKS.BASICS)) !== dockMark(ids);
