import { useCallback, useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ApiError, api } from "../api/client";
import { coursesApi, type ConceptCourse, type ConceptDetail, type CourseDetail } from "../api/courses";
import type { CourseProgress, GlossaryTermSummary, LearningAiExplainResponse } from "../api/types";
import TopicThread from "../components/community/TopicThread";
import { loadConcept } from "../components/glossary/terms";
import Icon from "../components/Icon";
import ConceptFigure from "../components/learn/ConceptFigure";
import SectionNav from "../components/learn/SectionNav";
import { useSectionSpy } from "../components/learn/useSectionSpy";
import LoadError from "../components/LoadError";
import QuizPanel from "../components/QuizPanel";
import BookmarkButton from "../components/notebook/BookmarkButton";
import NoteBox from "../components/notebook/NoteBox";
import SimulatorPanel from "../components/SimulatorPanel";
import { PageSkeleton, Skeleton } from "../components/Skeleton";
import AskAi from "../components/ui/AskAi";
import EmptyState from "../components/ui/EmptyState";
import PageHead from "../components/ui/PageHead";
import ProgressBar from "../components/ui/ProgressBar";
import Tag from "../components/ui/Tag";
import { seriesOfConcept } from "../content/marketSeries";
import FigureSlot from "../components/figures/FigureSlot";
import { useConceptFigure } from "../components/figures/useConceptFigure";
import { useAuth } from "../context/AuthContext";
import { useInView } from "../hooks/useInView";
import { useLoad } from "../hooks/useLoad";
import { conceptPrompt } from "../lib/aiPrompt";
import { afterPass, dayText, drawableType, figureLabel, sectionOfTab, sectionsOf, type SectionId } from "../lib/conceptView";
import { conceptPath, courseHome, pickCourse } from "../lib/learnLinks";
import { scrollBehavior } from "../lib/motion";
import { toolForConcept, toolPath } from "../lib/tools/list";
import "../styles/learn.css";
import "../styles/concept.css";

let termIndex: Promise<Map<string, GlossaryTermSummary>> | null = null;

/** 관련 용어의 이름과 뜻. 개념을 옮겨 다닐 때마다 다시 받지 않도록 사전 목록은 한 번만 읽는다. */
function loadTermIndex(): Promise<Map<string, GlossaryTermSummary>> {
  termIndex ??= api.getGlossaryTerms()
    .then(({ terms }) => new Map(terms.map(term => [term.slug, term])))
    .catch(reason => { termIndex = null; throw reason; });
  return termIndex;
}

/**
 * 개념 하나를 읽고, 확인 문제를 풀고, 숫자를 바꿔 실험하는 화면.
 * 탭으로 나누지 않고 한 화면에 차례로 펼친다. 설명을 읽고 내려가면 확인 문제에 닿게 하려는 것이다.
 * 앞뒤 개념과 진도는 과정의 순서를 따른다.
 */
