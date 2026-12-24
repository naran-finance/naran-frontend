import { str } from "./format.ts";
import type { Day, Model, Tone } from "./types.ts";

const NAMES = ["월", "화", "수", "목", "금"];
/** 영업일 번호(0이 이번 주 월요일)를 말로 */
export const dayName = (index: number) => `${index >= 5 ? "다음 주 " : ""}${NAMES[index % 5]}요일`;

/** 두 주 가운데 필요한 만큼의 영업일과 그 사이 주말을 그린다. marks는 영업일 번호에 다는 번호표다. */
export function strip(count: number, marks: { day: number; n: number; tone: Tone }[]): Day[] {
  const days: Day[] = [];
  for (let index = 0; index < count; index += 1) {
    if (index === 5) days.push({ name: "주말", off: true, marks: [] });
    days.push({ name: NAMES[index % 5], marks: marks.filter(mark => mark.day === index).map(({ n, tone }) => ({ n, tone })) });
  }
  return days;
}

/**
 * 환매기간: 신청한 요일을 고르면 기준가가 정해지는 날과 돈이 들어오는 날이 옮겨 간다.
 * 다음 영업일 기준가, 신청 뒤 3영업일째 지급은 국내 주식형 펀드에서 흔한 예이고 상품마다 다르다.
 */
export const redeem: Model = vals => {
  const from = Math.max(0, NAMES.indexOf(str(vals, "day", "월")));
  const priced = from + 1;
  const paid = from + 3;
  return {
    scene: {
      kind: "days",
      days: strip(8, [{ day: from, n: 1, tone: "ink" }, { day: priced, n: 2, tone: "c" }, { day: paid, n: 3, tone: "a" }]),
      keys: [
        { n: 1, tone: "ink", text: `${dayName(from)}: 환매를 신청해요.` },
        { n: 2, tone: "c", text: `${dayName(priced)}: 이날의 기준가로 금액이 정해져요.` },
        { n: 3, tone: "a", text: `${dayName(paid)}: 돈이 계좌에 들어와요.` },
      ],
    },
    sentence: `${dayName(from)}에 신청하면 ${dayName(priced)} 기준가로 정산되고 돈은 ${dayName(paid)}에 들어와요. 그사이에 값이 움직이는 위험은 내가 져요.`,
    table: {
      head: ["신청한 날", "기준가가 정해지는 날", "돈이 들어오는 날"],
      rows: NAMES.map((_, index) => [dayName(index), dayName(index + 1), dayName(index + 3)]),
    },
  };
};
