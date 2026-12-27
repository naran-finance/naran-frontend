import { dayLabel, weekdayIndex } from "./day.ts";

/** 끝난 한 주. 비율은 그 주에 푼 문제가 다섯 개 이상일 때만 온다. */
export interface WeeklyReport {
  start: string;
  end: string;
  latest: boolean;
  previousWeek: string | null;
  nextWeek: string | null;
  studied: boolean;
  headline: string;
  days: { date: string; studied: boolean; answered: number }[];
  doneDays: number;
  goalDays: number | null;
  /** 그 주에 이어 간 가장 긴 연속 일수 */
  run: number;
  answered: number;
  correct: number;
  percent: number | null;
  before: { doneDays: number; answered: number; correct: number } | null;
  concepts: { slug: string; title: string }[];
  improved: { name: string; answered: number; percent: number; beforePercent: number } | null;
  weak: { name: string; answered: number; percent: number; beforePercent: number | null; path: string } | null;
  exams: number;
  replays: number;
  predictions: number;
  todos: { title: string; note: string; action: string; path: string }[];
}

export const WEEKLY_PATH = "/me/weekly";
export const weeklyPath = (week: string | null) => (week ? `${WEEKLY_PATH}?week=${week}` : WEEKLY_PATH);

/** 홈에서 지난주를 돌아보라고 권하는 날. 월요일과 화요일이다. */
export const isLookBackDay = (today: string) => weekdayIndex(today) <= 1;

/** 12월 14일부터 20일까지. 달이 바뀌면 끝 날짜에도 달을 적는다. */
export function weekRange(start: string, end: string): string {
  const last = start.slice(0, 7) === end.slice(0, 7) ? `${Number(end.slice(8))}일` : dayLabel(end);
  return `${dayLabel(start)}부터 ${last}까지`;
}

/** 한 주 전과 견준 한마디. 첫 리포트라 견줄 것이 없으면 null이다. 줄어든 것은 사실만 적는다. */
export function againstBefore(now: number, before: number | undefined, unit: "일" | "개"): string | null {
  if (before === undefined) return null;
  return before === now ? "한 주 전과 같아요." : `한 주 전에는 ${before.toLocaleString("ko-KR")}${unit === "일" ? "일이었어요" : "개였어요"}.`;
}

/** 공유 그림에 넣을 수 있는 것. 이름과 푼 문제는 고른 사람만 넣는다. */
export type ShareItem = "run" | "concepts" | "days" | "name" | "answered";

export interface SharePick {
  value: ShareItem;
  label: string;
}

/** 이 리포트로 그릴 수 있는 것만 고르게 한다. */
export function shareChoices(report: WeeklyReport): SharePick[] {
  const all: (SharePick | false)[] = [
    report.run > 1 && { value: "run", label: `연속 학습 ${report.run}일` },
    report.concepts.length > 0 && { value: "concepts", label: `통과한 개념 ${report.concepts.length}개` },
    report.doneDays > 0 && { value: "days", label: "학습한 요일" },
    { value: "name", label: "이름" },
    report.answered > 0 && { value: "answered", label: `푼 문제 ${report.answered}개` },
  ];
  return all.filter(item => item !== false);
}

/** 처음에 골라 두는 것. 이름과 문제 수는 빼 둔다. */
export const defaultShare = (report: WeeklyReport): ShareItem[] =>
  shareChoices(report).map(item => item.value).filter(value => value !== "name" && value !== "answered");

export interface ShareCard {
  title: string;
  week: string;
  /** 크게 적는 숫자. 많아야 셋 */
  figures: { value: string; label: string }[];
  /** 월요일부터 일요일까지 학습했는지. 넣지 않으면 null */
  days: boolean[] | null;
  /** 통과한 개념의 이름. 셋까지 적고 나머지는 수로 줄인다. */
  concepts: string[];
}

/** 고른 것만으로 만든 그림의 내용. 맞힌 수와 비율은 고를 수 없으므로 들어갈 길이 없다. */
export function shareCard(report: WeeklyReport, picks: ShareItem[], name: string): ShareCard {
  const has = (item: ShareItem) => picks.includes(item);
  const names = has("concepts") ? report.concepts.map(concept => concept.title) : [];
  return {
    title: has("name") && name ? `${name} 님의 한 주` : "이번에 돌아본 한 주",
    week: weekRange(report.start, report.end),
    figures: [
      ...(has("run") ? [{ value: `${report.run}일`, label: "이어서 학습" }] : []),
      ...(has("concepts") ? [{ value: `${report.concepts.length}개`, label: "통과한 개념" }] : []),
      ...(has("answered") ? [{ value: `${report.answered.toLocaleString("ko-KR")}개`, label: "푼 문제" }] : []),
    ],
    days: has("days") ? report.days.map(day => day.studied) : null,
    concepts: names.length > 3 ? [...names.slice(0, 3), `그 밖에 ${names.length - 3}개`] : names,
  };
}
