/**
 * 성공한 API 응답에서 사용 사건을 읽어 낸다. 화면 부품에 손대지 않고 어떤 응답이 어떤 사건인지를 여기 한 곳에서 정한다.
 * 응답에서는 계약 표에 있는 값(종류, 과목, 개념 이름, 맞힘 여부)만 꺼낸다. 요청 본문과 주소의 물음표 뒤는 받지 않는다.
 * 계약: omf-docs/contracts/usage-analytics.md
 */
import type { UsageValue } from "./usageQueue.ts";

export interface RuleEvent {
  name: string;
  props?: Record<string, UsageValue>;
}

export interface RuleOptions {
  /** 탭이 살아 있는 동안 남길 표시(오늘의 학습을 시작했다, 마쳤다고 이미 보냈는지). 없으면 화면을 새로 열 때 잊는다. */
  store?: { get(): string | null; set(value: string): void };
  /** 비회원이 이 브라우저에 남긴 오늘 답. 비회원의 답은 서버가 세지 않아서 화면의 기록을 본다. */
  guestDaily?: () => { date: string; track: string; answered: number; correct: number } | null;
}

/** 과정 응답을 아직 못 봤을 때 쓰는 통과 점수. 서버의 learning/course-settings.json과 같다. */
const DEFAULT_PASS_SCORE = 70;
/** 채점 한 번에 싣는 투운사 답의 수. 한 묶음(20건)을 넘기지 않는다. */
const MAX_CERT_ANSWERS = 20;
const NONE: RuleEvent[] = [];

const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const METHODS = ["email", "kakao", "google", "naver"];

const CONCEPT = /^\/learning\/concepts\/([^/]+)$/;
const CONCEPT_QUIZ = /^\/learning\/concepts\/([^/]+)\/quiz\/(?:grade|attempts)$/;
const COURSES = /^\/(?:learning|me)\/courses(?:\/[^/]+)?$/;
const GOAL = /^\/me\/progress(?:\/goal)?$/;
const DAILY = /^\/(me\/)?daily$/;
const DAILY_ANSWER = /^\/(me\/)?daily\/answers$/;
const REPLAY_DECISION = /^\/replay\/sessions\/[^/]+\/decisions$/;
const PREDICT_ANSWER = /^\/predict\/rounds\/[^/]+\/answer$/;
/** 실행 단추를 눌러 결과를 받는 실험실 활동 */
const LAB_RUNS: Record<string, string> = {
  "/studio/simulate": "backtest",
  "/chart-lab/analyze": "chart",
  "/practice/analyze": "practice",
  "/protocol/fix/run": "protocol",
};

type Json = Record<string, unknown>;
const record = (value: unknown): Json | null =>
  (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : null);
const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);
/** 종류나 이름으로 쓸 수 있는 짧은 영문 값 */
const named = (value: unknown): string | null => {
  const found = text(value);
  return found && NAME.test(found) ? found : null;
};
const methodOf = (value: unknown): string | null => {
  const found = text(value)?.toLowerCase();
  return found && METHODS.includes(found) ? found : null;
};
const lab = (name: "lab_start" | "lab_done", kind: string): RuleEvent[] => [{ name, props: { kind } }];

interface DailySet {
  date: string;
  track: string;
  total: number;
  answered: number;
  correct: number;
}

/**
 * 응답 하나를 보고 사건을 돌려주는 함수를 만든다.
 * 같은 사건을 두 번 세지 않으려고 기억하는 것이 조금 있다(통과 점수, 오늘의 학습 진행, 방금 가입했는지).
 * @returns (메서드, 물음표를 뗀 API 경로, 응답 JSON, 지금 화면의 주소) => 사건들
 */
