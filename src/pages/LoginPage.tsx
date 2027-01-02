import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Brand from "../components/Brand";
import DoranCampusScene from "../components/DoranCampusScene";
import GuestSyncChoiceFields from "../components/GuestSyncChoiceFields";
import Icon from "../components/Icon";
import LiveChart from "../components/LiveChart";
import SignupConsentFields, { NO_CONSENT, isAllAgreed } from "../components/SignupConsentFields";
import MfaStep from "../components/auth/MfaStep";
import SocialLogin from "../components/auth/SocialLogin";
import WakeNotice from "../components/shell/WakeNotice";
import Notice from "../components/ui/Notice";
import { useAuth } from "../context/AuthContext";
import { readGuestSummary, saveGuestSyncChoice, type GuestSyncChoice } from "../api/guestSync";
import { oauthApi, type OAuthProviderItem } from "../api/oauth";
import type { MfaTicket } from "../api/types";
import { getSafeRedirectPath } from "../lib/safeRedirect";
import { toSignupError, type SignupErrorNotice } from "../lib/signup";
import { track } from "../lib/usage";
import { FEATURES } from "../content/features";
import { SIGNUP_PRIVACY_SUMMARY } from "../content/legal";
import "../styles/auth.css";

/** 이메일 가입을 받지 않는 배포에서는 처음 온 사람과 다시 온 사람이 같은 단추를 누른다. */
const HEADINGS = {
  login: { title: "다시 만나 반가워요", lead: "배우던 내용을 이어서 살펴봐요." },
  signup: { title: "첫 공부를 함께해요", lead: "이메일과 별명이면 충분해요. 실명과 계좌번호는 묻지 않아요." },
  social: { title: "간편하게 시작해요", lead: "처음이면 별명만 정하면 돼요. 이메일, 전화번호, 실명은 받지 않아요." },
  email: { title: "이메일로 로그인", lead: "이메일로 만든 운영자 계정만 쓸 수 있어요." },
};

