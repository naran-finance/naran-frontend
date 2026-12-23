import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { pageLabel } from "../../content/nav";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { plain } from "./plain";

/** 결과를 본 다음에 할 일. 먼저 배울 개념 몇 개와, 이어서 볼 화면 */
export default function NextSteps({ assessmentId }: { assessmentId: string }) {
  const { data, failed, reload } = useLoad("learning-path", api.getLearningPath);
  const concepts = data?.concepts.slice(0, 3) ?? [];
  return (
    <div>
      <section aria-labelledby="dg-next">
        <div className="section-head">
          <h2 id="dg-next">다음에 배울 것</h2>
          {data?.basis && data.basis.assessmentId !== assessmentId && <p>이 결과가 아니라 가장 최근에 마친 진단을 기준으로 골랐어요.</p>}
        </div>
        {!data ? (
          failed
            ? <LoadError message="먼저 배울 개념을 불러오지 못했어요." onRetry={reload} />
            : <PageSkeleton rows={3} label="먼저 배울 개념을 고르는 중입니다" />
        ) : concepts.length > 0 ? (
          <ol className="rows">
            {concepts.map(step => (
              <li key={step.slug}><Link to={`/learn?concept=${encodeURIComponent(step.slug)}`}><strong>{step.title}</strong><span>{plain(step.reason)}</span></Link></li>
            ))}
          </ol>
        ) : <p className="dg-text">먼저 볼 개념은 확인 문제를 모두 맞혔어요. 학습 과정에서 다음 단계로 이어 가세요.</p>}
        <Link className="btn btn-primary btn-block dg-onward" to="/roadmap">내 성향에 맞춘 학습 과정 보기</Link>
      </section>

      <section className="section" aria-labelledby="dg-more">
        <div className="section-head"><h2 id="dg-more">이어서 볼 화면</h2></div>
        <ul className="rows">
          <li><Link to={`/explore/${assessmentId}`}><strong>성향별 상품 분류</strong><span>내 성향 범위에 드는 예시 상품 종류가 어떤 구조이고 언제 손해가 나는지 배워요.</span></Link></li>
          <li><Link to="/history"><strong>진단 이력</strong><span>지난 진단과 무엇이 달라졌는지 비교해요.</span></Link></li>
          <li><Link to="/learn"><strong>{pageLabel("/learn")}</strong><span>내 성향 범위를 벗어난 상품도 개념은 모두 배울 수 있어요.</span></Link></li>
        </ul>
      </section>
    </div>
  );
}
