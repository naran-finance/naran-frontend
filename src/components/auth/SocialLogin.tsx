import { useEffect, useState } from "react";
import { oauthApi, type OAuthProviderItem } from "../../api/oauth";
import Spinner from "../ui/Spinner";
import ProviderMark from "./ProviderMark";

/** 제공자가 정한 단추 문구 */
const LABELS: Record<string, string> = { kakao: "카카오 로그인", naver: "네이버 로그인", google: "Google 계정으로 로그인" };

/**
 * 서버에 키가 있는 간편 로그인만 보여 준다. 쓸 수 없는 단추를 흐리게 걸어 두지 않는다.
 * onStart가 끝나도 화면이 남아 있으면(오류, 뒤로 가기) 다시 누를 수 있게 푼다.
 */
export default function SocialLogin({ disabled, onStart }: {
  disabled: boolean;
  onStart: (provider: OAuthProviderItem) => Promise<void>;
}) {
  const [providers, setProviders] = useState<OAuthProviderItem[] | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    oauthApi.providers(controller.signal)
      .then(result => setProviders(result.providers.filter(provider => provider.status === "AVAILABLE")))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (!providers) return null;
  if (providers.length === 0) {
    return import.meta.env.DEV
      ? <p className="social-dev-note">간편 로그인 키가 없어서 단추를 숨겼어요. 넣는 방법은 omf-docs의 operations/oauth-setup.md에 있어요. 이 안내는 개발 화면에만 보여요.</p>
      : null;
  }

  const start = async (provider: OAuthProviderItem) => {
    setMoving(provider.id);
    try {
      await onStart(provider);
    } finally {
      setMoving(null);
    }
  };

  return (
    <>
      <div className="social-login">
        {providers.map(provider => (
          <button
            key={provider.id}
            type="button"
            className="social-btn"
            data-provider={provider.id}
            disabled={disabled || moving !== null}
            aria-busy={moving === provider.id || undefined}
            onClick={() => void start(provider)}
          >
            {moving === provider.id ? <Spinner /> : <ProviderMark id={provider.id} />}
            {LABELS[provider.id] ?? `${provider.label}로 로그인`}
          </button>
        ))}
      </div>
      <p className="login-divider"><span>또는 이메일로</span></p>
    </>
  );
}
