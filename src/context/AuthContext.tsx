import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, sessionTurn, setAuthHandlers, setSignedIn, type SignupAgreements } from "../api/client";
import { syncGuestData } from "../api/guestSync";
import type { LoginResponse, MfaTicket, Permission, UserResponse } from "../api/types";
import ConfirmIdentity from "../components/auth/ConfirmIdentity";
import { clearPersonalRecords } from "../lib/personalRecords";

/** 다음에 열 때 이름을 바로 보여 주려고 남기는 값. 이메일은 남기지 않고, 정말 로그인한 상태인지는 서버에 다시 묻는다. */
const REMEMBERED_KEY = "finmate.user";
/** 예전 화면이 세션 값을 두던 자리. 남아 있으면 지운다. */
const LEGACY_TOKEN_KEY = "finmate.accessToken";

export interface AccountNotice {
  tone: "good" | "warn" | "danger";
  text: string;
  /** 다시 로그인하는 단추를 함께 보여 준다. */
  signIn?: boolean;
}

interface AuthContextValue {
  user: UserResponse | null;
  isAuthenticated: boolean;
  checkingSession: boolean;
  /** 운영 권한이 있는지. 화면을 가리는 데만 쓴다. */
  can: (permission: Permission) => boolean;
  /** 2단계 인증을 켠 계정이면 아직 로그인하지 않고 코드를 넣을 티켓을 돌려준다. */
  login: (email: string, password: string) => Promise<MfaTicket | null>;
  completeMfa: (ticket: string, code: string) => Promise<void>;
  signup: (email: string, password: string, name: string, agreements: SignupAgreements) => Promise<void>;
  /** 간편 로그인 교환이나 가입이 끝난 뒤 받은 로그인 응답으로 세션을 시작한다. */
  completeOAuthLogin: (login: LoginResponse) => Promise<MfaTicket | null>;
  logout: () => Promise<void>;
  /** 로그아웃 답을 기다리는 중. 홈이 회원을 다른 화면으로 보내지 않게 한다. */
  loggingOut: boolean;
  /** 탈퇴처럼 서버에서 이미 끝난 로그인을 화면에서도 지운다. 알릴 말이 있으면 함께 준다. */
  forgetSession: (text?: string) => void;
  /** 이메일 확인처럼 서버에서 바뀐 내 정보를 다시 받는다. 실패하면 지금 정보를 그대로 둔다. */
  refreshUser: () => Promise<void>;
  /** 로그인과 비회원 기록에 관해 알릴 말. 없으면 null. */
  notice: AccountNotice | null;
  dismissNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseRemembered(raw: string | null): UserResponse | null {
  try {
    const saved = JSON.parse(raw ?? "null") as Partial<UserResponse> | null;
    if (typeof saved?.id !== "string" || typeof saved.name !== "string") return null;
    return {
      id: saved.id,
      name: saved.name,
      email: null,
      role: saved.role ?? "USER",
      emailVerified: saved.emailVerified === true,
      permissions: Array.isArray(saved.permissions) ? saved.permissions : [],
    };
  } catch {
    return null;
  }
}

function readRemembered(): UserResponse | null {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    return parseRemembered(localStorage.getItem(REMEMBERED_KEY));
  } catch {
    return null;
  }
}

function remember(user: UserResponse | null) {
  try {
    if (user) localStorage.setItem(REMEMBERED_KEY, JSON.stringify({ ...user, email: undefined }));
    else localStorage.removeItem(REMEMBERED_KEY);
  } catch {
    /* 저장소를 쓸 수 없으면 다음에 열 때 이름이 조금 늦게 보일 뿐이다. */
  }
}

const ENDED: AccountNotice = { tone: "warn", text: "로그인한 지 오래되어 로그아웃됐어요. 이어서 하려면 다시 로그인해 주세요.", signIn: true };

