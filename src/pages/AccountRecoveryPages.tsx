import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import Header from "../components/Header";
import Icon from "../components/Icon";
import { accountApi } from "../api/account";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { clearLinkToken, readLinkToken } from "../lib/linkToken";
import "../styles/account-recovery.css";

const RESEND_SECONDS = 60;

function Frame({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <div className="app-page">
      <Header />
      <main className="recovery-main">
        <div className="recovery-head">
          <h1>{title}</h1>
          {lead && <p>{lead}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p className="recovery-error" role="alert">
      <Icon name="alert" size={16} />
      <span>{children}</span>
    </p>
  );
}

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}

/** 비밀번호를 잊은 사람에게 재설정 링크를 보낸다. 가입 여부는 화면에서도 알려 주지 않는다. */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState((useLocation().state as { email?: string } | null)?.email ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(seconds => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const send = async (to: string) => {
    setSending(true);
    setError(null);
    try {
      await accountApi.requestPasswordReset(to);
      setSentTo(to);
      setWait(RESEND_SECONDS);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setSending(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(email.trim());
  };

  if (sentTo) {
    return (
      <Frame title="메일을 확인해 주세요">
        <section className="card recovery-card">
          <p role="status">
            <strong className="break-anywhere">{sentTo}</strong>(으)로 가입한 계정이 있다면 몇 분 안에 비밀번호를 다시 정하는 링크가 도착합니다.
          </p>
          <ul className="recovery-notes">
            <li>링크는 30분 동안 한 번만 쓸 수 있습니다.</li>
            <li>메일이 보이지 않으면 스팸함과 입력한 주소를 확인해 주세요.</li>
            <li>카카오나 Google로만 가입했다면 간편 로그인으로 들어와 주세요.</li>
          </ul>
          {error && <ErrorLine>{error}</ErrorLine>}
          <div className="recovery-actions">
            <button type="button" className="btn btn-secondary" disabled={sending || wait > 0} onClick={() => void send(sentTo)}>
              {sending ? "보내는 중…" : wait > 0 ? `다시 보내기 (${wait}초)` : "다시 보내기"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { setSentTo(null); setError(null); }}>이메일 고치기</button>
            <Link className="btn btn-primary" to="/login">로그인 화면으로</Link>
          </div>
        </section>
      </Frame>
    );
  }

  return (
    <Frame title="비밀번호 찾기" lead="가입한 이메일을 적으면 비밀번호를 다시 정하는 링크를 보내 드립니다.">
      <form className="card recovery-card" onSubmit={submit} aria-busy={sending}>
        <label className="field-label">
          이메일
          <input
            className="field-input"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </label>
        {error && <ErrorLine>{error}</ErrorLine>}
        <div className="recovery-actions">
          <button className="btn btn-primary" type="submit" disabled={sending || !email.trim()}>
            {sending ? "보내는 중…" : "재설정 링크 받기"}
          </button>
          <Link className="btn btn-secondary" to="/login">로그인 화면으로</Link>
        </div>
      </form>
    </Frame>
  );
}

/** 메일의 링크로 들어와 새 비밀번호를 정한다. */
export function ResetPasswordPage() {
  const { logout } = useAuth();
  const [token] = useState(readLinkToken);
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(!token);
  const [error, setError] = useState<string | null>(null);

  useEffect(clearLinkToken, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (next.length < 8) return setError("새 비밀번호는 8자 이상이어야 합니다.");
    if (next !== confirm) return setError("두 비밀번호가 서로 다릅니다.");
    setSaving(true);
    setError(null);
    try {
      await accountApi.confirmPasswordReset(token, next);
      // 서버가 모든 세션을 끊었으므로 이 브라우저에 남은 로그인 표시도 지운다.
      await logout().catch(() => undefined);
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError && e.code === "ACCOUNT_LINK_INVALID") setExpired(true);
      else setError(messageOf(e));
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <Frame title="비밀번호를 바꿨습니다">
        <section className="card recovery-card">
          <p role="status">안전을 위해 모든 기기에서 로그아웃했습니다. 새 비밀번호로 다시 로그인해 주세요.</p>
          <div className="recovery-actions"><Link className="btn btn-primary" to="/login">로그인하기</Link></div>
        </section>
      </Frame>
    );
  }

  if (expired) {
    return (
      <Frame title="쓸 수 없는 링크입니다">
        <section className="card recovery-card">
          <p role="alert">시간이 지났거나 이미 사용한 링크입니다. 여러 번 요청했다면 가장 마지막에 온 메일의 링크를 열어 주세요.</p>
          <div className="recovery-actions">
            <Link className="btn btn-primary" to="/forgot-password">링크 다시 받기</Link>
            <Link className="btn btn-secondary" to="/login">로그인 화면으로</Link>
          </div>
        </section>
      </Frame>
    );
  }

  return (
    <Frame title="새 비밀번호 정하기" lead="바꾸면 모든 기기에서 로그아웃됩니다.">
      <form className="card recovery-card" onSubmit={submit} noValidate aria-busy={saving}>
        <label className="field-label">
          새 비밀번호(8자 이상)
          <input className="field-input" type="password" autoComplete="new-password" minLength={8} maxLength={64} value={next} onChange={e => setNext(e.target.value)} required />
        </label>
        <label className="field-label">
          새 비밀번호 확인
          <input className="field-input" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required />
        </label>
        {error && <ErrorLine>{error}</ErrorLine>}
        <div className="recovery-actions">
          <button className="btn btn-primary" type="submit" disabled={saving || !next || !confirm}>
            {saving ? "저장하는 중…" : "비밀번호 바꾸기"}
          </button>
        </div>
      </form>
    </Frame>
  );
}

/** 링크는 한 번만 쓸 수 있으므로 같은 값의 요청은 하나로 합친다(개발 모드의 이중 실행 포함). */
let inflight: { token: string; result: Promise<void> } | null = null;

function verifyOnce(token: string): Promise<void> {
  if (inflight?.token !== token) inflight = { token, result: accountApi.confirmEmailVerification(token) };
  return inflight.result;
}

/** 메일의 링크로 들어와 이메일 확인을 마친다. */
export function VerifyEmailPage() {
  const { isAuthenticated, refreshUser } = useAuth();
  const [token] = useState(readLinkToken);
  const [view, setView] = useState<"checking" | "done" | "invalid" | "failed">(token ? "checking" : "invalid");
  const [error, setError] = useState("");

  useEffect(() => {
    clearLinkToken();
    if (!token) return;
    let active = true;
    verifyOnce(token)
      .then(() => {
        if (active) setView("done");
        return refreshUser();
      })
      .catch(e => {
        if (!active) return;
        setError(messageOf(e));
        setView(e instanceof ApiError && e.code === "ACCOUNT_LINK_INVALID" ? "invalid" : "failed");
      });
    return () => {
      active = false;
    };
  }, [token, refreshUser]);

  if (view === "checking") {
    return (
      <Frame title="이메일 확인">
        <section className="card recovery-card" aria-busy="true"><p role="status">링크를 확인하는 중입니다.</p></section>
      </Frame>
    );
  }

  if (view === "done") {
    return (
      <Frame title="이메일을 확인했습니다">
        <section className="card recovery-card">
          <p role="status">이제 비밀번호를 잊어도 이 이메일로 다시 정할 수 있습니다.</p>
          <div className="recovery-actions">
            {isAuthenticated
              ? <Link className="btn btn-primary" to="/">학습하러 가기</Link>
              : <Link className="btn btn-primary" to="/login">로그인하기</Link>}
          </div>
        </section>
      </Frame>
    );
  }

  return (
    <Frame title={view === "invalid" ? "쓸 수 없는 링크입니다" : "이메일을 확인하지 못했습니다"}>
      <section className="card recovery-card">
        <p role="alert">
          {view === "invalid"
            ? "시간이 지났거나 이미 사용한 링크입니다. 이미 확인을 마쳤다면 그대로 이용하면 됩니다."
            : error}
        </p>
        <div className="recovery-actions">
          <Link className="btn btn-primary" to="/settings">계정 설정에서 확인하기</Link>
          <Link className="btn btn-secondary" to="/">홈으로</Link>
        </div>
      </section>
    </Frame>
  );
}
