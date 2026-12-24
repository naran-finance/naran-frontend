import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { securityApi } from "../../api/security";
import { useAction } from "../../hooks/useAction";
import { saveFile } from "../../lib/saveFile";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

/** 계정에 남은 자료를 파일 하나로 받는다. 비밀번호가 없는 계정은 서버가 요구하면 본인 확인 창이 뜬다. */
export default function ExportSetting({ hasPassword, onDone }: { hasPassword: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, setError, run } = useAction();

  const close = () => {
    setOpen(false);
    setPassword("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const saved = await run(async () => {
      try {
        saveFile(await securityApi.exportData(password), "naran-my-data.zip");
      } catch (e) {
        throw e instanceof ApiError && e.code === "FORBIDDEN" ? new Error("비밀번호가 맞지 않아요.") : e;
      }
    });
    if (!saved) return;
    close();
    setDone(true);
    onDone();
  };

  return (
    <SettingRow
      title="내 자료"
      value="파일로 내려받기"
      note="학습 기록과 쓴 글, 설정을 압축 파일 하나로 드려요. 하루 세 번까지 받을 수 있어요."
      action={!open && <button type="button" className="btn btn-secondary btn-small" onClick={() => { setDone(false); setError(null); setOpen(true); }}>내려받기</button>}
    >
      {open && (
        <form className="set-form" onSubmit={event => void submit(event)} noValidate aria-busy={busy}>
          <p>압축을 풀면 바로 읽을 수 있는 HTML과, 다른 프로그램에서 쓸 수 있는 JSON이 들어 있어요. 이메일과 쓴 글이 들어 있으니 함께 쓰는 컴퓨터에는 남겨 두지 마세요.</p>
          {hasPassword && (
            <label>
              <span className="field-label">비밀번호</span>
              <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
            </label>
          )}
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="set-actions">
            <button className="btn btn-primary btn-small" type="submit" disabled={busy || (hasPassword && !password)}>{busy ? "파일을 만드는 중…" : "내려받기"}</button>
            <button className="btn btn-secondary btn-small" type="button" disabled={busy} onClick={close}>취소</button>
          </div>
        </form>
      )}
      {done && <Notice tone="good">파일을 내려받았어요. 직접 한 일이 아니라면 비밀번호를 바꿔 주세요.</Notice>}
    </SettingRow>
  );
}
