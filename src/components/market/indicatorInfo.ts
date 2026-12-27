import { dayLabel, todayKst } from "../../lib/day";
import { date } from "../../lib/format";

/** 해가 다르면 연도까지 적는다. 오래된 값을 올해 값으로 읽지 않게 한다. */
export const dayText = (day: string) => (day.slice(0, 4) === todayKst().slice(0, 4) ? dayLabel(day) : date(day));
