import { Link } from "react-router-dom";
import { weeklyApi } from "../../api/weekly";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { WEEKLY_PATH } from "../../lib/weekly";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

/** 월요일 아침의 주간 리포트 메일. 메일을 보낼 수 없는 서버에서는 항목을 숨긴다. */
export default function WeeklyMailSetting() {
  const { user } = useAuth();
  const { data, reload } = useLoad("weekly-mail", weeklyApi.mail);
  const { busy, error, run } = useAction();
  if (!data?.available) return null;

  const usable = data.emailVerified || data.on;
  const change = async () => {
    if (await run(data.on ? weeklyApi.mailOff : weeklyApi.mailOn)) reload();
  };
  return (
    <SettingRow
      title="주간 리포트 메일"
      value={data.on ? "월요일 아침 8시" : "꺼짐"}
      note={usable ? <>학습한 주에만 지난주를 돌아보는 메일을 한 통 보내요. <Link to={WEEKLY_PATH}>리포트 미리 보기</Link></>
        : user?.email ? "이메일을 확인하면 켤 수 있어요."
          : "이 계정에는 이메일이 없어서 리포트 메일을 받을 수 없어요."}
      action={usable && (
        <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void change()}>{data.on ? "끄기" : "켜기"}</button>
      )}
    >
      {error && <Notice tone="danger">{error}</Notice>}
    </SettingRow>
  );
}