export default function ConceptPage() {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const { user, checkingSession } = useAuth();
  const loaded = useLoad(slug, async (): Promise<ConceptDetail | "missing"> => {
    try {
      return await coursesApi.concept(slug);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return "missing";
      throw error;
    }
  });
  const concept = loaded.data === "missing" ? null : loaded.data;
  const course = concept ? pickCourse(concept.courses, params.get("course")) : null;
  const courseId = course?.courseId ?? null;
  // 통과 기준과 내 진도. 로그인했으면 통과한 개념이 함께 온다.
  const detail = useLoad(courseId === null || checkingSession ? null : `${courseId}:${user?.id ?? ""}`,
    () => (user ? coursesApi.getMine(courseId ?? "") : coursesApi.get(courseId ?? "")));
  // 과정에 들지 않은 개념(관리자가 새로 만든 개념)은 통과 기준만 과정 목록에서 읽는다.
  const rule = useLoad(concept && courseId === null ? "rule" : null, coursesApi.list);
  /** 채점하던 때의 진도. 그 뒤에 새로 받은 진도만 통과 안내에 쓴다. */
  const [before, setBefore] = useState<{ slug: string; detail: CourseDetail | null } | null>(null);

  if (loaded.data === "missing") {
    return (
      <main className="page">
        <EmptyState
          level={1}
          title="없는 개념이에요"
          action={<><Link className="btn btn-primary" to="/courses">학습 과정 보기</Link><Link className="btn btn-secondary" to="/learn">전체 개념 보기</Link></>}
        >
          주소가 바뀌었거나 잘못 적혔어요. 과정이나 전체 개념에서 다시 골라 주세요.
        </EmptyState>
      </main>
    );
  }

  const graded = before !== null && before.slug === slug;
  const renewed = graded && detail.data !== before.detail;
  return (
    <main className="page">
      {concept ? (
        <Concept
          key={concept.slug}
          concept={concept}
          course={course}
          detail={detail.data}
          passScore={detail.data?.passScorePercent ?? rule.data?.passScorePercent ?? null}
          progress={renewed ? detail.data?.progress ?? null : null}
          // 로그인한 사람은 새 진도가 올 때까지 다음에 갈 곳을 정하지 않는다. 받지 못하면 과정 순서만으로 안내한다.
          waiting={graded && !renewed && !detail.failed}
          onGraded={() => {
            if (!user) return;
            setBefore({ slug, detail: detail.data });
            detail.reload();
          }}
        />
      ) : loaded.failed ? <LoadError message="개념을 불러오지 못했어요." onRetry={loaded.reload} />
        : <PageSkeleton variant="article" label="개념을 불러오는 중이에요" />}
    </main>
  );
}

