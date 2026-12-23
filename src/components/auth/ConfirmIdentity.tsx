import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { oauthApi } from "../../api/oauth";
import { securityApi } from "../../api/security";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { formatReturnPath } from "../../lib/safeRedirect";
import Modal from "../ui/Modal";
import Notice from "../ui/Notice";
import Spinner from "../ui/Spinner";
import ProviderMark from "./ProviderMark";
import "../../styles/auth.css";

const load = async () => {
  const [status, linked] = await Promise.all([securityApi.status(), oauthApi.identities()]);
  return { hasPassword: status.hasPassword, hasApp: status.mfaEnabled, providers: linked.items };
};

/**
 * 되돌리기 어려운 일을 하기 전의 본인 확인. 어느 화면에서든 서버가 요구하면 이 창이 뜨고, 마치면 하던 요청을 다시 보낸다.
 * 간편 로그인으로 확인하면 제공자 화면을 다녀오므로 하던 일을 한 번 더 눌러야 한다.
 *
 * @param passwordOnly 하던 요청에 인증 앱의 코드가 실려 있으면 비밀번호만 받는다. 코드는 한 번만 쓸 수 있다
 */
export default function ConfirmIdentity({ passwordOnly, onAnswer }: { passwordOnly: boolean; onAnswer: (confirmed: boolean) => void }) {
  const location = useLocation();
  const { data: ways, failed } = useLoad("identity", load);
  const [byApp, setByApp] = useState(false);
  const [value, setValue] = useState("");
  const { busy, error, setError, run } = useAction();
  const app = !!ways?.hasApp && (byApp || !ways.hasPassword);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const confirmed = await run(() => securityApi.confirm(app ? { code: value } : { password: value }));
    if (confirmed) onAnswer(true);
    else setValue("");
  };

  return (
    <Modal labelledBy="confirm-title" onClose={() => onAnswer(false)}>
      <form onSubmit={submit} aria-busy={busy}>
        <h2 id="confirm-title">본인인지 한 번 더 확인할게요</h2>
        <p>계정을 지키기 위한 단계예요. 확인하고 나면 10분 동안은 다시 묻지 않아요.</p>
        {!ways && !failed && <p className="narrow-loading" role="status"><Spinner />확인 방법을 불러오는 중이에요.</p>}
        {failed && <Notice tone="danger">확인 방법을 불러오지 못했어요. 닫고 다시 시도해 주세요.</Notice>}
        {ways && (ways.hasPassword || ways.hasApp) && (
          <label>
            <span className="field-label">{app ? "인증 앱의 여섯 자리 코드" : "비밀번호"}</span>
            {app
              ? <input key="code" className="field-input" inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={value} onChange={event => setValue(event.target.value)} autoFocus required />
              : <input key="password" className="field-input" type="password" autoComplete="current-password" value={value} onChange={event => setValue(event.target.value)} autoFocus required />}
          </label>
        )}
        {ways?.hasPassword && ways.hasApp && !passwordOnly && (
          <button type="button" className="confirm-switch" onClick={() => { setByApp(!byApp); setValue(""); setError(null); }}>
            {app ? "비밀번호로 확인하기" : "인증 앱으로 확인하기"}
          </button>
        )}
        {ways && !ways.hasPassword && !ways.hasApp && (
          <div className="confirm-providers">
            {ways.providers.map(provider => (
              <button
                key={provider.provider}
                type="button"
                className="btn btn-secondary btn-block"
                disabled={busy}
                onClick={() => void run(() => oauthApi.reauth(provider.provider, formatReturnPath(location)))}
              >
                <ProviderMark id={provider.provider} />{provider.label}로 확인
              </button>
            ))}
            <p>{ways.providers.length > 0 ? "확인하고 돌아오면 하려던 일을 한 번 더 눌러 주세요." : "확인할 방법이 없어요. 로그아웃한 뒤 다시 로그인해 주세요."}</p>
          </div>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="modal-actions">
          {ways && (ways.hasPassword || ways.hasApp) && <button type="submit" className="btn btn-primary btn-small" disabled={busy || !value.trim()}>{busy ? "확인하는 중…" : "확인"}</button>}
          <button type="button" className="btn btn-secondary btn-small" onClick={() => onAnswer(false)}>닫기</button>
        </div>
      </form>
    </Modal>
  );
}
