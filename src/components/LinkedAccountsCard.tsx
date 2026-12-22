import { useEffect, useState } from "react";
import { oauthApi, type OAuthIdentities, type OAuthProviderItem } from "../api/oauth";
import Icon from "./Icon";
import "../styles/oauth-auth.css";

function LinkedProviderMark({ id }: { id: string }) {
  switch (id) {
    case "kakao":
      return (
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M10 3C5.8 3 2.5 5.6 2.5 8.8c0 2.1 1.4 3.9 3.5 4.9l-.9 3.1c-.1.3.2.5.5.4l3.6-2.4c.3 0 .5.1.8.1 4.2 0 7.5-2.6 7.5-5.9S14.2 3 10 3Z" />
        </svg>
      );
    case "google":
      return (
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M16.9 10.2c0-.5 0-1-.1-1.5H10v2.8h3.9c-.2.9-.7 1.7-1.5 2.2v1.8h2.4c1.4-1.3 2.1-3.1 2.1-5.3ZM10 17.2c2 0 3.6-.6 4.8-1.7l-2.4-1.8c-.6.4-1.4.7-2.4.7-1.9 0-3.5-1.3-4.1-3H3.5v1.9c1.2 2.4 3.6 3.9 6.5 3.9ZM5.9 11.4c-.1-.4-.2-.9-.2-1.4s.1-1 .2-1.4V6.7H3.5C3 7.7 2.8 8.8 2.8 10s.2 2.3.7 3.3l2.4-1.9ZM10 5.6c1.1 0 2 .4 2.8 1.1l2.1-2.1C13.6 3.5 12 2.8 10 2.8 7.1 2.8 4.7 4.4 3.5 6.7l2.4 1.9c.6-1.7 2.2-3 4.1-3Z" />
        </svg>
      );
    case "naver":
      return (
        <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
          <path d="M12.5 10.5 7.2 3H3v14h4.5V9.5L12.8 17H17V3h-4.5v7.5Z" />
        </svg>
      );
    case "apple":
      return (
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M13.6 10.4c0-1.9 1.5-2.8 1.6-2.9-.9-1.3-2.2-1.5-2.7-1.5-1.1-.1-2.2.7-2.8.7-.6 0-1.5-.7-2.4-.7-1.2 0-2.4.7-3 1.8-1.3 2.3-.3 5.7.9 7.5.6.9 1.3 1.9 2.3 1.8.9 0 1.3-.6 2.4-.6s1.4.6 2.4.6c1 0 1.6-.9 2.2-1.8.7-1 1-2 1-2.1 0 0-1.9-.7-1.9-2.8ZM11.8 4.8c.5-.6.9-1.5.8-2.3-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.4-.8 2.2.8.1 1.6-.4 2.1-1Z" />
        </svg>
      );
    default:
      return <Icon name="user" size={16} />;
  }
}

/** 계정 설정의 간편 로그인 연결 관리. 자동 연결은 없고 여기서 직접 연결할 때만 연결된다. */
export default function LinkedAccountsCard({ identities, onChanged }: { identities: OAuthIdentities; onChanged: () => void }) {
  const [providers, setProviders] = useState<OAuthProviderItem[]>([]);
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

  return (
    <section className="card settings-card" aria-busy={busy}>
      <div className="settings-card-head">
        <h2>간편 로그인</h2>
        <span className={`oauth-badge${identities.items.length > 0 ? " is-good" : ""}`}>
          {identities.items.length > 0 ? `${identities.items.length}개 연결됨` : "연결 없음"}
        </span>
      </div>
      <p className="subtle">연결한 계정으로 로그인할 수 있습니다. 제공자에게서는 식별자와 별명, 동의한 경우 이메일만 받습니다.</p>

      {identities.items.length > 0 && (
        <ul className="linked-account-list">
          {identities.items.map(item => (
            <li key={item.provider} className="linked-account-row">
              <div className="linked-account-info">
                <span className="linked-account-icon">
                  <LinkedProviderMark id={item.provider} />
                </span>
                <div className="linked-account-meta">
                  <div className="linked-account-name-row">
                    <span className="linked-account-name">{item.label}</span>
                    <span className="oauth-badge is-good">연결됨</span>
                  </div>
                  <span className="linked-account-date">{new Date(item.linkedAt).toLocaleDateString("ko-KR")} 연결</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={busy || isLastMethod}
                aria-label={`${item.label} 연결 끊기`}
                onClick={() => run(async () => {
                  await oauthApi.unlink(item.provider);
                  onChanged();
                })}
              >
                연결 끊기
              </button>
            </li>
          ))}
        </ul>
      )}

      {isLastMethod && (
        <div className="oauth-callout" role="status">
          <span className="oauth-callout-icon"><Icon name="alert" size={16} /></span>
          <p>로그인할 방법이 하나뿐이라 연결을 끊을 수 없습니다. 비밀번호를 만들거나 다른 간편 로그인을 먼저 연결하세요.</p>
        </div>
      )}

      {linkable.length > 0 && (
        <div className="linked-add-section">
          <p className="linked-add-title">새 간편 로그인 연결</p>
          {identities.hasPassword && (
            <label className="field-label">
              연결하려면 현재 비밀번호를 입력하세요
              <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
            </label>
          )}
          <div className="linked-add-actions">
            {linkable.map(provider => (
              <button
                key={provider.id}
                type="button"
                className="btn btn-secondary linked-add-btn"
                disabled={busy || (identities.hasPassword && !password)}
                onClick={() => run(() => oauthApi.link(provider.id, password))}
              >
                <LinkedProviderMark id={provider.id} />
                <span>{provider.label} 연결하기</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="oauth-alert" role="alert">
          <span className="oauth-alert-icon"><Icon name="alert" size={16} /></span>
          <p className="error-text">{error}</p>
        </div>
      )}
    </section>
  );
}
