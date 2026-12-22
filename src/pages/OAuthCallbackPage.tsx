import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import NarrowPage from "../components/auth/NarrowPage";
import SignupConsentFields, { NO_CONSENT, isAllAgreed } from "../components/SignupConsentFields";
import Notice from "../components/ui/Notice";
import Spinner from "../components/ui/Spinner";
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
  const linking = flow?.mode === "link";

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
        const returnTo = getSafeRedirectPath(result.returnTo);
        if (result.status === "CONSENT_REQUIRED" && result.signup) {
          setView({ kind: "consent", signup: result.signup, verifier: flow.verifier, returnTo });
          return;
        }
        clearPendingFlow();
        if (result.status === "LINKED") {
          navigate(returnTo, { replace: true, state: { notice: "간편 로그인을 연결했어요." } });
          return;
        }
        if (!result.login) throw new Error("로그인 정보를 받지 못했어요. 처음부터 다시 시도해 주세요.");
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

  if (view.kind === "consent") return <OAuthSignupForm signup={view.signup} verifier={view.verifier} returnTo={view.returnTo} />;

  // 본인이 취소한 것은 오류가 아니다. 시작한 화면으로 바로 돌려보낸다.
  if (hash.get("error") === "OAUTH_CANCELLED") return <Navigate to={linking ? "/settings" : "/login"} replace />;

  if (view.kind === "error") {
    return (
      <NarrowPage title={linking ? "간편 로그인을 연결하지 못했어요" : "간편 로그인을 마치지 못했어요"}>
        <section className="panel narrow-card">
          <p role="alert">{view.message}</p>
          <div className="narrow-actions">
            <Link className="btn btn-primary" to={linking ? "/settings" : "/login"}>{linking ? "계정 설정으로" : "로그인 화면으로"}</Link>
          </div>
        </section>
      </NarrowPage>
    );
  }

  return (
    <NarrowPage title={linking ? "간편 로그인 연결" : "로그인"}>
      <section className="panel narrow-card" aria-busy="true">
        <p role="status" className="narrow-loading"><Spinner />로그인 정보를 확인하는 중이에요.</p>
      </section>
    </NarrowPage>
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
      if (!result.login) throw new Error("가입 결과를 받지 못했어요. 처음부터 다시 시도해 주세요.");
      clearPendingFlow();
      await completeOAuthLogin(result.login);
      navigate(getSafeRedirectPath(result.returnTo, returnTo), { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      setSaving(false);
    }
  };

  return (
    <NarrowPage title="처음 오셨네요" lead="부를 이름을 정하고 동의하면 바로 시작할 수 있어요. 10분이 지나면 처음부터 다시 해야 해요.">
      <form className="panel narrow-card" onSubmit={submit} aria-busy={saving}>
        {signup.emailConflict && (
          <Notice tone="warn">
            같은 이메일로 만든 계정이 이미 있어요. 그 계정을 쓰려면 여기서 가입하지 말고 <Link to="/login">이메일로 로그인</Link>한 뒤
            계정 설정에서 연결해 주세요. 그대로 가입하면 이메일 없는 새 계정이 따로 만들어져요.
          </Notice>
        )}
        <label>
          <span className="field-label">이름</span>
          <input className="field-input" value={name} onChange={e => setName(e.target.value)} placeholder="부를 이름 또는 별명" autoComplete="nickname" maxLength={50} required />
        </label>
        {signup.email && !signup.emailConflict && (
          <p className="narrow-fact"><span>이메일</span><span className="break-anywhere">{signup.email}</span></p>
        )}
        <SignupConsentFields value={agreements} onChange={setAgreements} privacySummary={OAUTH_SIGNUP_PRIVACY_SUMMARY} />
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="narrow-actions">
          <button className="btn btn-primary" type="submit" disabled={saving || !allAgreed || !name.trim()}>
            {saving ? "가입하는 중…" : "가입하기"}
          </button>
          <Link className="btn btn-secondary" to="/login">로그인 화면으로</Link>
        </div>
      </form>
    </NarrowPage>
  );
}
