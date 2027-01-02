import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { LEGAL_DRAFT_NOTICE, LEGAL_IS_DRAFT, type LegalBlock, type LegalDocument } from "../content/legal";
import "../styles/legal.css";

/** 이용약관과 개인정보 처리방침. 내용은 content/legal.ts의 문서를 그대로 그린다. */
export default function LegalPage({ doc }: { doc: LegalDocument }) {
  const { hash, key } = useLocation();
  const action = useNavigationType();
  // 좁은 화면에서는 목차를 접어 두어 본문이 먼저 보이게 한다.
  const [wide] = useState(() => window.matchMedia("(min-width: 961px)").matches);

  // 목차를 누르면 그 항목으로 옮긴다. 공용 스크롤 처리는 같은 화면 안에서 주소만 바뀌면 보던 자리를 지킨다.
  useEffect(() => {
    if (action === "POP" || !hash) return;
    const section = document.getElementById(hash.slice(1));
    section?.scrollIntoView({ block: "start", behavior: "instant" });
    section?.focus({ preventScroll: true });
  }, [key, hash, action]);

  return (
    <main className="page">
      <PageHead title={doc.title} lead={doc.summary} />
      <div className="lg">
        <nav className="lg-toc" aria-label="목차">
          <details open={wide}>
            <summary>목차</summary>
            <ol>{doc.sections.map(section => <li key={section.id}><Link to={`#${section.id}`}>{section.title}</Link></li>)}</ol>
          </details>
        </nav>
        <article className="lg-body">
          {LEGAL_IS_DRAFT && <Notice tone="warn">{withBlanks(LEGAL_DRAFT_NOTICE)}</Notice>}
          <p className="lg-date">시행일 {withBlanks(doc.effectiveDate)}</p>
          {doc.sections.map(section => (
            <section key={section.id} id={section.id} tabIndex={-1} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.blocks.map((block, index) => <Block key={index} block={block} />)}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}

/** 아직 정하지 않은 [대괄호] 자리를 표시해, 시행 전에 빠짐없이 채웠는지 눈으로 확인할 수 있게 한다. */
function withBlanks(text: string): ReactNode {
  return text.split(/(\[[^\]]+\])/).map((part, index) => (index % 2 === 1 ? <mark key={index} className="lg-blank">{part}</mark> : part));
}

function Block({ block }: { block: LegalBlock }) {
  if (block.kind === "list") {
    const items = block.items.map(item => <li key={item}>{withBlanks(item)}</li>);
    return block.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
  }
  if (block.kind === "table") {
    return (
      <div className="table-wrap" tabIndex={0} role="region" aria-label={block.caption}>
        <table className={`table lg-table${block.head.length > 2 ? " is-wide" : ""}`}>
          <caption>{block.caption}</caption>
          <thead><tr>{block.head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
          <tbody>
            {block.rows.map(([name, ...cells]) => (
              <tr key={name}>
                <th scope="row">{withBlanks(name)}</th>
                {cells.map((cell, index) => <td key={index}>{withBlanks(cell)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return <p className={block.kind === "note" ? "lg-note" : undefined}>{withBlanks(block.text)}</p>;
}
