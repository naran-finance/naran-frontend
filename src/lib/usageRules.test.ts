import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanEvent } from "./usageQueue.ts";
import { createUsageRules, type RuleOptions } from "./usageRules.ts";

const fresh = (options?: RuleOptions) => createUsageRules(options);

/** 탭 저장소 흉내 */
function tabStore() {
  let value: string | null = null;
  return { get: () => value, set: (next: string) => { value = next; } };
}

const question = (id: string, correct?: boolean) => ({ id, kind: "TERM", prompt: "문제", result: correct === undefined ? null : { correct } });
const today = (track: string, results: (boolean | undefined)[], date = "2026-12-24") => ({
  date, track, questions: results.map((correct, index) => question(`q${index}`, correct)), stats: null, notice: "",
});

test("개념 화면에서 받은 개념 응답은 concept_open이다", () => {
  const rules = fresh();
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", { slug: "etf-basics", title: "ETF 기초" }, "/learn/etf-basics"),
    [{ name: "concept_open", props: { slug: "etf-basics" } }]);
  // 옛 주소(/learn?concept=)는 물음표 뒤가 떨어져 /learn으로 온다.
  assert.deepEqual(fresh()("GET", "/learning/concepts/etf-basics", { slug: "etf-basics" }, "/learn"),
    [{ name: "concept_open", props: { slug: "etf-basics" } }]);
});

test("같은 화면에서 같은 개념을 다시 받아도 한 번만 세고, 화면을 옮겼다 오면 다시 센다", () => {
  const rules = fresh();
  const open = (slug: string) => rules("GET", `/learning/concepts/${slug}`, { slug }, `/learn/${slug}`).length;
  assert.equal(open("etf-basics"), 1);
  assert.equal(open("etf-basics"), 0);
  assert.equal(open("bond-yield"), 1);
  assert.equal(open("etf-basics"), 1);
});

test("개념 응답과 비슷하지만 다른 주소, 다른 화면, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  const body = { slug: "etf-basics" };
  assert.deepEqual(rules("GET", "/learning/concepts", [body], "/learn"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics/quiz", body, "/learn/etf-basics"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics/simulations", body, "/learn/etf-basics"), []);
  assert.deepEqual(rules("GET", "/admin/learning/concepts/etf-basics", body, "/learn/etf-basics"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics", body, "/learn/etf-basics"), []);
  // 홈이나 검색이 미리 받아 둔 것
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", body, "/"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", body, "/learn/bond-yield"), []);
  // 값이 빠졌거나 주소와 다른 이름
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", {}, "/learn/etf-basics"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", { slug: "other" }, "/learn/etf-basics"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", null, "/learn/etf-basics"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics", "etf-basics", "/learn/etf-basics"), []);
});

test("확인 문제를 통과 점수 이상으로 풀면 concept_pass다", () => {
  const rules = fresh();
  const graded = (score: number) => ({ slug: "etf-basics", total: 5, correctCount: 4, scorePercent: score });
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz/grade", graded(60), "/learn/etf-basics"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz/grade", graded(80), "/learn/etf-basics"),
    [{ name: "concept_pass", props: { slug: "etf-basics" } }]);
  // 화면이 채점과 기록을 이어서 불러도 한 번만 센다.
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz/attempts", graded(80), "/learn/etf-basics"), []);
  assert.deepEqual(fresh()("POST", "/learning/concepts/etf-basics/quiz/attempts", graded(70), "/courses/securities-intro"),
    [{ name: "concept_pass", props: { slug: "etf-basics" } }]);
});

test("통과 점수는 과정 응답이 알려 준 값을 따른다", () => {
  const rules = fresh();
  const pass = (score: number, slug: string) =>
    rules("POST", `/learning/concepts/${slug}/quiz/grade`, { slug, scorePercent: score }, "/learn").length;
  assert.equal(pass(75, "a"), 1);
  assert.deepEqual(rules("GET", "/learning/courses", { version: "v", passScorePercent: 80, courses: [] }, "/courses"), []);
  assert.equal(pass(75, "b"), 0);
  assert.equal(pass(80, "c"), 1);
  assert.deepEqual(rules("GET", "/me/courses/securities-intro", { id: "securities-intro", passScorePercent: 60 }, "/courses/securities-intro"), []);
  assert.equal(pass(60, "d"), 1);
  // 엉뚱한 값은 따르지 않는다.
  rules("GET", "/learning/courses/x", { passScorePercent: "0" }, "/courses/x");
  rules("GET", "/learning/courses/x", { passScorePercent: 0 }, "/courses/x");
  assert.equal(pass(59, "e"), 0);
});

