import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ApiError, api, getToken, setToken, setUnauthorizedHandler, type SignupAgreements } from "../api/client";
import { syncGuestData } from "../api/guestSync";
import type { LoginResponse, UserResponse } from "../api/types";
import { formatReturnPath } from "../lib/safeRedirect";

const USER_KEY = "finmate.user";

interface AuthContextValue {
  user: UserResponse | null;
  isAuthenticated: boolean;
  checkingSession: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string, agreements: SignupAgreements) => Promise<void>;
  /** 간편 로그인 교환이나 가입이 끝난 뒤 받은 로그인 응답으로 세션을 시작한다. */
  completeOAuthLogin: (login: LoginResponse) => Promise<void>;
  logout: () => Promise<void>;
  /** 이메일 확인처럼 서버에서 바뀐 내 정보를 다시 받는다. 실패하면 지금 정보를 그대로 둔다. */
  refreshUser: () => Promise<void>;
  /** 비회원 기록을 옮긴 결과 안내. 없으면 null. */
  guestSyncNotice: string | null;
  dismissGuestSyncNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredUser(): UserResponse | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserResponse;
  } catch {
    return null;
  }
}

function saveStoredUser(user: UserResponse | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    /* 저장소를 쓸 수 없는 환경에서도 현재 탭 상태는 정상 동작한다. */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(() => (getToken() ? loadStoredUser() : null));
  const [checkingSession, setCheckingSession] = useState(() => !!getToken());
  const [guestSyncNotice, setGuestSyncNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);

  useLayoutEffect(() => {
    locationRef.current = location;
  }, [location]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      saveStoredUser(null);
      setUser(null);
      setCheckingSession(false);
      const currentLocation = locationRef.current;
      if (currentLocation.pathname !== "/login") {
        const from = formatReturnPath(currentLocation, "/start");
        navigate("/login", { replace: true, state: { from, sessionExpired: true } });
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      saveStoredUser(null);
      return;
    }
    let current = true;
    const controller = new AbortController();
    api
      .getMe({ skipAuthHandler: true, signal: controller.signal })
      .then(freshUser => {
        if (!current || getToken() !== token) return;
        saveStoredUser(freshUser);
        setUser(freshUser);
      })
      .catch(err => {
        if (!current || getToken() !== token) return;
        // 5xx, 네트워크 오류, 타임아웃 등 일시 장애는 저장된 세션을 지우지 않고 401일 때만 정리한다.
        if (err instanceof ApiError && err.status === 401) {
          setToken(null);
          saveStoredUser(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (current) setCheckingSession(false);
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, []);

  // 로그인, 가입, 간편 로그인이 모두 여기를 지난다. 기록 병합은 이때 한 번만 하고, 실패해도 로그인은 유지한다.
  const establishSession = useCallback(async (res: LoginResponse) => {
    setToken(res.accessToken);
    saveStoredUser(res.user);
    setUser(res.user);
    setCheckingSession(false);
    const notice = await syncGuestData();
    if (getToken() === res.accessToken) setGuestSyncNotice(notice);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => establishSession(await api.login(email, password)),
    [establishSession],
  );

  const signup = useCallback(
    async (email: string, password: string, name: string, agreements: SignupAgreements) => {
      await api.signup(email, password, name, agreements);
      await login(email, password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    const token = getToken();
    try {
      if (token) await api.logout();
    } finally {
      if (getToken() === token) {
        setToken(null);
        saveStoredUser(null);
        setUser(null);
        setCheckingSession(false);
        setGuestSyncNotice(null);
      }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const fresh = await api.getMe({ skipAuthHandler: true }).catch(() => null);
    if (!fresh || getToken() !== token) return;
    saveStoredUser(fresh);
    setUser(fresh);
  }, []);

  const dismissGuestSyncNotice = useCallback(() => setGuestSyncNotice(null), []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user && !!getToken(),
      checkingSession,
      login,
      signup,
      completeOAuthLogin: establishSession,
      logout,
      refreshUser,
      guestSyncNotice,
      dismissGuestSyncNotice,
    }),
    [user, checkingSession, login, signup, establishSession, logout, refreshUser, guestSyncNotice, dismissGuestSyncNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth는 AuthProvider 내부에서만 사용할 수 있습니다.");
  return ctx;
}
