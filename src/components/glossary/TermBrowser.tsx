import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { GlossaryTermSummary } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import Icon from "../Icon";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import TermText from "./TermText";
import { levelName, loadTerm, type Catalog } from "./terms";
import { useReadingScroll } from "../../hooks/useReadingScroll";
import BookmarkButton from "../notebook/BookmarkButton";
import NoteBox from "../notebook/NoteBox";

/** 한 번에 그리는 줄 수. 수백 개를 한꺼번에 그리면 입력할 때마다 목록이 버벅인다. */
const STEP = 60;

type UrlOf = (slug: string | null) => string;

/**
 * 왼쪽에서 용어를 고르고 오른쪽에서 읽는 두 칸. 사전과 책갈피한 용어가 함께 쓴다.
 * 고르기 전에는 첫 용어를 보여 주고, 좁은 화면에서는 고른 뒤에만 설명을 연다.
 */
export default function TermBrowser({ terms, similar = [], grouped, picked, urlOf, catalog, children }: {
  terms: GlossaryTermSummary[];
  /** 찾는 말과 뜻이 비슷한 용어. 목록 끝에 따로 붙는다. */
  similar?: GlossaryTermSummary[];
  /** 분야 이름으로 묶어 보여 줄지 */
  grouped?: boolean;
  picked: string | null;
  urlOf: UrlOf;
  catalog: Catalog;
  /** 목록 위에 놓을 찾기와 고르기 */
  children?: ReactNode;
}) {
  const shown = picked ?? terms[0]?.slug ?? similar[0]?.slug ?? null;
  const body = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  useReadingScroll(picked !== null, shown, body);

  // 본문의 링크로 다른 용어를 열어도 목록이 그 줄을 따라간다. 목록 칸만 움직이고 화면은 그대로 둔다.
  useEffect(() => {
    const row = pane.current?.querySelector<HTMLElement>("[aria-current]");
    if (!pane.current || !row) return;
    const gap = row.getBoundingClientRect().top - pane.current.getBoundingClientRect().top;
    if (gap < 0 || gap + row.offsetHeight > pane.current.clientHeight) pane.current.scrollTop += gap - pane.current.clientHeight / 3;
  }, [shown]);

  return (
    <div className={`gl${picked ? " is-reading" : ""}`}>
      <div className="gl-side">
        {children}
        <div ref={pane} className="gl-pane">
          <TermList terms={terms} shown={shown} urlOf={urlOf} grouped={grouped ? catalog : null} />
          {similar.length > 0 && (
            <>
              <p className="gl-group" id="gl-similar">뜻이 비슷한 용어</p>
              <ul className="gl-list" aria-labelledby="gl-similar">{similar.map(term => <Row key={term.slug} term={term} shown={shown} urlOf={urlOf} />)}</ul>
            </>
          )}
        </div>
      </div>
      <div ref={body} className="gl-body" tabIndex={-1}>
        <Link className="page-back gl-back" to={urlOf(null)}><Icon name="prev" size={18} />용어 목록</Link>
        {shown && <Reader key={shown} slug={shown} urlOf={urlOf} catalog={catalog} />}
      </div>
    </div>
  );
}

function TermList({ terms, shown, urlOf, grouped }: { terms: GlossaryTermSummary[]; shown: string | null; urlOf: UrlOf; grouped: Catalog | null }) {
  const [limit, setLimit] = useState(STEP);
  const at = terms.findIndex(term => term.slug === shown);
  const visible = terms.slice(0, Math.max(limit, at + 1));
  const left = terms.length - visible.length;

  // 받은 순서가 이미 분야 순서라 이어지는 같은 분야끼리만 묶는다.
  const groups: GlossaryTermSummary[][] = [];
  for (const term of visible) {
    const last = groups.at(-1);
    if (last && (!grouped || last[0].categoryId === term.categoryId)) last.push(term);
    else groups.push([term]);
  }

  return (
    <nav aria-label="용어 목록">
      {groups.map(group => {
        const category = grouped?.categories.find(item => item.id === group[0].categoryId);
        return (
          <div key={group[0].categoryId}>
            {category && <p className="gl-group">{category.name}</p>}
            <ul className="gl-list">{group.map(term => <Row key={term.slug} term={term} shown={shown} urlOf={urlOf} />)}</ul>
          </div>
        );
      })}
      {left > 0 && (
        <button type="button" className="btn btn-secondary btn-small btn-block gl-more" onClick={() => setLimit(visible.length + STEP)}>
          {Math.min(left, STEP)}개 더 보기
        </button>
      )}
    </nav>
  );
}

function Row({ term, shown, urlOf }: { term: GlossaryTermSummary; shown: string | null; urlOf: UrlOf }) {
  return (
    <li>
      <Link to={urlOf(term.slug)} aria-current={term.slug === shown ? "page" : undefined}>
        <strong>{term.term}</strong>
        <small>{levelName(term.level)}</small>
        <span>{term.definition}</span>
      </Link>
    </li>
  );
}

function Reader({ slug, urlOf, catalog }: { slug: string; urlOf: UrlOf; catalog: Catalog }) {
  const term = useLoad(slug, () => loadTerm(slug));
  if (term.data === "missing") return <div className="empty"><p>사전에 없는 용어예요. 목록에서 다른 용어를 골라 주세요.</p></div>;
  // 이름과 한 줄 뜻은 목록에 이미 있으므로 나머지를 읽는 동안 먼저 보여 준다.
  const head = term.data ?? catalog.bySlug.get(slug);
  return (
    <article>
      {head && (
        <header className="gl-head">
          <div>
            <h2>{head.term}</h2>
            <p>{head.definition}</p>
          </div>
          <BookmarkButton type="TERM" itemKey={slug} label={head.term} />
        </header>
      )}
      {term.data ? <TermText term={term.data} catalog={catalog} urlOf={urlOf} heading="h3" />
        : term.failed ? <LoadError message="용어 설명을 불러오지 못했어요." onRetry={term.reload} />
        : <PageSkeleton variant="article" label="용어 설명을 불러오는 중이에요" />}
      {term.data && <NoteBox type="TERM" itemKey={slug} heading="h3" />}
    </article>
  );
}
