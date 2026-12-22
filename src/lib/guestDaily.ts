import { dailyApi, type DailyDay, type DailyResult, type DailyStats, type DailySummary, type DailyToday, type DailyTrack } from "../api/daily";
import { addDays, todayKst } from "./day";

/** 비회원의 오늘 답과 마친 날. 서버에는 보내지 않고 이 브라우저에만 둔다. */
const KEY = "naran.daily.guest.v1";
const MAX_DAYS = 400;
const HISTORY_DAYS = 84;
/** 하루 문항 수. 비회원 화면에서 문제를 받기 전에도 진행률을 보여 주는 데 쓴다. */
export const DAILY_SIZE = 5;

interface GuestDaily {
  date: string;
  track: DailyTrack;
  answers: Record<string, DailyResult>;
  days: DailyDay[];
}

function read(): GuestDaily {
  const empty: GuestDaily = { date: "", track: "BASIC", answers: {}, days: [] };
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<GuestDaily> | null;
    if (!parsed) return empty;
    return {
      date: typeof parsed.date === "string" ? parsed.date : "",
      track: parsed.track === "CERT" ? "CERT" : "BASIC",
      answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
      days: Array.isArray(parsed.days) ? parsed.days.filter(day => typeof day?.date === "string") : [],
    };
  } catch {
    return empty;
  }
}

function write(value: GuestDaily) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* 저장하지 못해도 지금 화면에서는 계속 풀 수 있다. */
  }
}

function statsOf(days: DailyDay[], today: string): DailyStats {
  const done = new Set(days.map(day => day.date));
  let streak = 0;
  // 오늘 아직 안 했어도 어제까지 이어졌으면 끊긴 것이 아니다.
  for (let day = done.has(today) ? today : addDays(today, -1); done.has(day); day = addDays(day, -1)) streak += 1;
  let longestStreak = 0;
  let run = 0;
  let previous = "";
  for (const day of [...done].sort()) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    previous = day;
  }
  const from = addDays(today, 1 - HISTORY_DAYS);
  return { streak, longestStreak, completedDays: done.size, days: days.filter(day => day.date >= from) };
}

/** 마지막으로 푼 과목. 고른 적이 없으면 undefined이고 서버 기본값을 쓴다. */
export function guestTrack(): DailyTrack | undefined {
  const saved = read();
  return saved.date ? saved.track : undefined;
}

/** 서버가 준 문제에 이 브라우저에 남은 오늘 답을 얹는다. */
export function withGuestAnswers(today: DailyToday): DailyToday {
  const saved = read();
  const answers = saved.date === today.date && saved.track === today.track ? saved.answers : {};
  return {
    ...today,
    questions: today.questions.map(question => ({ ...question, result: answers[question.id] ?? null })),
    stats: statsOf(saved.days, today.date),
  };
}

/** 답 하나를 남기고, 다 풀었으면 마친 날로 적는다. 바뀐 통계를 돌려준다. */
export function saveGuestAnswer(today: DailyToday, questionId: string, result: DailyResult): DailyStats {
  const saved = read();
  const sameSet = saved.date === today.date && saved.track === today.track;
  const answers = { ...(sameSet ? saved.answers : {}), [questionId]: result };
  const results = today.questions.map(question => answers[question.id]).filter(Boolean);
  let days = saved.days;
  if (results.length === today.questions.length) {
    days = [
      { date: today.date, correct: results.filter(item => item.correct).length, total: results.length },
      ...days.filter(day => day.date !== today.date),
    ].slice(0, MAX_DAYS);
  }
  write({ date: today.date, track: today.track, answers, days });
  return statsOf(days, today.date);
}

/** 홈 화면용 요약. 문제를 받지 않고 이 브라우저의 기록만 본다. */
export function guestSummary(): DailySummary {
  const date = todayKst();
  const saved = read();
  const results = saved.date === date ? Object.values(saved.answers) : [];
  return {
    date,
    track: saved.track,
    total: DAILY_SIZE,
    answered: results.length,
    correct: results.filter(result => result.correct).length,
    completed: saved.days.some(day => day.date === date),
    stats: statsOf(saved.days, date),
  };
}

/** 로그인할 때 옮길 수 있는 오늘 답의 수. */
export function guestAnswerCount(): number {
  const saved = read();
  return saved.date === todayKst() ? Object.keys(saved.answers).length : 0;
}

/**
 * 오늘 답을 계정으로 옮긴다. 기록이 없는 회원은 비회원과 같은 문제를 받으므로 대부분 그대로 옮겨진다.
 * 계정의 문제가 다르거나 이미 답한 문항은 건너뛴다.
 */
export async function moveGuestAnswers(timeoutMs: number): Promise<{ moved: number; skipped: number }> {
  const saved = read();
  const answers = saved.date === todayKst() ? saved.answers : {};
  const count = Object.keys(answers).length;
  if (count === 0) return { moved: 0, skipped: 0 };
  const options = { skipAuthHandler: true, timeoutMs };
  const today = await dailyApi.today(true, saved.track, options);
  let moved = 0;
  for (const question of today.questions) {
    const answer = answers[question.id];
    if (!answer || question.result) continue;
    await dailyApi.answer(true, {
      date: today.date, track: today.track, questionId: question.id, choiceId: answer.selectedChoiceId,
    }, options);
    moved += 1;
  }
  write({ ...read(), date: "", answers: {}, days: saved.days.filter(day => day.date !== today.date) });
  return { moved, skipped: count - moved };
}
