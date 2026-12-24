import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import type { LearningAiExplainResponse, LearningConceptDetail, LearningTreeNode } from "../api/types";
import ConceptDiagram from "../components/ConceptDiagram";
import ConceptTree from "../components/ConceptTree";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import QuizPanel from "../components/QuizPanel";
import SimulatorPanel from "../components/SimulatorPanel";
import { PageSkeleton } from "../components/Skeleton";
import TopicThread from "../components/community/TopicThread";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useLoad } from "../hooks/useLoad";
import { useReadingScroll } from "../hooks/useReadingScroll";
import "../styles/learn.css";

const START_SLUG = "risk-return";
type Tab = "read" | "quiz" | "try";

const conceptUrl = (slug: string) => `/learn?concept=${encodeURIComponent(slug)}`;

/** 트리를 위에서 아래로 읽는 순서대로 편다. 이전, 다음 개념을 정할 때 쓴다. */
function flatten(nodes: LearningTreeNode[]): LearningTreeNode[] {
  return nodes.flatMap(node => [node, ...flatten(node.children)]);
}

/**
 * 왼쪽에서 개념을 고르고 오른쪽에서 읽는 화면. 고른 개념은 주소(?concept=)에 남아 뒤로 가기와 공유가 된다.
 * 좁은 화면에서는 목록과 본문을 따로 보여 준다.
 */
export default function LearnPage() {
  const [params] = useSearchParams();
  const picked = params.get("concept");
  const slug = picked ?? START_SLUG;
  const tree = useLoad("tree", api.getLearningTree);
  const concept = useLoad(slug, () => api.getLearningConcept(slug));
  const order = useMemo(() => flatten(tree.data?.roots ?? []), [tree.data]);
  const body = useRef<HTMLDivElement>(null);
  useReadingScroll(picked !== null, slug, body);

  return (
    <main className="page">
      <PageHead title="개념 학습" lead="개념을 고르면 설명을 읽고, 확인 문제를 풀고, 숫자를 바꿔 가며 실험할 수 있어요." />
      <div className={`learn${picked ? " is-reading" : ""}`}>
        <aside className="learn-list">
          {tree.data ? <ConceptTree roots={tree.data.roots} selected={slug} />
            : tree.failed ? <LoadError message="개념 목록을 불러오지 못했어요." onRetry={tree.reload} />
            : <PageSkeleton rows={6} label="개념 목록을 불러오는 중입니다" />}
        </aside>
        <div ref={body} className="learn-body" tabIndex={-1}>
          <Link className="page-back learn-back" to="/learn"><Icon name="prev" size={18} />개념 목록</Link>
          {concept.data ? <Concept key={concept.data.slug} concept={concept.data} order={order} />
            : concept.failed ? <LoadError message="개념을 불러오지 못했어요." onRetry={concept.reload} />
            : <PageSkeleton variant="article" label="개념을 불러오는 중입니다" />}
        </div>
      </div>
    </main>
  );
}

function Concept({ concept, order }: { concept: LearningConceptDetail; order: LearningTreeNode[] }) {
  const [params, setParams] = useSearchParams();
  const at = order.findIndex(node => node.slug === concept.slug);
  const canTry = at >= 0 && order[at].hasSimulation;
  const wanted = params.get("tab");
  const tab: Tab = wanted === "quiz" && concept.quizCount > 0 ? "quiz" : wanted === "try" && canTry ? "try" : "read";
  const tabs = [
    { value: "read" as Tab, label: "설명" },
    ...(concept.quizCount > 0 ? [{ value: "quiz" as Tab, label: `확인 문제 ${concept.quizCount}개` }] : []),
    ...(canTry ? [{ value: "try" as Tab, label: "숫자로 실험" }] : []),
  ];

  function open(next: Tab) {
    setParams(next === "read" ? { concept: concept.slug } : { concept: concept.slug, tab: next }, { replace: true });
  }

  const parents = concept.breadcrumb.filter(crumb => crumb.slug !== concept.slug);
  return (
    <article>
      <header className="concept-head">
        {parents.length > 0 && (
          <nav aria-label="상위 개념">
            {parents.map(crumb => <Link key={crumb.slug} to={conceptUrl(crumb.slug)}>{crumb.title}</Link>)}
          </nav>
        )}
        <h2>{concept.title}</h2>
        <p>{concept.oneLiner}</p>
      </header>
      <Tabs label="학습 방법" tabs={tabs} value={tab} onChange={open}>
        {tab === "read" && <Reading concept={concept} order={order} onQuiz={() => { open("quiz"); window.scrollTo({ top: 0, behavior: "instant" }); }} />}
        {tab === "quiz" && <QuizPanel slug={concept.slug} />}
        {tab === "try" && <SimulatorPanel slug={concept.slug} />}
      </Tabs>
      <TopicThread type="CONCEPT" topicKey={concept.slug} label={concept.title} heading="h3" />
      {at >= 0 && (
        <nav className="concept-pager" aria-label="이전, 다음 개념">
          {order[at - 1] ? <Link to={conceptUrl(order[at - 1].slug)}><span>이전</span>{order[at - 1].title}</Link> : <span />}
          {order[at + 1] && <Link to={conceptUrl(order[at + 1].slug)}><span>다음</span>{order[at + 1].title}</Link>}
        </nav>
      )}
    </article>
  );
}