function Concept({ concept, course, detail, passScore, progress, waiting, onGraded }: {
  concept: ConceptDetail;
  course: ConceptCourse | null;
  detail: CourseDetail | null;
  passScore: number | null;
  /** 채점한 뒤에 다시 받은 과정 진도 */
  progress: CourseProgress | null;
  waiting: boolean;
  onGraded: () => void;
}) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const to = (target: string) => conceptPath(target, { course: course?.courseId });

  const step = detail?.stages.flatMap(stage => stage.concepts).find(item => item.slug === concept.slug) ?? null;
  const passedHere = step?.status === "PASSED";
  const figureType = drawableType(concept.figure);
  // 그림 표를 불러오는 동안에는 그림이 있다고 보고 자리를 잡아 둔다.
  const picture = useConceptFigure(concept.slug);
  // 이 개념을 숫자로 바꿔 볼 계산기. 맞는 것이 있을 때만 한 줄을 단다.
  const tool = toolForConcept(concept.slug);

  const glossary = useLoad(concept.terms.length > 0 ? "terms" : null, loadTermIndex);
  const terms = glossary.data ? concept.terms.flatMap(slug => glossary.data?.get(slug) ?? []) : null;
  const termCount = terms ? terms.length : glossary.failed ? 0 : concept.terms.length;
  // 바로 위 "더 자세히"에 이미 나온 하위 개념은 "함께 볼 개념"에 다시 적지 않는다.
  const relatedSlugs = concept.relatedSlugs.filter(slug => concept.children.every(child => child.slug !== slug));
  const related = useLoad(relatedSlugs.length > 0 ? concept.slug : null, () => Promise.all(relatedSlugs.map(loadConcept)));
  const others = related.data ? related.data.flatMap(node => node ?? []) : null;
  const otherCount = others ? others.length : related.failed ? 0 : relatedSlugs.length;

  const sections = sectionsOf({
    picture: picture !== null,
    hasExample: !!concept.example && concept.example.steps.length > 0,
    figure: figureType,
    keyPoints: concept.keyPoints.length,
    hasMyth: !!concept.misconception,
    checklist: concept.checklist.length,
    terms: termCount,
    quizCount: concept.quizCount,
    hasExperiment: concept.simulationId !== null,
    more: concept.children.length + otherCount,
  });
  const has = (id: SectionId) => sections.some(section => section.id === id);
  const current = useSectionSpy(sections.map(section => section.id));

  /**
   * 구역으로 옮긴다. 주소에도 남겨서 그 자리를 다시 열거나 남에게 보낼 수 있게 한다.
   * 없는 구역이면 주소에 남은 옛 탭 이름만 지운다.
   */
  const jump = useCallback((id: SectionId | null, behavior: ScrollBehavior = scrollBehavior()) => {
    const target = id ? document.getElementById(id) : null;
    const rest = new URLSearchParams(search);
    rest.delete("tab");
    const query = rest.toString();
    navigate({ search: query ? `?${query}` : "", hash: target && id !== "read" ? `#${id}` : "" }, { replace: true, preventScrollReset: true });
    if (!target) return;
    if (id === "read") window.scrollTo({ top: 0, behavior });
    else target.scrollIntoView({ block: "start", behavior });
    target.focus({ preventScroll: true });
  }, [navigate, search]);

  // 옛 주소의 ?tab=quiz, ?tab=try는 탭이 있던 때의 것이다. 같은 이름의 구역으로 데려다주고 주소에서 지운다.
  useEffect(() => {
    const tab = new URLSearchParams(search).get("tab");
    if (tab !== null) jump(sectionOfTab(tab), "instant");
  }, [search, jump]);

  function toQuiz(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    jump("quiz");
  }

  // 과정의 이름이 뿌리 개념의 이름과 같으면 지나온 길 한 줄에 과정과 상위 개념을 잇는다.
  const parents = concept.breadcrumb.filter(item => item.slug !== concept.slug);
  const joined = course !== null && parents.length > 0 && parents[0].title === course.courseTitle;
  const trail = [
    { to: "/courses", label: "학습 과정" },
    course ? { to: courseHome(course), label: course.courseTitle } : { to: "/learn", label: "전체 개념" },
    ...(joined ? parents.slice(1) : course ? [] : parents).map(item => ({ to: to(item.slug), label: item.title })),
  ];
  const topics = course && !joined ? parents : [];
  const confirmed = dayText(concept.asOf);

  return (
    <article className="cp">
      <div className="cp-head">
        <PageHead title={concept.title} lead={concept.oneLiner} trail={trail} actions={<BookmarkButton type="CONCEPT" itemKey={concept.slug} label={concept.title} />} />
        {(passedHere || course || topics.length > 0) && (
          <div className="cp-meta">
            {passedHere && <Tag tone="good">통과</Tag>}
            {course && <span>{course.stageTitle} 단계, {course.total}개 중 {course.position}번째</span>}
            {topics.length > 0 && (
              <nav aria-label="상위 개념">
                <span>주제</span>
                {topics.map((item, index) => (
                  <span key={item.slug}>{index > 0 && <Icon name="next" size={14} />}<Link to={to(item.slug)}>{item.title}</Link></span>
                ))}
              </nav>
            )}
          </div>
        )}
        {concept.quizCount > 0 && (
          <a className="btn btn-secondary cp-cta" href="#quiz" onClick={toQuiz}>확인 문제 {concept.quizCount}개 풀기</a>
        )}
      </div>

      <SectionNav sections={sections} current={current} onPick={jump} />

      <div className="cp-body">
        <Section id="read" title="설명" quiet>
          <div className="cp-text"><p>{concept.explanation[0]}</p></div>
          {picture !== null && <FigureSlot slug={concept.slug} entry={picture} />}
          {concept.explanation.length > 1 && (
            <div className="cp-text">
              {concept.explanation.slice(1).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          )}
        </Section>

        {has("example") && concept.example && (
          <Section id="example" title="숫자로 보기">
            <div className="cp-example">
              <h3>{concept.example.title}</h3>
              <ol>{concept.example.steps.map((line, index) => <li key={index}>{line}</li>)}</ol>
              {concept.example.note && <p className="cp-fine">{concept.example.note}</p>}
            </div>
          </Section>
        )}

        {tool && (
          <p className="cp-tool">
            <span>계산기</span>
            <Link to={toolPath(tool.id)}>{tool.invite}<Icon name="next" size={16} /></Link>
          </p>
        )}

        {has("data") && (
          <Section id="data" title={figureLabel(figureType)}>
            {figureType && concept.figure && <ConceptFigure figure={concept.figure} />}
          </Section>
        )}

        {has("points") && (
          <Section id="points" title="기억할 점">
            <ul className="cp-list">{concept.keyPoints.map((point, index) => <li key={index}>{point}</li>)}</ul>
          </Section>
        )}

        {has("myth") && (
          <Section id="myth" title="자주 하는 오해">
            <p>{concept.misconception}</p>
          </Section>
        )}

        {has("check") && (
          <Section id="check" title="실제로 확인할 것">
            <ul className="cp-list is-check">{concept.checklist.map((item, index) => <li key={index}>{item}</li>)}</ul>
          </Section>
        )}

        {has("terms") && (
          <Section id="terms" title="관련 용어">
            <ul className="rows cp-terms" aria-busy={terms === null}>
              {terms
                ? terms.map(term => (
                  <li key={term.slug}><Link to={`/glossary/${encodeURIComponent(term.slug)}`}><strong>{term.term}</strong><span>{term.definition}</span></Link></li>
                ))
                : concept.terms.map(slug => <li key={slug}><div><Skeleton width={96} height={16} /><Skeleton width="72%" height={14} /></div></li>)}
            </ul>
          </Section>
        )}

        {concept.aiAvailable ? <Ask slug={concept.slug} /> : <AskAi key={concept.slug} text={conceptPrompt(concept)} />}

        {seriesOfConcept(concept.slug) && <p className="page-note">실제 값으로 보기: <Link to={`/market/${seriesOfConcept(concept.slug)!.id}`}>{seriesOfConcept(concept.slug)!.name}의 지금 값과 지나온 값</Link></p>}
        <p className="page-note cp-source">
          출처: {concept.sourceUrl
            ? <a href={concept.sourceUrl} target="_blank" rel="noreferrer">{concept.sourceName}<span className="sr-only"> (새 창)</span></a>
            : concept.sourceName}
          {confirmed && `. ${confirmed}에 확인했어요.`}
        </p>

        {has("quiz") && (
          <Section id="quiz" title="확인 문제" major lead={quizLead(passScore, step?.status ?? null, step?.bestScore ?? null)}>
            <QuizPanel
              slug={concept.slug}
              passScore={passScore}
              onGraded={onGraded}
              whenPassed={<PassNote course={course} progress={progress} waiting={waiting} to={to} />}
            />
          </Section>
        )}

        {has("try") && (
          <Section id="try" title="숫자로 실험" major lead="숫자를 바꿔 가며 결과가 어떻게 달라지는지 직접 봐요.">
            <Experiment slug={concept.slug} />
          </Section>
        )}

        {has("more") && (
          <Section id="more" title="이어서 볼 개념" major>
            {concept.children.length > 0 && (
              <div className="cp-more">
                <h3>더 자세히</h3>
                <ul className="rows">
                  {concept.children.map(child => (
                    <li key={child.slug}><Link to={to(child.slug)}><strong>{child.title}</strong><span>{child.summary}</span></Link></li>
                  ))}
                </ul>
              </div>
            )}
            {otherCount > 0 && (
              <div className="cp-more">
                <h3>함께 볼 개념</h3>
                <ul className="cp-related" aria-busy={others === null}>
                  {others
                    ? others.map(node => <li key={node.slug}><Link to={to(node.slug)}>{node.title}</Link></li>)
                    : relatedSlugs.map(slug => <li key={slug}><Skeleton width={88} height={16} /></li>)}
                </ul>
              </div>
            )}
          </Section>
        )}

        <NoteBox type="CONCEPT" itemKey={concept.slug} />
        <TopicThread type="CONCEPT" topicKey={concept.slug} label={concept.title} />

        {course && (course.prev || course.next) && (
          <nav className="concept-pager" aria-label="이전, 다음 개념">
            {course.prev ? <Link to={to(course.prev.slug)}><span>이전</span>{course.prev.title}</Link> : <span />}
            {course.next && <Link to={to(course.next.slug)}><span>다음</span>{course.next.title}</Link>}
          </nav>
        )}
      </div>
    </article>
  );
}

