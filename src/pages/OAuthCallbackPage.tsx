import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Icon from "../components/Icon";
import Mascot from "../components/platform/Mascot";
import SignupConsentFields, { NO_CONSENT, isAllAgreed } from "../components/SignupConsentFields";
import {
  clearPendingFlow,
  oauthApi,
  oauthCallbackMessage,
  readPendingFlow,
  type OAuthExchangeResponse,
  type OAuthPendingSignup,
} from "../api/oauth";
import { useAuth } from "../context/AuthContext";
import { OAUTH_SIGNUP_PRIVACY_SUMMARY } from "../content/legal";
import { getSafeRedirectPath } from "../lib/safeRedirect";
import "../styles/oauth-auth.css";

/** 티켓은 한 번만 쓸 수 있으므로 같은 티켓의 교환 요청은 하나로 합친다(개발 모드의 이중 실행 포함). */
let inflight: { ticket: string; result: Promise<OAuthExchangeResponse> } | null = null;

function exchangeOnce(ticket: string, verifier: string): Promise<OAuthExchangeResponse> {
  if (inflight?.ticket !== ticket) inflight = { ticket, result: oauthApi.exchange(ticket, verifier) };
  return inflight.result;
}

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "consent"; signup: OAuthPendingSignup; verifier: string; returnTo: string };