function Reading({ concept, order, onQuiz }: { concept: LearningConceptDetail; order: LearningTreeNode[]; onQuiz: () => void }) {
  const related = concept.relatedSlugs.flatMap(slug => order.find(node => node.slug === slug) ?? []);
  return (
    <div className="concept-text">
      <ConceptDiagram kind={concept.diagramKey} />
      {concept.explanation.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {concept.keyPoints.length > 0 && (
        <section>
          <h3>기억할 점</h3>
          <ul>{concept.keyPoints.map(point => <li key={point}>{point}</li>)}</ul>
        </section>
      )}
      {concept.misconception && (
        <section>
          <h3>자주 하는 오해</h3>
          <p>{concept.misconception}</p>
        </section>
      )}
      {concept.checklist.length > 0 && (
        <section>
          <h3>실제 상품에서 확인할 것</h3>
          <ul>{concept.checklist.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
      )}
      {concept.aiAvailable && <Ask slug={concept.slug} />}
      {concept.quizCount > 0 && (
        <button type="button" className="btn btn-primary concept-quiz" onClick={onQuiz}>확인 문제 {concept.quizCount}개 풀기</button>
      )}
      {concept.children.length > 0 && (
        <section>
          <h3>더 자세히</h3>
          <ul className="rows">
            {concept.children.map(child => (
              <li key={child.slug}><Link to={conceptUrl(child.slug)}><strong>{child.title}</strong><span>{child.summary}</span></Link></li>
            ))}
          </ul>
        </section>
      )}
      {related.length > 0 && (
        <p className="concept-related">
          <strong>함께 볼 개념</strong>
          {related.map(node => <Link key={node.slug} to={conceptUrl(node.slug)}>{node.title}</Link>)}
        </p>
      )}
      <p className="page-note">출처: <a href={concept.sourceUrl} target="_blank" rel="noreferrer">{concept.sourceName}</a></p>
    </div>
  );
}

/** 이 개념의 본문만 근거로 답하는 질문 칸. 서버에서 답할 준비가 된 때만 나온다. */
function Ask({ slug }: { slug: string }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<LearningAiExplainResponse | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      setAnswer(await api.askLearningConcept(slug, question));
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <section className="concept-ask">
      <h3 id="ask-title">궁금한 점 물어보기</h3>
      <form onSubmit={submit}>
        <input
          className="field-input"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          maxLength={300}
          required
          placeholder="금리가 오르면 왜 가격이 떨어지나요?"
          aria-labelledby="ask-title"
        />
        <button className="btn btn-secondary" type="submit" disabled={state === "sending"}>{state === "sending" ? "답을 쓰는 중" : "물어보기"}</button>
      </form>
      {state === "failed" && <p className="error-text" role="alert">답을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.</p>}
      {answer && (
        <div className="concept-answer" role="status">
          <p>{answer.answer}</p>
          <small>{answer.source === "CLAUDE" ? "AI가 위 설명을 근거로 쓴 답이에요. 틀릴 수 있으니 출처를 함께 확인해 주세요." : "이 질문에는 답을 만들지 못해 요약을 대신 보여 드려요."}</small>
        </div>
      )}
    </section>
  );
}
