import type { GoalFocus } from "../api/progress";

/** 무엇을 하러 왔는지. 홈에서 먼저 보여 줄 것을 정하는 데만 쓴다. */
export const FOCUS_OPTIONS: { value: GoalFocus; title: string; short: string; line: string }[] = [
  { value: "BASICS", title: "금융 기초부터", short: "금융 기초", line: "하루 5문제와 개념 과정으로 금융 용어와 상품의 구조를 차근차근 배워요." },
  { value: "CERT", title: "투운사 시험 준비", short: "투운사 시험 준비", line: "투자자산운용사 시험일에 맞춰 날마다 풀 문제 수를 정하고 모의고사로 확인해요." },
  { value: "NEWS", title: "경제 뉴스 이해하기", short: "경제 뉴스 이해", line: "읽던 기사의 용어를 풀어 보고, 금리 결정과 물가 발표가 언제인지 챙겨 봐요." },
  { value: "LAB", title: "차트로 판단 연습", short: "차트 판단 연습", line: "지난 차트에서 살지 팔지 직접 정해 보고, 결과와 견줘 내 판단을 돌아봐요." },
];

/** 목표를 정한 바로 다음에 할 한 가지. 고른 것과 이어지는 첫 화면으로 바로 보낸다. */
export const FIRST_STEP: Record<GoalFocus, { to: string; label: string; note: string }> = {
  BASICS: { to: "/today", label: "오늘의 5문제 풀기", note: "3분이면 끝나요. 틀려도 해설을 읽고 나면 내 것이 돼요." },
  CERT: { to: "/academy/cert-lab?tab=status", label: "시험일 정하기", note: "시험일을 정하면 날마다 몇 문제를 풀지 알려 드려요." },
  NEWS: { to: "/reader", label: "기사 하나 읽어 보기", note: "읽던 기사를 붙여 넣으면 모르는 말을 그 자리에서 풀어 드려요." },
  LAB: { to: "/replay", label: "차트 복기 시작하기", note: "지난 장면 하나를 골라 어떻게 할지 정해 봐요." },
};

/** 한 주에 학습할 날 수. 서버가 받는 값은 3, 5, 7뿐이다. */
export const WEEKLY_OPTIONS: { value: number; title: string; line: string }[] = [
  { value: 3, title: "3일", line: "이틀에 한 번쯤 가볍게 이어 가요." },
  { value: 5, title: "5일", line: "평일마다 한 번. 주말은 쉬어도 돼요." },
  { value: 7, title: "7일", line: "날마다 한 번. 연속 학습을 길게 이어 가요." },
];

/** 목표를 정하지 않은 회원에게 서버가 쓰는 값과 같다. */
export const DEFAULT_GOAL: { weeklyDays: number; focus: GoalFocus } = { weeklyDays: 5, focus: "BASICS" };

export const focusLabel = (focus: GoalFocus): string => FOCUS_OPTIONS.find(option => option.value === focus)?.short ?? FOCUS_OPTIONS[0].short;

/** 가입 직후 안내를 건너뛴 회원. 다시 묻지 않으려고 이 브라우저에만 적어 둔다. */
const SKIPPED_KEY = "naran.welcome.skipped.v1";
const MAX_SKIPPED = 20;

export function parseSkipped(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string" && id !== "") : [];
  } catch {
    return [];
  }
}

/** 이미 있으면 그대로 두고, 없으면 끝에 넣는다. 한 브라우저를 여럿이 쓸 때 끝없이 늘지 않게 오래된 것부터 버린다. */
export function withSkipped(list: string[], userId: string, max = MAX_SKIPPED): string[] {
  if (userId === "" || list.includes(userId)) return list;
  return [...list, userId].slice(-max);
}

export function hasSkippedWelcome(userId: string): boolean {
  try {
    return parseSkipped(localStorage.getItem(SKIPPED_KEY)).includes(userId);
  } catch {
    return false;
  }
}

export function rememberWelcomeSkipped(userId: string): void {
  try {
    localStorage.setItem(SKIPPED_KEY, JSON.stringify(withSkipped(parseSkipped(localStorage.getItem(SKIPPED_KEY)), userId)));
  } catch {
    /* 적지 못하면 다음에 홈을 열 때 안내가 한 번 더 나올 뿐이다. */
  }
}