export default function LoginPage() {
  const location = useLocation();
  const state = location.state as { from?: string; tab?: string } | null;
  // 상단의 회원가입 버튼으로 들어오면 가입 탭부터 연다.
  const [tab, setTab] = useState<"login" | "signup">(state?.tab === "signup" && FEATURES.emailSignup ? "signup" : "login");
  /** 이메일 칸을 보여 줄지. 간편 로그인만 받는 배포에서는 운영자가 아래 단추로 연다. */
  const [byEmail, setByEmail] = useState(FEATURES.emailSignup);
  const heading = HEADINGS[FEATURES.emailSignup ? tab : byEmail ? "email" : "social"];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<SignupErrorNotice | null>(null);
  const [loading, setLoading] = useState(false);
  const [focusField, setFocusField] = useState<"idle" | "curious" | "shy">("idle");
  const [consent, setConsent] = useState(NO_CONSENT);
  const allAgreed = isAllAgreed(consent);
  const [guestSummary] = useState(readGuestSummary);
  const [guestChoice, setGuestChoice] = useState<GuestSyncChoice>({ daily: guestSummary.daily > 0, wrongNotes: guestSummary.wrongNotes > 0, unsureTerms: guestSummary.unsureTerms > 0, bookmarks: guestSummary.bookmarks > 0, holdings: false });
  /** 비밀번호는 맞았고 인증 앱의 코드를 기다리는 중 */
  const [mfa, setMfa] = useState<MfaTicket | null>(null);
  const { login, signup, notice, isAuthenticated, checkingSession } = useAuth();
  const navigate = useNavigate();
  const title = useRef<HTMLHeadingElement>(null);
  // 다른 화면에서 옮겨 왔으면 제목부터 읽게 한다. 이 화면은 공용 틀 밖이라 틀이 초점을 옮겨 주지 않는다. 주소로 바로 열었으면 그대로 둔다.
  const [moved] = useState(location.key !== "default");
  useEffect(() => {
    if (moved) title.current?.focus({ preventScroll: true });
  }, [moved]);
  // 보호된 화면이나 401에서 넘어왔다면 로그인 후 그 화면으로 돌려보낸다. 외부 주소나 /login 재귀 이동은 차단한다.
  const next = getSafeRedirectPath(state?.from);

  const selectTab = (value: "login" | "signup") => {
    setTab(value);
    setError(null);
    if (value === "signup" && tab !== "signup") track("signup_view", { from: "/login" });
  };

  /** 제공자 화면으로 떠나기 전에 옮길 기록을 적어 둔다. 돌아온 화면이 이 선택을 읽는다. */
  const startSocial = async (provider: OAuthProviderItem) => {
    setError(null);
    try {
      saveGuestSyncChoice(guestChoice);
      await oauthApi.start(provider.id, next);
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : "간편 로그인을 시작하지 못했어요.", needsReload: false });
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (tab === "signup" && !allAgreed) {
      setError({ message: "필수 항목에 모두 동의해야 가입할 수 있어요.", needsReload: false });
      return;
    }
    setLoading(true);
    try {
      saveGuestSyncChoice(guestChoice);
      if (tab === "login") {
        const ticket = await login(email, password);
        if (ticket) {
          setPassword("");
          return setMfa(ticket);
        }
      } else {
        // 화면이 보여 준 약관, 처리방침 버전과 동의 항목을 함께 보낸다. 서버 버전과 다르면 409(LEGAL_VERSION_CHANGED), 필수 동의가 빠지면 400이다.
        await signup(email, password, name, consent);
      }
      navigate(next, { replace: true });
    } catch (err) {
      setError(toSignupError(err, "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요."));
    } finally {
      setLoading(false);
    }
  };

  // 이미 로그인했으면 로그인 칸을 보여 주지 않는다.
  if (isAuthenticated && !checkingSession) return <Navigate to={next} replace />;

  return (
    <div className="login-shell">
      <aside className="login-aside" aria-label="나란 금융 학습">
        <Brand />
        <p className="login-aside-title">함께 읽고,<br />하나씩 알아가요.</p>
        <p>주식과 채권의 기초부터 낯선 금융 용어까지, 하루 5문제로 시작해요.</p>
        <div className="login-scene">
          <DoranCampusScene mood={error ? "error" : focusField} />
        </div>
      </aside>

      <main className="login-main">
        <div className="login-main-top">
          <div className="login-mobile-brand"><Brand /></div>
          <Link to="/" className="login-back"><Icon name="prev" size={18} />홈으로</Link>
        </div>
        {mfa ? (
          <div className="login-form">
            <div className="login-form-heading">
              <h1>한 번 더 확인할게요</h1>
            </div>
            <MfaStep ticket={mfa} onDone={() => navigate(next, { replace: true })} onRestart={message => { setMfa(null); setError(message ? { message, needsReload: false } : null); }} />
          </div>
        ) : (
          <form className="login-form" onSubmit={submit} aria-busy={loading}>
            <div className="login-form-heading">
              <LiveChart className="login-chart" />
              <h1 ref={title} tabIndex={-1}>{heading.title}</h1>
              <p>{heading.lead}</p>
            </div>

            {FEATURES.emailSignup && (
              <div className="login-tabs" aria-label="계정 접속 방법">
                <button type="button" aria-pressed={tab === "login"} onClick={() => selectTab("login")}>로그인</button>
                <button type="button" aria-pressed={tab === "signup"} onClick={() => selectTab("signup")}>회원가입</button>
              </div>
            )}

            {notice?.signIn && !error && tab === "login" && <Notice tone="warn">{notice.text}</Notice>}

            {(FEATURES.emailSignup || !byEmail) && <SocialLogin disabled={loading} onStart={startSocial} only={!FEATURES.emailSignup} />}

            {byEmail && <div className="login-fields">
              {tab === "signup" && (
                <label>
                  <span className="field-label">이름</span>
                  <input
                    className="field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onFocus={() => setFocusField("curious")}
                    onBlur={() => setFocusField("idle")}
                    placeholder="부를 이름 또는 별명"
                    autoComplete="nickname"
                    required
                  />
                </label>
              )}
              <label>
                <span className="field-label">이메일</span>
                <input
                  className="field-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusField("curious")}
                  onBlur={() => setFocusField("idle")}
                  placeholder="you@example.com"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                <span className="field-label">비밀번호</span>
                <input
                  className="field-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusField("shy")}
                  onBlur={() => setFocusField("idle")}
                  placeholder="8자 이상"
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  minLength={8}
                  required
                />
              </label>
            </div>}

            {tab === "signup" && (
              <SignupConsentFields value={consent} onChange={setConsent} privacySummary={SIGNUP_PRIVACY_SUMMARY} />
            )}

            <GuestSyncChoiceFields summary={guestSummary} value={guestChoice} onChange={setGuestChoice} />

            {error && (
              <Notice
                tone="danger"
                action={error.needsReload && (
                  <button type="button" className="btn btn-secondary btn-small" onClick={() => window.location.reload()}>
                    새로고침
                  </button>
                )}
              >
                {error.message}
              </Notice>
            )}

            {byEmail && (
              <button className="btn btn-primary btn-block" type="submit" disabled={loading || (tab === "signup" && !allAgreed)}>
                {loading ? "처리하는 중…" : tab === "login" ? "로그인" : "가입하기"}
              </button>
            )}

            {!FEATURES.emailSignup && (
              <button type="button" className="login-other" onClick={() => { setError(null); setByEmail(!byEmail); }}>
                {byEmail ? "간편 로그인으로 돌아가기" : "운영자 로그인"}
              </button>
            )}
            {FEATURES.emailSignup && tab === "login" && <Link className="login-forgot" to="/forgot-password" state={{ email }}>비밀번호를 잊으셨나요?</Link>}
          </form>
        )}
      </main>
      <WakeNotice />
    </div>
  );
}
