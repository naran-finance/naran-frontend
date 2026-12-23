import { useState, type FormEvent } from "react";
import { accountApi } from "../../api/account";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

export default function NameSetting() {
  const { user, refreshUser } = useAuth();
  const [draft, setDraft] = useState<string | null>(null);
  const { busy, error, setError, run } = useAction();
  if (!user) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft?.trim()) return;
    const saved = await run(async () => {
      await accountApi.rename(draft.trim());
      await refreshUser();
    });
    if (saved) setDraft(null);
  };

  return (
    <SettingRow
      title="이름"
      value={user.name}
      note="커뮤니티에 쓰는 글과 댓글에 보여요. 이미 쓴 글의 이름은 바뀌지 않아요."
      action={draft === null && <button type="button" className="btn btn-secondary btn-small" onClick={() => { setError(null); setDraft(user.name); }}>바꾸기</button>}
    >
      {draft !== null && (
        <form className="set-form" onSubmit={submit} aria-busy={busy}>
          <label>
            <span className="field-label">새 이름</span>
            <input className="field-input" value={draft} onChange={e => setDraft(e.target.value)} maxLength={50} autoComplete="nickname" autoFocus required />
          </label>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="set-actions">
            <button className="btn btn-primary btn-small" type="submit" disabled={busy || !draft.trim() || draft.trim() === user.name}>{busy ? "저장하는 중…" : "저장"}</button>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => setDraft(null)}>취소</button>
          </div>
        </form>
      )}
    </SettingRow>
  );
}
