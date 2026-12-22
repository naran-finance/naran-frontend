import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import NarrowPage from "../components/auth/NarrowPage";
import Notice from "../components/ui/Notice";
import { accountApi } from "../api/account";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { clearLinkToken, readLinkToken } from "../lib/linkToken";

const RESEND_SECONDS = 60;

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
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
      <NarrowPage title="메일을 확인해 주세요">
        <section className="panel narrow-card">
          <p role="status">
            <strong className="break-anywhere">{sentTo}</strong> 주소로 가입한 계정이 있다면 몇 분 안에 비밀번호를 다시 정하는 링크가 도착해요.
          </p>
          <ul className="narrow-list">
            <li>링크는 30분 동안 한 번만 쓸 수 있어요.</li>
            <li>메일이 보이지 않으면 스팸함과 입력한 주소를 확인해 주세요.</li>
            <li>카카오나 Google로만 가입했다면 간편 로그인으로 들어와 주세요.</li>
          </ul>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="narrow-actions">
            <button type="button" className="btn btn-secondary" disabled={sending || wait > 0} onClick={() => void send(sentTo)}>
              {sending ? "보내는 중…" : wait > 0 ? `다시 보내기 (${wait}초)` : "다시 보내기"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { setSentTo(null); setError(null); }}>이메일 고치기</button>
            <Link className="btn btn-primary" to="/login">로그인 화면으로</Link>
          </div>
        </section>
      </NarrowPage>
    );
  }

  return (
    <NarrowPage title="비밀번호 찾기" lead="가입한 이메일을 적으면 비밀번호를 다시 정하는 링크를 보내 드려요.">
      <form className="panel narrow-card" onSubmit={submit} aria-busy={sending}>
        <label>
          <span className="field-label">이메일</span>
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
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="narrow-actions">
          <button className="btn btn-primary" type="submit" disabled={sending || !email.trim()}>
            {sending ? "보내는 중…" : "재설정 링크 받기"}
          </button>
          <Link className="btn btn-secondary" to="/login">로그인 화면으로</Link>
        </div>
      </form>
    </NarrowPage>
  );
}

/** 메일의 링크로 들어와 새 비밀번호를 정한다. */
export function ResetPasswordPage() {
  const { forgetSession } = useAuth();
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
    if (next.length < 8) return setError("새 비밀번호는 8자 이상이어야 해요.");
    if (next !== confirm) return setError("두 비밀번호가 서로 달라요.");
    setSaving(true);
    setError(null);
    try {
      await accountApi.confirmPasswordReset(token, next);
      // 서버가 모든 세션을 끊었으므로 이 브라우저에 남은 로그인 표시도 지운다.
      forgetSession();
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
      <NarrowPage title="비밀번호를 바꿨어요">
        <section className="panel narrow-card">
          <p role="status">안전을 위해 모든 기기에서 로그아웃했어요. 새 비밀번호로 다시 로그인해 주세요.</p>
          <div className="narrow-actions"><Link className="btn btn-primary" to="/login">로그인하기</Link></div>
        </section>
      </NarrowPage>
    );
  }

  if (expired) {
    return (
      <NarrowPage title="쓸 수 없는 링크예요">
        <section className="panel narrow-card">
          <p role="alert">시간이 지났거나 이미 쓴 링크예요. 여러 번 요청했다면 가장 마지막에 온 메일의 링크를 열어 주세요.</p>
          <div className="narrow-actions">
            <Link className="btn btn-primary" to="/forgot-password">링크 다시 받기</Link>
            <Link className="btn btn-secondary" to="/login">로그인 화면으로</Link>
          </div>
        </section>
      </NarrowPage>
    );
  }

  return (
    <NarrowPage title="새 비밀번호 정하기" lead="바꾸면 모든 기기에서 로그아웃돼요.">
      <form className="panel narrow-card" onSubmit={submit} noValidate aria-busy={saving}>
        <label>
          <span className="field-label">새 비밀번호(8자 이상)</span>
          <input className="field-input" type="password" autoComplete="new-password" minLength={8} maxLength={64} value={next} onChange={e => setNext(e.target.value)} required />
        </label>
        <label>
          <span className="field-label">새 비밀번호 확인</span>
          <input className="field-input" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required />
        </label>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="narrow-actions">
          <button className="btn btn-primary" type="submit" disabled={saving || !next || !confirm}>
            {saving ? "저장하는 중…" : "비밀번호 바꾸기"}
          </button>
        </div>
      </form>
    </NarrowPage>
  );
}

/**
 * 메일의 링크로 들어와 이메일 확인을 마친다. 열기만 해도 끝나게 두면, 남이 내 이메일로 가입했을 때 메일을 열어 본 것만으로(또는 메일
 * 서비스가 링크를 미리 열어 보기만 해도) 그 계정이 내 것으로 확인된다. 그래서 단추를 눌러야 끝난다.
 */
export function VerifyEmailPage() {
  const { isAuthenticated, refreshUser } = useAuth();
  const [token] = useState(readLinkToken);
  const [view, setView] = useState<"ask" | "done" | "invalid" | "failed">(token ? "ask" : "invalid");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  useEffect(clearLinkToken, []);

  const confirm = async () => {
    if (!token) return;
    setChecking(true);
    try {
      await accountApi.confirmEmailVerification(token);
      setView("done");
      await refreshUser();
    } catch (e) {
      setError(messageOf(e));
      setView(e instanceof ApiError && e.code === "ACCOUNT_LINK_INVALID" ? "invalid" : "failed");
    } finally {
      setChecking(false);
    }
  };

  if (view === "ask") {
    return (
      <NarrowPage title="나란에 직접 가입하셨나요?" lead="직접 가입했다면 아래 단추를 눌러 이메일 확인을 마쳐 주세요.">
        <section className="panel narrow-card" aria-busy={checking}>
          <p>가입한 적이 없다면 누르지 말고 이 창을 닫아 주세요. 다른 사람이 이 이메일로 가입한 것일 수 있어요.</p>
          <div className="narrow-actions">
            <button type="button" className="btn btn-primary" disabled={checking} onClick={() => void confirm()}>
              {checking ? "확인하는 중…" : "이메일 확인 마치기"}
            </button>
          </div>
        </section>
      </NarrowPage>
    );
  }

  if (view === "done") {
    return (
      <NarrowPage title="이메일을 확인했어요">
        <section className="panel narrow-card">
          <p role="status">이제 비밀번호를 잊어도 이 이메일로 다시 정할 수 있어요.</p>
          <div className="narrow-actions">
            {isAuthenticated
              ? <Link className="btn btn-primary" to="/today">오늘의 학습 하기</Link>
              : <Link className="btn btn-primary" to="/login">로그인하기</Link>}
          </div>
        </section>
      </NarrowPage>
    );
  }

  return (
    <NarrowPage title={view === "invalid" ? "쓸 수 없는 링크예요" : "이메일을 확인하지 못했어요"}>
      <section className="panel narrow-card">
        <p role="alert">
          {view === "invalid"
            ? "시간이 지났거나 이미 쓴 링크예요. 이미 확인을 마쳤다면 그대로 쓰시면 돼요."
            : error}
        </p>
        <div className="narrow-actions">
          <Link className="btn btn-primary" to="/settings">계정 설정에서 확인하기</Link>
          <Link className="btn btn-secondary" to="/">홈으로</Link>
        </div>
      </section>
    </NarrowPage>
  );
}
