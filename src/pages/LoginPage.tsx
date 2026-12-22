import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Brand from "../components/Brand";
import DoranCampusScene from "../components/DoranCampusScene";
import GuestSyncChoiceFields from "../components/GuestSyncChoiceFields";
import Icon from "../components/Icon";
import LoginLiveChart from "../components/LoginLiveChart";
import SignupConsentFields, { NO_CONSENT, isAllAgreed } from "../components/SignupConsentFields";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { readGuestSummary, saveGuestSyncChoice, type GuestSyncChoice } from "../api/guestSync";
import { oauthApi, type OAuthProviderItem } from "../api/oauth";
import { getSafeRedirectPath } from "../lib/safeRedirect";
import { SIGNUP_PRIVACY_SUMMARY } from "../content/legal";
import "../styles/login-refinement.css";
import "../styles/oauth-auth.css";

/** 제공자 단색 아이콘. 다크/라이트 테마에 맞춰 글자색(currentColor)을 따른다. */
function ProviderMark({ id }: { id: string }) {
  switch (id) {
    case "kakao":
      return (
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M10 3C5.8 3 2.5 5.6 2.5 8.8c0 2.1 1.4 3.9 3.5 4.9l-.9 3.1c-.1.3.2.5.5.4l3.6-2.4c.3 0 .5.1.8.1 4.2 0 7.5-2.6 7.5-5.9S14.2 3 10 3Z" />
        </svg>
      );
    case "google":
      return (
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M16.9 10.2c0-.5 0-1-.1-1.5H10v2.8h3.9c-.2.9-.7 1.7-1.5 2.2v1.8h2.4c1.4-1.3 2.1-3.1 2.1-5.3ZM10 17.2c2 0 3.6-.6 4.8-1.7l-2.4-1.8c-.6.4-1.4.7-2.4.7-1.9 0-3.5-1.3-4.1-3H3.5v1.9c1.2 2.4 3.6 3.9 6.5 3.9ZM5.9 11.4c-.1-.4-.2-.9-.2-1.4s.1-1 .2-1.4V6.7H3.5C3 7.7 2.8 8.8 2.8 10s.2 2.3.7 3.3l2.4-1.9ZM10 5.6c1.1 0 2 .4 2.8 1.1l2.1-2.1C13.6 3.5 12 2.8 10 2.8 7.1 2.8 4.7 4.4 3.5 6.7l2.4 1.9c.6-1.7 2.2-3 4.1-3Z" />
        </svg>
      );
    case "naver":
      return (
        <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
          <path d="M12.5 10.5 7.2 3H3v14h4.5V9.5L12.8 17H17V3h-4.5v7.5Z" />
        </svg>
      );
    case "apple":
      return (
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M13.6 10.4c0-1.9 1.5-2.8 1.6-2.9-.9-1.3-2.2-1.5-2.7-1.5-1.1-.1-2.2.7-2.8.7-.6 0-1.5-.7-2.4-.7-1.2 0-2.4.7-3 1.8-1.3 2.3-.3 5.7.9 7.5.6.9 1.3 1.9 2.3 1.8.9 0 1.3-.6 2.4-.6s1.4.6 2.4.6c1 0 1.6-.9 2.2-1.8.7-1 1-2 1-2.1 0 0-1.9-.7-1.9-2.8ZM11.8 4.8c.5-.6.9-1.5.8-2.3-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.4-.8 2.2.8.1 1.6-.4 2.1-1Z" />
        </svg>
      );
    default:
      return <Icon name="user" size={16} />;
  }
}

