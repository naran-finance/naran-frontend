import { request } from "./client";

/** 운영 화면의 사용 통계와 화면 오류 계약: omf-docs/contracts/usage-analytics.md 1절 "보기", 2절 */
export type UsageDevice = "MOBILE" | "TABLET" | "DESKTOP";

export interface UsageDay {
  /** 한국 시간 날짜(YYYY-MM-DD) */
  date: string;
  /** 그날 사건을 하나라도 남긴 방문자 수. 하루 안에서만 같은 사람으로 센다. */
  visitors: number;
  /** 그날 로그인한 채로 사건을 남긴 회원 수 */
  members: number;
  /** 화면을 연 횟수 */
  pageViews: number;
  signups: number;
  dailyStarts: number;
  dailyDones: number;
}

/** 기간 안의 날마다 센 방문자 수를 더한 값. 같은 사람이 여러 날 오면 날마다 다시 센다. */
export interface UsageFunnel {
  visitors: number;
  dailyStart: number;
  dailyDone: number;
  signupView: number;
  signupDone: number;
}

export interface UsageCohort {
  /** 가입한 날 */
  cohort: string;
  /** 그날 가입해 지금도 남아 있는 회원 수 */
  size: number;
  /** 가입 다음 날 다시 온 회원 수. 그날이 아직 오지 않았으면 null */
  day1: number | null;
  /** 가입 7일 뒤 그날 다시 온 회원 수. 그날이 아직 오지 않았으면 null */
  day7: number | null;
}

export interface UsageOverview {
  from: string;
  /** 오늘(한국 시간) */
  to: string;
  /** 날짜가 이른 것부터. 사건이 없는 날도 0으로 들어 있다. */
  days: UsageDay[];
  funnel: UsageFunnel;
  /** 가입한 사람이 있는 날만, 날짜가 이른 것부터 */
  retention: UsageCohort[];
  /** 많이 연 화면부터 스무 줄까지 */
  topPaths: { path: string; views: number; visitors: number }[];
  /** 들어온 곳의 호스트 이름. 방문자가 많은 것부터 스무 줄까지 */
  sources: { ref: string; visitors: number }[];
  /** 늘 세 줄이다. */
  devices: { device: UsageDevice; visitors: number }[];
}

export interface ClientErrorRow {
  id: number;
  kind: "error" | "unhandledrejection" | "boundary";
  message: string;
  stack: string | null;
  /** 처음 난 화면의 주소(물음표 앞까지) */
  path: string | null;
  /** 가장 최근에 난 배포의 표시 */
  release: string | null;
  device: UsageDevice;
  hits: number;
  firstSeen: string;
  lastSeen: string;
}

export const usageApi = {
  /** days는 7, 14, 30, 90 가운데 하나다. 다른 값은 서버가 거절한다. */
  overview: (days: number) => request<UsageOverview>(`/admin/usage/overview?days=${days}`),
  /** 마지막으로 난 때가 days일(1~30) 안인 오류를 늦게 난 것부터 200줄까지 */
  clientErrors: (days: number) => request<{ items: ClientErrorRow[] }>(`/admin/client-errors?days=${days}`).then(data => data.items),
  removeClientError: (id: number) => request<void>(`/admin/client-errors/${id}`, { method: "DELETE" }),
};