test("확인 문제와 비슷하지만 다른 주소, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  const body = { slug: "etf-basics", scorePercent: 100 };
  assert.deepEqual(rules("POST", "/glossary/quiz/grade", body, "/glossary"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz", body, "/learn"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/explain", body, "/learn"), []);
  assert.deepEqual(rules("GET", "/learning/concepts/etf-basics/quiz/grade", body, "/learn"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz/grade", { slug: "etf-basics" }, "/learn"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz/grade", { scorePercent: 100 }, "/learn"), []);
  assert.deepEqual(rules("POST", "/learning/concepts/etf-basics/quiz/grade", { slug: "etf-basics", scorePercent: "100" }, "/learn"), []);
});

test("투운사 채점은 답한 문항마다 cert_answer다", () => {
  const item = (subject: string, correct: boolean, selectedChoiceId: string | null = "c2") => ({
    questionId: "q", subject, subjectName: "금융상품 및 세제", correct, selectedChoiceId,
    prompt: "문제 글", explanation: "해설 글", selectedChoiceText: "고른 보기",
  });
  const events = fresh()("POST", "/cert/asset-manager/grade", {
    slug: "asset-manager", total: 3, items: [item("S1", true), item("S2", false), item("S3", false, null)],
  }, "/academy/cert-lab");
  assert.deepEqual(events, [
    { name: "cert_answer", props: { subject: "S1", correct: true } },
    { name: "cert_answer", props: { subject: "S2", correct: false } },
  ]);
  const many = fresh()("POST", "/cert/asset-manager/grade", { items: Array.from({ length: 30 }, () => item("S1", true)) }, "/academy/cert-lab");
  assert.equal(many.length, 20);
});

test("투운사 채점과 비슷하지만 다른 주소, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  const items = [{ subject: "S1", correct: true, selectedChoiceId: "c1" }];
  assert.deepEqual(rules("GET", "/cert/asset-manager/grade", { items }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/questions", { items }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/wrong-notes", { items }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/grade", {}, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/grade", { items: "S1" }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/grade", {
    items: [{ correct: true, selectedChoiceId: "c1" }, { subject: "S1", selectedChoiceId: "c1" }, { subject: "과목 이름", correct: true, selectedChoiceId: "c1" }, null],
  }, "/academy/cert-lab"), []);
});

test("모의고사는 시작할 때 exam_start, 낼 때 exam_done이다", () => {
  const rules = fresh();
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams", { examId: "e1", token: "signed.token.value", questions: [] }, "/academy/cert-lab"),
    [{ name: "exam_start" }]);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams/submit", { examId: "e1", verdict: "PASS", alreadySubmitted: false }, "/academy/cert-lab"),
    [{ name: "exam_done", props: { passed: true } }]);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams/submit", { examId: "e2", verdict: "FAIL", alreadySubmitted: false }, "/academy/cert-lab"),
    [{ name: "exam_done", props: { passed: false } }]);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams/submit", { examId: "e3", verdict: "NOT_JUDGED" }, "/academy/cert-lab"),
    [{ name: "exam_done" }]);
});

test("모의고사와 비슷하지만 다른 주소, 다시 낸 시험지, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  assert.deepEqual(rules("GET", "/cert/asset-manager/mock-exams/blueprint", { available: true }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams/resume", { examId: "e1", verdict: "PASS" }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams", {}, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams/submit", { examId: "e1" }, "/academy/cert-lab"), []);
  assert.deepEqual(rules("POST", "/cert/asset-manager/mock-exams/submit", { verdict: "PASS", alreadySubmitted: true }, "/academy/cert-lab"), []);
});

