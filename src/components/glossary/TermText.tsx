import { Link } from "react-router-dom";
import type { GlossaryTerm } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import { levelName, loadConcept, type Catalog } from "./terms";

/** 용어 설명 본문. 사전의 오른쪽 칸과 용어 풀이 화면이 함께 쓴다. 이름과 한 줄 뜻은 각 화면의 머리에 있다. */
export default function TermText({ term, catalog, urlOf, heading: Heading }: {
  term: GlossaryTerm;
  /** 함께 볼 용어와 분야의 이름. 아직 못 읽었으면 그 자리만 비운다. */
  catalog: Catalog | null;
  urlOf: (slug: string) => string;
  heading: "h2" | "h3";
}) {
  const category = catalog?.categories.find(item => item.id === term.categoryId);
  const related = term.related.flatMap(slug => catalog?.bySlug.get(slug) ?? []);
  const otherName = term.fullName && term.fullName !== term.term ? term.fullName.replace(/\s+,\s+/g, ", ") : null;

  return (
    <div className="gl-text">
      <dl className="gl-names">
        {otherName && <div><dt>다른 이름</dt><dd>{otherName}</dd></div>}
        {term.english && <div><dt>영어</dt><dd lang="en">{term.english}</dd></div>}
        {category && <div><dt>분야</dt><dd><Link to={`/glossary?category=${encodeURIComponent(category.id)}`}>{category.name}</Link></dd></div>}
        <div><dt>난이도</dt><dd>{levelName(term.level)}</dd></div>
      </dl>
      {term.explanation && (
        <section>
          <Heading>쉽게 이해하기</Heading>
          <p>{term.explanation}</p>
        </section>
      )}
      {term.formula && (
        <section>
          <Heading>계산식</Heading>
          <p className="gl-formula">{term.formula}</p>
        </section>
      )}
      {term.example && (
        <section>
          <Heading>예시</Heading>
          <p>{term.example}</p>
        </section>
      )}
      {term.caution && (
        <section>
          <Heading>주의할 점</Heading>
          <p>{term.caution}</p>
        </section>
      )}
      {related.length > 0 && (
        <section>
          <Heading>함께 보면 좋은 용어</Heading>
          <ul className="rows">
            {related.map(item => (
              <li key={item.slug}><Link to={urlOf(item.slug)}><strong>{item.term}</strong><span>{item.definition}</span></Link></li>
            ))}
          </ul>
        </section>
      )}
      {term.conceptSlug && (
        <section>
          <Heading>관련 개념 학습</Heading>
          <ConceptLink slug={term.conceptSlug} />
        </section>
      )}
      <p className="page-note">
        출처: {term.sourceUrl ? <a href={term.sourceUrl} target="_blank" rel="noreferrer">{term.sourceName}</a> : term.sourceName}.
        {" "}제도, 세율, 한도는 바뀔 수 있으니 최신 내용은 출처에서 확인해 주세요.
      </p>
    </div>
  );
}

function ConceptLink({ slug }: { slug: string }) {
  const concept = useLoad(slug, () => loadConcept(slug)).data;
  return (
    <ul className="rows">
      <li>
        <Link to={`/learn?concept=${encodeURIComponent(slug)}`}>
          <strong>{concept?.title ?? "개념 학습에서 이어 읽기"}</strong>
          {concept && <span>{concept.summary}</span>}
        </Link>
      </li>
    </ul>
  );
}
