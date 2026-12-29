import { useEffect, useRef, useState, type RefObject } from "react";
import type { CertGradedItem, CertQuestionItem, CertQuestionsResponse, CertSubjectCode } from "../../api/types";
import { questionPrompt } from "../../lib/aiPrompt";
import { scrollBehavior } from "../../lib/motion";
import { BLANK, fitToSet, withGraded, type SetProgress } from "../../lib/practiceDraft";
import TopicThread from "../community/TopicThread";
import BookmarkButton from "../notebook/BookmarkButton";
import NoteBox from "../notebook/NoteBox";
import AskAi from "../ui/AskAi";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import Choices from "./Choices";
import Explanation from "./Explanation";
import NumberBoard from "./NumberBoard";
import SetResult, { type SetLink } from "./SetResult";
import { DIFFICULTY_LABEL } from "./certText";
import type { Grading, PracticeQuery } from "./practiceQuery";
import { useAnswerKeys, useGrading, useQuestionFocus } from "./questionHooks";

const GRADING: { value: Grading; label: string }[] = [
  { value: "each", label: "바로 채점" },
  { value: "end", label: "한꺼번에 채점" },
];

interface Props {
  set: CertQuestionsResponse;
  query: PracticeQuery;
  active: boolean;
  /** 이 묶음을 풀다가 나갔다 왔으면 그때까지의 답 */
  kept: SetProgress | undefined;
  /** 바뀔 때마다 부른다. 채점한 답이 화면을 떠난 뒤에 도착했을 때도 부른다. */
  onKeep: (progress: SetProgress, graded: boolean) => void;
  /** 단추를 눌러 연 묶음이면 문제 자리로 화면을 옮긴다 */
  jump: RefObject<boolean>;
  nextSet: SetLink | null;
  linkToUnit: (unit: { code: string; subject: CertSubjectCode }) => SetLink;
  onGradingChange: (grading: Grading) => void;
  onGraded: (items: CertGradedItem[]) => void;
  onShuffle: () => void;
  onOpenWrongNotes: () => void;
}