test("차트 복기는 새로 열 때 lab_start, 끝까지 가면 lab_done이다", () => {
  const rules = fresh();
  assert.deepEqual(rules("POST", "/replay/sessions", { id: "s1", status: "IN_PROGRESS", step: 0, decisions: [] }, "/replay"),
    [{ name: "lab_start", props: { kind: "replay" } }]);
  assert.deepEqual(rules("POST", "/replay/sessions/s1/decisions", { id: "s1", status: "IN_PROGRESS", decisions: [{}] }, "/replay/:sessionId"), []);
  assert.deepEqual(rules("POST", "/replay/sessions/s1/decisions", { id: "s1", status: "COMPLETED", decisions: [{}, {}] }, "/replay/:sessionId"),
    [{ name: "lab_done", props: { kind: "replay" } }]);
});

test("복기와 비슷하지만 다른 주소, 이어서 여는 복기, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  assert.deepEqual(rules("GET", "/replay/sessions", [{ id: "s1", status: "IN_PROGRESS" }], "/replay"), []);
  assert.deepEqual(rules("GET", "/replay/sessions/s1", { id: "s1", status: "COMPLETED", decisions: [] }, "/replay/:sessionId"), []);
  assert.deepEqual(rules("POST", "/replay/sessions", { id: "s1", status: "IN_PROGRESS", decisions: [{}] }, "/replay"), []);
  assert.deepEqual(rules("POST", "/replay/sessions", { id: "s1" }, "/replay"), []);
  assert.deepEqual(rules("PUT", "/replay/sessions/s1/decisions/2/reflection", { status: "COMPLETED" }, "/replay/:sessionId"), []);
  assert.deepEqual(rules("POST", "/replay/sessions/s1/decisions", {}, "/replay/:sessionId"), []);
});

test("예측, 백테스트, 차트 작도, 시장 충격 실험은 결과를 받을 때 lab_done이다", () => {
  const rules = fresh();
  assert.deepEqual(rules("POST", "/predict/rounds/17/answer", { correct: false, actual: "UP", code: "005930", name: "삼성전자" }, "/predict"),
    [{ name: "lab_done", props: { kind: "predict" } }]);
  assert.deepEqual(rules("POST", "/studio/simulate", { symbol: "SMP001", metrics: {} }, "/studio"), [{ name: "lab_done", props: { kind: "backtest" } }]);
  assert.deepEqual(rules("POST", "/chart-lab/analyze", { quota: {}, analysis: {} }, "/chart-lab"), [{ name: "lab_done", props: { kind: "chart" } }]);
  assert.deepEqual(rules("POST", "/protocol/fix/run", { steps: [] }, "/protocol"), [{ name: "lab_done", props: { kind: "protocol" } }]);
  assert.deepEqual(rules("POST", "/practice/analyze", { rows: [] }, "/practice"), [{ name: "lab_done", props: { kind: "practice" } }]);
});

test("실험실과 비슷하지만 다른 주소, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  // 홈의 체험 카드는 한가할 때 문제를 미리 받는다. 받은 것만으로는 시작이 아니다.
  assert.deepEqual(rules("GET", "/predict/rounds", { id: 17, past: [] }, "/"), []);
  assert.deepEqual(rules("POST", "/predict/rounds/17/answer", {}, "/predict"), []);
  assert.deepEqual(rules("POST", "/predict/rounds/17/answer/extra", { correct: true }, "/predict"), []);
  assert.deepEqual(rules("GET", "/studio/simulate", { metrics: {} }, "/studio"), []);
  assert.deepEqual(rules("POST", "/studio/runs", { id: "r1" }, "/studio"), []);
  assert.deepEqual(rules("POST", "/chart-lab/saved", { id: "d1" }, "/chart-lab"), []);
  assert.deepEqual(rules("POST", "/practice/compare", { rows: [] }, "/practice"), []);
  assert.deepEqual(rules("POST", "/studio/simulate", undefined, "/studio"), []);
  assert.deepEqual(rules("POST", "/toString", {}, "/studio"), []);
});

