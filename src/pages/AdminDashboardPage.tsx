import { useState } from "react";
import { announcementsApi } from "../api/announcements";
import { api } from "../api/client";
import { econCalendarApi } from "../api/econCalendar";
import { membersApi } from "../api/members";
import { moderationApi } from "../api/moderation";
import type { Permission } from "../api/types";
import { usageApi } from "../api/usage";
import AccessLog from "../components/admin/AccessLog";
import Activity from "../components/admin/Activity";
import type { Content } from "../components/admin/ContentQueue";
import { EconWarning } from "../components/admin/EconCoverage";
import Glance from "../components/admin/Glance";
import Inquiries, { type ReplyDrafts } from "../components/admin/Inquiries";
import Loaded from "../components/admin/Loaded";
import MemberTable from "../components/admin/MemberTable";
import RefreshControl from "../components/admin/RefreshControl";
import Reports from "../components/admin/Reports";
import StaffOnly from "../components/admin/StaffOnly";
import Upkeep from "../components/admin/Upkeep";
import Announcements, { type NoticeDrafts } from "../components/admin/usage/Announcements";
import ClientErrors from "../components/admin/usage/ClientErrors";
import UsageStats from "../components/admin/usage/UsageStats";
import { useAddress } from "../components/admin/useAddress";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { useUnsaved } from "../hooks/useUnsaved";
import { errorSpan, usageSpan } from "../lib/usageStats";
import { FEATURES } from "../content/features";
import "../styles/admin.css";

type Tab = "inquiries" | "reports" | "activity" | "usage" | "members" | "log" | "notices" | "errors" | "upkeep";
const TABS: { value: Tab; label: string; need: Permission }[] = [
  { value: "inquiries", label: "의견", need: "INQUIRY_HANDLE" },
  { value: "reports", label: "신고", need: "COMMUNITY_MODERATE" },
  { value: "activity", label: "가입과 학습", need: "OVERVIEW_READ" },
  { value: "usage", label: "사용 통계", need: "OVERVIEW_READ" },
  { value: "members", label: "회원", need: "MEMBER_READ" },
  { value: "log", label: "접속 기록", need: "AUDIT_READ" },
  { value: "notices", label: "공지", need: "ANNOUNCEMENT_MANAGE" },
  { value: "errors", label: "화면 오류", need: "CLIENT_ERROR_HANDLE" },
  { value: "upkeep", label: "그 밖의 관리", need: "OVERVIEW_READ" },
];

/** 날짜별 숫자는 화면에서 고를 수 있는 가장 긴 기간만큼 한 번에 받는다. */
const DAYS = 30;

const loadInquiries = () => api.getAdminInquiries().then(data => data.items);
const loadContent = async (): Promise<Content> => {
  const [terms, concepts] = await Promise.all([api.getAdminGlossaryTerms(), api.getAdminConcepts()]);
  return { terms: terms.items, concepts: concepts.items };
};

export default function AdminDashboardPage() {
  return <StaffOnly need="OVERVIEW_READ"><Dashboard /></StaffOnly>;
}

