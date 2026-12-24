import { useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import GlossaryQuiz from "../components/glossary/GlossaryQuiz";
import SearchField from "../components/glossary/SearchField";
import TermBrowser from "../components/glossary/TermBrowser";
import { LEVELS, findTerms, loadCatalog, type Catalog, type Level } from "../components/glossary/terms";
import { useSavedTerms, type SavedTerms } from "../components/glossary/useSavedTerms";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tabs from "../components/ui/Tabs";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import "../styles/glossary.css";

type Tab = "find" | "saved" | "quiz";

/** 이보다 적게 찾았을 때만 뜻이 비슷한 용어를 함께 권한다. */
const FEW = 5;

/** 주소의 조건을 읽고 바꾼다. 조건이 바뀌면 읽던 용어는 닫는다. */
function useFilters() {
  const [params, setParams] = useSearchParams();
  const change = (next: Record<string, string>, replace = true) => {
    const kept = new URLSearchParams(params);
    kept.delete("term");
    for (const [name, value] of Object.entries(next)) {
      if (value) kept.set(name, value);
      else kept.delete(name);
    }
    setParams(kept, { replace });
  };
  const urlOf = (slug: string | null) => {
    const next = new URLSearchParams(params);
    if (slug) next.set("term", slug);
    else next.delete("term");
    const query = next.toString();
    return query ? `/glossary?${query}` : "/glossary";
  };
  return { params, change, urlOf };
}

/** 용어를 찾아 읽고, 저장하고, 확인 문제를 푸는 화면. 찾는 말과 고른 용어는 주소에 남아 뒤로 가기와 공유가 된다. */
export default function GlossaryPage() {
  const { params, change } = useFilters();
  const catalog = useLoad("catalog", loadCatalog);
  const saved = useSavedTerms();
  const wanted = params.get("tab");
  const tab: Tab = wanted === "saved" || wanted === "quiz" ? wanted : "find";
  const tabs = [
    { value: "find" as Tab, label: "사전" },
    { value: "saved" as Tab, label: saved.terms?.length ? `저장한 용어 ${saved.terms.length}개` : "저장한 용어" },
    { value: "quiz" as Tab, label: "확인 문제" },
  ];

  return (
    <main className="page">
      <PageHead
        title="용어 사전"
        lead="모르는 말을 찾아 뜻과 예시를 읽고, 저장해 두었다가 확인 문제로 다시 볼 수 있어요."
        actions={<><Link className="btn btn-primary btn-small" to="/glossary/cards">단어 카드</Link><Link className="btn btn-secondary btn-small" to="/reader">기사 읽기</Link></>}
      />
      <Tabs label="용어 사전 나눠 보기" tabs={tabs} value={tab} onChange={next => change({ tab: next === "find" ? "" : next }, false)}>
        {!catalog.data ? (
          <div className="gl-wait">
            {catalog.failed ? <LoadError message="용어 사전을 불러오지 못했어요." onRetry={catalog.reload} /> : <PageSkeleton rows={8} variant="split" label="용어 사전을 불러오는 중이에요" />}
          </div>
        )
          : tab === "find" ? <Find catalog={catalog.data} saved={saved} />
          : tab === "saved" ? <Saved catalog={catalog.data} saved={saved} />
          : <GlossaryQuiz catalog={catalog.data} category={params.get("category") ?? ""} onCategory={id => change({ category: id })} />}
      </Tabs>
    </main>
  );
}

function Find({ catalog, saved }: { catalog: Catalog; saved: SavedTerms }) {
  const { params, change, urlOf } = useFilters();
  const q = (params.get("q") ?? "").trim();
  const category = params.get("category") ?? "";
  const level = LEVELS.find(item => item.value === params.get("level"))?.value ?? "";

  const found = useLoad(q || null, () => api.getGlossaryTerms({ q }));
  const terms = useMemo(
    () => findTerms(catalog.terms, q, found.data?.terms).filter(term => (!category || term.categoryId === category) && (!level || term.level === level)),
    [catalog, q, found.data, category, level],
  );
  const searching = q !== "" && !found.data && !found.failed;
  const near = useLoad(q.length > 1 && !searching && terms.length < FEW ? q : null, () => api.searchTermsByQuestion(q, 4));
  const similar = (near.data?.results ?? []).flatMap(hit => catalog.bySlug.get(hit.slug) ?? []).filter(term => !terms.includes(term));
  const about = catalog.categories.find(item => item.id === category);

  return (
    <TermBrowser terms={terms} similar={similar} grouped={!q && !category} picked={params.get("term")} urlOf={urlOf} catalog={catalog} saved={saved}>
      <div className="gl-filters">
        <SearchField value={q} onSearch={word => change({ q: word })} label="용어 찾기" placeholder="용어나 궁금한 문장" />
        <select className="field-input" value={category} onChange={event => change({ category: event.target.value })} aria-label="분야">
          <option value="">전체 분야</option>
          {catalog.categories.map(item => <option key={item.id} value={item.id}>{item.name} ({item.termCount})</option>)}
        </select>
        <Segmented<Level | "">
          label="난이도"
          options={[{ value: "", label: "전체" }, ...LEVELS]}
          value={level}
          onChange={value => change({ level: value })}
        />
        {about && <p className="gl-about">{about.description}</p>}
        <p className="gl-count" role="status">
          {terms.length > 0 ? `${q ? `‘${q}’에 맞는 ` : ""}용어 ${terms.length}개` : searching ? "찾는 중이에요" : "맞는 용어가 없어요. 다른 말로 찾거나 조건을 지워 보세요."}
        </p>
        {found.failed && <LoadError message="줄임말 같은 다른 이름까지는 찾지 못했어요." onRetry={found.reload} />}
        {terms.length === 0 && !searching && (
          <button type="button" className="btn btn-secondary btn-small" onClick={() => change({ q: "", category: "", level: "" })}>조건 지우기</button>
        )}
      </div>
    </TermBrowser>
  );
}

function Saved({ catalog, saved }: { catalog: Catalog; saved: SavedTerms }) {
  const { user, checkingSession } = useAuth();
  const { pathname, search } = useLocation();
  const { params, change, urlOf } = useFilters();

  if (!user && !checkingSession) {
    return (
      <div className="gl-wait empty">
        <p>로그인하면 용어를 저장해 두고 어느 기기에서나 다시 볼 수 있어요.</p>
        <Link className="btn btn-primary" to="/login" state={{ from: pathname + search }}>로그인</Link>
      </div>
    );
  }
  if (saved.failed) return <div className="gl-wait"><LoadError message="저장한 용어를 불러오지 못했어요." onRetry={saved.reload} /></div>;
  if (!saved.terms) return <div className="gl-wait"><PageSkeleton rows={6} variant="split" label="저장한 용어를 불러오는 중이에요" /></div>;
  if (saved.terms.length === 0) {
    return (
      <div className="gl-wait empty">
        <p>아직 저장한 용어가 없어요. 용어 설명에서 저장을 누르면 여기에 모여요.</p>
        <button type="button" className="btn btn-secondary" onClick={() => change({ tab: "" }, false)}>사전에서 고르기</button>
      </div>
    );
  }
  return (
    <TermBrowser terms={saved.terms} picked={params.get("term")} urlOf={urlOf} catalog={catalog} saved={saved}>
      <div className="gl-filters">
        <Link className="btn btn-primary btn-small" to="/glossary/cards?deck=saved">저장한 용어를 카드로 외우기</Link>
      </div>
    </TermBrowser>
  );
}
