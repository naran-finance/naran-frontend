import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Stepper from "../components/Stepper";
import { notesOf } from "../components/diagnosis/kinds";
import { plain } from "../components/diagnosis/plain";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import "../styles/diagnosis.css";

/** 예시 상품 하나로 구조와 위험을 배우는 화면 */
export default function ProductDetailPage() {
  const { productId = "" } = useParams();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { data: product, failed, reload } = useLoad(productId, () => api.getProduct(productId));
  const notes = product ? notesOf(product) : undefined;

  return (
    <main className="page">
      <PageHead
        title={product ? plain(product.name) : "상품 구조 살펴보기"}
        lead={product && "예시 상품으로 어떤 구조이고 언제 손해가 나는지 배워요."}
        back={from ? { to: `/explore/${from}`, label: "성향별 상품 분류" } : { to: "/start", label: pageLabel("/start") }}
      />
      <Stepper current="explore" />
      {product ? (
        <>
          <div className="split">
            <div className="dg-text dg-product">
              <section aria-labelledby="dg-structure">
                <h2 id="dg-structure">어떤 구조인가요</h2>
                <p>{plain(product.description)}</p>
              </section>
              {notes && (
                <>
                  <section aria-labelledby="dg-loss">
                    <h2 id="dg-loss">언제 손해가 나나요</h2>
                    <p>{notes.loss}</p>
                  </section>
                  <section aria-labelledby="dg-concepts">
                    <h2 id="dg-concepts">먼저 배울 개념</h2>
                    <ul className="rows">
                      {notes.concepts.map(({ slug, title }) => <li key={slug}><Link to={`/learn?concept=${encodeURIComponent(slug)}`}><strong>{title}</strong></Link></li>)}
                    </ul>
                  </section>
                </>
              )}
            </div>
            <aside className="panel" aria-label="상품 정보">
              <dl className="facts">
                <div><dt>종류</dt><dd>{plain(product.categoryName)}</dd></div>
                <div><dt>위험등급</dt><dd>{product.riskGrade}등급, {product.riskGradeLabel}</dd></div>
                <div><dt>예상 투자 기간</dt><dd>{plain(product.expectedPeriod)}</dd></div>
              </dl>
              <p className="dg-aside">위험등급은 1등급이 가장 위험하고 6등급이 가장 덜 위험해요.</p>
            </aside>
          </div>
          <p className="page-note">{plain(product.disclaimer)}</p>
        </>
      ) : failed ? <LoadError message="상품 설명을 불러오지 못했어요." onRetry={reload} />
        : <PageSkeleton variant="article" label="상품 설명을 불러오는 중입니다" />}
    </main>
  );
}
