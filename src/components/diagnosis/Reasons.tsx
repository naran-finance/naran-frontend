import type { AssessmentResultResponse, ProfileResponse } from "../../api/types";
import { profilePrompt } from "../../lib/aiPrompt";
import AskAi from "../ui/AskAi";
import Notice from "../ui/Notice";
import { plain } from "./plain";

/** 왜 이 성향이 나왔는지. 설명 글, 그때 고른 답, 상품을 보기 전에 확인할 점 */
export default function Reasons({ profile, evidence }: { profile: ProfileResponse; evidence: AssessmentResultResponse["evidence"] }) {
  // 글과 설문이 다르다는 알림은 바로 아래 글 비교 자리에서 알려 준다.
  const flags = evidence?.reviewFlags.filter(flag => flag.code !== "NARRATIVE_MISMATCH") ?? [];
  return (
    <section className="section dg-text" aria-labelledby="dg-why">
      <div className="section-head"><h2 id="dg-why">이렇게 나온 이유</h2></div>
      <p>{plain(profile.reasoning)}</p>
      <p className="dg-aside">
        {profile.reasoningSource === "TEMPLATE"
          ? "미리 준비해 둔 설명이에요. 등급은 답마다 정해 둔 점수로 계산해요."
          : "이 설명은 AI가 썼어요. 등급은 AI가 아니라 답마다 정해 둔 점수로 계산해요."}
      </p>
      {evidence ? (
        <>
          <h3>진단 당시의 답변</h3>
          <dl className="dg-answers">
            {evidence.answers.map(({ questionId, question, answer }) => <div key={questionId}><dt>{plain(question)}</dt><dd>{plain(answer)}</dd></div>)}
          </dl>
          <p className="dg-aside">그때 고른 답을 그대로 남긴 기록이에요. 지금 생각이 달라졌어도 이 결과는 바뀌지 않아요.</p>
          {flags.length > 0 && (
            <Notice tone="warn">
              <strong>상품을 살펴보기 전에 확인해 주세요</strong>
              <ul>{flags.map(flag => <li key={flag.code}>{plain(flag.message)}</li>)}</ul>
            </Notice>
          )}
        </>
      ) : <p className="dg-aside">예전 방식으로 한 진단이라 답변 기록이 없어요.</p>}
      {profile.reasoningSource === "TEMPLATE" && <AskAi text={profilePrompt(profile.profileLabel)} />}
    </section>
  );
}
