import type { MarketObs, MarketSeries } from "../api/types";
import type { MarketEvent } from "../content/marketEvents.ts";
import type { SeriesCopy } from "../content/marketSeries.ts";

/**
 * 시장 시리즈 화면의 계산. 값은 서버가 준 그대로 쓰고, 여기서는 견주는 말과 그릴 자리만 정한다.
 * 화면 부품 없이 계산만 한다.
 */

type Shape = Pick<SeriesCopy, "digits" | "changeUnit" | "ratio">;

export const formatValue = (value: number, digits: number) =>
  value.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const DAY = 86_400_000;
export const timeOf = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** 2026년 11월 5일. 달마다 나오는 값은 날을 빼고 적는다. */
export function dayFull(day: string, monthly = false): string {
  const [year, month, date] = day.split("-").map(Number);
  return monthly ? `${year}년 ${month}월` : `${year}년 ${month}월 ${date}일`;
}

export interface Change {
  direction: "up" | "down" | "flat";
  /** 차이의 크기. 화면에 적는 자릿수로 반올림했다. */
  diff: number;
  /** 앞 값에 견준 비율(%)의 크기. 앞 값이 0 이하면 없다. */
  ratio: number | null;
}

/** 지금 값이 앞 값보다 얼마나 높고 낮은지. 화면 자릿수에서 같으면 같다고 본다. */
export function changeFrom(now: number, past: number, digits: number): Change {
  const scale = 10 ** digits;
  const diff = Math.round((now - past) * scale) / scale;
  return {
    direction: diff > 0 ? "up" : diff < 0 ? "down" : "flat",
    diff: Math.abs(diff),
    ratio: past > 0 ? Math.abs(now / past - 1) * 100 : null,
  };
}

/**
 * "한 달 전보다 12.30원(0.9%) 높아요", "1년 전보다 0.25%p 낮아요", "한 달 전과 같아요".
 * joined면 "높고"처럼 다음 말로 이어지게 끝낸다. when은 "한 달 전", "1년 전"처럼 받침으로 끝나는 말이다.
 */
export function sinceText(when: string, change: Change, shape: Shape, joined = false): string {
  if (change.direction === "flat") return `${when}과 ${joined ? "같고" : "같아요"}`;
  const ratio = shape.ratio && change.ratio !== null ? `(${change.ratio.toFixed(1)}%)` : "";
  const tail = change.direction === "up" ? (joined ? "높고" : "높아요") : (joined ? "낮고" : "낮아요");
  return `${when}보다 ${formatValue(change.diff, shape.digits)}${shape.changeUnit}${ratio} ${tail}`;
}

/** 지금 값을 앞 관측에 견준다. 어느 한쪽이 없으면 null이다. */
export function against(series: Pick<MarketSeries, "value">, past: MarketObs | null, digits: number): Change | null {
  return series.value === null || past === null ? null : changeFrom(series.value, past.value, digits);
}

/** 관측이 평소보다 늦을 때 적는 말 */
export const quietText = (days: number) => `${days.toLocaleString("ko-KR")}일째 새 값이 없어요`;

/**
 * 맨 위에 적는 "지금" 문장. 받은 값을 서로 견준 것만 적고 까닭이나 앞날은 말하지 않는다.
 * 값이 없는 시리즈의 문장은 빠진다.
 */
export function headlines(all: MarketSeries[], copies: SeriesCopy[]): string[] {
  const of = (id: string) => {
    const series = all.find(item => item.id === id);
    const copy = copies.find(item => item.id === id);
    return series && copy && series.value !== null ? { series, copy, value: series.value } : null;
  };
  const lines: string[] = [];

  const won = of("USD_KRW");
  if (won) {
    const month = against(won.series, won.series.monthAgo, won.copy.digits);
    const year = against(won.series, won.series.yearAgo, won.copy.digits);
    const now = `원/달러 환율은 1달러에 ${formatValue(won.value, won.copy.digits)}원이에요.`;
    const compared = month && year ? ` ${sinceText("한 달 전", month, won.copy, true)}, ${sinceText("1년 전", year, won.copy)}.`
      : month ? ` ${sinceText("한 달 전", month, won.copy)}.`
      : year ? ` ${sinceText("1년 전", year, won.copy)}.` : "";
    lines.push(now + compared);
  }

  const long = of("US_T10Y");
  const short = of("US_T2Y");
  if (long && short) {
    const gap = changeFrom(long.value, short.value, 2);
    const rates = `미국 국채 금리는 10년이 연 ${formatValue(long.value, 2)}%, 2년이 연 ${formatValue(short.value, 2)}%예요.`;
    lines.push(gap.direction === "flat" ? `${rates} 두 금리가 같아요.`
      : gap.direction === "up" ? `${rates} 10년이 2년보다 ${formatValue(gap.diff, 2)}%p 높아요.`
      : `${rates} 2년이 10년보다 ${formatValue(gap.diff, 2)}%p 높아요.`);
  }

  const prices = of("US_CPI_YOY");
  if (prices && prices.series.asOf) {
    const digits = prices.copy.digits;
    const before = prices.series.previous;
    const tail = before ? ` 그 앞 달의 상승률은 ${formatValue(before.value, digits)}%였어요.` : "";
    const moved = prices.value > 0 ? `${formatValue(prices.value, digits)}% 올랐어요` : prices.value < 0 ? `${formatValue(-prices.value, digits)}% 내렸어요` : "그대로였어요";
    lines.push(`미국 소비자물가는 ${dayFull(prices.series.asOf, true)}에 1년 전 같은 달보다 ${moved}.${tail}`);
  }
  return lines;
}

/* ---------- 긴 차트 ---------- */

