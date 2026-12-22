import { useLocation } from "react-router-dom";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import BlockedMembers from "../components/settings/BlockedMembers";
import EmailSetting from "../components/settings/EmailSetting";
import LinkedAccounts from "../components/settings/LinkedAccounts";
import NameSetting from "../components/settings/NameSetting";
import PasswordSetting from "../components/settings/PasswordSetting";
import ReminderSetting from "../components/settings/ReminderSetting";
import WithdrawSetting from "../components/settings/WithdrawSetting";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { oauthApi } from "../api/oauth";
import { useLoad } from "../hooks/useLoad";
import "../styles/settings.css";

export default function SettingsPage() {
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const { data: identities, failed, reload } = useLoad("identities", oauthApi.identities);

  return (
    <main className="page">
      <PageHead title="계정 설정" lead="이름과 로그인 방법, 알림을 바꿀 수 있어요." />
      {notice && <div className="set-notice"><Notice tone="good">{notice}</Notice></div>}
      {failed && <LoadError message="계정 정보를 불러오지 못했어요." onRetry={reload} />}
      {!failed && !identities && <PageSkeleton rows={4} label="계정 정보를 불러오는 중입니다" />}
      {identities && (
        <div className="set-rows">
          <NameSetting />
          <EmailSetting />
          <PasswordSetting hasPassword={identities.hasPassword} onChanged={reload} />
          <LinkedAccounts identities={identities} onChanged={reload} />
          <ReminderSetting />
          <BlockedMembers />
          <WithdrawSetting hasPassword={identities.hasPassword} />
        </div>
      )}
    </main>
  );
}