test("가입 직후 처음 목표를 정하면 welcome_done이다", () => {
  const rules = fresh();
  assert.deepEqual(rules("GET", "/me/progress", { points: 0, goal: { weeklyDays: 3, focus: "BASIC", chosen: false } }, "/"), []);
  assert.deepEqual(rules("PUT", "/me/progress/goal", { points: 0, goal: { weeklyDays: 5, focus: "CERT", chosen: true } }, "/"),
    [{ name: "welcome_done", props: { focus: "CERT", days: 5 } }]);
  // 그 뒤에 설정에서 바꾸는 것은 세지 않는다.
  assert.deepEqual(rules("PUT", "/me/progress/goal", { goal: { weeklyDays: 7, focus: "BASIC", chosen: true } }, "/settings"), []);
});

test("목표를 이미 정한 사람이 바꾸는 것, 다른 주소, 값이 빠진 응답은 welcome_done이 아니다", () => {
  const rules = fresh();
  rules("GET", "/me/progress/goal", { weeklyDays: 5, focus: "BASIC", chosen: true }, "/settings");
  assert.deepEqual(rules("PUT", "/me/progress/goal", { goal: { weeklyDays: 3, focus: "CERT", chosen: true } }, "/settings"), []);
  assert.deepEqual(fresh()("POST", "/me/progress/goal", { goal: { weeklyDays: 3, focus: "CERT", chosen: true } }, "/"), []);
  assert.deepEqual(fresh()("PUT", "/me/progress/goals", { goal: { weeklyDays: 3, focus: "CERT", chosen: true } }, "/"), []);
  assert.deepEqual(fresh()("PUT", "/me/progress/goal", { points: 0 }, "/"), []);
  assert.deepEqual(fresh()("PUT", "/me/progress/goal", { goal: { weeklyDays: 3, focus: "CERT" } }, "/"), []);
  // 값이 이상하면 그 값만 빼고 보낸다.
  assert.deepEqual(fresh()("PUT", "/me/progress/goal", { goal: { weeklyDays: "5", focus: "시험 준비", chosen: true } }, "/"),
    [{ name: "welcome_done", props: {} }]);
});

test("이메일 가입은 signup_done이고 곧바로 이어지는 로그인은 따로 세지 않는다", () => {
  const rules = fresh();
  const user = { id: "u1", email: "minsu@example.com", name: "민수", role: "USER" };
  assert.deepEqual(rules("POST", "/auth/signup", user, "/login"), [{ name: "signup_done", props: { method: "email" } }]);
  assert.deepEqual(rules("POST", "/auth/login", { status: "LOGGED_IN", user }, "/login"), []);
  assert.deepEqual(rules("POST", "/auth/login", { status: "LOGGED_IN", user }, "/login"), [{ name: "login_done", props: { method: "email" } }]);
});

test("인증 앱까지 마쳐야 login_done이고 방법은 처음 들어온 길을 따른다", () => {
  const rules = fresh();
  assert.deepEqual(rules("POST", "/auth/login", { status: "MFA_REQUIRED", mfa: { ticket: "t" } }, "/login"), []);
  assert.deepEqual(rules("POST", "/auth/login/mfa", { status: "LOGGED_IN", user: {} }, "/login"), [{ name: "login_done", props: { method: "email" } }]);
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "MFA_REQUIRED", provider: "kakao" }, "/oauth/callback"), []);
  assert.deepEqual(rules("POST", "/auth/login/mfa", { status: "LOGGED_IN", user: {} }, "/oauth/callback"), [{ name: "login_done", props: { method: "kakao" } }]);
});

test("간편 로그인은 제공자를 방법으로 적고, 처음 온 사람의 동의 화면은 signup_view다", () => {
  const rules = fresh();
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "LOGGED_IN", provider: "Google", login: { user: { email: "a@b.co" } } }, "/oauth/callback"),
    [{ name: "login_done", props: { method: "google" } }]);
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "CONSENT_REQUIRED", provider: "naver", signup: { email: "a@b.co", nickname: "민수" } }, "/oauth/callback"),
    [{ name: "signup_view", props: { from: "oauth" } }]);
  assert.deepEqual(rules("POST", "/auth/oauth/signup", { status: "LOGGED_IN", provider: "naver", login: {} }, "/oauth/callback"),
    [{ name: "signup_done", props: { method: "naver" } }]);
});

