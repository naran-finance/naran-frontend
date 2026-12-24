import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Comparison from "../components/diagnosis/Comparison";
import { diagnosedOn } from "../components/diagnosis/when";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import "../styles/diagnosis.css";

/** 지난 진단 목록. 두 개를 고르면 무엇이 달라졌는지 아래에 보여 준다. */
export default function HistoryPage() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Math.floor(Number(params.get("page"))) - 1) || 0;
  const { data, failed, reload } = useLoad(`history:${page}`, () => api.getHistory(page));
  const items = data?.items ?? [];
  const picked = items.filter(item => params.getAll("pick").includes(item.id)).slice(0, 2);

  function queryFor(nextPage: number, picks: string[] = []) {
    const next = new URLSearchParams(picks.map(id => ["pick", id]));
    if (nextPage > 0) next.set("page", String(nextPage + 1));
    return next.toString();
  }

  function toggle(id: string) {
    const ids = picked.map(item => item.id);
    setParams(queryFor(page, ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id]), { replace: true });
  }

  return (
    <main className="page">
      <PageHead title="진단 이력" lead="지난 진단을 다시 보고, 두 개를 골라 무엇이 달라졌는지 비교할 수 있어요." back={{ to: "/start", label: pageLabel("/start") }} />
      {!data ? (
        failed
          ? <LoadError message="진단 이력을 불러오지 못했어요." onRetry={reload} />
          : <PageSkeleton rows={4} label="진단 이력을 불러오는 중이에요" />
      ) : items.length === 0 ? (
        <div className="empty">
          <p>{page > 0 ? "이 페이지에는 진단 기록이 없어요." : "아직 마친 진단이 없어요. 진단을 하면 여기에 하나씩 쌓여요."}</p>
          {page > 0 ? <Link className="btn btn-secondary" to="/history">첫 페이지로</Link> : <Link className="btn btn-primary" to="/start">{pageLabel("/start")} 하기</Link>}
        </div>
      ) : (
        <>
          <ul className="rows dg-history" aria-label="지난 진단">
            {items.map(item => {
              const on = picked.includes(item);
              return (
                <li key={item.id}>
                  <label>
                    <input type="checkbox" checked={on} disabled={!on && picked.length === 2} onChange={() => toggle(item.id)} />
                    <span><strong>{item.profile?.profileLabel}</strong>{diagnosedOn(item.createdAt)}, {item.profile?.totalScore}점</span>
                  </label>
                  <Link className="btn btn-secondary btn-small" to={`/result/${item.id}`} aria-label={`${diagnosedOn(item.createdAt)} 결과 보기`}>결과 보기</Link>
                </li>
              );
            })}
          </ul>
          {(page > 0 || data.hasNext) && (
            <nav className="dg-pages" aria-label="이력 페이지 이동">
              {page > 0 && <PageLink query={queryFor(page - 1)}>최근 기록</PageLink>}
              <span>{page + 1}페이지</span>
              {data.hasNext && <PageLink query={queryFor(page + 1)}>지난 기록</PageLink>}
            </nav>
          )}
          <section className="section" aria-labelledby="dg-compare">
            <div className="section-head">
              <h2 id="dg-compare">두 진단 비교하기</h2>
              <p>점수가 높아졌다고 더 좋은 결과는 아니에요. 어떤 답이 달라졌는지를 보세요.</p>
            </div>
            <div role="status">
              {picked.length === 2 ? <Comparison newer={picked[0]} older={picked[1]} more={items.length > 2} />
                : <div className="empty"><p>{items.length === 1 && page === 0 && !data.hasNext ? "진단이 두 번 쌓이면 여기에서 비교할 수 있어요." : picked.length === 1 ? "하나 더 골라 주세요." : "위 목록에서 두 개를 고르면 달라진 점이 여기에 나와요."}</p></div>}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

function PageLink({ query, children }: { query: string; children: ReactNode }) {
  return <Link className="btn btn-secondary btn-small" to={{ pathname: "/history", search: query }} onClick={() => window.scrollTo({ top: 0 })}>{children}</Link>;
}
