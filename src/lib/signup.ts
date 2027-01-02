import type { SignupAgreements } from "../api/client.ts";

/** 체크박스로 켜고 끄는 가입 동의 항목 */
export type ConsentKey = "terms" | "privacy" | "overseasTransfer" | "ageOver14";

/** 서버가 약관과 처리방침 버전이 바뀌었다고 알릴 때의 오류 코드(409) */
export const LEGAL_VERSION_CHANGED_CODE = "LEGAL_VERSION_CHANGED";

const RELOAD_FALLBACK = "약관이나 개인정보 처리방침이 바뀌었어요. 새로고침한 뒤 다시 동의해 주세요.";

/** 화면이 보여 준 약관과 처리방침 버전을 담은 초기 동의 상태 */
export function emptyConsent(termsVersion: string, privacyVersion: string): SignupAgreements {
  return {
    terms: false,
    privacy: false,
    overseasTransfer: false,
    ageOver14: false,
    termsVersion,
    privacyVersion,
  };
}

/** 국외 이전은 선택이라 보지 않는다. */
export function isAllAgreed(value: SignupAgreements): boolean {
  return value.terms && value.privacy && value.ageOver14;
}

/** 필수 항목 셋을 한꺼번에 바꾼다. 버전과 선택 동의는 그대로 둔다. */
export function setRequiredConsents(value: SignupAgreements, checked: boolean): SignupAgreements {
  return { ...value, terms: checked, privacy: checked, ageOver14: checked };
}

/** 동의 항목 하나를 바꾼다. 버전과 나머지 항목은 그대로 둔다. */
export function setConsentItem(value: SignupAgreements, key: ConsentKey, checked: boolean): SignupAgreements {
  const next: SignupAgreements = { ...value };
  next[key] = checked;
  return next;
}

export interface SignupErrorNotice {
  message: string;
  /** 약관이나 처리방침이 바뀌어 화면을 새로고침해야 하는지 */
  needsReload: boolean;
}

interface ApiErrorLike {
  status: number;
  code: string;
  message: string;
}

function asApiError(error: unknown): ApiErrorLike | null {
  if (!(error instanceof Error) || error.name !== "ApiError") return null;
  const candidate = error as unknown as { status?: unknown; code?: unknown; message?: unknown };
  if (typeof candidate.status !== "number" || typeof candidate.code !== "string" || typeof candidate.message !== "string") {
    return null;
  }
  return { status: candidate.status, code: candidate.code, message: candidate.message };
}

/** 서버가 409 LEGAL_VERSION_CHANGED로 답했는지 확인한다. 이미 있는 이메일 같은 다른 409는 거짓이다. */
export function isLegalVersionChanged(error: unknown): boolean {
  const apiError = asApiError(error);
  return apiError !== null && apiError.status === 409 && apiError.code === LEGAL_VERSION_CHANGED_CODE;
}

/**
 * 가입 오류를 화면 안내로 바꾼다.
 * 409 LEGAL_VERSION_CHANGED이면 서버 안내 글과 함께 새로고침할 수 있게 표시한다.
 */
export function toSignupError(
  error: unknown,
  fallback = "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  allowPlainErrorMessage = false,
): SignupErrorNotice {
  const apiError = asApiError(error);
  if (apiError) {
    const needsReload = apiError.status === 409 && apiError.code === LEGAL_VERSION_CHANGED_CODE;
    const message = apiError.message.trim() ? apiError.message : (needsReload ? RELOAD_FALLBACK : fallback);
    return { message, needsReload };
  }
  if (allowPlainErrorMessage && error instanceof Error && error.message.trim()) {
    return { message: error.message, needsReload: false };
  }
  return { message: fallback, needsReload: false };
}