/** 화면의 한 구역. 구역 목록에서 고르면 여기로 옮겨 오고, 초점도 함께 와서 이어 읽을 수 있다. */
function Section({ id, title, quiet = false, major = false, lead, children }: {
  id: SectionId;
  title: string;
  /** 제목을 화면에 보이지 않게(본문 첫 구역) */
  quiet?: boolean;
  /** 읽기와 구별되는 큰 구역(확인 문제, 실험) */
  major?: boolean;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={major ? "cp-sec is-major" : "cp-sec"} aria-labelledby={`${id}-title`} tabIndex={-1}>
      <h2 id={`${id}-title`} className={quiet ? "sr-only" : undefined}>{title}</h2>
      {lead && <p className="cp-lead">{lead}</p>}
      {children}
    </section>
  );
}

function quizLead(passScore: number | null, status: string | null, best: number | null): string | undefined {
  const rule = passScore === null ? "" : `확인 문제에서 ${passScore}점 이상을 받으면 통과예요.`;
  if (status === "PASSED") return `이미 통과한 개념이에요.${best === null ? "" : ` 가장 높은 점수는 ${best}점이에요.`}`;
  if (best !== null && status !== null) return `지금까지 가장 높은 점수는 ${best}점이에요. ${rule}`.trim();
  return rule || undefined;
}

