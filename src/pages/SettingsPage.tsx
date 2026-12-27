import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { oauthApi } from "../api/oauth";
import { securityApi } from "../api/security";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import ActivitySetting from "../components/settings/ActivitySetting";
import BlockedMembers from "../components/settings/BlockedMembers";
import DevicesSetting from "../components/settings/DevicesSetting";
import EmailSetting from "../components/settings/EmailSetting";
import ExportSetting from "../components/settings/ExportSetting";
import LinkedAccounts from "../components/settings/LinkedAccounts";
import MfaSetting from "../components/settings/MfaSetting";
import NameSetting from "../components/settings/NameSetting";
import PasswordSetting from "../components/settings/PasswordSetting";
import ReminderSetting from "../components/settings/ReminderSetting";
import SettingGroup from "../components/settings/SettingGroup";
import WeeklyMailSetting from "../components/settings/WeeklyMailSetting";
import WithdrawSetting from "../components/settings/WithdrawSetting";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import "../styles/settings.css";

/** 보안 설정은 하나를 바꾸면 다른 줄(기기, 보안 활동)도 달라져서 한꺼번에 읽는다. */
const load = async () => {
  const [security, identities, { providers }, devices, activity] = await Promise.all([
    securityApi.status(), oauthApi.identities(), oauthApi.providers(), securityApi.devices(), securityApi.activity(),
  ]);
  return { security, identities, providers, devices, activity };
};

export default function SettingsPage() {
  // 간편 로그인 화면을 다녀온 결과. 새로고침하면 다시 나오지 않게 주소 기록에서 지운다.
  const [notice] = useState((useLocation().state as { notice?: string } | null)?.notice);
  useEffect(() => { window.history.replaceState({ ...window.history.state, usr: null }, ""); }, []);
  const { data, failed, reload } = useLoad("account", load);

  return (
    <main className="page">
      <PageHead title="계정 설정" lead="이름과 로그인 방법, 알림을 바꾸고 어디서 로그인했는지 볼 수 있어요." />
      {notice && <div className="set-notice"><Notice tone="good">{notice}</Notice></div>}
      {failed && <div className="set-notice"><LoadError message="계정 정보를 불러오지 못했어요." onRetry={reload} /></div>}
      {!failed && !data && <PageSkeleton rows={6} label="계정 정보를 불러오는 중이에요" />}
      {data && (
        <>
          <SettingGroup id="profile" title="내 정보">
            <NameSetting />
            <EmailSetting />
          </SettingGroup>
          <SettingGroup id="security" title="로그인과 보안">
            <PasswordSetting hasPassword={data.security.hasPassword} onChanged={reload} />
            <LinkedAccounts providers={data.providers} identities={data.identities} onChanged={reload} />
            <MfaSetting status={data.security} onChanged={reload} />
            <DevicesSetting devices={data.devices} hasPassword={data.security.hasPassword} onChanged={reload} />
            <ActivitySetting items={data.activity} />
          </SettingGroup>
          <SettingGroup id="more" title="알림과 그 밖의 설정">
            <ReminderSetting />
            <WeeklyMailSetting />
            <BlockedMembers />
            <ExportSetting hasPassword={data.security.hasPassword} onDone={reload} />
            <WithdrawSetting hasPassword={data.security.hasPassword} />
          </SettingGroup>
        </>
      )}
    </main>
  );
}
