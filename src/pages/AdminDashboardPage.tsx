import { useState } from "react";
import { api } from "../api/client";
import { moderationApi } from "../api/moderation";
import Activity from "../components/admin/Activity";
import AdminOnly from "../components/admin/AdminOnly";
import type { Content } from "../components/admin/ContentQueue";
import Glance from "../components/admin/Glance";
import Inquiries, { type ReplyDrafts } from "../components/admin/Inquiries";
import Loaded from "../components/admin/Loaded";
import MemberTable from "../components/admin/MemberTable";
import RefreshControl from "../components/admin/RefreshControl";
import Reports from "../components/admin/Reports";
import Upkeep from "../components/admin/Upkeep";
import { useAddress } from "../components/admin/useAddress";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useLoad } from "../hooks/useLoad";
import "../styles/admin.css";

type Tab = "inquiries" | "reports" | "activity" | "members" | "upkeep";
const TABS: { value: Tab; label: string }[] = [
  { value: "inquiries", label: "의견" },
  { value: "reports", label: "신고" },
  { value: "activity", label: "가입과 학습" },
  { value: "members", label: "회원" },
  { value: "upkeep", label: "그 밖의 관리" },
];

/** 날짜별 숫자는 화면에서 고를 수 있는 가장 긴 기간만큼 한 번에 받는다. */
const DAYS = 30;

const loadInquiries = () => api.getAdminInquiries().then(data => data.items);
const loadMembers = () => api.getAdminMembers().then(data => data.items);
const loadContent = async (): Promise<Content> => {
  const [terms, concepts] = await Promise.all([api.getAdminGlossaryTerms(), api.getAdminConcepts()]);
  return { terms: terms.items, concepts: concepts.items };
};

export default function AdminDashboardPage() {
  return <AdminOnly><Dashboard /></AdminOnly>;
}

/** 운영자가 아침에 여는 화면. 답할 의견과 확인할 신고부터 보여 주고, 나머지는 탭으로 나눈다. */
function Dashboard() {
  const { params, change } = useAddress();
  const tab = TABS.find(item => item.value === params.get("tab"))?.value ?? "inquiries";
  const overview = useLoad("overview", api.getAdminOverview);
  const trend = useLoad("trend", () => api.getAdminAnalytics(DAYS));
  const inquiries = useLoad("inquiries", loadInquiries);
  const waiting = useLoad("reports", () => moderationApi.reports(true));
  // 자주 보지 않는 탭의 자료는 그 탭을 열 때 읽는다.
  const settled = useLoad(tab === "reports" ? "settled" : null, () => moderationApi.reports(false));
  const restrictions = useLoad(tab === "reports" ? "restrictions" : null, moderationApi.restrictions);
  const members = useLoad(tab === "members" ? "members" : null, loadMembers);
  const content = useLoad(tab === "upkeep" ? "content" : null, loadContent);
  const health = useLoad(tab === "upkeep" ? "health" : null, api.checkReadiness);
  // 다른 탭을 보고 와도 적던 답이 남도록 화면이 들고 있는다.
  const [drafts, setDrafts] = useState<ReplyDrafts>({});
  const mail = trend.data?.mailProvider ?? null;

  const reloadReports = () => [waiting, settled, restrictions].forEach(source => source.reload());
  const refresh = () => {
    [overview, trend, inquiries, members, content, health].forEach(source => source.reload());
    reloadReports();
  };

  return (
    <main className="page">
      <PageHead
        title="운영 현황"
        lead="의견에 답하고 신고를 확인해요. 가입과 학습이 어떤지도 볼 수 있어요."
        actions={<RefreshControl at={overview.data?.generatedAt ?? null} onRefresh={refresh} />}
      />
      <Glance overview={overview} trend={trend} inquiries={inquiries} reports={waiting} />
      <Tabs label="운영 현황 나눠 보기" tabs={TABS} value={tab} onChange={value => change({ tab: value === "inquiries" ? null : value })}>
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
          {tab === "upkeep" && <Upkeep content={content} health={health.data} overview={overview} mail={mail} />}
        </div>
      </Tabs>
    </main>
  );
}
