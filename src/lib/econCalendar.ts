import type { EconCategory, EconCountry, EconCoverage, EconEvent, EconGap, EconKind } from "../api/econCalendar";
import { addDays, weekdayIndex } from "./day.ts";

/**
 * 경제 일정 화면의 계산: 시각을 어느 기준으로 보여 줄지, "이번 주"가 어디까지인지, 주와 달로 묶기, 거르기.
 * 날짜는 모두 YYYY-MM-DD 글자로 다룬다. 한국 시각은 서버가 계산해 준 값을 쓰고 여기서는 시차를 더하지 않는다.
 */

/** 시각을 보여 주는 기준: 한국 시각이 기본이고, 발표하는 곳의 현지 시각으로도 볼 수 있다. */
export type TimeMode = "kst" | "local";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

/** 그 날이 든 주의 월요일. 한 주는 월요일에 시작해 일요일에 끝난다. */
export const weekStart = (day: string) => addDays(day, -weekdayIndex(day));
export const weekEnd = (day: string) => addDays(weekStart(day), 6);

/** 이 기준에서 일정이 놓이는 날 */
export const dayIn = (event: EconEvent, mode: TimeMode) => (mode === "kst" ? event.kstDate : event.date);

/** 오늘(한국 날짜)부터의 일정. 발표하는 날에는 아직 앞으로의 일정으로 본다. */
export const upcoming = (events: EconEvent[], today: string) => events.filter(event => event.kstDate >= today);

/** 이번 주에 남은 일정: 오늘부터 이번 주 일요일까지 */
export function thisWeek(events: EconEvent[], today: string): EconEvent[] {
  const end = weekEnd(today);
  return events.filter(event => event.kstDate >= today && event.kstDate <= end);
}

export interface Filter {
  /** 비어 있으면 모든 나라 */
  countries: EconCountry[];
  /** 비어 있으면 모든 종류 */
  categories: EconCategory[];
}

export const filterEvents = (events: EconEvent[], filter: Filter) => events.filter(event =>
  (filter.countries.length === 0 || filter.countries.includes(event.country))
  && (filter.categories.length === 0 || filter.categories.includes(event.category)));

const CATEGORY_OF: Record<string, EconCategory> = { FOMC: "RATE", BOK: "RATE", ECB: "RATE", CPI: "PRICE", JOBS: "JOBS", GDP: "GROWTH" };

/** 종류 이름의 앞머리가 나라다(US_CPI → US). */
export const kindCountry = (kind: EconKind) => kind.slice(0, 2) as EconCountry;
export const kindCategory = (kind: EconKind): EconCategory => CATEGORY_OF[kind.slice(3)];

/** 싣지 못한 종류도 고른 나라와 종류에 맞는 것만 알린다. */
export const filterGaps = (gaps: EconGap[], filter: Filter) => gaps.filter(gap =>
  (filter.countries.length === 0 || filter.countries.includes(kindCountry(gap.kind)))
  && (filter.categories.length === 0 || filter.categories.includes(kindCategory(gap.kind))));

/** 주소에 적힌 "KR,US"를 고른 값들로 바꾼다. 모르는 값과 겹친 값은 버린다. */
export function parseList<T extends string>(value: string, allowed: readonly T[]): T[] {
  const asked = value.split(",").map(item => item.trim());
  return allowed.filter(item => asked.includes(item));
}

/** 고른 값을 켜거나 끈 뒤 주소에 적을 글자. 모두 고르면 거르지 않는 것과 같아 비운다. */
export function toggled<T extends string>(chosen: T[], value: T, allowed: readonly T[]): string {
  const next = allowed.filter(item => (item === value ? !chosen.includes(item) : chosen.includes(item)));
  return next.length === allowed.length ? "" : next.join(",");
}

const monthDay = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;

/** 1월 28일 목요일 */
export const dayText = (day: string) => `${monthDay(day)} ${WEEKDAYS[weekdayIndex(day)]}요일`;

/** 2027년 1월 28일 목요일 */
export const fullDay = (day: string) => `${Number(day.slice(0, 4))}년 ${dayText(day)}`;

/** 12월 28일~1월 3일, 같은 달이면 1월 11일~17일 */
export function rangeLabel(start: string, end: string): string {
  return start.slice(0, 7) === end.slice(0, 7) ? `${monthDay(start)}~${Number(end.slice(8, 10))}일` : `${monthDay(start)}~${monthDay(end)}`;
}

