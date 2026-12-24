import { useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { coursesApi, type ConceptDetail } from "../api/courses";
import type { LearningAiExplainResponse } from "../api/types";
import ConceptDiagram from "../components/ConceptDiagram";
import LoadError from "../components/LoadError";
import QuizPanel from "../components/QuizPanel";
import SimulatorPanel from "../components/SimulatorPanel";
import { PageSkeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useLoad } from "../hooks/useLoad";
import { conceptPath, courseHome, pickCourse } from "../lib/learnLinks";
import "../styles/learn.css";

type Tab = "read" | "quiz" | "try";

/** 개념 하나를 읽고, 확인 문제를 풀고, 숫자를 바꿔 실험하는 화면. 앞뒤 개념은 과정의 순서를 따른다. */
export default function ConceptPage() {
  const { slug = "" } = useParams();
  const concept = useLoad(slug, () => coursesApi.concept(slug));
  return (
    <main className="page">
      {concept.data ? <Concept concept={concept.data} />
        : concept.failed ? <LoadError message="개념을 불러오지 못했어요." onRetry={concept.reload} />
        : <PageSkeleton variant="article" label="개념을 불러오는 중입니다" />}
    </main>
  );
}

function Concept({ concept }: { concept: ConceptDetail }) {
  const [params, setParams] = useSearchParams();
  const course = pickCourse(concept.courses, params.get("course"));
  const canTry = concept.simulationId !== null;
  const wanted = params.get("tab");
  const tab: Tab = wanted === "quiz" && concept.quizCount > 0 ? "quiz" : wanted === "try" && canTry ? "try" : "read";
  const tabs = [
    { value: "read" as Tab, label: "설명" },
    ...(concept.quizCount > 0 ? [{ value: "quiz" as Tab, label: `확인 문제 ${concept.quizCount}개` }] : []),
    ...(canTry ? [{ value: "try" as Tab, label: "숫자로 실험" }] : []),
  ];
  const to = (target: string) => conceptPath(target, { course: course?.courseId });

  function open(next: Tab) {
    setParams(before => {
      const after = new URLSearchParams(before);
      if (next === "read") after.delete("tab");
      else after.set("tab", next);
      return after;
    }, { replace: true });
  }

  return (
    <article className="learn-body">
      <PageHead
        title={concept.title}
        lead={concept.oneLiner}
        back={course ? { to: courseHome(course), label: course.courseTitle } : { to: "/learn", label: "전체 개념" }}
      />
      <Tabs label="학습 방법" tabs={tabs} value={tab} onChange={open}>
        {tab === "read" && <Reading concept={concept} to={to} onQuiz={() => { open("quiz"); window.scrollTo({ top: 0, behavior: "instant" }); }} />}
        {tab === "quiz" && <QuizPanel slug={concept.slug} />}
        {tab === "try" && <SimulatorPanel slug={concept.slug} />}
      </Tabs>
      {course && (course.prev || course.next) && (
        <nav className="concept-pager" aria-label="이전, 다음 개념">
          {course.prev ? <Link to={to(course.prev.slug)}><span>이전</span>{course.prev.title}</Link> : <span />}
          {course.next && <Link to={to(course.next.slug)}><span>다음</span>{course.next.title}</Link>}
        </nav>
      )}
    </article>
  );
}

function Reading({ concept, to, onQuiz }: { concept: ConceptDetail; to: (slug: string) => string; onQuiz: () => void }) {
  return (
    <div className="concept-text">
      {concept.diagramKey && <ConceptDiagram kind={concept.diagramKey} />}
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
              <li key={child.slug}><Link to={to(child.slug)}><strong>{child.title}</strong><span>{child.summary}</span></Link></li>
            ))}
          </ul>
        </section>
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
          <small>{answer.source === "TEMPLATE" ? "이 질문에는 답을 만들지 못해 요약을 대신 보여 드려요." : "AI가 위 설명을 근거로 쓴 답이에요. 틀릴 수 있으니 출처를 함께 확인해 주세요."}</small>
        </div>
      )}
    </section>
  );
}
