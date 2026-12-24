import { startTransition, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError, api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { clearPersonalRecords } from "../../lib/personalRecords";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

/** 되돌릴 수 없으므로 비밀번호와 확인 표시를 함께 받는다. 비밀번호가 없는 계정은 서버가 요구하면 본인 확인 창이 뜬다. */
export default function WithdrawSetting({ hasPassword }: { hasPassword: boolean }) {
  const { user, forgetSession } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const { busy, error, run } = useAction();

  if (user?.role !== "USER") {
    return <SettingRow title="탈퇴" value="운영진 계정" note="운영 기록을 남겨야 해서 바로 탈퇴할 수 없어요. 역할을 회원으로 바꾼 뒤에 할 수 있어요." />;
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      try {
        await api.withdraw(password);
      } catch (e) {
        throw e instanceof ApiError && e.code === "FORBIDDEN" ? new Error("비밀번호가 맞지 않아요.") : e;
      }
      // 서버 세션은 탈퇴와 함께 이미 지워졌다. 화면을 옮기는 일과 한꺼번에 반영해야 로그인 화면으로 밀려나지 않는다.
      startTransition(() => {
        navigate("/", { replace: true });
        forgetSession("탈퇴했어요. 그동안의 기록은 모두 지웠어요.");
        clearPersonalRecords();
      });
    });
  };

  return (
    <SettingRow
      title="탈퇴"
      value="계정과 기록 지우기"
      note="한 번 지우면 되돌릴 수 없어요."
      action={!open && <button type="button" className="btn btn-secondary btn-small" onClick={() => setOpen(true)}>탈퇴하기</button>}
    >
      {open && (
        <form className="set-form" onSubmit={submit} noValidate aria-busy={busy}>
          <p>아래 기록이 모두 지워져요. 같은 이메일로 다시 가입할 수는 있지만 기록은 돌아오지 않아요.</p>
          <ul>
            <li>가입 동의, 간편 로그인 연결, 성향 진단 결과</li>
            <li>오늘의 학습과 확인 문제 기록, 복습 일정, 책갈피와 메모</li>
            <li>차트 복기 기록, 보유 자산, 저장한 전략과 차트 작도</li>
            <li>커뮤니티 글, 댓글, 대화방 메시지와 남긴 반응, 보낸 의견</li>
            <li>이 브라우저에만 남아 있던 관심 상품, 퀴즈와 예측 기록, 보유 자산</li>
          </ul>
          {hasPassword && (
            <label>
              <span className="field-label">비밀번호</span>
              <input className="field-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
            </label>
          )}
          <label className="set-check">
            <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
            기록이 모두 지워지고 되돌릴 수 없다는 것을 확인했어요.
          </label>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="set-actions">
            <button className="btn btn-danger btn-small" type="submit" disabled={busy || (hasPassword && !password) || !agreed}>{busy ? "탈퇴하는 중…" : "탈퇴하기"}</button>
            <button className="btn btn-secondary btn-small" type="button" onClick={() => setOpen(false)}>그만두기</button>
          </div>
        </form>
      )}
    </SettingRow>
  );
}
