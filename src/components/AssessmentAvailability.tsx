import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { AssessmentResultResponse, AvailabilityResponse } from "../api/types";
import { dayLabel, dayOf } from "../lib/day";
import { diagnosedOn } from "./diagnosis/when";
import "../styles/diagnosis.css";

/** 이번 달에 진단을 할 수 있는지와 지금 할 일. 시작 화면과 질문 화면이 함께 쓴다. */
export default function AssessmentAvailability({ value, latest = null, answered = 0 }: {
  value: AvailabilityResponse;
  /** 가장 최근에 마친 진단 */
  latest?: AssessmentResultResponse | null;
  /** 답하다 만 질문 수 */
  answered?: number;
}) {
  const { canSubmit, currentAssessmentId, currentStatus, nextAvailableAt } = value;
  const resultUrl = `/result/${currentAssessmentId}`;

  if (canSubmit) {
    return (
      <Panel title={answered > 0 ? "답하던 진단이 남아 있어요" : "이번 달 진단을 할 수 있어요"}>
        <p>{answered > 0 ? `질문 ${answered}개에 답해 두었어요. 그다음부터 이어서 하면 돼요.` : "질문 5개에 답하면 돼요. 2분쯤 걸리고, 중간에 나갔다 와도 고른 답은 남아 있어요."}</p>
        <div className="dg-go">
          <Link className="btn btn-primary" to="/diagnosis">{answered > 0 ? "이어서 답하기" : "이번 달 진단 시작"}</Link>
          {latest?.profile && <Link to={`/result/${latest.id}`}>{diagnosedOn(latest.createdAt)} 결과 보기({latest.profile.profileLabel})</Link>}
        </div>
      </Panel>
    );
  }

  if (currentStatus === "PROCESSING") {
    return (
      <Panel title="제출한 진단의 결과를 만들고 있어요">
        <p>보통 1분 안에 끝나요. 결과 화면을 열어 두면 다 되었을 때 바로 보여 드려요.</p>
        <div className="dg-go"><Link className="btn btn-primary" to={resultUrl}>결과 화면으로 가기</Link></div>
      </Panel>
    );
  }

  const mine = latest?.id === currentAssessmentId ? latest?.profile : null;
  return (
    <Panel title="이번 달 진단을 마쳤어요">
      <p>
        {mine && <>결과는 <strong>{mine.profileLabel}</strong>이에요. </>}
        {nextAvailableAt && `다음 진단은 ${dayLabel(dayOf(nextAvailableAt))}부터 할 수 있어요.`}
      </p>
      <div className="dg-go">
        {currentAssessmentId && <Link className="btn btn-primary" to={resultUrl}>이번 달 결과 보기</Link>}
        <Link to="/courses/mine">내 성향에 맞춘 학습 과정</Link>
      </div>
    </Panel>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel dg-now" aria-labelledby="dg-now">
      <h2 id="dg-now">{title}</h2>
      {children}
    </section>
  );
}