/** 날짜를 그림의 가로 자리(0에서 1)로 */
export function timeScale(from: string, to: string): (day: string) => number {
  const start = timeOf(from);
  const span = Math.max(DAY, timeOf(to) - start);
  return day => (timeOf(day) - start) / span;
}

/** 가리킨 가로 자리(0에서 1)에 가장 가까운 점의 번호. 점이 없으면 -1이다. */
export function nearestIndex(points: MarketObs[], ratio: number): number {
  if (points.length === 0) return -1;
  const at = timeScale(points[0].date, points[points.length - 1].date);
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (at(points[middle].date) <= ratio) low = middle;
    else high = middle;
  }
  return Math.abs(at(points[low].date) - ratio) <= Math.abs(at(points[high].date) - ratio) ? low : high;
}

/** 화살표 키로 옮긴 자리. 아무 데도 가리키지 않았으면 마지막 점에서 시작한다. */
export function moved(index: number | null, key: string, length: number, big = false): number | null {
  if (length === 0) return null;
  const last = length - 1;
  if (key === "Home") return 0;
  if (key === "End") return last;
  const step = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : key === "PageUp" ? -10 : key === "PageDown" ? 10 : 0;
  if (step === 0) return index;
  if (index === null) return last;
  return Math.min(last, Math.max(0, index + step * (big && Math.abs(step) === 1 ? 10 : 1)));
}

/** 세로 눈금을 정할 범위. 선이 위아래 끝에 붙지 않게 조금 띄운다. */
export function valueRange(points: MarketObs[]): [number, number] {
  if (points.length === 0) return [0, 1];
  const values = points.map(point => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = high === low ? Math.max(Math.abs(high) * 0.05, 0.5) : (high - low) * 0.08;
  return [low - pad, high + pad];
}

export interface TimeTick {
  at: string;
  label: string;
}

/** 가로 눈금. 짧은 기간은 달, 긴 기간은 해로 적는다. 여섯 개 안팎이 되게 간격을 고른다. */
export function timeTicks(from: string, to: string, about = 6): TimeTick[] {
  const first = new Date(timeOf(from));
  const last = new Date(timeOf(to));
  const months = (last.getUTCFullYear() - first.getUTCFullYear()) * 12 + last.getUTCMonth() - first.getUTCMonth();
  const ticks: TimeTick[] = [];
  if (months <= 30) {
    const step = [1, 2, 3, 6].find(size => months / size <= about) ?? 6;
    const cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + (first.getUTCDate() > 1 ? 1 : 0), 1));
    while (cursor.getUTCMonth() % step !== 0) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    for (; cursor <= last; cursor.setUTCMonth(cursor.getUTCMonth() + step)) {
      const month = cursor.getUTCMonth() + 1;
      ticks.push({ at: cursor.toISOString().slice(0, 10), label: month === 1 || ticks.length === 0 ? `${cursor.getUTCFullYear()}년 ${month}월` : `${month}월` });
    }
    return ticks;
  }
  const years = months / 12;
  const step = [1, 2, 5, 10, 20, 25].find(size => years / size <= about) ?? 25;
  let year = first.getUTCFullYear() + (first.getUTCMonth() > 0 || first.getUTCDate() > 1 ? 1 : 0);
  while (year % step !== 0) year++;
  for (; Date.UTC(year, 0, 1) <= last.getTime(); year += step) ticks.push({ at: `${year}-01-01`, label: `${year}년` });
  return ticks;
}

/** 보이는 기간에 든 날 */
export const eventsWithin = (events: MarketEvent[], from: string, to: string) => events.filter(event => event.date >= from && event.date <= to);

export interface MarkLabel {
  /** 가로 자리(0에서 1) */
  at: number;
  /** "3", "3, 4", "3~5" */
  label: string;
}

/**
 * 차트 위에 적는 번호. 번호는 목록의 차례(1부터)다. 가까이 붙은 날은 글자가 겹치므로 한데 모아 그 가운데에 적는다.
 * gap은 모아 적을 가로 거리(0에서 1)다.
 */
export function markLabels(events: MarketEvent[], scale: (day: string) => number, gap = 0.06): MarkLabel[] {
  const groups: { first: number; last: number; from: number; to: number }[] = [];
  events.forEach((event, index) => {
    const at = scale(event.date);
    const before = groups[groups.length - 1];
    if (before && at - before.last < gap) {
      before.last = at;
      before.to = index + 1;
    } else groups.push({ first: at, last: at, from: index + 1, to: index + 1 });
  });
  return groups.map(group => ({
    at: (group.first + group.last) / 2,
    label: group.from === group.to ? `${group.from}` : group.to - group.from === 1 ? `${group.from}, ${group.to}` : `${group.from}~${group.to}`,
  }));
}

/** 줄여 둔 값이 이 기간에 섞여 있는지. 섞여 있으면 화면에 줄인 방법을 적는다. */
export const hasThinned = (from: string | null, dailyFrom: string | null) => from !== null && dailyFrom !== null && from < dailyFrom;

/* ---------- 직접 계산해 보기 ---------- */

/** 외국 돈 amount를 환율로 바꾼 값. per는 환율이 몇 단위의 값인지다(엔은 100). */
export const exchanged = (amount: number, rate: number, per: number) => (amount / per) * rate;

/** 원금을 1년 맡겼을 때의 이자(세금 전, 한 번만 붙는다고 보고) */
export const yearInterest = (principal: number, ratePct: number) => (principal * ratePct) / 100;

/** 1년 전에 amount이던 장바구니의 지금 값 */
export const pricedNow = (amount: number, yoyPct: number) => amount * (1 + yoyPct / 100);