/** 문제 한 묶음. 한 문제씩 풀고 끝나면 같은 자리에서 결과를 본다. */
export default function PracticeSet({ set, query, active, kept, onKeep, jump, nextSet, linkToUnit, onGradingChange, onGraded, onShuffle, onOpenWrongNotes }: Props) {
  const { questions } = set;
  const [progress, setProgress] = useState<SetProgress>(() => (kept ? fitToSet(kept, questions) : BLANK));
  /** 가장 최근의 풀이. 채점을 기다리는 사이에 바뀐 것까지 담는다. */
  const latest = useRef(progress);
  const { index, answers, graded, finished } = progress;
  const { busy, error, grade } = useGrading(onGraded);
  const head = useQuestionFocus<HTMLDivElement>(index, jump);
  const after = useRef<HTMLDivElement>(null);
  const forward = useRef<HTMLButtonElement>(null);
  const justAnswered = useRef(false);

  function apply(next: SetProgress, byGrading = false) {
    latest.current = next;
    setProgress(next);
    onKeep(next, byGrading);
  }
  const update = (changes: Partial<SetProgress>) => apply({ ...latest.current, ...changes });

  const question = questions[index];
  const result = graded[question.id];
  const each = query.grading === "each";
  const isDone = (item: CertQuestionItem) => !!graded[item.id] || (!each && !!answers[item.id]);
  const doneCount = questions.filter(isDone).length;
  const firstOpen = questions.findIndex(item => !isDone(item));
  const last = index === questions.length - 1;

  async function send(targets: CertQuestionItem[], chosen: Record<string, string>) {
    const response = await grade(query.subject, targets.map(item => ({ questionId: item.id, choiceId: chosen[item.id] ?? null })));
    if (!response) return false;
    apply(withGraded(latest.current, response.items, response.persisted), true);
    return true;
  }

  async function choose(choiceId: string) {
    if (result || busy) return;
    const chosen = { ...answers, [question.id]: choiceId };
    update({ answers: chosen });
    if (!each) return;
    justAnswered.current = true;
    if (!(await send([question], chosen))) justAnswered.current = false;
  }

  function changeGrading(grading: Grading) {
    onGradingChange(grading);
    // 바로 채점으로 바꾸면 골라 두기만 한 답도 지금 채점한다.
    const waiting = questions.filter(item => answers[item.id] && !graded[item.id]);
    if (grading === "each" && waiting.length > 0) void send(waiting, answers);
  }

  async function finish() {
    const left = questions.filter(item => !graded[item.id]);
    if (!each && left.length > 0 && !(await send(left, answers))) return;
    update({ finished: true });
  }

  function goTo(next: number) {
    justAnswered.current = false;
    update({ index: Math.min(questions.length - 1, Math.max(0, next)) });
  }

  useAnswerKeys({ enabled: active && !finished && !busy, question, onChoose: id => void choose(id), onMove: by => goTo(index + by) });

  // 답을 고르면 Enter로 바로 넘어갈 수 있게 다음 단추에 초점을 두고, 해설이 보이는 만큼만 화면을 내린다.
  useEffect(() => {
    if (!result || !justAnswered.current) return;
    justAnswered.current = false;
    forward.current?.focus({ preventScroll: true });
    after.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [result]);

  const place = `전체 ${set.totalMatched}문제, ${set.totalPages}묶음 중 ${set.page + 1}번째`;
  if (finished) {
    return (
      <>
        <div className="ct-set-head"><p>{place}</p></div>
        <SetResult
          questions={questions}
          graded={graded}
          saved={progress.saved}
          unit={query.unit}
          nextSet={nextSet}
          linkToUnit={linkToUnit}
          onResume={() => update({ finished: false, index: Math.max(0, firstOpen) })}
          onShuffle={onShuffle}
          onOpenWrongNotes={onOpenWrongNotes}
        />
      </>
    );
  }

  const nextLabel = firstOpen === -1 ? (each ? "결과 보기" : busy ? "채점하는 중" : "채점하기")
    : !last ? "다음 문제"
    : firstOpen !== index ? `안 푼 ${firstOpen + 1}번 풀기`
    : null;
  const proceed = () => {
    if (firstOpen === -1) void finish();
    else goTo(last ? firstOpen : index + 1);
  };

  return (
    <>
      <div className="ct-set-head">
        <p><strong>{index + 1} / {questions.length}</strong> {place}</p>
        <Segmented label="채점 방식" options={GRADING} value={query.grading} onChange={changeGrading} disabled={busy} />
      </div>
      <div className="split ct-stage">
        <article aria-busy={busy}>
          <div ref={head} className="ct-question-head" tabIndex={-1}>
            <p className="ct-meta">
              <strong>{question.unitName}</strong>
              <span>{question.topic}</span>
              <span>{DIFFICULTY_LABEL[question.difficulty]}</span>
              {question.reviewed && <Tag tone="good">검수 완료</Tag>}
            </p>
            <h2>{question.prompt}</h2>
          </div>
          <Choices
            format={question.format}
            choices={question.choices}
            selected={answers[question.id] ?? null}
            correct={result?.correctChoiceId}
            disabled={busy}
            onChoose={id => void choose(id)}
          />
          {error && <Notice tone="danger">{error}</Notice>}
          <div ref={after} className="ct-after">
            <div aria-live="polite">
              {result && (
                <section className={`ct-outcome ${result.correct ? "is-correct" : "is-wrong"}`}>
                  <h3>{result.correct ? "맞았어요" : "다른 답이에요"}</h3>
                  <Explanation item={result} alone />
                </section>
              )}
            </div>
            <div className="ct-actions">
              <button type="button" className="btn btn-secondary" disabled={index === 0} onClick={() => goTo(index - 1)}>이전 문제</button>
              {firstOpen === -1 && !last && <button type="button" className="btn btn-secondary" onClick={() => goTo(index + 1)}>다음 문제</button>}
              {nextLabel && (
                <button ref={forward} type="button" className={`btn ${isDone(question) ? "btn-primary" : "btn-secondary"}`} disabled={busy} onClick={proceed}>
                  {nextLabel}
                </button>
              )}
            </div>
          </div>
          {/* 문제마다 새로 만들어 앞 문제의 "복사했어요"가 남지 않게 한다. */}
          {result && <AskAi key={question.id} text={questionPrompt(question, result)} />}
          {result && (
            <NoteBox type="CERT_QUESTION" itemKey={question.id} heading="h3">
              <BookmarkButton type="CERT_QUESTION" itemKey={question.id} label={question.prompt} />
            </NoteBox>
          )}
          {result && <TopicThread type="CERT_QUESTION" topicKey={result.questionId} label={result.topic} heading="h3" />}
        </article>

        <aside className="ct-side" aria-label="문제 번호와 진행">
          <NumberBoard
            label="문제 번호"
            cells={questions.map(item => (graded[item.id] ? (graded[item.id].correct ? "correct" : "wrong") : answers[item.id] ? "answered" : "open"))}
            current={index}
            onPick={goTo}
          />
          <p>
            {doneCount}문제를 풀었어요.
            {each && doneCount > 0 && ` 그중 ${questions.filter(item => graded[item.id]?.correct).length}문제를 맞혔어요.`}
            {!each && doneCount > 0 && firstOpen !== -1 && ` 지금 채점하면 안 푼 ${questions.length - doneCount}문제는 점수에서 틀린 것으로 세고, 오답 복습에는 넣지 않아요.`}
          </p>
          {doneCount > 0 && firstOpen !== -1 && (
            <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void finish()}>
              {each ? "여기까지 결과 보기" : "여기까지 채점하기"}
            </button>
          )}
          <p className="ct-keys">숫자 키로 답을 고르고 좌우 화살표로 문제를 옮길 수 있어요.</p>
        </aside>
      </div>
    </>
  );
}
