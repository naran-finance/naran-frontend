import type { ReportedItem } from "../../api/moderation";

/** 주소에 적는 이름. 글과 댓글의 번호가 겹치지 않게 종류를 함께 적는다. */
export const keyOf = (item: ReportedItem) => `${item.targetType}.${item.targetId}`;

export const headOf = (item: ReportedItem) => item.title ?? (item.body || "스티커만 있는 글");

/** 많이 고른 이유부터. 모두 같은 이유면 몇 번인지 적지 않는다. */
export const reasonsOf = (item: ReportedItem) =>
  item.reasons.map(reason => (item.reasons.length > 1 ? `${reason.label} (${reason.count}번)` : reason.label));

export const stateOf = (item: ReportedItem): { text: string; tone?: "warn" | "danger" } =>
  !item.hidden ? { text: "보이는 중" }
    : item.hiddenBy === "REPORTS" ? { text: "자동으로 가림", tone: "warn" } : { text: "가림", tone: "danger" };