const remembered = readRemembered();
setSignedIn(remembered !== null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(remembered);
  const [loggingOut, setLoggingOut] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [notice, setNotice] = useState<AccountNotice | null>(null);
  const [answer, setAnswer] = useState<{ give: (confirmed: boolean) => void; passwordOnly: boolean } | null>(null);
  const asking = useRef<Promise<boolean> | null>(null);

  const apply = useCallback((next: UserResponse | null) => {
    setSignedIn(next !== null);
    remember(next);
    setUser(next);
    setCheckingSession(false);
  }, []);

  /** 여러 요청이 한꺼번에 본인 확인을 요구해도 창은 하나만 띄우고 답을 함께 쓴다. */
  const confirmIdentity = useCallback((passwordOnly = false) => {
    asking.current ??= new Promise<boolean>(resolve => setAnswer({ give: resolve, passwordOnly })).finally(() => {
      asking.current = null;
      setAnswer(null);
    });
    return asking.current;
  }, []);

  useEffect(() => {
    setAuthHandlers({
      onSessionEnded: () => {
        apply(null);
        setNotice(ENDED);
      },
      confirmIdentity,
    });
    return () => setAuthHandlers(null);
  }, [apply, confirmIdentity]);

  useEffect(() => {
    const controller = new AbortController();
    const check = (signal?: AbortSignal) => {
      const turn = sessionTurn();
      return api.getSession({ signal }).then(({ user: fresh }) => {
        // 답을 기다리는 사이에 로그인하거나 로그아웃했으면 버린다.
        if (sessionTurn() !== turn) return null;
        apply(fresh ?? null);
        return fresh ?? null;
      });
    };
    // 서버에 닿지 못하면 알고 있던 상태를 그대로 둔다. 요청이 하나라도 거절되면 그때 정리한다.
    check(controller.signal)
      .then(fresh => { if (!fresh && remembered) setNotice(ENDED); })
      .catch(() => undefined)
      .finally(() => { if (!controller.signal.aborted) setCheckingSession(false); });

    // 쿠키는 탭끼리 함께 쓴다. 다른 탭에서 로그아웃하거나 다른 계정으로 로그인하면 이 탭도 따라간다.
    const follow = (event: StorageEvent) => {
      if (event.key !== REMEMBERED_KEY || parseRemembered(event.newValue)?.id === parseRemembered(event.oldValue)?.id) return;
      if (event.newValue === null) apply(null);
      else void check().catch(() => undefined);
    };
    window.addEventListener("storage", follow);
    return () => {
      controller.abort();
      window.removeEventListener("storage", follow);
    };
  }, [apply]);

  // 이메일, 간편 로그인, 2단계 인증이 모두 여기를 지난다. 기록 병합은 이때 한 번만 하고, 실패해도 로그인은 유지한다.
  // 화면은 기록을 옮긴 뒤에 바꾼다. 먼저 바꾸면 다음 화면이 옮기기 전의 기록을 받아 그대로 보여 준다.
  const enter = useCallback(async (res: LoginResponse): Promise<MfaTicket | null> => {
    if (res.status === "MFA_REQUIRED") return res.mfa;
    setSignedIn(true);
    const turn = sessionTurn();
    const synced = await syncGuestData();
    // 옮기는 사이에 다른 탭이 로그아웃하거나 계정을 바꿨으면 그쪽을 따른다.
    if (sessionTurn() !== turn) return null;
    apply(res.user);
    setNotice(synced);
    return null;
  }, [apply]);

  const login = useCallback(async (email: string, password: string) => enter(await api.login(email, password)), [enter]);

  const completeMfa = useCallback(async (ticket: string, code: string) => {
    await enter(await api.completeMfa(ticket, code));
  }, [enter]);

  const signup = useCallback(async (email: string, password: string, name: string, agreements: SignupAgreements) => {
    await api.signup(email, password, name, agreements);
    await login(email, password);
  }, [login]);

  const forgetSession = useCallback((text?: string) => {
    apply(null);
    setNotice(text ? { tone: "good", text } : null);
  }, [apply]);

  /** 쿠키는 서버만 지울 수 있다. 서버에 닿지 못하면 아직 로그인한 상태이므로 그렇게 알린다. */
  const logout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await api.logout();
      forgetSession();
      // 계정이 아니라 이 브라우저에만 남는 기록도 있다. 같은 기기를 쓰는 다음 사람에게 보이지 않게 지운다.
      clearPersonalRecords();
    } catch {
      setNotice({ tone: "danger", text: "로그아웃하지 못했어요. 인터넷 상태를 확인하고 다시 눌러 주세요." });
    } finally {
      setLoggingOut(false);
    }
  }, [forgetSession]);

  const refreshUser = useCallback(async () => {
    const turn = sessionTurn();
    const fresh = await api.getSession().catch(() => null);
    if (!fresh?.user || sessionTurn() !== turn) return;
    remember(fresh.user);
    setUser(fresh.user);
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: user !== null,
    checkingSession,
    can: permission => user?.permissions.includes(permission) ?? false,
    login,
    completeMfa,
    signup,
    completeOAuthLogin: enter,
    logout,
    loggingOut,
    forgetSession,
    refreshUser,
    notice,
    dismissNotice,
  }), [user, checkingSession, login, completeMfa, signup, enter, logout, loggingOut, forgetSession, refreshUser, notice, dismissNotice]);

  return (
    <AuthContext.Provider value={value}>
      {children}
      {answer && <ConfirmIdentity passwordOnly={answer.passwordOnly} onAnswer={answer.give} />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth는 AuthProvider 내부에서만 사용할 수 있습니다.");
  return ctx;
}
