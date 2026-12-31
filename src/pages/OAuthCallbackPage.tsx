import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import MfaStep from "../components/auth/MfaStep";
import NarrowPage from "../components/auth/NarrowPage";
import SignupConsentFields, { NO_CONSENT, isAllAgreed } from "../components/SignupConsentFields";
import Notice from "../components/ui/Notice";
import Spinner from "../components/ui/Spinner";
import {
  clearPendingFlow,
  oauthApi,
  oauthCallbackMessage,
  readPendingFlow,
  type FlowMode,
  type OAuthExchangeResponse,
  type OAuthPendingSignup,
} from "../api/oauth";
import type { MfaTicket } from "../api/types";
import { useAuth } from "../context/AuthContext";
import { OAUTH_SIGNUP_PRIVACY_SUMMARY } from "../content/legal";
import { getSafeRedirectPath } from "../lib/safeRedirect";
import { toSignupError, type SignupErrorNotice } from "../lib/signup";

/** 티켓은 한 번만 쓸 수 있으므로 같은 티켓의 교환 요청은 하나로 합친다(개발 모드의 이중 실행 포함). */
let inflight: { ticket: string; result: Promise<OAuthExchangeResponse> } | null = null;

function exchangeOnce(ticket: string, verifier: string): Promise<OAuthExchangeResponse> {
  if (inflight?.ticket !== ticket) inflight = { ticket, result: oauthApi.exchange(ticket, verifier) };
  return inflight.result;
}

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "mfa"; ticket: MfaTicket; returnTo: string }
  | { kind: "consent"; signup: OAuthPendingSignup; verifier: string; returnTo: string };

const TITLES: Record<FlowMode, { doing: string; failed: string }> = {
  login: { doing: "로그인", failed: "간편 로그인을 마치지 못했어요" },
  link: { doing: "간편 로그인 연결", failed: "간편 로그인을 연결하지 못했어요" },
  reauth: { doing: "본인 확인", failed: "본인 확인을 마치지 못했어요" },
};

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
  const mode = flow?.mode ?? "login";
  const cancelled = hash.get("error") === "OAUTH_CANCELLED";
  /** 그만두거나 실패했을 때 돌아갈 곳 */
  const back = mode === "login" ? { to: "/login", label: "로그인 화면으로" } : { to: "/settings#security", label: "계정 설정으로" };

  useEffect(() => {
    // 취소했으면 이미 다른 화면으로 옮긴 뒤라 그 화면의 주소를 건드리지 않는다.
    if (cancelled) return;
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
        if (result.status === "LINKED" || result.status === "REAUTHENTICATED") {
          const notice = result.status === "LINKED" ? "간편 로그인을 연결했어요." : "본인 확인을 마쳤어요. 하려던 일을 한 번 더 눌러 주세요.";
          navigate(returnTo, { replace: true, state: { notice } });
          return;
        }
        if (!result.login) throw new Error("로그인 정보를 받지 못했어요. 처음부터 다시 시도해 주세요.");
        const needsCode = await completeOAuthLogin(result.login);
        if (!active) return;
        if (needsCode) setView({ kind: "mfa", ticket: needsCode, returnTo });
        else navigate(returnTo, { replace: true });
      } catch (e) {
        if (active) setView({ kind: "error", message: e instanceof Error ? e.message : oauthCallbackMessage(null) });
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [hash, cancelled, flow, completeOAuthLogin, navigate]);

  if (view.kind === "consent") return <OAuthSignupForm signup={view.signup} verifier={view.verifier} returnTo={view.returnTo} />;

  if (view.kind === "mfa") {
    return (
      <NarrowPage title="한 번 더 확인할게요">
        <section className="panel narrow-card">
          <MfaStep
            ticket={view.ticket}
            onDone={() => navigate(view.returnTo, { replace: true })}
            onRestart={message => (message ? setView({ kind: "error", message }) : navigate("/login", { replace: true }))}
          />
        </section>
      </NarrowPage>
    );
  }

  // 본인이 취소한 것은 오류가 아니다. 시작한 화면으로 바로 돌려보낸다.
  if (cancelled) return <Navigate to={back.to} replace />;

  if (view.kind === "error") {
    return (
      <NarrowPage title={TITLES[mode].failed}>
        <section className="panel narrow-card">
          <p role="alert">{view.message}</p>
          <div className="narrow-actions">
            <Link className="btn btn-primary" to={back.to}>{back.label}</Link>
          </div>
        </section>
      </NarrowPage>
    );
  }

  return (
    <NarrowPage title={TITLES[mode].doing}>
      <section className="panel narrow-card" aria-busy="true">
        <p role="status" className="narrow-loading"><Spinner />확인하는 중이에요.</p>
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
  const [error, setError] = useState<SignupErrorNotice | null>(null);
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
      setError(toSignupError(e, "가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.", true));
      setSaving(false);
    }
  };

  /** 이 주소(/oauth/callback)는 이미 티켓을 지워 새로고침하면 오류 화면이 뜬다. 로그인 화면을 새로 열어 바뀐 약관을 다시 받는다. */
  const reloadForUpdatedLegal = () => {
    clearPendingFlow();
    window.location.assign("/login");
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
        {error && (
          <Notice
            tone="danger"
            action={error.needsReload && (
              <button type="button" className="btn btn-secondary btn-small" onClick={reloadForUpdatedLegal}>
                새로고침
              </button>
            )}
          >
            {error.message}
          </Notice>
        )}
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
