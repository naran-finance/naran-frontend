import { request } from "./client";
import type { AdminMember, Permission, UserRole } from "./types";

/** 회원과 운영진 관리, 접속 기록 계약(omf-docs/contracts/authentication.md). */
export interface RoleItem {
  id: UserRole;
  label: string;
  permissions: Permission[];
  /** 화면에서 줄 수 있는 역할인지. 관리자는 서버 설정으로만 만든다. */
  assignable: boolean;
}

export interface AccessLogRow {
  id: number;
  at: string;
  actorId: string;
  actor: string;
  actorRole: string;
  /** 사람이 읽는 이름. 예: 회원 목록 보기 */
  action: string;
  api: string;
  target: string | null;
  detail: string | null;
  status: number;
  ip: string | null;
}

export interface AccessLogPage {
  items: AccessLogRow[];
  nextBefore: number | null;
}

const send = (method: "POST" | "PUT", id: string, path: string, body: unknown) =>
  request<void>(`/admin/users/${encodeURIComponent(id)}/${path}`, { method, body: JSON.stringify(body) });

export const membersApi = {
  list: () => request<{ items: AdminMember[] }>("/admin/users").then(data => data.items),
  roles: () => request<{ items: RoleItem[] }>("/admin/roles").then(data => data.items),
  setPlan: (id: string, planTier: AdminMember["planTier"]) => send("POST", id, "plan", { planTier }),
  setRole: (id: string, role: UserRole, reason: string) => send("PUT", id, "role", { role, reason }),
  signOut: (id: string, reason: string) => send("POST", id, "sessions/revoke", { reason }),
  resetMfa: (id: string, reason: string) => send("POST", id, "mfa/reset", { reason }),
  accessLog: (filter: { before?: number; actorId?: string; target?: string }) => {
    const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value !== undefined).map(([name, value]) => [name, String(value)]));
    return request<AccessLogPage>(`/admin/access-log?${query}`);
  },
};
