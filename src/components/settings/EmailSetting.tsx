import { useEffect, useState } from "react";
import { accountApi } from "../../api/account";
import { FEATURES } from "../../content/features";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

/** 이메일 확인 상태. 확인해 두면 비밀번호를 잊어도 메일로 다시 정할 수 있다. */
export default function EmailSetting() {
  const { user, refreshUser } = useAuth();
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();

  // 다른 탭이나 휴대폰에서 링크를 열었을 수 있으므로 들어올 때 한 번 새로 받는다.
  useEffect(() => { void refreshUser(); }, [refreshUser]);

  if (!user) return null;
  if (!user.email && !FEATURES.emailSignup) return null;
  if (!user.email) return <SettingRow title="이메일" value="등록한 이메일 없음" note="간편 로그인으로 가입할 때 이메일을 받지 않았어요." />;

  return (
    <SettingRow
      title="이메일"
      value={user.email}
      note={user.emailVerified ? "확인을 마쳤어요." : "아직 확인하지 않았어요. 확인해 두면 비밀번호를 잊어도 다시 정할 수 있고, 간편 로그인과 2단계 인증을 걸어 둘 수 있어요."}
      action={!user.emailVerified && (
        <button
          type="button"
          className="btn btn-secondary btn-small"
          disabled={busy}
          onClick={() => { setSent(false); void run(accountApi.requestEmailVerification).then(setSent); }}
        >
          {busy ? "보내는 중…" : sent ? "다시 보내기" : "확인 메일 보내기"}
        </button>
      )}
    >
      {sent && !user.emailVerified && <Notice tone="good">확인 메일을 보냈어요. 24시간 안에 메일의 링크를 열어 주세요.</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
    </SettingRow>
  );
}
