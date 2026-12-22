import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Icon from "../components/Icon";
import LinkedAccountsCard from "../components/LinkedAccountsCard";
import { accountApi } from "../api/account";
import { ApiError, api } from "../api/client";
import { oauthApi, type OAuthIdentities } from "../api/oauth";
import { useAuth } from "../context/AuthContext";
import "../styles/oauth-auth.css";
import "../styles/account-recovery.css";

/**
 * 계정 설정(FR-36). 비밀번호 변경, 간편 로그인 연결, 탈퇴.
 * 탈퇴는 되돌릴 수 없으므로 비밀번호와 확인 체크를 함께 받는다.
 * 비밀번호가 없는 간편 로그인 계정은 서버가 최근 로그인했는지로 본인을 확인한다.
 */
export default function SettingsPage() {
  const { user } = useAuth();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const [identities, setIdentities] = useState<OAuthIdentities | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback((signal?: AbortSignal) => {
    oauthApi.identities(signal)
      .then(result => {
        setIdentities(result);
        setFailed(false);
      })
      .catch(() => {
        if (!signal?.aborted) setFailed(true);
      });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <div className="app-page">
      <Header />
      <main className="practice-main settings-main oauth-settings-main">
        <div className="practice-head">
          <div>
            <span className="eyebrow">계정 설정</span>
            <h1>내 계정</h1>
            {user && (
              <p className="intro-copy">
                {user.name}{user.email && <>, <span className="break-anywhere">{user.email}</span></>}
              </p>
            )}
          </div>
          <Link className="btn btn-secondary btn-small" to="/me">내 학습 허브 →</Link>
        </div>
        {notice && (
          <div className="oauth-callout is-success settings-notice-gap" role="status">
            <span className="oauth-callout-icon"><Icon name="check" size={16} /></span>
            <p className="settings-done">{notice}</p>
          </div>
        )}
        {!identities && !failed && (
          <p role="status" className="settings-loading-row">
            <svg className="oauth-spinner" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
              <path d="M17.5 10a7.5 7.5 0 0 0-7.5-7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>계정 정보를 불러오는 중…</span>
          </p>
        )}
        {failed && (
          <div className="oauth-alert settings-notice-gap" role="alert">
            <span className="oauth-alert-icon"><Icon name="alert" size={16} /></span>
            <div className="oauth-alert-body">
              <p className="error-text">계정 정보를 불러오지 못했습니다.</p>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => load()}>다시 시도</button>
            </div>
          </div>
        )}
        {identities && (
          <>
            <EmailCard />
            <PasswordForm hasPassword={identities.hasPassword} onChanged={load} />
            <LinkedAccountsCard identities={identities} onChanged={load} />
            <WithdrawForm hasPassword={identities.hasPassword} />
          </>
        )}
      </main>
    </div>
  );
}

/** 이메일 확인 상태. 확인해 두면 비밀번호를 잊어도 메일로 다시 정할 수 있다. */
function EmailCard() {
  const { user, refreshUser } = useAuth();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // 다른 탭이나 휴대폰에서 링크를 열었을 수 있으므로 들어올 때 한 번 새로 받는다.
  useEffect(() => { void refreshUser(); }, [refreshUser]);

  if (!user?.email) return null;

  const send = async () => {
    setSending(true);
    setMessage(null);
    try {
      await accountApi.requestEmailVerification();
      setMessage({ ok: true, text: "확인 메일을 보냈습니다. 24시간 안에 메일의 링크를 열어 주세요." });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof ApiError ? e.message : "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요." });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="card settings-card">
      <h2>이메일</h2>
      <div className="email-status">
        <div className="email-status-text">
          <strong className="break-anywhere">{user.email}</strong>
          <span>{user.emailVerified ? "확인을 마친 이메일입니다." : "아직 확인하지 않았습니다. 확인해 두면 비밀번호를 잊어도 다시 정할 수 있습니다."}</span>
        </div>
        {!user.emailVerified && (
          <button type="button" className="btn btn-secondary btn-small" disabled={sending} onClick={() => void send()}>
            {sending ? "보내는 중…" : "확인 메일 보내기"}
          </button>
        )}
      </div>
      {message && <p className={message.ok ? "settings-done" : "error-text"} role={message.ok ? "status" : "alert"}>{message.text}</p>}
    </section>
  );
}

