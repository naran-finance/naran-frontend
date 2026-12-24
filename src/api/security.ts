import { request, type RequestOptions } from "./client";

/** 로그인과 보안 계약(omf-docs/contracts/authentication.md). */
export interface SecurityStatus {
  hasPassword: boolean;
  /** 서버에 2단계 인증 키가 있는지 */
  mfaAvailable: boolean;
  mfaEnabled: boolean;
  mfaEnabledAt: string | null;
  recoveryCodesLeft: number;
  /** 운영진이라 2단계 인증을 꼭 켜야 하는지 */
  mfaRequired: boolean;
  confirmedRecently: boolean;
}

export interface DeviceItem {
  id: string;
  device: string;
  method: string;
  signedInAt: string;
  lastUsedAt: string;
  current: boolean;
}

export interface ActivityItem {
  kind: string;
  label: string;
  device: string | null;
  detail: string | null;
  at: string;
}

export interface MfaEnrollment {
  secret: string;
  uri: string;
  expiresAt: string;
}

const post = <T>(path: string, body?: unknown, options?: RequestOptions) =>
  request<T>(path, { ...options, method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
/** 코드가 실린 요청 */
const withCode: RequestOptions = { confirmByPassword: true };

export const securityApi = {
  status: () => request<SecurityStatus>("/auth/security"),
  devices: () => request<{ items: DeviceItem[] }>("/auth/sessions").then(data => data.items),
  signOutDevice: (id: string) => request<void>(`/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE" }),
  signOutOthers: () => post<{ count: number }>("/auth/sessions/sign-out-others"),
  activity: () => request<{ items: ActivityItem[] }>("/auth/activity").then(data => data.items),

  /** 본인 확인. 비밀번호와 코드 가운데 하나만 보낸다. */
  confirm: (proof: { password: string } | { code: string }) =>
    request<void>("/auth/reauth", { method: "POST", body: JSON.stringify(proof), skipAuthHandler: true }),

  enrollMfa: () => post<MfaEnrollment>("/auth/mfa/enroll"),
  confirmMfa: (code: string) => post<{ codes: string[] }>("/auth/mfa/confirm", { code }).then(data => data.codes),
  renewRecoveryCodes: (code: string) => post<{ codes: string[] }>("/auth/mfa/recovery-codes", { code }, withCode).then(data => data.codes),
  /** 내 자료가 든 압축 파일. 기록이 많으면 만드는 데 시간이 걸린다. */
  exportData: (password: string) => post<Blob>("/me/export", { password }, { file: true, timeoutMs: 60_000 }),
  disableMfa: (code: string) => post<void>("/auth/mfa/disable", { code }, withCode),
};