test("로그인과 비슷하지만 다른 주소, 연결이나 본인 확인, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  assert.deepEqual(rules("GET", "/auth/session", { authenticated: true, user: { email: "minsu@example.com" } }, "/"), []);
  assert.deepEqual(rules("POST", "/auth/logout", undefined, "/"), []);
  assert.deepEqual(rules("POST", "/auth/oauth/kakao/start", { authorizationUrl: "https://kauth.example/authorize?state=secret" }, "/login"), []);
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "LINKED", provider: "kakao" }, "/oauth/callback"), []);
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "REAUTHENTICATED", provider: "kakao" }, "/oauth/callback"), []);
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "LOGGED_IN", provider: "facebook" }, "/oauth/callback"), []);
  assert.deepEqual(rules("POST", "/auth/oauth/exchange", { status: "LOGGED_IN" }, "/oauth/callback"), []);
  assert.deepEqual(rules("POST", "/auth/oauth/signup", { status: "MFA_REQUIRED", provider: "kakao" }, "/oauth/callback"), []);
  assert.deepEqual(rules("POST", "/auth/signup", {}, "/login"), []);
  assert.deepEqual(rules("POST", "/auth/login", {}, "/login"), []);
  assert.deepEqual(rules("POST", "/auth/login/mfa", { status: "MFA_REQUIRED" }, "/login"), []);
  assert.deepEqual(rules("PUT", "/auth/password", undefined, "/settings"), []);
});

test("비회원이 오늘의 첫 문제에 답하면 daily_start, 다섯을 채우면 daily_done이다", () => {
  const rules = fresh({ store: tabStore() });
  assert.deepEqual(rules("GET", "/daily", today("BASIC", [undefined, undefined, undefined, undefined, undefined]), "/today"), []);
  const answer = (correct: boolean) => rules("POST", "/daily/answers", { result: { correct, explanation: "해설" }, completed: false, stats: null }, "/today");
  assert.deepEqual(answer(true), [{ name: "daily_start", props: { track: "BASIC" } }]);
  assert.deepEqual(answer(false), []);
  assert.deepEqual(answer(true), []);
  assert.deepEqual(answer(true), []);
  assert.deepEqual(answer(true), [{ name: "daily_done", props: { track: "BASIC", correct: 4 } }]);
});

test("비회원이 탭을 닫았다 와서 이어 풀어도 브라우저에 남은 답을 보고 센다", () => {
  let kept = { date: "2026-12-24", track: "BASIC", answered: 3, correct: 2 };
  const rules = fresh({ store: tabStore(), guestDaily: () => kept });
  rules("GET", "/daily", today("BASIC", [undefined, undefined, undefined, undefined, undefined]), "/today");
  const answer = (correct: boolean) => {
    const events = rules("POST", "/daily/answers", { result: { correct }, completed: false, stats: null }, "/today");
    kept = { ...kept, answered: kept.answered + 1, correct: kept.correct + (correct ? 1 : 0) };
    return events;
  };
  assert.deepEqual(answer(true), []);
  assert.deepEqual(answer(false), [{ name: "daily_done", props: { track: "BASIC", correct: 3 } }]);
});

test("브라우저에 남은 답이 다른 날이나 다른 과목의 것이면 보지 않는다", () => {
  const rules = fresh({ guestDaily: () => ({ date: "2026-12-23", track: "BASIC", answered: 4, correct: 4 }) });
  rules("GET", "/daily", today("BASIC", [undefined, undefined, undefined, undefined, undefined]), "/today");
  assert.deepEqual(rules("POST", "/daily/answers", { result: { correct: true }, completed: false }, "/today"),
    [{ name: "daily_start", props: { track: "BASIC" } }]);
  const other = fresh({ guestDaily: () => ({ date: "2026-12-24", track: "CERT", answered: 4, correct: 4 }) });
  other("GET", "/daily", today("BASIC", [undefined, undefined]), "/today");
  assert.deepEqual(other("POST", "/daily/answers", { result: { correct: true }, completed: false }, "/today"),
    [{ name: "daily_start", props: { track: "BASIC" } }]);
});

