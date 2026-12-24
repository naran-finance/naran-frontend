import { useParams } from "react-router-dom";
import { api } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Stepper from "../components/Stepper";
import NextSteps from "../components/diagnosis/NextSteps";
import Outcome from "../components/diagnosis/Outcome";
import Reasons from "../components/diagnosis/Reasons";
import ResultPending from "../components/diagnosis/ResultPending";
import WritingCheck from "../components/diagnosis/WritingCheck";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import "../styles/diagnosis.css";

/** 진단 하나의 결과. 성향과 그렇게 나온 이유, 다음에 배울 것을 보여 준다. 넓은 화면에서는 다음에 배울 것이 옆에 나란히 보인다. */
export default function ResultPage() {
  const { assessmentId = "" } = useParams();
  const { data, failed, reload } = useLoad(assessmentId, () => api.getAssessment(assessmentId));

  return (
    <main className="page">
      <PageHead
        title="진단 결과"
        lead="무엇을 먼저 배울지 정하는 데 쓰는 결과예요. 투자를 권하거나 자문하는 것이 아니에요."
        back={{ to: "/start", label: pageLabel("/start") }}
      />
      <Stepper current="result" />
      {data?.profile ? (
        <div className="split">
          <div>
            <Outcome profile={data.profile} answeredAt={data.createdAt} />
            <Reasons profile={data.profile} evidence={data.evidence} />
            <WritingCheck signal={data.evidence?.narrative ?? null} grade={data.profile.profileGrade} />
          </div>
          <NextSteps assessmentId={data.id} />
        </div>
      ) : data ? <ResultPending failed={data.status === "FAILED"} onCheck={reload} />
        : failed ? <LoadError message="진단 결과를 불러오지 못했어요." onRetry={reload} />
        : <PageSkeleton variant="article" label="진단 결과를 불러오는 중이에요" />}
    </main>
  );
}
