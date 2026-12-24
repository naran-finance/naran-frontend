import { useMemo } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { api } from "../api/client";
import { coursesApi } from "../api/courses";
import type { LearningTreeNode } from "../api/types";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import { useParam } from "../hooks/useParam";
import { conceptPath, coursePath, legacyConceptPath } from "../lib/learnLinks";
import "../styles/courses.css";

/** 전체 개념. 예전 주소(/learn?concept=)로 들어오면 개념 화면으로 돌린다. */
export default function LearnPage() {
  const legacy = legacyConceptPath(useLocation().search);
  return legacy ? <Navigate to={legacy} replace /> : <ConceptIndex />;
}

interface Found {
  node: LearningTreeNode;
  /** 이 개념이 속한 주제 */
  topic: string;
}

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/** 주제별로 모은 개념 목록. 찾는 말을 넣으면 주제와 상관없이 맞는 개념만 보여 준다. */
function ConceptIndex() {
  const tree = useLoad("tree", api.getLearningTree);
  // 주제마다 과정 지도로 가는 길을 붙인다. 못 불러와도 목록은 그대로 보여 준다.
  const courses = useLoad("courses", coursesApi.list);
  const [query, setQuery] = useParam("q");
  const needle = plain(query);

  const all = useMemo(() => {
    const flat: Found[] = [];
    const walk = (node: LearningTreeNode, topic: string) => { flat.push({ node, topic }); node.children.forEach(child => walk(child, topic)); };
    (tree.data?.roots ?? []).forEach(root => walk(root, root.title));
    return flat;
  }, [tree.data]);
  // 제목이 딱 맞는 것, 제목 앞이 맞는 것, 제목에 든 것, 설명에 든 것 순서. 같은 순위는 배우는 차례를 지킨다.
  const rank = ({ node }: Found) => {
    const title = plain(node.title);
    return title === needle ? 0 : title.startsWith(needle) ? 1 : title.includes(needle) ? 2 : plain(node.summary).includes(needle) ? 3 : 4;
  };
  const found = needle
    ? all.map((item, index) => ({ item, index, rank: rank(item) })).filter(entry => entry.rank < 4)
      .sort((a, b) => a.rank - b.rank || a.index - b.index).map(entry => entry.item)
    : [];
  const trackOf = (root: LearningTreeNode) => courses.data?.courses.find(course => course.kind === "TRACK" && course.id === `track-${root.slug}`);

  return (
    <main className="page">
      <PageHead
        title="개념 학습"
        lead={tree.data ? `개념 ${tree.data.conceptCount}개를 주제별로 모았어요. 순서대로 배우려면 학습 과정에서 시작해 보세요.` : "개념을 주제별로 모았어요."}
        actions={<Link className="btn btn-secondary" to="/courses">학습 과정 보기</Link>}
      />
      <div className="toolbar">
        <input
          className="field-input"
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="개념 찾기. 예: 금리, 분산, ETF"
          aria-label="개념 찾기"
        />
      </div>
      {tree.failed && <LoadError message="개념 목록을 불러오지 못했어요." onRetry={tree.reload} />}
      {!tree.data && !tree.failed && <PageSkeleton rows={6} label="개념 목록을 불러오는 중이에요" />}
      {tree.data && needle && (
        <section aria-label="찾은 개념">
          <p className="cx-found" role="status">
            {found.length > 0 ? `‘${query.trim()}’에 맞는 개념 ${found.length}개` : `‘${query.trim()}’에 맞는 개념이 없어요.`}
          </p>
          {found.length > 0 ? (
            <ul className="rows">
              {found.map(({ node, topic }) => (
                <li key={node.slug}>
                  <Link to={conceptPath(node.slug)}><strong>{node.title}</strong><span>{node.summary}</span></Link>
                  <span className="cx-where">{topic}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty">
              <p>낱말을 줄이거나 다른 말로 찾아보세요. 용어의 뜻을 찾는다면 용어 사전이 더 빨라요.</p>
              <Link className="btn btn-secondary btn-small" to={`/glossary?q=${encodeURIComponent(query.trim())}`}>용어 사전에서 찾기</Link>
            </div>
          )}
        </section>
      )}
      {tree.data && !needle && tree.data.roots.map(root => {
        const track = trackOf(root);
        return (
          <section key={root.slug} className="section" aria-labelledby={`topic-${root.slug}`}>
            <div className="section-head">
              <h2 id={`topic-${root.slug}`}><Link className="cx-topic" to={conceptPath(root.slug)}>{root.title}</Link></h2>
              {track && <Link className="section-more" to={coursePath(track.id)}>과정 지도로 배우기<Icon name="next" size={16} /></Link>}
              <p>{root.summary}<span className="cx-count">개념 {root.descendantCount + 1}개</span></p>
            </div>
            <ul className="cx-groups">
              {root.children.map(node => (
                <li key={node.slug}>
                  <Row node={node} />
                  {node.children.length > 0 && (
                    <ul className="cx-sub">
                      {node.children.map(child => <li key={child.slug}><Row node={child} /></li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {tree.data && <p className="page-note">{tree.data.notice}</p>}
    </main>
  );
}

function Row({ node }: { node: LearningTreeNode }) {
  return (
    <Link className="cx-row" to={conceptPath(node.slug)}>
      <span><strong>{node.title}</strong><span>{node.summary}</span></span>
      {node.quizCount > 0 && <em>문제 {node.quizCount}개</em>}
    </Link>
  );
}