test("회원은 서버가 알려 준 진행과 완료를 따른다", () => {
  const rules = fresh({ store: tabStore() });
  rules("GET", "/me/daily", today("CERT", [true, false, undefined, undefined, undefined]), "/today");
  const answer = (correct: boolean, completed: boolean, stats: unknown = null) =>
    rules("POST", "/me/daily/answers", { result: { correct }, completed, stats }, "/today");
  // 다른 기기에서 두 문제를 풀어 둔 상태라 시작으로 세지 않는다.
  assert.deepEqual(answer(true, false), []);
  assert.deepEqual(answer(true, false), []);
  assert.deepEqual(answer(false, true, { streak: 3, days: [{ date: "2026-12-24", correct: 3, total: 5 }, { date: "2026-12-23", correct: 5, total: 5 }] }),
    [{ name: "daily_done", props: { track: "CERT", correct: 3 } }]);
  // 서버가 그 뒤에도 completed를 참으로 주지만 한 번만 센다.
  assert.deepEqual(answer(true, true), []);
});

test("회원 응답에 그날의 맞힌 수가 없으면 화면에서 센 값을 쓴다", () => {
  const rules = fresh();
  rules("GET", "/me/daily", today("BASIC", [true, true, true, true, undefined]), "/today");
  assert.deepEqual(rules("POST", "/me/daily/answers", { result: { correct: true }, completed: true, stats: { days: [] } }, "/today"),
    [{ name: "daily_done", props: { track: "BASIC", correct: 5 } }]);
});

test("로그인하면서 비회원 답을 계정으로 옮길 때 시작과 완료를 다시 세지 않는다", () => {
  const rules = fresh({ store: tabStore() });
  rules("GET", "/daily", today("BASIC", [undefined, undefined]), "/today");
  const guest = (correct: boolean) => rules("POST", "/daily/answers", { result: { correct }, completed: false }, "/today");
  assert.equal(guest(true).length, 1);
  assert.deepEqual(guest(true), [{ name: "daily_done", props: { track: "BASIC", correct: 2 } }]);
  rules("GET", "/me/daily", today("BASIC", [undefined, undefined]), "/login");
  assert.deepEqual(rules("POST", "/me/daily/answers", { result: { correct: true }, completed: false }, "/login"), []);
  assert.deepEqual(rules("POST", "/me/daily/answers", { result: { correct: true }, completed: true }, "/login"), []);
});

test("같은 탭에서 화면을 새로 열어도 보낸 표시가 남아 다시 세지 않는다", () => {
  const store = tabStore();
  const first = fresh({ store });
  first("GET", "/me/daily", today("BASIC", [undefined]), "/today");
  assert.equal(first("POST", "/me/daily/answers", { result: { correct: true }, completed: true }, "/today").length, 2);
  const reloaded = fresh({ store });
  reloaded("GET", "/me/daily", today("BASIC", [undefined]), "/today");
  assert.deepEqual(reloaded("POST", "/me/daily/answers", { result: { correct: true }, completed: true }, "/today"), []);
  // 날이 바뀌면 다시 센다.
  reloaded("GET", "/me/daily", today("BASIC", [undefined], "2026-12-25"), "/today");
  assert.equal(reloaded("POST", "/me/daily/answers", { result: { correct: true }, completed: true }, "/today").length, 2);
});

