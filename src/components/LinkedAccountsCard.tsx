import { useEffect, useState, type FormEvent } from "react";
import { oauthApi, type OAuthIdentities, type OAuthProviderItem } from "../api/oauth";
import ProviderMark from "./auth/ProviderMark";
import Notice from "./ui/Notice";
import "../styles/auth.css";

/** 계정 설정의 간편 로그인 연결 관리. 자동 연결은 없고 여기서 직접 연결할 때만 연결된다. */
export default function LinkedAccountsCard({ identities, onChanged }: { identities: OAuthIdentities; onChanged: () => void }) {
  const [providers, setProviders] = useState<OAuthProviderItem[]>([]);
  /** 연결하려고 비밀번호를 묻는 중인 제공자 */
  const [asking, setAsking] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    oauthApi.providers(controller.signal)
      .then(result => setProviders(result.providers))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const linked = new Set(identities.items.map(item => item.provider));
  const linkable = providers.filter(provider => provider.status === "AVAILABLE" && !linked.has(provider.id));
  if (identities.items.length === 0 && linkable.length === 0) return null;
  const isLastMethod = !identities.hasPassword && identities.items.length === 1;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "요청을 처리하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const link = (event: FormEvent, provider: string) => {
    event.preventDefault();
    void run(() => oauthApi.link(provider, password));
  };

  return (
    <section className="card settings-card" aria-busy={busy}>
      <h2>간편 로그인</h2>
      <p className="subtle">연결한 계정으로 로그인할 수 있습니다. 제공자에게서는 회원 번호와 별명, 동의한 경우 이메일만 받습니다.</p>
      <ul className="linked-list">
        {identities.items.map(item => (
          <li key={item.provider}>
            <ProviderMark id={item.provider} />
            <div>
              <strong>{item.label}</strong>
              <span>{new Date(item.linkedAt).toLocaleDateString("ko-KR")}에 연결</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={busy || isLastMethod}
              aria-label={`${item.label} 연결 끊기`}
              onClick={() => void run(async () => {
                await oauthApi.unlink(item.provider);
                onChanged();
              })}
            >
              연결 끊기
            </button>
          </li>
        ))}
        {linkable.map(provider => (
          <li key={provider.id}>
            <ProviderMark id={provider.id} />
            <div>
              <strong>{provider.label}</strong>
              <span>연결하지 않음</span>
            </div>
            {asking !== provider.id && (
              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={busy}
                aria-label={`${provider.label} 연결하기`}
                onClick={() => {
                  setError(null);
                  setPassword("");
                  if (identities.hasPassword) setAsking(provider.id);
                  else void run(() => oauthApi.link(provider.id, ""));
                }}
              >
                연결하기
              </button>
            )}
            {asking === provider.id && (
              <form onSubmit={event => link(event, provider.id)}>
                <label className="field-label">
                  본인 확인을 위해 현재 비밀번호를 입력하세요
                  <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} autoFocus required />
                </label>
                <button className="btn btn-primary btn-small" type="submit" disabled={busy || !password}>{provider.label}로 이동</button>
                <button className="btn btn-secondary btn-small" type="button" onClick={() => setAsking(null)}>취소</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {isLastMethod && <Notice>로그인할 방법이 이것뿐이라 연결을 끊을 수 없습니다. 비밀번호를 만들거나 다른 간편 로그인을 먼저 연결하세요.</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
    </section>
  );
}
