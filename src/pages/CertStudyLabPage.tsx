import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import type { CertGradedItem } from "../api/types";
import LoadError from "../components/LoadError";
import Practice from "../components/cert/Practice";
import SourceList from "../components/cert/SourceList";
import SourceNote from "../components/cert/SourceNote";
import WrongNotes from "../components/cert/WrongNotes";
import StudyStatus from "../components/cert/status/StudyStatus";
import { useGuestWrongNotes } from "../components/cert/guestWrongNotes";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useAuth } from "../context/AuthContext";
import { useCelebrationHold } from "../hooks/useCelebrationHold";
import { useLoad } from "../hooks/useLoad";
import MockExamPanel from "./cert/MockExamPanel";
import { readSavedExam } from "./cert/examStorage";
import "../styles/cert.css";

const TABS = ["practice", "exam", "wrong", "status", "sources"] as const;
type Tab = (typeof TABS)[number];
const isTab = (value: string | null): value is Tab => TABS.some(tab => tab === value);

/** 투자자산운용사 시험 준비: 문제 풀기, 실전 모의고사, 오답 복습, 내 현황, 근거 자료. 보는 탭은 주소(?tab=)에 있다. */
export default function CertStudyLabPage() {
  const { user, isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const overview = useLoad(isAuthenticated ? "member" : "guest", api.getCertOverview);
  const guest = useGuestWrongNotes();
  // 보던 시험이 남아 있으면 그 시험부터 연다. 다른 탭을 보는 동안에도 시간이 가고 제때 제출되도록 처음부터 띄워 둔다.
  const [resumed] = useState(() => readSavedExam() !== null);
  const [running, setRunning] = useState(resumed);
  const [reported, setReported] = useState(false);

  const wanted = params.get("tab");
  const tab: Tab = isTab(wanted) ? wanted : resumed ? "exam" : "practice";
  // 한 번 연 탭은 숨겨 두기만 해서 풀던 답이 남는다.
  const [opened, setOpened] = useState({ practice: tab === "practice", exam: tab === "exam" || resumed });
  if ((tab === "practice" || tab === "exam") && !opened[tab]) setOpened({ ...opened, [tab]: true });

  const open = (next: Tab) => setParams(before => {
    const merged = new URLSearchParams(before);
    merged.set("tab", next);
    return merged;
  }, { replace: true });
  /** 본문 단추로 탭을 옮기면 새 내용의 처음부터 보여 준다. */
  const jumpTo = (next: Tab) => { open(next); window.scrollTo({ top: 0, behavior: "instant" }); };
  const record = (items: CertGradedItem[]) => (isAuthenticated ? overview.reload() : guest.record(items));

  const wrongCount = isAuthenticated ? overview.data?.totalWrongPendingCount ?? 0 : guest.items.length;
  // 문제를 하나씩 풀거나 시험을 보는 동안에는 축하 창을 미룬다. 모의고사 성적표가 보이면 미뤄 둔 것이 뜬다.
  useCelebrationHold(!(tab === "exam" && reported));
  const inExam = tab === "exam" && running;
  return (
    <main className="page">
      <PageHead title="투운사 시험" lead={inExam ? undefined : "과목과 단원을 골라 문제를 풀고, 시간을 재며 모의고사를 보고, 틀린 문제를 다시 풀어요."} />
      {!inExam && <SourceNote overview={overview.data} />}
      <Tabs
        label="시험 준비"
        tabs={[
          { value: "practice", label: "문제 풀기" },
          { value: "exam", label: running ? "실전 모의고사 (진행 중)" : "실전 모의고사" },
          { value: "wrong", label: wrongCount > 0 ? `오답 복습 (${wrongCount})` : "오답 복습" },
          { value: "status", label: "내 현황" },
          { value: "sources", label: "근거 자료" },
        ]}
        value={tab}
        onChange={open}
      >
        {overview.failed && !overview.data && tab === "practice" && (
          <div className="ct-tab"><LoadError message="과목과 단원 정보를 불러오지 못했어요. 문제는 그대로 풀 수 있어요." onRetry={overview.reload} /></div>
        )}
        {opened.practice && (
          <Practice key={user?.id ?? "guest"} owner={user?.id ?? null} active={tab === "practice"} overview={overview.data} overviewFailed={overview.failed} onGraded={record} onOpenWrongNotes={() => jumpTo("wrong")} />
        )}
        {opened.exam && (
          <MockExamPanel active={tab === "exam"} isAuthenticated={isAuthenticated} onSubmitted={record} onRunningChange={setRunning} onReportChange={setReported} onOpenWrongNotes={() => jumpTo("wrong")} />
        )}
        {tab === "wrong" && <WrongNotes isAuthenticated={isAuthenticated} guestItems={guest.items} onGraded={record} onPractice={() => jumpTo("practice")} />}
        {tab === "status" && <StudyStatus isAuthenticated={isAuthenticated} onOpenExam={() => jumpTo("exam")} />}
        {tab === "sources" && <SourceList />}
      </Tabs>
    </main>
  );
}