test("오늘의 학습과 비슷하지만 다른 주소, 문제를 받기 전의 답, 값이 빠진 응답은 세지 않는다", () => {
  const rules = fresh();
  // 문제를 받은 적이 없으면 날짜와 과목을 몰라 세지 않는다.
  assert.deepEqual(rules("POST", "/daily/answers", { result: { correct: true }, completed: false }, "/today"), []);
  assert.deepEqual(rules("GET", "/me/daily/summary", today("BASIC", [undefined]), "/"), []);
  assert.deepEqual(rules("POST", "/me/daily/answers", { result: { correct: true }, completed: true }, "/today"), []);
  assert.deepEqual(rules("GET", "/daily", { date: "2026-12-24", questions: [] }, "/today"), []);
  assert.deepEqual(rules("GET", "/daily", { date: "오늘", track: "BASIC", questions: [] }, "/today"), []);
  assert.deepEqual(rules("POST", "/daily/answers", { result: { correct: true } }, "/today"), []);
  rules("GET", "/daily", today("BASIC", [undefined, undefined]), "/today");
  assert.deepEqual(rules("POST", "/daily/answers", { completed: false }, "/today"), []);
  assert.deepEqual(rules("POST", "/daily/answers", { result: { correct: "yes" } }, "/today"), []);
  assert.deepEqual(rules("POST", "/daily/answers/undo", { result: { correct: true } }, "/today"), []);
  assert.deepEqual(rules("PUT", "/daily/answers", { result: { correct: true } }, "/today"), []);
});

test("검색어가 든 요청과 사람의 정보가 든 응답에서는 아무것도 나가지 않는다", () => {
  const rules = fresh();
  const personal = { id: "u1", email: "minsu@example.com", name: "김민수", role: "USER", permissions: [] };
  const quiet: [string, string, unknown][] = [
    ["GET", "/glossary/terms", { total: 1, terms: [{ slug: "per", term: "PER", definition: "주가를 이익으로 나눈 값" }] }],
    ["GET", "/glossary/terms/per", { slug: "per", term: "PER" }],
    ["GET", "/funds", { items: [{ code: "SMP014", name: "예시 ETF" }] }],
    ["GET", "/auth/session", { authenticated: true, user: personal }],
    ["PUT", "/me/profile", personal],
    ["POST", "/feedback", { id: 3, message: "화면이 느려요", email: "minsu@example.com" }],
    ["POST", "/community/posts", { id: 9, title: "질문 있어요", body: "삼성전자 어떻게 보세요" }],
    ["GET", "/me/notifications", { items: [{ title: "댓글이 달렸어요" }] }],
    ["GET", "/admin/members", { items: [personal] }],
    ["POST", "/assessments", { id: "3f2c1a9e-6b7d-4c1e-9f00-aa11bb22cc33", grade: "안정형" }],
  ];
  for (const [method, path, body] of quiet) assert.deepEqual(rules(method, path, body, "/today"), [], `${method} ${path}`);
});

test("규칙이 내는 값은 모두 서버가 받는 모양이고 사람의 정보가 섞이지 않는다", () => {
  const rules = fresh();
  const user = { id: "u1", email: "minsu@example.com", name: "김민수" };
  const produced = [
    ...rules("POST", "/auth/signup", user, "/login"),
    ...fresh()("POST", "/auth/login", { status: "LOGGED_IN", expiresAt: "2026-12-25T00:00:00Z", user }, "/login"),
    ...rules("POST", "/auth/oauth/exchange", { status: "LOGGED_IN", provider: "kakao", returnTo: "/me?tab=notes", login: { user } }, "/oauth/callback"),
    ...rules("POST", "/predict/rounds/3/answer", { correct: true, code: "005930", name: "삼성전자" }, "/predict"),
    ...rules("POST", "/cert/asset-manager/grade", { items: [{ subject: "S1", correct: true, selectedChoiceId: "c1", prompt: "긴 문제 글", selectedChoiceText: "보기 글" }] }, "/academy/cert-lab"),
    ...rules("GET", "/learning/concepts/etf-basics", { slug: "etf-basics", title: "ETF 기초", explanation: ["긴 설명"] }, "/learn/etf-basics"),
  ];
  assert.equal(produced.length, 6);
  for (const event of produced) {
    const cleaned = cleanEvent(event.name, "/today", event.props);
    assert.deepEqual(cleaned?.props, event.props, event.name);
    const sent = JSON.stringify(cleaned);
    for (const leaked of ["minsu", "example.com", "민수", "삼성전자", "005930", "u1", "tab=notes", "문제 글", "보기 글", "설명", "ETF 기초"]) {
      assert.ok(!sent.includes(leaked), `${event.name}에 ${leaked}가 실리면 안 된다`);
    }
  }
});