/** 제공자 화면에서 돌아오는 곳. 주소의 #ticket을 로그인으로 바꾸고, 처음 온 사람에게는 동의를 받는다. */
export default function OAuthCallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [hash] = useState(() => new URLSearchParams(window.location.hash.slice(1)));
  const [flow] = useState(readPendingFlow);
  const [view, setView] = useState<View>(() => {
    if (!hash.get("ticket")) return { kind: "error", message: oauthCallbackMessage(hash.get("error")) };
    if (!flow) return { kind: "error", message: "이 창에서 시작한 간편 로그인이 아니에요. 처음부터 다시 시도해 주세요." };
    return { kind: "loading" };
  });

  useEffect(() => {
    // 티켓이 주소와 방문 기록에 남지 않게 바로 지운다.
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname);
    const ticket = hash.get("ticket");
    if (!ticket || !flow) return;
    let active = true;
    const run = async () => {
      try {
        const result = await exchangeOnce(ticket, flow.verifier);
        if (!active) return;
        const returnTo = getSafeRedirectPath(result.returnTo, "/start");
        if (result.status === "CONSENT_REQUIRED" && result.signup) {
          setView({ kind: "consent", signup: result.signup, verifier: flow.verifier, returnTo });
          return;
        }
        clearPendingFlow();
        if (result.status === "LINKED") {
          navigate(returnTo, { replace: true, state: { notice: "간편 로그인을 연결했습니다." } });
          return;
        }
        if (!result.login) throw new Error("로그인 응답이 올바르지 않습니다.");
        await completeOAuthLogin(result.login);
        if (active) navigate(returnTo, { replace: true });
      } catch (e) {
        if (active) setView({ kind: "error", message: e instanceof Error ? e.message : oauthCallbackMessage(null) });
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [hash, flow, completeOAuthLogin, navigate]);

  return (
    <div className="app-page">
      <Header />
      <main className="oauth-callback-main">
        <div className="oauth-callback-shell">
          <div className="oauth-callback-head">
            <span className="oauth-badge is-accent">
              {flow?.mode === "link" ? "계정 연결" : "간편 로그인"}
            </span>
            <h1>{view.kind === "consent" ? "가입 동의" : flow?.mode === "link" ? "간편 로그인 연결" : "로그인"}</h1>
            {view.kind === "loading" && (
              <p>제공자에게서 받은 인증 결과를 안전하게 확인하고 있어요.</p>
            )}
            {view.kind === "consent" && (
              <p>나란을 처음 이용하실 때 한 번만 필수 동의를 받아요.</p>
            )}
          </div>

          {view.kind === "loading" && (
            <section className="card oauth-state-card" aria-busy="true">
              <div className="oauth-state-mascot">
                <Mascot pose="thinking" width={92} />
              </div>
              <p role="status" className="oauth-state-title">
                <svg className="oauth-spinner" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
                  <path d="M17.5 10a7.5 7.5 0 0 0-7.5-7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span>로그인 정보를 확인하는 중…</span>
              </p>
              <p className="oauth-state-desc">잠시만 기다리면 원래 보던 화면으로 바로 이동해요.</p>
              <div className="oauth-state-progress" aria-hidden="true">
                <span className="sk-bar" style={{ width: "100%", height: "100%" }} />
              </div>
            </section>
          )}

          {view.kind === "error" && (
            <section className="card oauth-state-card">
              <div className="oauth-state-mascot">
                <Mascot pose="empty" width={104} />
              </div>
              <span className="oauth-badge is-danger">확인 필요</span>
              <h2 className="oauth-state-title">
                {flow?.mode === "link" ? "간편 로그인 연결을 마치지 못했어요" : "간편 로그인을 마치지 못했어요"}
              </h2>
              <div className="oauth-alert" role="alert">
                <span className="oauth-alert-icon"><Icon name="alert" size={16} /></span>
                <p className="error-text">{view.message}</p>
              </div>
              <div className="oauth-actions">
                {flow?.mode === "link"
                  ? <Link className="btn btn-primary" to="/settings">계정 설정으로</Link>
                  : <Link className="btn btn-primary" to="/login">로그인 화면으로</Link>}
                <Link className="btn btn-secondary" to="/">홈으로</Link>
              </div>
            </section>
          )}

          {view.kind === "consent" && (
            <OAuthSignupForm signup={view.signup} verifier={view.verifier} returnTo={view.returnTo} />
          )}
        </div>
      </main>
    </div>
  );
}

function OAuthSignupForm({ signup, verifier, returnTo }: { signup: OAuthPendingSignup; verifier: string; returnTo: string }) {
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState((signup.nickname ?? "").slice(0, 50));
  const [agreements, setAgreements] = useState(NO_CONSENT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allAgreed = isAllAgreed(agreements);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!allAgreed || !name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const result = await oauthApi.signup(signup.ticket, verifier, name.trim(), agreements);
      if (!result.login) throw new Error("가입 응답이 올바르지 않습니다.");
      clearPendingFlow();
      await completeOAuthLogin(result.login);
      navigate(getSafeRedirectPath(result.returnTo, returnTo), { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "가입하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      setSaving(false);
    }
  };

  return (
    <form className="card oauth-consent-card" onSubmit={submit} aria-busy={saving}>
      <div className="oauth-consent-intro">
        <div className="oauth-consent-intro-copy">
          <span className="oauth-badge">최초 1회 동의</span>
          <h2>처음 오셨네요</h2>
          <p>아래 항목에 동의하고 가입하기를 눌러야 계정이 만들어집니다. 10분 안에 마치지 않으면 처음부터 다시 진행합니다.</p>
        </div>
        <div className="oauth-consent-mascot">
          <Mascot pose="hello" width={76} />
        </div>
      </div>

      {signup.emailConflict && (
        <div className="oauth-callout is-warn" role="status">
          <span className="oauth-callout-icon"><Icon name="alert" size={16} /></span>
          <div className="oauth-callout-body">
            <span className="oauth-callout-title">같은 이메일 계정이 이미 있어요</span>
            <p>
              같은 이메일로 만든 계정이 이미 있습니다. 그 계정을 쓰려면 가입하지 말고{" "}
              <Link to="/login">이메일로 로그인</Link>한 뒤 계정 설정에서 간편 로그인을 연결해 주세요. 그대로 가입하면 이메일 없는 새 계정이 따로 만들어집니다.
            </p>
          </div>
        </div>
      )}

      <div className="oauth-profile-fields">
        <label className="field-label">
          이름
          <input className="field-input" value={name} onChange={e => setName(e.target.value)} placeholder="부를 이름 또는 별명" autoComplete="name" maxLength={50} required />
        </label>
        {signup.email && !signup.emailConflict && (
          <div className="oauth-email-chip">
            <span className="oauth-email-chip-label">연결할 이메일</span>
            <span className="oauth-email-chip-value break-anywhere">{signup.email}</span>
          </div>
        )}
      </div>

      <SignupConsentFields value={agreements} onChange={setAgreements} privacySummary={OAUTH_SIGNUP_PRIVACY_SUMMARY} />

      {error && (
        <div className="oauth-alert" role="alert">
          <span className="oauth-alert-icon"><Icon name="alert" size={16} /></span>
          <p className="error-text">{error}</p>
        </div>
      )}

      <div className="oauth-form-actions">
        <button className="btn btn-primary btn-block" type="submit" disabled={saving || !allAgreed || !name.trim()}>
          {saving ? "처리 중..." : "가입하기"}
        </button>
        <Link className="btn btn-secondary btn-block" to="/login">로그인 화면으로 돌아가기</Link>
      </div>
    </form>
  );
}
