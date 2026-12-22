import { useState, type FormEvent } from "react";
import { oauthApi, type OAuthIdentities } from "../../api/oauth";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import ProviderMark from "../auth/ProviderMark";
import Notice from "../ui/Notice";

/** 간편 로그인 연결. 이메일이 같아도 저절로 연결하지 않고, 여기서 직접 연결할 때만 연결된다. */
export default function LinkedAccounts({ identities, onChanged }: { identities: OAuthIdentities; onChanged: () => void }) {
  const providers = useLoad("oauth-providers", oauthApi.providers).data?.providers ?? [];
  /** 연결하려고 비밀번호를 묻는 중인 제공자 */
  const [asking, setAsking] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const { busy, error, setError, run } = useAction();

  const linked = new Set(identities.items.map(item => item.provider));
  const linkable = providers.filter(provider => provider.status === "AVAILABLE" && !linked.has(provider.id));
  if (identities.items.length === 0 && linkable.length === 0) return null;
  const isLastMethod = !identities.hasPassword && identities.items.length === 1;

  const link = (event: FormEvent, provider: string) => {
    event.preventDefault();
    void run(() => oauthApi.link(provider, password));
  };

  return (
    <section className="set-row" aria-busy={busy}>
      <h2>간편 로그인</h2>
      <div className="set-body">
        <ul className="set-links">
          {identities.items.map(item => (
            <li key={item.provider}>
              <ProviderMark id={item.provider} />
              <div>
                <strong>{item.label}</strong>
                <span>{new Date(item.linkedAt).toLocaleDateString("ko-KR")}에 연결했어요</span>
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
                <form className="set-form" onSubmit={event => link(event, provider.id)}>
                  <label>
                    <span className="field-label">본인 확인을 위해 현재 비밀번호를 적어 주세요</span>
                    <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} autoFocus required />
                  </label>
                  <div className="set-actions">
                    <button className="btn btn-primary btn-small" type="submit" disabled={busy || !password}>{provider.label}로 이동</button>
                    <button className="btn btn-secondary btn-small" type="button" onClick={() => setAsking(null)}>취소</button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
        {isLastMethod && <Notice>로그인할 방법이 이것뿐이라 끊을 수 없어요. 비밀번호를 만들거나 다른 간편 로그인을 먼저 연결해 주세요.</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}
        <p className="set-hint">회원 번호와 별명, 동의한 경우 이메일만 받아요.</p>
      </div>
    </section>
  );
}
