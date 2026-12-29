import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { certNotesApi, type CertOneQuestion } from "../../api/certNotes";
import type { CertGradedItem } from "../../api/types";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import Choices from "../../components/cert/Choices";
import Explanation from "../../components/cert/Explanation";
import { DIFFICULTY_LABEL } from "../../components/cert/certText";
import { useGuestWrongNotes } from "../../components/cert/guestWrongNotes";
import { useChapterMap } from "../../components/cert/notes/useNotes";
import { useAnswerKeys, useGrading } from "../../components/cert/questionHooks";
import TopicThread from "../../components/community/TopicThread";
import BookmarkButton from "../../components/notebook/BookmarkButton";
import NoteBox from "../../components/notebook/NoteBox";
import AskAi from "../../components/ui/AskAi";
import EmptyState from "../../components/ui/EmptyState";
import Notice from "../../components/ui/Notice";
import Tag from "../../components/ui/Tag";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import { questionPrompt } from "../../lib/aiPrompt";
import { CERT_PATH, chapterPracticePath, notePath, questionPath } from "../../lib/certNotes";
import { scrollBehavior } from "../../lib/motion";
import Icon from "../../components/Icon";
import "../../styles/cert.css";
import "../../styles/cert-notes.css";

/** 문항 하나를 여는 주소. 커뮤니티 글의 문항 표시와 핵심 정리의 관련 문항이 여기로 온다. 정답은 고른 뒤에만 받는다. */
export default function CertQuestionPage() {
  const { id = "" } = useParams();
  const { data, failed, reload } = useLoad(id, () => certNotesApi.question(id).catch(error => {
    if (error instanceof ApiError && error.status === 404) return "missing" as const;
    throw error;
  }));
  if (data === "missing") return (
    <main className="page lost is-center">
      <EmptyState level={1} bare title="지금은 볼 수 없는 문제예요" action={<Link className="btn btn-primary" to={CERT_PATH}>다른 문제 풀기</Link>}>
        내용을 고치는 중이거나 주소가 잘못 적혔을 수 있어요.
      </EmptyState>
    </main>
  );
  return (
    <main className="page">
      {data ? <One key={data.question.id} data={data} />
        : failed ? <LoadError message="문제를 불러오지 못했어요." onRetry={reload} />
        : <PageSkeleton variant="article" label="문제를 불러오는 중이에요" />}
    </main>
  );
}

function One({ data: { question, chapter, lawStandardNotice } }: { data: CertOneQuestion }) {
  const { isAuthenticated } = useAuth();
  const { record } = useGuestWrongNotes();
  const { busy, error, grade } = useGrading(useCallback(items => { if (!isAuthenticated) record(items); }, [isAuthenticated, record]));
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<CertGradedItem | null>(null);
  const outcome = useRef<HTMLDivElement>(null);
  // 같은 단원의 다음 문제. 마지막 문제면 없다.
  const siblings = useChapterMap().get(question.id)?.questionIds ?? [];
  const next = siblings[siblings.indexOf(question.id) + 1];

  async function choose(choiceId: string) {
    if (busy || result) return;
    setPicked(choiceId);
    const response = await grade(question.subject, [{ questionId: question.id, choiceId }]);
    if (response) setResult(response.items[0] ?? null);
  }
  useAnswerKeys({ enabled: !busy && !result, question, onChoose: choiceId => void choose(choiceId), onMove: () => {} });
  useEffect(() => {
    if (result) outcome.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [result]);

  return (
    <article className="cn-one" aria-busy={busy}>
      <Link className="page-back" to={notePath(chapter.slug)}><Icon name="prev" size={18} />{chapter.name}</Link>
      <div className="ct-question-head">
        <p className="ct-meta">
          <strong>{question.unitName}</strong>
          <span>{question.topic}</span>
          <span>{DIFFICULTY_LABEL[question.difficulty]}</span>
          {question.reviewed && <Tag tone="good">검수 완료</Tag>}
        </p>
        <h1>{question.prompt}</h1>
      </div>
      <Choices format={question.format} choices={question.choices} selected={picked} correct={result?.correctChoiceId} disabled={busy} onChoose={choiceId => void choose(choiceId)} />
      {error && <Notice tone="danger">{error}</Notice>}
      <div ref={outcome} className="ct-after">
        <div aria-live="polite">
          {result && (
            <section className={`ct-outcome ${result.correct ? "is-correct" : "is-wrong"}`}>
              <h2>{result.correct ? "맞았어요" : "다른 답이에요"}</h2>
              <Explanation item={result} alone />
            </section>
          )}
        </div>
        <div className="ct-actions">
          {result && !result.correct && <button type="button" className="btn btn-secondary" onClick={() => { setPicked(null); setResult(null); }}>다시 풀기</button>}
          {next && <Link className={result ? "btn btn-primary" : "btn btn-secondary"} to={questionPath(next)}>같은 단원의 다음 문제</Link>}
          <Link className="btn btn-secondary" to={chapterPracticePath(chapter.slug)}>이 단원 문제 모아 풀기</Link>
        </div>
      </div>
      {result && <AskAi key={question.id} text={questionPrompt(question, result)} />}
      {result && (
        <NoteBox type="CERT_QUESTION" itemKey={question.id}>
          <BookmarkButton type="CERT_QUESTION" itemKey={question.id} label={question.prompt} />
        </NoteBox>
      )}
      {result && <TopicThread type="CERT_QUESTION" topicKey={question.id} label={question.topic} heading="h2" />}
      <p className="page-note">직접 만든 문제예요. 기출문제가 아니에요. {!question.reviewed && "전문가 검수는 아직 받지 않았어요. "}{lawStandardNotice}</p>
    </article>
  );
}
