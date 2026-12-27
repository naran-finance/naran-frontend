import { Link, useLocation } from "react-router-dom";
import type { CertOverviewResponse } from "../../api/types";

/** 전문가 검수가 어디까지 왔는지. 마친 문제가 아직 없으면 수를 세지 않고 진행 중이라고만 알린다. */
function reviewProgress({ totalQuestions, reviewedQuestionCount }: CertOverviewResponse) {
  return reviewedQuestionCount > 0
    ? `전체 ${totalQuestions.toLocaleString("ko-KR")}문제 가운데 ${reviewedQuestionCount.toLocaleString("ko-KR")}문제가 전문가 검수를 마쳤어요.`
    : "전문가 검수는 진행 중이에요.";
}

/**
 * 누가 만든 문제이고, 전문가 검수를 얼마나 마쳤고, 어느 때 법령을 따르는지. 답을 믿을지 판단하는 근거라 문제보다 먼저 알린다.
 * 검수를 마친 문제에는 문제마다 "검수 완료" 표시가 따로 붙는다.
 */
export default function SourceNote({ overview }: { overview: CertOverviewResponse | null }) {
  const { pathname } = useLocation();
  return (
    <details className="fold ct-source">
      <summary>
        직접 만든 문제예요. 기출문제가 아니에요.
        {overview && ` ${reviewProgress(overview)} 법령은 ${overview.referenceYear}이에요.`}
      </summary>
      {overview && <p>{overview.copyrightNotice}</p>}
      {overview && <p>{overview.lawStandardNotice}</p>}
      <p>전문가가 지금 내용을 확인한 문제에는 검수 완료 표시가 붙어요. 문제나 해설을 고치면 다시 검수해요.</p>
      <p>문제마다 근거를 붙였어요. 어떤 법령과 자료를 썼는지는 <Link to={{ search: "?tab=sources" }}>근거 자료</Link>에서 볼 수 있어요.</p>
      <p>답이나 해설이 이상하면 <Link to="/feedback" state={{ from: pathname }}>의견 보내기</Link>로 알려 주세요.</p>
    </details>
  );
}