function PasswordForm({ hasPassword, onChanged }: { hasPassword: boolean; onChanged: () => void }) {
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setDone(false);
    if (next.length < 8) return setError("새 비밀번호는 8자 이상이어야 합니다.");
    if (next !== confirm) return setError("새 비밀번호 확인이 일치하지 않습니다.");
    setSaving(true);
    setError(null);
    try {
      await api.changePassword(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError && e.code === "FORBIDDEN" ? "현재 비밀번호가 올바르지 않습니다." : e instanceof Error ? e.message : "바꾸지 못했습니다.");
    } finally {
      setSaving(false);
    }
  };

  if (!hasPassword && !user?.email) {
    return (
      <section className="card settings-card">
        <div className="settings-card-head">
          <h2>비밀번호</h2>
          <span className="oauth-badge">간편 로그인 전용</span>
        </div>
        <div className="oauth-callout">
          <span className="oauth-callout-icon"><Icon name="alert" size={16} /></span>
          <p>이메일이 없는 간편 로그인 계정이라 비밀번호를 만들 수 없습니다. 연결한 간편 로그인으로 이용해 주세요.</p>
        </div>
      </section>
    );
  }

  return (
    <form className="card settings-card" onSubmit={submit} noValidate>
      <div className="settings-card-head">
        <h2>{hasPassword ? "비밀번호 변경" : "비밀번호 만들기"}</h2>
        {!hasPassword && <span className="oauth-badge">비밀번호 미설정</span>}
      </div>
      {!hasPassword && (
        <div className="oauth-callout">
          <span className="oauth-callout-icon"><Icon name="time" size={16} /></span>
          <p>비밀번호를 만들면 이메일로도 로그인할 수 있습니다. 로그인한 지 10분이 지났다면 다시 로그인한 뒤 진행해 주세요.</p>
        </div>
      )}
      <p className="subtle">바꾸면 지금 이 기기만 로그인 상태로 남고, 다른 기기에서는 다시 로그인해야 합니다.</p>
      {hasPassword && (
        <label className="field-label">
          현재 비밀번호
          <input className="field-input" type="password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} required />
        </label>
      )}
      <label className="field-label">
        새 비밀번호(8자 이상)
        <input className="field-input" type="password" autoComplete="new-password" minLength={8} maxLength={64} value={next} onChange={e => setNext(e.target.value)} required />
      </label>
      <label className="field-label">
        새 비밀번호 확인
        <input className="field-input" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required />
      </label>
      {error && <p className="error-text" role="alert">{error}</p>}
      {done && <p className="settings-done" role="status">비밀번호를 저장했습니다. 다른 기기의 로그인은 끊었습니다.</p>}
      <button className="btn btn-primary" type="submit" disabled={saving || (hasPassword && !current) || !next || !confirm}>
        {saving ? "저장하는 중…" : hasPassword ? "비밀번호 바꾸기" : "비밀번호 만들기"}
      </button>
    </form>
  );
}

function WithdrawForm({ hasPassword }: { hasPassword: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = user?.role === "ADMIN";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.withdraw(password);
      // 보호된 화면에서 로그아웃하면 로그인 화면으로 밀려나므로, 홈으로 먼저 옮긴 뒤 로컬 세션을 정리한다.
      // 서버 세션은 탈퇴와 함께 이미 지워졌다.
      navigate("/", { replace: true, state: { notice: "탈퇴했습니다. 그동안의 기록은 모두 지웠습니다." } });
      await logout().catch(() => undefined);
    } catch (e) {
      setError(e instanceof ApiError && e.code === "FORBIDDEN" ? "비밀번호가 올바르지 않습니다." : e instanceof Error ? e.message : "탈퇴하지 못했습니다.");
      setSaving(false);
    }
  };

  return (
    <form className="card settings-card settings-danger" onSubmit={submit} noValidate>
      <h2>탈퇴</h2>
      <div className="settings-withdraw-box">
        <p>탈퇴하면 아래 기록이 모두 지워지며 되돌릴 수 없습니다.</p>
        <ul className="settings-withdraw-list">
          <li>가입 동의 기록, 간편 로그인 연결 정보, 진단 결과</li>
          <li>오늘의 학습과 확인 문제 기록, 복습 일정, 저장한 용어</li>
          <li>차트 복기 기록, 보유 자산 정보, 플랜 등급</li>
          <li>전략 실행 및 차트 작도 기록과 사용량</li>
          <li>커뮤니티에 쓴 글/댓글/대화방 메시지와 남긴 반응</li>
        </ul>
        <p>같은 이메일로는 다시 가입할 수 있습니다.</p>
      </div>
      {isAdmin ? (
        <p className="subtle">
          관리자 계정은 콘텐츠 편집 이력을 남겨야 하므로 여기서 탈퇴할 수 없습니다.
          <br />
          운영자에게 요청하세요.
        </p>
      ) : (
        <>
          {hasPassword ? (
            <label className="field-label">
              비밀번호
              <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
            </label>
          ) : (
            <div className="oauth-callout is-warn">
              <span className="oauth-callout-icon"><Icon name="time" size={16} /></span>
              <p>비밀번호가 없는 계정은 로그인한 지 10분 안에만 탈퇴할 수 있습니다. 시간이 지났다면 로그아웃한 뒤 간편 로그인으로 다시 들어와 주세요.</p>
            </div>
          )}
          <label className="replay-choice">
            <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
            기록이 모두 지워지고 되돌릴 수 없다는 것을 확인했습니다.
          </label>
          {error && <p className="error-text" role="alert">{error}</p>}
          <button className="btn btn-danger" type="submit" disabled={saving || (hasPassword && !password) || !agreed}>
            {saving ? "탈퇴하는 중…" : "탈퇴하기"}
          </button>
        </>
      )}
    </form>
  );
}
