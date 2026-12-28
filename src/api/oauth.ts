import { request, type SignupAgreements } from "./client";
import { FEATURES } from "../content/features";
import type { LoginResponse } from "./types";

/** 간편 로그인 계약(omf-docs/contracts/oauth-and-guest-sync.md). */
export interface OAuthProviderItem {
  id: string;
  label: string;
  status: "AVAILABLE" | "COMING_SOON";
}

export interface OAuthPendingSignup {
  ticket: string;
  expiresAt: string;
  nickname: string | null;
  email: string | null;
  /** 같은 이메일의 기존 계정이 있다. 자동으로 연결되지 않는다. */
  emailConflict: boolean;
}

export interface OAuthExchangeResponse {
  /** REAUTHENTICATED는 되돌리기 어려운 일을 하기 전의 본인 확인을 마친 것이다. */
  status: "LOGGED_IN" | "MFA_REQUIRED" | "CONSENT_REQUIRED" | "LINKED" | "REAUTHENTICATED";
  provider: string;
  returnTo: string;
  login: LoginResponse | null;
  signup: OAuthPendingSignup | null;
}

export interface OAuthIdentities {
  hasPassword: boolean;
  items: { provider: string; label: string; linkedAt: string }[];
}

interface OAuthStartResponse {
  authorizationUrl: string;
  expiresAt: string;
}

export type FlowMode = "login" | "link" | "reauth";

/** 이 탭이 시작한 흐름. verifier는 교환 요청 본문으로만 나가며 주소에는 싣지 않는다. */
interface PendingFlow {
  verifier: string;
  mode: FlowMode;
}

const PENDING_KEY = "naran.oauth.pending.v1";
/** 다른 길을 알려 주는 말. 이메일로 가입할 수 없는 배포에서는 이메일을 권하지 않는다. */
const OR_EMAIL = FEATURES.emailSignup ? " 이메일로 이용해 주세요." : "";
const CALLBACK_ERRORS: Record<string, string> = {
  OAUTH_STATE_INVALID: "로그인 요청이 만료되었거나 이미 사용되었어요. 처음부터 다시 시도해 주세요.",
  OAUTH_PROVIDER_UNAVAILABLE: `이 간편 로그인은 아직 준비 중이에요.${OR_EMAIL || " 다른 간편 로그인을 이용해 주세요."}`,
  OAUTH_PROVIDER_ERROR: `간편 로그인 제공자에게서 정보를 받지 못했어요. 잠시 후 다시 시도${FEATURES.emailSignup ? "하거나 이메일로 이용" : ""}해 주세요.`,
};

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 이 탭만 아는 난수를 저장하고 서버에는 S256 값만 보낸다. 콜백 주소가 새어 나가도 다른 브라우저에서는 쓸 수 없다. */
async function createPendingFlow(mode: FlowMode): Promise<string> {
  if (!window.crypto?.subtle) throw new Error(`이 브라우저 환경에서는 간편 로그인을 쓸 수 없어요.${OR_EMAIL || " 다른 브라우저로 열어 주세요."}`);
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, mode } satisfies PendingFlow));
  } catch {
    throw new Error(`브라우저 저장소를 쓸 수 없어 간편 로그인을 시작하지 못했어요.${OR_EMAIL || " 사생활 보호 모드를 끄고 다시 시도해 주세요."}`);
  }
  return challenge;
}

export function readPendingFlow(): PendingFlow | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null") as Partial<PendingFlow> | null;
    if (typeof parsed?.verifier !== "string") return null;
    return { verifier: parsed.verifier, mode: parsed.mode === "link" || parsed.mode === "reauth" ? parsed.mode : "login" };
  } catch {
    return null;
  }
}

export function clearPendingFlow() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* 저장소를 쓸 수 없으면 지울 것도 없다. */
  }
}

function goToProvider({ authorizationUrl }: OAuthStartResponse) {
  // 이 PC에서 띄운 화면에서만 로컬 시험용 제공자(http)를 허용한다. 실제 도메인에서는 https만 연다.
  const allowed = authorizationUrl.startsWith("https://")
    || (window.location.hostname === "localhost" && authorizationUrl.startsWith("http://localhost:"));
  if (!allowed) throw new Error("간편 로그인 주소가 올바르지 않습니다.");
  window.location.assign(authorizationUrl);
}

export function oauthCallbackMessage(code: string | null): string {
  return (code && CALLBACK_ERRORS[code]) || "간편 로그인을 마치지 못했어요. 처음부터 다시 시도해 주세요.";
}

export const oauthApi = {
  providers: (signal?: AbortSignal) =>
    request<{ providers: OAuthProviderItem[] }>("/auth/oauth/providers", { skipAuthHandler: true, signal }),

  /** 성공하면 제공자 화면으로 이동한다. */
  start: async (provider: string, returnTo: string) => {
    const handoffChallenge = await createPendingFlow("login");
    goToProvider(await request<OAuthStartResponse>(`/auth/oauth/${encodeURIComponent(provider)}/start`, {
      method: "POST",
      body: JSON.stringify({ handoffChallenge, returnTo }),
      skipAuthHandler: true,
    }));
  },

  /** 로그인한 계정에 연결한다. 본인 확인을 한 지 오래됐으면 서버가 먼저 확인하라고 답한다. */
  link: async (provider: string) => {
    const handoffChallenge = await createPendingFlow("link");
    goToProvider(await request<OAuthStartResponse>(`/auth/oauth/${encodeURIComponent(provider)}/link`, {
      method: "POST",
      body: JSON.stringify({ handoffChallenge, returnTo: "/settings#security" }),
    }));
  },

  /** 연결해 둔 간편 로그인으로 본인 확인을 다시 한다. 돌아오면 returnTo 화면이 열린다. */
  reauth: async (provider: string, returnTo: string) => {
    const handoffChallenge = await createPendingFlow("reauth");
    goToProvider(await request<OAuthStartResponse>(`/auth/oauth/${encodeURIComponent(provider)}/reauth`, {
      method: "POST",
      body: JSON.stringify({ handoffChallenge, returnTo }),
      skipAuthHandler: true,
    }));
  },

  exchange: (ticket: string, handoffVerifier: string) =>
    request<OAuthExchangeResponse>("/auth/oauth/exchange", {
      method: "POST",
      body: JSON.stringify({ ticket, handoffVerifier }),
      skipAuthHandler: true,
    }),

  signup: (ticket: string, handoffVerifier: string, name: string, agreements: SignupAgreements) =>
    request<OAuthExchangeResponse>("/auth/oauth/signup", {
      method: "POST",
      body: JSON.stringify({ ticket, handoffVerifier, name, agreements }),
      skipAuthHandler: true,
    }),

  identities: (signal?: AbortSignal) => request<OAuthIdentities>("/auth/oauth/identities", { signal }),

  unlink: (provider: string) =>
    request<void>(`/auth/oauth/identities/${encodeURIComponent(provider)}`, { method: "DELETE" }),
};