function SpinnerGlyph() {
  return (
    <svg className="oauth-spinner" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
      <path d="M17.5 10a7.5 7.5 0 0 0-7.5-7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** 제공자 목록을 받기 전이나 받지 못했을 때의 표시. 서버에 키가 있는 제공자만 사용할 수 있게 바뀐다. */
const FALLBACK_PROVIDERS: OAuthProviderItem[] = [
  { id: "kakao", label: "카카오", status: "COMING_SOON" },
  { id: "google", label: "Google", status: "COMING_SOON" },
  { id: "naver", label: "네이버", status: "COMING_SOON" },
  { id: "apple", label: "Apple", status: "COMING_SOON" },
];

export default function LoginPage() {
  const location = useLocation();
  const state = location.state as { from?: string; tab?: string; sessionExpired?: boolean } | null;
  // 상단의 회원가입 버튼으로 들어오면 가입 탭부터 연다.
  const [tab, setTab] = useState<"login" | "signup">(state?.tab === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [focusField, setFocusField] = useState<"idle" | "curious" | "shy">("idle");
  const [socialNotice, setSocialNotice] = useState("");
  const [consent, setConsent] = useState(NO_CONSENT);
  const allAgreed = isAllAgreed(consent);
  const [providers, setProviders] = useState(FALLBACK_PROVIDERS);
  const anyAvailable = providers.some(provider => provider.status === "AVAILABLE");
  const [guestSummary] = useState(readGuestSummary);
  const [guestChoice, setGuestChoice] = useState<GuestSyncChoice>({ daily: guestSummary.daily > 0, wrongNotes: guestSummary.wrongNotes > 0, holdings: false });
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  // 보호된 화면이나 401에서 넘어왔다면 로그인 후 그 화면으로 돌려보낸다. 외부 주소나 /login 재귀 이동은 차단한다.
  const next = getSafeRedirectPath(state?.from, "/start");

  const selectTab = (value: "login" | "signup") => {
    setTab(value);
    setError(null);
    setSocialNotice("");
  };

  useEffect(() => {
    const controller = new AbortController();
    oauthApi.providers(controller.signal)
      .then(result => setProviders(result.providers))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const startSocial = async (provider: OAuthProviderItem) => {
    setError(null);
    if (provider.status !== "AVAILABLE") {
      setSocialNotice(`${provider.label} 간편 로그인은 아직 준비 중입니다. 지금은 이메일로 로그인하거나 가입해 주세요.`);
      return;
    }
    setLoading(true);
    setSocialNotice(`${provider.label} 로그인 화면으로 이동하는 중…`);
    try {
      saveGuestSyncChoice(guestChoice);
      await oauthApi.start(provider.id, next);
    } catch (err) {
      setSocialNotice("");
      setError(err instanceof Error ? err.message : "간편 로그인을 시작하지 못했습니다.");
    } finally {
      // 이동에 성공해도 푼다. 제공자 화면에서 뒤로 오면 이 상태 그대로 복원될 수 있다.
      setLoading(false);
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (tab === "signup" && !allAgreed) {
      setError("필수 항목에 모두 동의해야 가입할 수 있어요.");
      return;
    }
    setLoading(true);
    try {
      saveGuestSyncChoice(guestChoice);
      if (tab === "login") {
        await login(email, password);
      } else {
        // 서버가 동의 항목을 약관, 처리방침 버전, 동의 시각과 함께 기록한다(user_consents). 하나라도 빠지면 400이다.
        await signup(email, password, name, consent);
      }
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <aside className="login-aside" aria-label="나란 금융 학습">
        <div className="login-aside-top"><Brand /></div>
        <div className="login-aside-copy">
          <span className="login-room-label">나의 금융 공부방</span>
          <h2>함께 읽고,<br />하나씩 알아가요.</h2>
          <p>주식과 채권의 기초부터 낯선 금융 용어까지.<br />오늘도 내 속도로, 한 페이지부터 시작해요.</p>
          <div className="login-trust-card">
            <span className="login-trust-badge">최소 정보 원칙</span>
            <p>실명 인증, 전화번호, 주소, 계좌번호, 마케팅 수신을 요구하지 않습니다.</p>
          </div>
        </div>
        <div className="login-campus-wrap">
          <DoranCampusScene mood={error ? "error" : focusField} />
        </div>
        <div className="login-aside-note"><Icon name="check" size={14} />기초 개념<span />용어 노트<span />나의 학습 기록</div>
      </aside>

      <main className="login-main">
        <div className="login-main-top">
          <div className="login-mobile-brand"><Brand compact /></div>
          <Link to="/" className="login-back">← 홈으로</Link>
        </div>
        <form className={`login-form${tab === "signup" ? " is-signup" : ""}`} onSubmit={submit} aria-busy={loading}>
          <div className="login-form-heading">
            <LoginLiveChart />
            <h1>{tab === "login" ? "다시 만나 반가워요" : "첫 공부를 함께해요"}</h1>
            <p>{tab === "login" ? "배우던 내용을 이어서 살펴봐요." : "계정을 만들고 나만의 학습 기록을 남겨요."}</p>
          </div>

          <div className="login-tabs" aria-label="계정 접속 방법">
            <button type="button" aria-pressed={tab === "login"} onClick={() => selectTab("login")}>로그인</button>
            <button type="button" aria-pressed={tab === "signup"} onClick={() => selectTab("signup")}>회원가입</button>
          </div>

          <div className="login-mobile-trust">
            <span className="login-trust-badge">최소 정보 원칙</span>
            <span>실명 인증, 전화번호, 주소, 계좌번호, 마케팅 수신 미요구</span>
          </div>

          <div className="login-fields">
            {tab === "signup" && (
              <div>
                <label className="field-label" htmlFor="login-name">이름</label>
                <input
                  id="login-name"
                  className="field-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={() => setFocusField("curious")}
                  onBlur={() => setFocusField("idle")}
                  placeholder="부를 이름 또는 별명"
                  autoComplete="name"
                  required
                />
              </div>
            )}
            <div>
              <label className="field-label" htmlFor="login-email">이메일</label>
              <input
                id="login-email"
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
            </div>
            <div>
              <label className="field-label" htmlFor="login-password">비밀번호</label>
              <input
                id="login-password"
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
              {tab === "login" && (
                <Link className="login-forgot" to="/forgot-password" state={{ email }}>비밀번호를 잊으셨나요?</Link>
              )}
            </div>
          </div>

          {tab === "signup" && (
            <SignupConsentFields value={consent} onChange={setConsent} privacySummary={SIGNUP_PRIVACY_SUMMARY} />
          )}

          <GuestSyncChoiceFields summary={guestSummary} value={guestChoice} onChange={setGuestChoice} />

          {state?.sessionExpired && !error && tab === "login" && (
            <div className="login-session-notice" role="status">로그인 세션이 만료되었어요. 다시 로그인해 주세요.</div>
          )}

          {error && (
            <div className="oauth-alert" role="alert">
              <span className="oauth-alert-icon"><Icon name="alert" size={16} /></span>
              <span className="error-text">{error}</span>
            </div>
          )}

          <button className="btn btn-primary btn-block" type="submit" disabled={loading || (tab === "signup" && !allAgreed)}>
            {loading ? "처리 중..." : tab === "login" ? "로그인" : "가입하기"}
          </button>

          {/* 가입 탭에서는 위의 탭으로 충분해 전환 문구를 숨기고 높이를 아낀다. */}
          {tab === "login" && <p className="login-switch">
            아직 메이트가 아니신가요?{" "}
            <a href="#signup" onClick={(event) => { event.preventDefault(); selectTab("signup"); }}>회원가입</a>
          </p>}
          {/* 가입 탭은 동의 항목이 늘어나 데스크톱 한 화면에 담기 위해 간편 로그인을 보여 주지 않는다. 처음 온 사람도 로그인 탭에서 시작한다. */}
          {tab === "login" && <section className="login-social" aria-labelledby="login-social-title">
            <div className="login-social-head">
              <p className="login-social-title" id="login-social-title">
                간편 로그인
                {!anyAvailable && <span className="soon-badge">준비 중</span>}
              </p>
              <p className="login-social-caption">식별자와 별명, 동의한 경우 이메일만 받아요</p>
            </div>
            <div className="login-social-list">
              {providers.map((provider) => {
                const available = provider.status === "AVAILABLE";
                const pending = loading && socialNotice === `${provider.label} 로그인 화면으로 이동하는 중…`;
                const stateClass = pending ? "is-pending" : available ? "is-available" : "is-soon";
                return (
                  <button
                    key={provider.id}
                    type="button"
                    className={`oauth-provider-btn ${stateClass}`}
                    data-provider={provider.id}
                    aria-disabled={available ? undefined : "true"}
                    aria-busy={pending || undefined}
                    aria-label={
                      pending
                        ? `${provider.label} 로그인 화면으로 이동하는 중`
                        : available
                          ? `${provider.label}로 로그인`
                          : `${provider.label} 로그인 (준비 중)`
                    }
                    disabled={loading}
                    onClick={() => void startSocial(provider)}
                  >
                    <span className="oauth-provider-main">
                      <span className="oauth-provider-mark">
                        {pending ? <SpinnerGlyph /> : <ProviderMark id={provider.id} />}
                      </span>
                      <span className="oauth-provider-name">{provider.label}</span>
                    </span>
                    {pending && <span className="oauth-provider-state">이동 중</span>}
                    {!available && <span className="oauth-provider-state">준비 중</span>}
                  </button>
                );
              })}
            </div>
            {socialNotice && (
              <p
                className={`login-social-status${loading && socialNotice.includes("이동하는 중") ? " is-pending" : ""}`}
                role="status"
              >
                {loading && socialNotice.includes("이동하는 중") ? <SpinnerGlyph /> : <Icon name="alert" size={15} />}
                <span>{socialNotice}</span>
              </p>
            )}
          </section>}
        </form>
      </main>
    </div>
  );
}
