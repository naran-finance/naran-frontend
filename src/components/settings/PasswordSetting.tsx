import { useState, type FormEvent } from "react";
import { ApiError, api } from "../../api/client";
import { FEATURES } from "../../content/features";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

const MIN_LENGTH = 8;

export default function PasswordSetting({ hasPassword, onChanged }: { hasPassword: boolean; onChanged: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const { busy, error, setError, run } = useAction();

  if (!hasPassword && !user?.email) {
    if (!FEATURES.emailSignup) return null;
    return <SettingRow title="비밀번호" value="사용하지 않음" note="이메일이 없는 계정은 비밀번호로 로그인할 수 없어요. 연결한 간편 로그인으로 들어와 주세요." />;
  }

  const close = () => {
    setOpen(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (next.length < MIN_LENGTH) return setError(`새 비밀번호는 ${MIN_LENGTH}자 이상이어야 해요.`);
    if (next !== confirm) return setError("새 비밀번호와 확인이 서로 달라요.");
    const saved = await run(async () => {
      try {
        await api.changePassword(current, next);
      } catch (e) {
        throw e instanceof ApiError && e.code === "FORBIDDEN" ? new Error("현재 비밀번호가 맞지 않아요.") : e;
      }
    });
    if (!saved) return;
    close();
    setDone(true);
    onChanged();
  };

  return (
    <SettingRow
      title="비밀번호"
      value={hasPassword ? "사용 중" : "아직 없음"}
      note={hasPassword ? "바꾸면 다른 기기에서는 로그아웃돼요." : "만들어 두면 이메일로도 로그인할 수 있어요."}
      action={!open && (
        <button type="button" className="btn btn-secondary btn-small" onClick={() => { setDone(false); setOpen(true); }}>
          {hasPassword ? "바꾸기" : "만들기"}
        </button>
      )}
    >
      {done && <Notice tone="good">새 비밀번호를 저장했어요. 다른 기기에서는 로그아웃했어요.</Notice>}
      {open && (
        <form className="set-form" onSubmit={submit} noValidate aria-busy={busy}>
          {hasPassword && (
            <label>
              <span className="field-label">현재 비밀번호</span>
              <input className="field-input" type="password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} required />
            </label>
          )}
          <label>
            <span className="field-label">새 비밀번호({MIN_LENGTH}자 이상)</span>
            <input className="field-input" type="password" autoComplete="new-password" minLength={MIN_LENGTH} maxLength={64} value={next} onChange={e => setNext(e.target.value)} required />
          </label>
          <label>
            <span className="field-label">새 비밀번호 확인</span>
            <input className="field-input" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required />
          </label>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="set-actions">
            <button className="btn btn-primary btn-small" type="submit" disabled={busy || (hasPassword && !current) || !next || !confirm}>{busy ? "저장하는 중…" : "저장"}</button>
            <button className="btn btn-secondary btn-small" type="button" onClick={close}>취소</button>
          </div>
        </form>
      )}
    </SettingRow>
  );
}
