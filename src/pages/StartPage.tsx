import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import AssessmentAvailability from "../components/AssessmentAvailability";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Stepper from "../components/Stepper";
import { readDraft } from "../components/diagnosis/draft";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import "../styles/diagnosis.css";

/** 진단이 무엇인지 알려 주고 시작하게 하는 화면. 이번 달에 이미 했으면 그 결과로 가는 길이 먼저 나온다. */
export default function StartPage() {
  const { user } = useAuth();
  const [answered] = useState(() => Object.keys(readDraft(user?.id ?? "")).length);
  const { data, failed, reload } = useLoad("start", async () => {
    const [availability, latest] = await Promise.all([
      api.getAvailability(),
      // 지난 결과는 곁들이는 정보라 읽지 못해도 진단은 시작할 수 있게 한다.
      api.getHistory().then(history => history.items[0] ?? null, () => null),
    ]);
    return { availability, latest };
  });

  return (
    <main className="page">
      <PageHead
        title={pageLabel("/start")}
        lead="투자할 때 위험을 얼마나 받아들일 수 있는지 알아보고, 무엇부터 배울지 정해요."
        actions={<Link className="btn btn-secondary" to="/history">진단 이력</Link>}
      />
      <Stepper current="start" />
      {data ? <AssessmentAvailability value={data.availability} latest={data.latest} answered={answered} />
        : failed ? <LoadError message="이번 달에 진단할 수 있는지 확인하지 못했어요." onRetry={reload} />
        : <PageSkeleton rows={1} label="이번 달에 진단할 수 있는지 확인하는 중입니다" />}

      <div className="dg-about">
        <section>
          <h2>무엇을 묻나요</h2>
          <div>
            <p>투자 목적, 투자 경험과 지식, 투자할 기간, 전체 금융자산에서 차지하는 비중, 견딜 수 있는 손실을 물어요.</p>
            <p>마지막에 투자에 대한 생각을 글로 적을 수도 있어요. 건너뛰어도 등급은 같아요.</p>
          </div>
        </section>
        <section>
          <h2>무엇을 알 수 있나요</h2>
          <div>
            <ul>
              <li>안정형부터 공격투자형까지 다섯 단계 가운데 내 성향</li>
              <li>어떤 답 때문에 그 성향이 나왔는지</li>
              <li>내 성향에서 먼저 배우면 좋은 개념과 상품 종류</li>
            </ul>
            <p>등급은 답마다 정해 둔 점수로 계산하고, AI는 결과를 설명하는 글만 도와요. 상품에 가입하거나 사고파는 기능은 없어요.</p>
          </div>
        </section>
        <section>
          <h2>왜 한 달에 한 번인가요</h2>
          <div>
            <p>원하는 등급이 나올 때까지 답을 바꿔 가며 되풀이하면 결과를 믿기 어려워요. 그래서 그달의 생각을 한 번만 남겨요. 다음 달에 다시 답하면 무엇이 달라졌는지 비교할 수 있어요.</p>
            <p>한국 시간으로 매달 1일에 다시 할 수 있어요. 나란이 정한 기준이라 금융회사가 다시 진단하는 기준과는 다를 수 있어요.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