export function createUsageRules(options: RuleOptions = {}) {
  let passScore = DEFAULT_PASS_SCORE;
  let goalChosen: boolean | null = null;
  let justSignedUp = false;
  let waitingMfa: string | null = null;
  let lastPage = "";
  const seen = new Set<string>();
  const daily: { guest?: DailySet; member?: DailySet } = {};
  let marks: { day: string; tracks: Record<string, string> } | null = null;

  /** 한 화면에서 같은 것을 한 번만 센다. 화면을 옮기면 다시 센다. */
  function once(page: string, key: string): boolean {
    if (page !== lastPage) {
      seen.clear();
      lastPage = page;
    }
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }

  /** 그날 그 과목에 표시를 남긴다. 이미 있던 표시면 false다. */
  function mark(date: string, track: string, letter: "s" | "d"): boolean {
    if (!marks) {
      marks = { day: "", tracks: {} };
      try {
        const saved = record(JSON.parse(options.store?.get() ?? "null"));
        const tracks = record(saved?.tracks);
        if (saved && typeof saved.day === "string" && tracks) {
          marks = {
            day: saved.day,
            tracks: Object.fromEntries(Object.entries(tracks).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
          };
        }
      } catch {
        /* 남긴 표시를 읽지 못하면 처음부터 센다. */
      }
    }
    if (marks.day !== date) marks = { day: date, tracks: {} };
    const before = marks.tracks[track] ?? "";
    if (before.includes(letter)) return false;
    marks.tracks[track] = before + letter;
    try {
      options.store?.set(JSON.stringify(marks));
    } catch {
      /* 저장하지 못해도 이 화면에서는 기억한다. */
    }
    return true;
  }

  function dailyAnswer(who: "guest" | "member", body: Json): RuleEvent[] {
    const set = daily[who];
    const result = record(body.result);
    if (!set || !result || typeof result.correct !== "boolean") return NONE;
    const kept = who === "guest" ? options.guestDaily?.() : null;
    const browser = kept && kept.date === set.date && kept.track === set.track ? kept : null;
    const before = Math.max(set.answered, browser?.answered ?? 0);
    set.answered = before + 1;
    set.correct = Math.max(set.correct, browser?.correct ?? 0) + (result.correct ? 1 : 0);

    const events: RuleEvent[] = [];
    if (mark(set.date, set.track, "s") && before === 0) events.push({ name: "daily_start", props: { track: set.track } });
    const finished = who === "member" ? body.completed === true : set.total > 0 && set.answered >= set.total;
    if (finished && mark(set.date, set.track, "d")) {
      const days = record(body.stats)?.days;
      const day = Array.isArray(days) ? days.map(record).find(item => item?.date === set.date) : null;
      const correct = typeof day?.correct === "number" ? day.correct : set.correct;
      events.push({ name: "daily_done", props: { track: set.track, correct } });
    }
    return events;
  }

  return function observe(method: string, path: string, response: unknown, page: string): RuleEvent[] {
    const body = record(response);
    if (!body) return NONE;
    let match: RegExpExecArray | null;

    if (method === "GET") {
      if ((match = CONCEPT.exec(path))) {
        const slug = named(body.slug);
        if (!slug || slug !== match[1]) return NONE;
        // 개념 화면에서 연 것만 센다. 다른 화면이 미리 받아 두는 것은 연 것이 아니다.
        if (page !== "/learn" && page !== `/learn/${slug}`) return NONE;
        return once(page, `open ${slug}`) ? [{ name: "concept_open", props: { slug } }] : NONE;
      }
      if (COURSES.test(path)) {
        const score = body.passScorePercent;
        if (typeof score === "number" && score > 0 && score <= 100) passScore = score;
        return NONE;
      }
      if ((match = DAILY.exec(path))) {
        const date = text(body.date);
        const track = named(body.track);
        if (!date || !DATE.test(date) || !track || !Array.isArray(body.questions)) return NONE;
        const results = body.questions.map(question => record(record(question)?.result)).filter(result => result !== null);
        daily[match[1] ? "member" : "guest"] = {
          date, track, total: body.questions.length,
          answered: results.length, correct: results.filter(result => result.correct === true).length,
        };
        return NONE;
      }
    }

    if (GOAL.test(path)) {
      const goal = record(body.goal) ?? body;
      if (typeof goal.chosen !== "boolean") return NONE;
      const already = goalChosen === true;
      goalChosen = goal.chosen;
      // 목표를 이미 정한 사람이 설정에서 바꾸는 것은 가입 직후의 첫 선택이 아니다.
      if (method !== "PUT" || path !== "/me/progress/goal" || already || !goal.chosen) return NONE;
      const props: Record<string, UsageValue> = {};
      const focus = named(goal.focus);
      if (focus) props.focus = focus;
      if (typeof goal.weeklyDays === "number" && Number.isInteger(goal.weeklyDays)) props.days = goal.weeklyDays;
      return [{ name: "welcome_done", props }];
    }

    if (method !== "POST") return NONE;

    if ((match = DAILY_ANSWER.exec(path))) return dailyAnswer(match[1] ? "member" : "guest", body);

    if ((match = CONCEPT_QUIZ.exec(path))) {
      const slug = named(body.slug);
      if (!slug || slug !== match[1] || typeof body.scorePercent !== "number" || body.scorePercent < passScore) return NONE;
      return once(page, `pass ${slug}`) ? [{ name: "concept_pass", props: { slug } }] : NONE;
    }

    if (path === "/cert/asset-manager/grade") {
      if (!Array.isArray(body.items)) return NONE;
      const events: RuleEvent[] = [];
      for (const item of body.items.map(record)) {
        const subject = named(item?.subject);
        // 고르지 않고 넘긴 문항은 답한 것이 아니다.
        if (!item || !subject || typeof item.correct !== "boolean" || !text(item.selectedChoiceId)) continue;
        events.push({ name: "cert_answer", props: { subject, correct: item.correct } });
      }
      return events.slice(0, MAX_CERT_ANSWERS);
    }
    if (path === "/cert/asset-manager/mock-exams") return text(body.examId) ? [{ name: "exam_start" }] : NONE;
    if (path === "/cert/asset-manager/mock-exams/submit") {
      const verdict = text(body.verdict);
      // 이미 낸 시험지를 다시 내면 서버가 앞의 결과를 그대로 준다.
      if (!verdict || body.alreadySubmitted === true) return NONE;
      // 판정하지 않은 시험(문항이 모자란 시험지)은 합격 여부를 싣지 않는다.
      return [verdict === "PASS" || verdict === "FAIL" ? { name: "exam_done", props: { passed: verdict === "PASS" } } : { name: "exam_done" }];
    }

    if (path === "/replay/sessions") {
      // 하던 복기를 이어서 열면 판단이 이미 들어 있다.
      return body.status === "IN_PROGRESS" && Array.isArray(body.decisions) && body.decisions.length === 0 ? lab("lab_start", "replay") : NONE;
    }
    if (REPLAY_DECISION.test(path)) return body.status === "COMPLETED" ? lab("lab_done", "replay") : NONE;
    if (PREDICT_ANSWER.test(path)) return typeof body.correct === "boolean" ? lab("lab_done", "predict") : NONE;
    if (Object.prototype.hasOwnProperty.call(LAB_RUNS, path)) return lab("lab_done", LAB_RUNS[path]);

    if (path === "/auth/signup") {
      if (!text(body.id)) return NONE;
      justSignedUp = true;
      return [{ name: "signup_done", props: { method: "email" } }];
    }
    if (path === "/auth/login") {
      if (body.status === "MFA_REQUIRED") waitingMfa = "email";
      if (body.status !== "LOGGED_IN") return NONE;
      // 가입하면 화면이 곧바로 로그인한다. 그것은 가입에 딸린 것이라 따로 세지 않는다.
      if (justSignedUp) {
        justSignedUp = false;
        return NONE;
      }
      return [{ name: "login_done", props: { method: "email" } }];
    }
    if (path === "/auth/login/mfa") {
      if (body.status !== "LOGGED_IN") return NONE;
      const method = waitingMfa ?? "email";
      waitingMfa = null;
      return [{ name: "login_done", props: { method } }];
    }
    if (path === "/auth/oauth/exchange") {
      const provider = methodOf(body.provider);
      if (!provider) return NONE;
      if (body.status === "MFA_REQUIRED") waitingMfa = provider;
      if (body.status === "LOGGED_IN") return [{ name: "login_done", props: { method: provider } }];
      // 처음 온 사람은 여기서 동의를 받는 가입 화면을 본다.
      return body.status === "CONSENT_REQUIRED" ? [{ name: "signup_view", props: { from: "oauth" } }] : NONE;
    }
    if (path === "/auth/oauth/signup") {
      const provider = methodOf(body.provider);
      return provider && body.status === "LOGGED_IN" ? [{ name: "signup_done", props: { method: provider } }] : NONE;
    }

    return NONE;
  };
}
