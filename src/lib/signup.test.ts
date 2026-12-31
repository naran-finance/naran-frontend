import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import { afterEach, beforeEach, test } from "node:test";
import { PRIVACY_VERSION, TERMS_VERSION } from "../content/legal.ts";
import {
  LEGAL_VERSION_CHANGED_CODE,
  emptyConsent,
  isAllAgreed,
  isLegalVersionChanged,
  setConsentItem,
  setRequiredConsents,
  toSignupError,
} from "./signup.ts";

// client.ts와 oauth.ts는 번들러용 확장자 없는 가져오기를 쓴다. 노드가 그대로 읽게 맞춰 준다.
registerHooks({
  resolve: (specifier, context, next) => next(/^\.\.?\/.*\/[^./]+$|^\.\/[^./]+$/.test(specifier) ? `${specifier}.ts` : specifier, context),
  load: (url, context, next) => {
    const loaded = next(url, context);
    if (!url.endsWith("/api/client.ts")) return loaded;
    return { ...loaded, source: String(loaded.source).replaceAll("import.meta.env", "({ VITE_API_BASE_URL: \"/api\" })") };
  },
});

const { api, ApiError } = await import("../api/client.ts");
const { oauthApi } = await import("../api/oauth.ts");

const realFetch = globalThis.fetch;
let sent: { method: string; url: string; body: unknown }[] = [];
let answer: () => Response = () => new Response(JSON.stringify({}), { status: 200 });

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const read = (file: string) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");