/** 통과한 뒤의 안내. 과정 진도를 보여 주고 다음에 갈 곳 하나를 주 단추로 둔다. */
function PassNote({ course, progress, waiting, to }: {
  course: ConceptCourse | null;
  progress: CourseProgress | null;
  waiting: boolean;
  to: (slug: string) => string;
}) {
  if (!course) return <div className="cp-pass"><div className="btn-row"><Link className="btn btn-primary" to="/learn">전체 개념 보기</Link></div></div>;
  if (waiting) return <div className="cp-pass"><p className="cp-pass-wait" role="status">과정 진도를 확인하고 있어요.</p></div>;
  const plan = afterPass(course.next, progress);
  return (
    <div className="cp-pass">
      {progress && (
        <div className="cp-pass-progress">
          <p><strong>{course.courseTitle}</strong>{progress.total}개 중 {progress.passed}개 통과</p>
          <ProgressBar value={progress.passed} max={progress.total} label="과정 진도" />
        </div>
      )}
      {plan.kind === "finished" && <p className="cp-pass-say">과정을 마쳤어요. 이 과정의 개념을 모두 통과했어요.</p>}
      {plan.kind === "resume" && <p className="cp-pass-say">이 과정의 마지막 개념이에요. 아직 통과하지 않은 개념이 {plan.left}개 남았어요.</p>}
      {plan.kind === "end" && <p className="cp-pass-say">이 과정의 마지막 개념까지 왔어요.</p>}
      <div className="btn-row">
        {plan.kind === "next" && <Link className="btn btn-primary" to={to(plan.slug)}>다음: {plan.title}</Link>}
        {plan.kind === "resume" && <Link className="btn btn-primary" to={to(plan.slug)}>이어서 배우기: {plan.title}</Link>}
        {(plan.kind === "finished" || plan.kind === "end") && <Link className="btn btn-primary" to="/courses">다른 과정 고르기</Link>}
        {plan.kind !== "next" && <Link className="btn btn-secondary" to={courseHome(course)}>과정 지도 보기</Link>}
      </div>
    </div>
  );
}

/** 숫자 실험은 화면에 가까워질 때 불러온다. 읽기만 하고 나가는 사람에게는 받지 않는다. */
function Experiment({ slug }: { slug: string }) {
  const [box, seen] = useInView<HTMLDivElement>("400px");
  return <div ref={box} className="cp-try">{seen && <SimulatorPanel slug={slug} />}</div>;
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
    <section className="cp-sec concept-ask" aria-labelledby="ask-title">
      <h2 id="ask-title">궁금한 점 물어보기</h2>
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