/** 두 날 사이의 날 수(day − today) */
export const daysBetween = (today: string, day: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

/** 오늘, 내일, 모레, 12일 뒤, 어제, 3일 전 */
export function dayDistance(day: string, today: string): string {
  const days = daysBetween(today, day);
  if (days === 0) return "오늘";
  if (days === 1) return "내일";
  if (days === 2) return "모레";
  if (days === -1) return "어제";
  return days > 0 ? `${days}일 뒤` : `${-days}일 전`;
}

/** "04:00" → 오전 4:00, "14:15" → 오후 2:15, "12:00" → 낮 12:00, "00:00" → 밤 12:00 */
export function clock(time: string): string {
  const [hour, minute] = time.split(":");
  const h = Number(hour);
  if (h === 12) return `낮 12:${minute}`;
  if (h === 0) return `밤 12:${minute}`;
  return `${h < 12 ? "오전" : "오후"} ${h % 12}:${minute}`;
}

export interface When {
  day: string;
  /** 시각이 없으면 null */
  time: string | null;
  /** 한국 시각, 미국 동부 시각처럼 이 시각이 어디 기준인지 */
  zone: string;
  /** 한국 시각으로 보는 중인데 날짜가 현지 날짜일 때 */
  localDay: boolean;
}

/** 이 기준에서 일정의 날짜와 시각 */
export function whenOf(event: EconEvent, mode: TimeMode): When {
  if (mode === "local") return { day: event.date, time: event.time, zone: event.zoneName, localDay: false };
  return { day: event.kstDate, time: event.kstTime, zone: "한국 시각", localDay: event.localDateOnly };
}

/** 목록의 시각 칸에 적는 말: 오전 4:00, 시각이 없으면 "시각 미정" */
export const timeLabel = (when: When) => (when.time === null ? "시각 미정" : clock(when.time));

/** 한 줄로: 한국 시각 1월 28일 목요일 오전 4:00 */
export function whenLine(event: EconEvent, mode: TimeMode): string {
  const when = whenOf(event, mode);
  if (when.time === null) return `${when.localDay ? `현지(${event.zoneName}) 날짜 ` : ""}${dayText(when.day)}, 시각 미정`;
  return `${when.zone} ${dayText(when.day)} ${clock(when.time)}`;
}

/** 제목과 꼬리말을 이은 이름: 미국 연준 회의(FOMC) 1월 회의 */
export const eventName = (event: Pick<EconEvent, "title" | "label">) => `${event.title} ${event.label}`;

export interface DayGroup {
  day: string;
  events: EconEvent[];
}

export interface WeekGroup {
  /** 월요일 */
  start: string;
  end: string;
  /** 이번 주, 다음 주. 그 뒤로는 빈 글자 */
  title: string;
  /** 12월 28일~1월 3일 */
  range: string;
  days: DayGroup[];
}

/** 일정을 주(월~일)와 날로 묶는다. 일정이 없는 주와 날은 만들지 않는다. 받은 순서(시각 순서)를 지킨다. */
export function groupByWeek(events: EconEvent[], today: string, mode: TimeMode = "kst"): WeekGroup[] {
  const weeks: WeekGroup[] = [];
  const thisStart = weekStart(today);
  const sorted = mode === "kst" ? events : [...events].sort((a, b) => `${a.date} ${a.time ?? ""}`.localeCompare(`${b.date} ${b.time ?? ""}`));
  for (const event of sorted) {
    const day = dayIn(event, mode);
    const start = weekStart(day);
    let week = weeks.find(item => item.start === start);
    if (!week) {
      const ahead = daysBetween(thisStart, start) / 7;
      week = { start, end: addDays(start, 6), title: ahead === 0 ? "이번 주" : ahead === 1 ? "다음 주" : "", range: rangeLabel(start, addDays(start, 6)), days: [] };
      weeks.push(week);
    }
    const found = week.days.find(item => item.day === day);
    if (found) found.events.push(event);
    else week.days.push({ day, events: [event] });
  }
  return weeks.sort((a, b) => a.start.localeCompare(b.start));
}

/** 2027-01 */
export const monthOf = (day: string) => day.slice(0, 7);

/** 2027년 1월 */
export const monthLabel = (month: string) => `${Number(month.slice(0, 4))}년 ${Number(month.slice(5, 7))}월`;

export function addMonths(month: string, amount: number): string {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + amount;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** 달력으로 넘겨 볼 수 있는 달: 오늘의 달부터 마지막 일정의 달까지. 일정이 없으면 오늘의 달 하나 */
export function monthSpan(events: EconEvent[], today: string, mode: TimeMode = "kst"): string[] {
  const first = monthOf(today);
  const last = events.reduce((latest, event) => (monthOf(dayIn(event, mode)) > latest ? monthOf(dayIn(event, mode)) : latest), first);
  const out: string[] = [];
  for (let month = first; month <= last; month = addMonths(month, 1)) out.push(month);
  return out;
}

export interface GridDay {
  day: string;
  /** 이 달의 날인지. 앞뒤 달의 날로 첫 주와 끝 주를 채운다. */
  inMonth: boolean;
}

/** 한 달을 월요일부터 시작하는 주로 나눈 달력. 주마다 이레다. */
export function monthGrid(month: string): GridDay[][] {
  const first = `${month}-01`;
  const next = `${addMonths(month, 1)}-01`;
  const weeks: GridDay[][] = [];
  for (let start = weekStart(first); start < next; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      return { day, inMonth: monthOf(day) === month };
    }));
  }
  return weeks;
}

/** 전날 알림을 아직 걸 수 있는지. 알림을 넣는 시각이 지났으면 걸 수 없다. */
export const remindable = (event: Pick<EconEvent, "remindAt">, now: number) => Date.parse(event.remindAt) > now;

/** 운영 화면에 띄우는 말. 남은 일정이 넉넉하면 null이다. */
export function coverageWarning(coverage: Pick<EconCoverage, "warning" | "upcoming" | "daysLeft">): string | null {
  if (!coverage.warning) return null;
  if (coverage.upcoming === 0 || coverage.daysLeft === null || coverage.daysLeft < 0) {
    return "실어 둔 경제 일정이 모두 지났어요. 회원 화면에는 새 일정을 준비하고 있다고 나와요.";
  }
  if (coverage.daysLeft === 0) return "오늘 일정이 실어 둔 마지막 경제 일정이에요.";
  return `경제 일정이 ${coverage.daysLeft}일 치만 남았어요.`;
}
