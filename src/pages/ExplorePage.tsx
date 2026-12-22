import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { CategoryRecommendationResponse, ProductResponse } from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Stepper from "../components/Stepper";
import { KINDS } from "../components/diagnosis/kinds";
import { plain } from "../components/diagnosis/plain";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import { RISK_LABELS } from "../lib/format";
import "../styles/diagnosis.css";

interface ProductKind extends CategoryRecommendationResponse {
  description: string;
  products: ProductResponse[];
}

/** 내 성향 범위에 드는 상품 종류의 구조와 위험을 배우는 화면. 상품은 모두 예시다. */
export default function ExplorePage() {
  const { assessmentId = "" } = useParams();
  const { data, failed, reload } = useLoad(assessmentId, async () => {
    // 성향 이름과 종류 설명은 곁들이는 정보라 읽지 못해도 나머지를 보여 준다.
    const [profile, picks, categories] = await Promise.all([
      api.getAssessment(assessmentId).then(result => result.profile, () => null),
      api.getRecommendations(assessmentId),
      api.getCategories().catch(() => []),
    ]);
    const products = await Promise.all(picks.map(pick => api.getProducts(pick.categoryId)));
    const kinds = picks.map((pick, index): ProductKind => ({
      ...pick,
      description: categories.find(category => category.id === pick.categoryId)?.description ?? "",
      products: products[index],
    }));
    return { profile, kinds };
  });

  return (
    <main className="page">
      <PageHead
        title="성향별 상품 분류"
        lead="내 성향 범위에 드는 상품 종류가 어떤 구조이고 언제 손해가 나는지 배워요."
        back={{ to: `/result/${assessmentId}`, label: "진단 결과" }}
      />
      <Stepper current="explore" />
      {!data ? (
        failed
          ? <LoadError message="상품 종류를 불러오지 못했어요." onRetry={reload} />
          : <PageSkeleton rows={4} label="상품 종류를 불러오는 중입니다" />
      ) : data.kinds.length === 0 ? (
        <div className="empty">
          <p>아직 보여 드릴 상품 종류가 없어요. 진단을 마치면 볼 수 있어요.</p>
          <Link className="btn btn-primary" to={`/result/${assessmentId}`}>진단 결과 확인하기</Link>
        </div>
      ) : (
        <>
          <Notice>여기 나오는 상품은 모두 예시 데이터예요. 실제 상품과 조건이 다를 수 있고, 가입을 권하는 목록이 아니에요.</Notice>
          <p className="dg-range">
            위험등급은 1등급이 가장 위험하고 6등급이 가장 덜 위험해요. {data.profile && `${data.profile.profileLabel}은 ${data.profile.profileGrade}등급(${RISK_LABELS[data.profile.profileGrade]})이거나 그보다 덜 위험한 종류를 살펴봐요. `}
            위험이 큰 순서로 세 가지까지 나와요.
          </p>
          {data.kinds.map(kind => <KindSection key={kind.categoryId} kind={kind} assessmentId={assessmentId} />)}
          <section className="section dg-text" aria-labelledby="dg-learn">
            <div className="section-head"><h2 id="dg-learn">이제 배울 차례예요</h2></div>
            <p>상품을 이해하는 데 필요한 개념을 내 성향에 맞춘 순서로 배울 수 있어요.</p>
            <Link className="btn btn-primary dg-onward" to="/roadmap">내 성향에 맞춘 학습 과정 보기</Link>
          </section>
        </>
      )}
    </main>
  );
}

function KindSection({ kind, assessmentId }: { kind: ProductKind; assessmentId: string }) {
  const notes = KINDS[kind.categoryId];
  const titleId = `dg-${kind.categoryId}`;
  return (
    <section className="section dg-kind" aria-labelledby={titleId}>
      <div className="section-head">
        <h2 id={titleId}>{plain(kind.categoryName)}</h2>
        <span>위험등급 {kind.riskGrade}등급, {kind.riskGradeLabel}</span>
        {kind.description && <p>{plain(kind.description)}</p>}
      </div>
      {notes && (
        <dl className="dg-notes">
          <div><dt>손해가 나는 때</dt><dd>{notes.loss}</dd></div>
          <div>
            <dt>먼저 배울 개념</dt>
            <dd className="dg-links">{notes.concepts.map(({ slug, title }) => <Link key={slug} to={`/learn?concept=${encodeURIComponent(slug)}`}>{title}</Link>)}</dd>
          </div>
        </dl>
      )}
      {kind.products.length > 0 ? (
        <ul className="rows">
          {kind.products.map(product => (
            <li key={product.id}>
              <Link to={`/product/${product.id}`} state={{ from: assessmentId }}><strong>{plain(product.name)}</strong><span>{plain(product.description)}</span></Link>
            </li>
          ))}
        </ul>
      ) : <div className="empty"><p>이 종류에는 아직 예시 상품이 없어요. 다른 종류를 살펴보세요.</p></div>}
    </section>
  );
}