beforeEach(() => {
  sent = [];
  answer = () => json({});
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    sent.push({
      method: init?.method ?? "GET",
      url,
      body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    });
    return answer();
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("초기 동의 상태에 화면의 약관과 처리방침 버전이 실리고, 항목을 바꿔도 유지된다", async () => {
  const initial = emptyConsent(TERMS_VERSION, PRIVACY_VERSION);
  assert.deepEqual(initial, {
    terms: false,
    privacy: false,
    overseasTransfer: false,
    ageOver14: false,
    termsVersion: TERMS_VERSION,
    privacyVersion: PRIVACY_VERSION,
  });
  assert.equal(isAllAgreed(initial), false);

  const required = setRequiredConsents(initial, true);
  assert.equal(isAllAgreed(required), true);
  assert.equal(required.termsVersion, TERMS_VERSION);
  assert.equal(required.privacyVersion, PRIVACY_VERSION);
  assert.equal(required.overseasTransfer, false);

  const withTransfer = setConsentItem(required, "overseasTransfer", true);
  assert.equal(withTransfer.overseasTransfer, true);
  assert.equal(withTransfer.termsVersion, TERMS_VERSION);
  assert.equal(withTransfer.privacyVersion, PRIVACY_VERSION);

  const unchecked = setConsentItem(withTransfer, "terms", false);
  assert.equal(isAllAgreed(unchecked), false);
  assert.equal(unchecked.termsVersion, TERMS_VERSION);
  assert.equal(unchecked.privacyVersion, PRIVACY_VERSION);
  assert.equal(initial.terms, false, "원래 초기 동의 객체를 직접 바꾸지 않는다");

  const prevDate = process.env.VITE_LEGAL_EFFECTIVE_DATE;
  try {
    process.env.VITE_LEGAL_EFFECTIVE_DATE = "2027-02-01";
    const legal = await import("../content/legal.ts?signup-version-check") as typeof import("../content/legal.ts");
    const released = emptyConsent(legal.TERMS_VERSION, legal.PRIVACY_VERSION);
    assert.equal(released.termsVersion, "2027-02-01");
    assert.equal(released.privacyVersion, "2027-02-01");
  } finally {
    if (prevDate === undefined) delete process.env.VITE_LEGAL_EFFECTIVE_DATE;
    else process.env.VITE_LEGAL_EFFECTIVE_DATE = prevDate;
  }
});

test("이메일 가입 요청 본문에 약관과 처리방침 버전이 함께 실린다", async () => {
  const consent = setRequiredConsents(emptyConsent(TERMS_VERSION, PRIVACY_VERSION), true);
  answer = () => json({ id: "u1", email: "user@example.com", name: "민수", role: "USER", emailVerified: false, permissions: [] });

  await api.signup("user@example.com", "password123", "민수", consent);

  assert.equal(sent.length, 1);
  assert.equal(sent[0].method, "POST");
  assert.equal(sent[0].url, "/api/auth/signup");
  assert.deepEqual(sent[0].body, {
    email: "user@example.com",
    password: "password123",
    name: "민수",
    agreements: {
      terms: true,
      privacy: true,
      overseasTransfer: false,
      ageOver14: true,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
    },
  });
});

test("간편 로그인 가입 요청 본문에도 약관과 처리방침 버전이 함께 실린다", async () => {
  const consent = setConsentItem(setRequiredConsents(emptyConsent(TERMS_VERSION, PRIVACY_VERSION), true), "overseasTransfer", true);
  answer = () => json({
    status: "LOGGED_IN",
    provider: "kakao",
    returnTo: "/today",
    login: {
      status: "LOGGED_IN",
      expiresAt: "2027-01-02T00:00:00Z",
      user: { id: "u1", email: null, name: "민수", role: "USER", emailVerified: false, permissions: [] },
    },
    signup: null,
  });

  await oauthApi.signup("ticket-1", "verifier-1", "민수", consent);

  assert.equal(sent.length, 1);
  assert.equal(sent[0].method, "POST");
  assert.equal(sent[0].url, "/api/auth/oauth/signup");
  assert.deepEqual(sent[0].body, {
    ticket: "ticket-1",
    handoffVerifier: "verifier-1",
    name: "민수",
    agreements: {
      terms: true,
      privacy: true,
      overseasTransfer: true,
      ageOver14: true,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
    },
  });
});

test("이메일 가입에서 409 LEGAL_VERSION_CHANGED를 받으면 서버 안내와 새로고침이 필요한 상태로 읽는다", async () => {
  const serverMessage = "약관이나 개인정보 처리방침이 바뀌었어요. 새로고침한 뒤 다시 동의해 주세요.";
  answer = () => json({ code: LEGAL_VERSION_CHANGED_CODE, message: serverMessage }, 409);

  let caught: unknown;
  try {
    await api.signup("user@example.com", "password123", "민수", setRequiredConsents(emptyConsent(TERMS_VERSION, PRIVACY_VERSION), true));
  } catch (err) {
    caught = err;
  }

  assert.ok(caught instanceof ApiError);
  assert.equal(isLegalVersionChanged(caught), true);
  assert.deepEqual(toSignupError(caught), { message: serverMessage, needsReload: true });
});

test("간편 로그인 가입에서 409 LEGAL_VERSION_CHANGED를 받아도 서버 안내와 새로고침이 필요한 상태로 읽는다", async () => {
  const serverMessage = "약관이나 개인정보 처리방침이 바뀌었어요. 새로고침한 뒤 다시 동의해 주세요.";
  answer = () => json({ code: LEGAL_VERSION_CHANGED_CODE, message: serverMessage }, 409);

  let caught: unknown;
  try {
    await oauthApi.signup("ticket-1", "verifier-1", "민수", setRequiredConsents(emptyConsent(TERMS_VERSION, PRIVACY_VERSION), true));
  } catch (err) {
    caught = err;
  }

  assert.ok(caught instanceof ApiError);
  assert.equal(isLegalVersionChanged(caught), true);
  assert.deepEqual(toSignupError(caught, "가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.", true), {
    message: serverMessage,
    needsReload: true,
  });
});

test("이미 있는 이메일 같은 다른 409는 약관 버전 변경으로 잘못 읽지 않는다", async () => {
  const duplicateMessage = "이미 가입된 이메일이에요.";
  for (const code of ["EMAIL_ALREADY_EXISTS", "DUPLICATE_EMAIL", "CONFLICT"]) {
    answer = () => json({ code, message: duplicateMessage }, 409);
    let caught: unknown;
    try {
      await api.signup("user@example.com", "password123", "민수", setRequiredConsents(emptyConsent(TERMS_VERSION, PRIVACY_VERSION), true));
    } catch (err) {
      caught = err;
    }
    assert.equal(isLegalVersionChanged(caught), false, code);
    assert.deepEqual(toSignupError(caught), { message: duplicateMessage, needsReload: false }, code);
  }

  // 간편 로그인 가입에서도 다른 409는 새로고침 안내로 보지 않는다.
  answer = () => json({ code: "CONFLICT", message: "이미 처리된 요청이에요." }, 409);
  let oauthCaught: unknown;
  try {
    await oauthApi.signup("ticket-1", "verifier-1", "민수", setRequiredConsents(emptyConsent(TERMS_VERSION, PRIVACY_VERSION), true));
  } catch (err) {
    oauthCaught = err;
  }
  assert.equal(isLegalVersionChanged(oauthCaught), false);
  assert.deepEqual(toSignupError(oauthCaught, "가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.", true), {
    message: "이미 처리된 요청이에요.",
    needsReload: false,
  });

  // 상태가 409가 아니면 같은 코드여도 새로고침 안내로 보지 않는다.
  const wrongStatus = new ApiError(400, { code: LEGAL_VERSION_CHANGED_CODE, message: "잘못된 요청이에요." });
  assert.equal(isLegalVersionChanged(wrongStatus), false);
  assert.deepEqual(toSignupError(wrongStatus), { message: "잘못된 요청이에요.", needsReload: false });

  // 서버 안내 글이 비어 있어도 409 LEGAL_VERSION_CHANGED이면 기본 안내와 새로고침 표시를 돌려준다.
  const emptyServerMessage = new ApiError(409, { code: LEGAL_VERSION_CHANGED_CODE, message: "   " });
  const fallbackReload = toSignupError(emptyServerMessage);
  assert.equal(fallbackReload.needsReload, true);
  assert.ok(fallbackReload.message.includes("새로고침"));

  // 일반 예외는 화면 설정에 따라 원문 또는 기본 안내를 쓰고 새로고침하지 않는다.
  const plain = new Error("가입 결과를 받지 못했어요.");
  assert.deepEqual(toSignupError(plain, "기본 안내"), { message: "기본 안내", needsReload: false });
  assert.deepEqual(toSignupError(plain, "기본 안내", true), { message: "가입 결과를 받지 못했어요.", needsReload: false });
});

test("client.ts는 legal.ts를 읽지 않고, 두 가입 화면은 버전이 든 초기 동의와 새로고침 안내를 쓴다", () => {
  const clientSource = read("src/api/client.ts");
  assert.doesNotMatch(clientSource, /content\/legal/, "첫 묶음이 커지지 않게 client.ts에서 legal.ts를 읽지 않는다");
  assert.match(clientSource, /termsVersion\?:\s*string/);
  assert.match(clientSource, /privacyVersion\?:\s*string/);

  const consentSource = read("src/components/SignupConsentFields.tsx");
  assert.match(consentSource, /TERMS_VERSION/);
  assert.match(consentSource, /PRIVACY_VERSION/);
  assert.match(consentSource, /export const NO_CONSENT:\s*SignupAgreements\s*=\s*emptyConsent\(TERMS_VERSION,\s*PRIVACY_VERSION\)/);

  for (const file of ["src/pages/LoginPage.tsx", "src/pages/OAuthCallbackPage.tsx"]) {
    const pageSource = read(file);
    assert.ok(pageSource.includes("NO_CONSENT"), `${file}이 NO_CONSENT를 쓰지 않는다`);
    assert.ok(pageSource.includes("toSignupError"), `${file}이 toSignupError를 쓰지 않는다`);
    assert.ok(pageSource.includes("error.needsReload"), `${file}이 새로고침 단추 조건을 쓰지 않는다`);
    assert.ok(pageSource.includes("새로고침"), `${file}에 새로고침 단추가 없다`);
  }
});
