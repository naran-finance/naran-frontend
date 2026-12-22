import { useEffect, useState } from "react";
import { oauthApi, type OAuthIdentities, type OAuthProviderItem } from "../api/oauth";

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
      <h2>간편 로그인</h2>
      <p className="subtle">연결한 계정으로 로그인할 수 있습니다. 제공자에게서는 식별자와 별명, 동의한 경우 이메일만 받습니다.</p>
      {identities.items.map(item => (
        <p key={item.provider}>
          {item.label}, {new Date(item.linkedAt).toLocaleDateString("ko-KR")} 연결{" "}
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
        </p>
      ))}
      {isLastMethod && <p className="subtle">로그인할 방법이 하나뿐이라 연결을 끊을 수 없습니다. 비밀번호를 만들거나 다른 간편 로그인을 먼저 연결하세요.</p>}
      {linkable.length > 0 && identities.hasPassword && (
        <label className="field-label">
          연결하려면 현재 비밀번호를 입력하세요
          <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        </label>
      )}
      {linkable.map(provider => (
        <button
          key={provider.id}
          type="button"
          className="btn btn-secondary"
          disabled={busy || (identities.hasPassword && !password)}
          onClick={() => run(() => oauthApi.link(provider.id, password))}
        >
          {provider.label} 연결하기
        </button>
      ))}
      {error && <p className="error-text" role="alert">{error}</p>}
    </section>
  );
}
