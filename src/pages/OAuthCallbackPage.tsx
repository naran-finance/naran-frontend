import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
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
      <main className="practice-main settings-main">
        <div className="practice-head">
          <div>
            <span className="eyebrow">간편 로그인</span>
            <h1>{view.kind === "consent" ? "가입 동의" : flow?.mode === "link" ? "간편 로그인 연결" : "로그인"}</h1>
          </div>
        </div>
        {view.kind === "loading" && <p role="status" className="subtle">로그인 정보를 확인하는 중…</p>}
        {view.kind === "error" && (
          <div className="card settings-card">
            <p className="error-text" role="alert">{view.message}</p>
            {flow?.mode === "link"
              ? <Link className="btn btn-primary" to="/settings">계정 설정으로</Link>
              : <Link className="btn btn-primary" to="/login">로그인 화면으로</Link>}
          </div>
        )}
        {view.kind === "consent" && (
          <OAuthSignupForm signup={view.signup} verifier={view.verifier} returnTo={view.returnTo} />
        )}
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
    <form className="card settings-card" onSubmit={submit} aria-busy={saving}>
      <h2>처음 오셨네요</h2>
      <p className="subtle">아래 항목에 동의하고 가입하기를 눌러야 계정이 만들어집니다. 10분 안에 마치지 않으면 처음부터 다시 진행합니다.</p>
      {signup.emailConflict && (
        <p role="status">
          같은 이메일로 만든 계정이 이미 있습니다. 그 계정을 쓰려면 가입하지 말고{" "}
          <Link to="/login">이메일로 로그인</Link>한 뒤 계정 설정에서 간편 로그인을 연결해 주세요. 그대로 가입하면 이메일 없는 새 계정이 따로 만들어집니다.
        </p>
      )}
      <label className="field-label">
        이름
        <input className="field-input" value={name} onChange={e => setName(e.target.value)} placeholder="부를 이름 또는 별명" autoComplete="name" maxLength={50} required />
      </label>
      {signup.email && !signup.emailConflict && (
        <p className="subtle">이메일: <span className="break-anywhere">{signup.email}</span></p>
      )}
      <SignupConsentFields value={agreements} onChange={setAgreements} privacySummary={OAUTH_SIGNUP_PRIVACY_SUMMARY} />
      {error && <p className="error-text" role="alert">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={saving || !allAgreed || !name.trim()}>
        {saving ? "처리 중..." : "가입하기"}
      </button>
    </form>
  );
}
