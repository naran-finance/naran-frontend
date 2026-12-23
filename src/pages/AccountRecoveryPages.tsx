import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import NarrowPage from "../components/auth/NarrowPage";
import Notice from "../components/ui/Notice";
import { accountApi } from "../api/account";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useLinkToken } from "../lib/linkToken";

const RESEND_SECONDS = 60;

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : "요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

/** 링크 없이 열었거나(새로고침해서 값이 사라진 때도) 서버가 거절한 링크 */
type LinkProblem = "missing" | "rejected";

const linkProblem = (error: unknown): LinkProblem | null => (error instanceof ApiError && error.code === "ACCOUNT_LINK_INVALID" ? "rejected" : null);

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
            <li>간편 로그인으로만 가입했다면 비밀번호가 없어요. 로그인 화면에서 가입할 때 쓴 단추로 들어와 주세요.</li>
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

/** 메일의 링크로 들어와 새 비밀번호를 정한다. 링크의 값은 열자마자 주소에서 지우고, 새 링크를 붙여 넣으면 처음부터 다시 시작한다. */
export function ResetPasswordPage() {
  const { token, clear } = useLinkToken();
  useEffect(clear, [clear]);
  return <ResetPassword key={token} token={token} />;
}

function ResetPassword({ token }: { token: string | null }) {
  const { forgetSession } = useAuth();
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<LinkProblem | null>(token ? null : "missing");
  const [error, setError] = useState<string | null>(null);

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
      setProblem(linkProblem(e));
      setError(messageOf(e));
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

  if (problem) {
    return (
      <NarrowPage title={problem === "missing" ? "메일의 링크를 열어 주세요" : "쓸 수 없는 링크예요"}>
        <section className="panel narrow-card">
          <p role="alert">
            {problem === "missing"
              ? "메일에 있는 링크로 들어와야 새 비밀번호를 정할 수 있어요. 이미 바꿨다면 새 비밀번호로 로그인하고, 바꾸기 전에 새로고침했다면 메일에서 링크를 한 번 더 열어 주세요."
              : "시간이 지났거나 이미 쓴 링크예요. 여러 번 요청했다면 가장 마지막에 온 메일의 링크를 열어 주세요."}
          </p>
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
 * 서비스가 링크를 미리 열어 보기만 해도) 그 계정이 내 것으로 확인된다. 그래서 단추를 눌러야 끝난다. 누르기 전에 새로고침하거나 주소를
 * 다른 브라우저로 옮겨도 이어지도록, 링크의 값은 쓴 뒤에 지운다.
 */
export function VerifyEmailPage() {
  const { token, clear } = useLinkToken();
  return <VerifyEmail key={token} token={token} onSpent={clear} />;
}

function VerifyEmail({ token, onSpent }: { token: string | null; onSpent: () => void }) {
  const { isAuthenticated, refreshUser } = useAuth();
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<LinkProblem | null>(token ? null : "missing");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!token) return;
    setChecking(true);
    setError(null);
    try {
      await accountApi.confirmEmailVerification(token);
      onSpent();
      setDone(true);
      await refreshUser();
    } catch (e) {
      const rejected = linkProblem(e);
      if (rejected) onSpent();
      setProblem(rejected);
      setError(messageOf(e));
    } finally {
      setChecking(false);
    }
  };

  if (!done && !problem) {
    return (
      <NarrowPage title="나란에 직접 가입하셨나요?" lead="직접 가입했다면 아래 단추를 눌러 이메일 확인을 마쳐 주세요.">
        <section className="panel narrow-card" aria-busy={checking}>
          <p>가입한 적이 없다면 누르지 말고 이 창을 닫아 주세요. 다른 사람이 이 이메일로 가입한 것일 수 있어요.</p>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="narrow-actions">
            <button type="button" className="btn btn-primary" disabled={checking} onClick={() => void confirm()}>
              {checking ? "확인하는 중…" : "이메일 확인 마치기"}
            </button>
          </div>
        </section>
      </NarrowPage>
    );
  }

  if (done) {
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
    <NarrowPage title={problem === "missing" ? "메일의 링크를 열어 주세요" : "쓸 수 없는 링크예요"}>
      <section className="panel narrow-card">
        <p role="alert">
          {problem === "missing"
            ? "메일에 있는 링크로 들어와야 이메일을 확인할 수 있어요. 이미 확인을 마쳤다면 그대로 쓰시면 돼요. 메일이 없다면 계정 설정에서 다시 보낼 수 있어요."
            : "시간이 지났거나 이미 쓴 링크예요. 이미 확인을 마쳤다면 그대로 쓰시면 돼요."}
        </p>
        <div className="narrow-actions">
          <Link className="btn btn-primary" to="/settings">계정 설정에서 확인하기</Link>
          <Link className="btn btn-secondary" to="/">홈으로</Link>
        </div>
      </section>
    </NarrowPage>
  );
}
