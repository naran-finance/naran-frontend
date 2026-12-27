import { request } from "./client";

export type EconKind = "US_FOMC" | "US_CPI" | "US_JOBS" | "US_GDP" | "KR_BOK" | "KR_CPI" | "KR_JOBS" | "KR_GDP" | "EU_ECB";
export type EconCountry = "KR" | "US" | "EU";
export type EconCategory = "RATE" | "PRICE" | "JOBS" | "GROWTH";

/** 일정 한 건. 날짜는 YYYY-MM-DD, 시각은 HH:mm이다. */
export interface EconEvent {
  id: string;
  kind: EconKind;
  country: EconCountry;
  category: EconCategory;
  /** 종류의 이름(미국 연준 회의(FOMC)) */
  title: string;
  /** 같은 종류 안에서 이 일정을 가리키는 말(1월 회의) */
  label: string;
  agency: string;
  /** 발표하는 곳의 현지 날짜와 시각. 공식 화면에 시각이 없으면 time이 null이다. */
  date: string;
  time: string | null;
  zone: string;
  zoneName: string;
  startsAt: string | null;
  /** 한국 날짜와 시각. 시각이 없는 나라 밖 일정은 현지 날짜이고 localDateOnly가 true다. */
  kstDate: string;
  kstTime: string | null;
  localDateOnly: boolean;
  /** LISTED: 일정표에 적힌 시각, STANDING: 기관이 정해 둔 정례 시각, NONE: 시각 없음 */
  timeBasis: "LISTED" | "STANDING" | "NONE";
  timeSourceUrl: string | null;
  note: string | null;
  /** 날짜를 확인한 공식 화면 */
  sourceUrl: string;
  /** 발표된 내용을 볼 공식 주소 */
  releaseUrl: string;
  verifiedOn: string;
  /** 전날 알림을 넣는 순간 */
  remindAt: string;
}

/** 앞으로의 일정이 하나도 없는 종류 */
export interface EconGap {
  kind: EconKind;
  title: string;
  agency: string;
  reason: "BLOCKED" | "NOT_PUBLISHED" | "ENDED";
  message: string;
  officialUrl: string;
  checkedOn: string | null;
}

export interface EconCalendar {
  /** 한국 날짜 */
  today: string;
  /** 지난 일정까지 모두. 한국 날짜와 시각 순서 */
  events: EconEvent[];
  gaps: EconGap[];
  lastDate: string | null;
  daysLeft: number | null;
}

export interface EconCoverage {
  today: string;
  total: number;
  upcoming: number;
  lastDate: string | null;
  daysLeft: number | null;
  warning: boolean;
  warnBelowDays: number;
  kinds: { kind: EconKind; title: string; agency: string; upcoming: number; lastDate: string | null; daysLeft: number | null }[];
  gaps: EconGap[];
  oldestVerifiedOn: string | null;
  files: string[];
}

interface EconReminders {
  /** 전날 알림을 걸어 두었고 아직 오지 않은 일정 */
  eventIds: string[];
}

/** 경제 일정 계약(omf-docs/contracts/econ-calendar.md). */
export const econCalendarApi = {
  calendar: () => request<EconCalendar>("/market/calendar"),
  coverage: () => request<EconCoverage>("/admin/market/calendar"),
};

/** 전날 알림. 세 요청 모두 바뀐 뒤의 목록을 준다. */
export const econReminderApi = {
  list: () => request<EconReminders>("/me/econ-reminders"),
  add: (id: string) => request<EconReminders>(`/me/econ-reminders/${encodeURIComponent(id)}`, { method: "PUT" }),
  remove: (id: string) => request<EconReminders>(`/me/econ-reminders/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
