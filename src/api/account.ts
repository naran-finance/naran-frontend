import { request } from "./client";
import type { UserResponse } from "./types";

/** 계정 계약(omf-docs/contracts/account-recovery.md). 링크의 값은 주소가 아니라 본문으로만 보낸다. */
export const accountApi = {
  rename: (name: string) => request<UserResponse>("/auth/name", { method: "PUT", body: JSON.stringify({ name }) }),

  /** 가입하지 않은 이메일도 같은 응답이 온다. */
  requestPasswordReset: (email: string) =>
    request<void>("/auth/password-reset", { method: "POST", body: JSON.stringify({ email }), skipAuthHandler: true }),

  confirmPasswordReset: (token: string, newPassword: string) =>
    request<void>("/auth/password-reset/confirm", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
      skipAuthHandler: true,
    }),

  requestEmailVerification: () => request<void>("/auth/email-verification", { method: "POST" }),

  confirmEmailVerification: (token: string) =>
    request<void>("/auth/email-verification/confirm", {
      method: "POST",
      body: JSON.stringify({ token }),
      skipAuthHandler: true,
    }),
};