/** 운영진이 아침에 여는 화면. 답할 의견과 확인할 신고부터 보여 주고, 나머지는 탭으로 나눈다. 맡은 일의 자료만 부른다. */
function Dashboard() {
  const { can } = useAuth();
  const { params, change } = useAddress();
  const tabs = TABS.filter(item => can(item.need) && (item.value !== "usage" || FEATURES.usageStats));
  const tab = tabs.find(item => item.value === params.get("tab"))?.value ?? tabs[0].value;
  const overview = useLoad("overview", api.getAdminOverview);
  const trend = useLoad("trend", () => api.getAdminAnalytics(DAYS));
  const inquiries = useLoad(can("INQUIRY_HANDLE") ? "inquiries" : null, loadInquiries);
  const waiting = useLoad(can("COMMUNITY_MODERATE") ? "reports" : null, () => moderationApi.reports(true));
  // 자주 보지 않는 탭의 자료는 그 탭을 열 때 읽는다.
  const settled = useLoad(tab === "reports" ? "settled" : null, () => moderationApi.reports(false));
  const restrictions = useLoad(tab === "reports" ? "restrictions" : null, moderationApi.restrictions);
  const members = useLoad(can("MEMBER_READ") && (tab === "members" || tab === "log") ? "members" : null, membersApi.list);
  const content = useLoad(can("CONTENT_EDIT") && tab === "upkeep" ? "content" : null, loadContent);
  const health = useLoad(tab === "upkeep" ? "health" : null, api.checkReadiness);
  // 남은 경제 일정이 얼마 없으면 어느 탭에서나 알려야 해서 화면이 열릴 때 함께 읽는다.
  const calendar = useLoad("econ-coverage", econCalendarApi.coverage);
  const usageDays = usageSpan(params.get("days"));
  const usage = useLoad(tab === "usage" ? `usage-${usageDays}` : null, () => usageApi.overview(usageDays));
  const errorDays = errorSpan(params.get("recent"));
  const clientErrors = useLoad(tab === "errors" ? `errors-${errorDays}` : null, () => usageApi.clientErrors(errorDays));
  const notices = useLoad(tab === "notices" ? "notices" : null, () => announcementsApi.list().then(data => data.items));
  // 다른 탭을 보고 와도 적던 답과 쓰던 공지가 남도록 화면이 들고 있는다.
  const [drafts, setDrafts] = useState<ReplyDrafts>({});
  const [noticeDrafts, setNoticeDrafts] = useState<NoticeDrafts>({});
  useUnsaved(Object.values(drafts).some(draft => draft?.body.trim()) || Object.values(noticeDrafts).some(Boolean));
  const mail = trend.data?.mailProvider ?? null;

  const reloadReports = () => [waiting, settled, restrictions].forEach(source => source.reload());
  const refresh = () => {
    [overview, trend, inquiries, members, content, health, calendar, usage, clientErrors, notices].forEach(source => source.reload());
    reloadReports();
  };

  return (
    <main className="page">
      <PageHead
        title="운영 현황"
        lead="맡은 일과 함께 가입과 학습이 어떤지 볼 수 있어요."
        actions={<RefreshControl at={overview.data?.generatedAt ?? null} onRefresh={refresh} />}
      />
      <EconWarning source={calendar} />
      <Glance overview={overview} trend={trend} inquiries={can("INQUIRY_HANDLE") ? inquiries : null} reports={can("COMMUNITY_MODERATE") ? waiting : null} />
      <Tabs label="운영 현황 나눠 보기" tabs={tabs} value={tab} onChange={value => change({ tab: value === tabs[0].value ? null : value, actor: null, target: null })}>
        <div className="ad-panel">
          {tab === "inquiries" && (
            <Loaded from={inquiries} what="의견을">
              {items => <Inquiries items={items} mail={mail} drafts={drafts} onDrafts={setDrafts} onChanged={inquiries.reload} />}
            </Loaded>
          )}
          {tab === "reports" && <Reports waiting={waiting} done={settled} restrictions={restrictions} onChanged={reloadReports} />}
          {tab === "activity" && (
            <Loaded from={trend} what="날짜별 숫자를" rows={3}>
              {data => <Activity trend={data} overview={overview.data} />}
            </Loaded>
          )}
          {tab === "members" && (
            <Loaded from={members} what="회원을">
              {items => <MemberTable items={items} onChanged={members.reload} />}
            </Loaded>
          )}
          {tab === "usage" && <UsageStats source={usage} span={usageDays} />}
          {tab === "log" && <AccessLog members={members.data} />}
          {tab === "notices" && <Announcements source={notices} drafts={noticeDrafts} onDrafts={setNoticeDrafts} />}
          {tab === "errors" && <ClientErrors source={clientErrors} span={errorDays} />}
          {tab === "upkeep" && <Upkeep content={can("CONTENT_EDIT") ? content : null} canIngest={can("DATA_INGEST")} calendar={calendar} health={health.data} overview={overview} mail={mail} />}
        </div>
      </Tabs>
    </main>
  );
}
