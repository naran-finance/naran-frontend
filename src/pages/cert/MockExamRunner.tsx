import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { MockExamPaper, MockExamQuestion } from "../../api/certExam";
import Choices from "../../components/cert/Choices";
import NumberBoard from "../../components/cert/NumberBoard";
import { useAnswerKeys, useQuestionFocus } from "../../components/cert/questionHooks";
import Modal from "../../components/ui/Modal";
import Notice from "../../components/ui/Notice";
import Tag from "../../components/ui/Tag";
import { scrollBehavior } from "../../lib/motion";

const WARNING_MS = 10 * 60 * 1000;

interface Props {
  active: boolean;
  paper: MockExamPaper;
  answers: Record<string, string>;
  currentIdx: number;
  remainingMs: number;
  timeUp: boolean;
  submitting: boolean;
  saveFailed: boolean;
  /** 제출에 실패했을 때 보여 줄 알림. 다시 누를 단추 가까이에 둔다. */
  problem: ReactNode;
  /** 방금 시작한 시험이면 첫 문제로 화면을 옮긴다. */
  jump: RefObject<boolean>;
  onSelect: (questionId: string, choiceId: string) => void;
  onGoTo: (idx: number) => void;
  onSubmit: () => void;
  /** 기록을 남기지 않고 시험을 버린다. */
  onAbandon: () => void;
}

function formatRemaining(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** 이어진 같은 과목 문제끼리 묶는다. 답안 표시판을 과목마다 나눠 그린다. */
function groupBySubject(questions: MockExamQuestion[]) {
  const groups: { name: string; first: number; questions: MockExamQuestion[] }[] = [];
  questions.forEach((question, index) => {
    const last = groups.at(-1);
    if (last?.name === question.subjectName) last.questions.push(question);
    else groups.push({ name: question.subjectName, first: index, questions: [question] });
  });
  return groups;
}

/** 시험을 보는 화면. 문제, 남은 시간, 답안 표시판, 그리고 나갈 길(그만두기)만 둔다. */
export default function MockExamRunner({
  active, paper, answers, currentIdx, remainingMs, timeUp, submitting, saveFailed, problem, jump, onSelect, onGoTo, onSubmit, onAbandon,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const { questions } = paper;
  const question = questions[currentIdx];
  const groups = useMemo(() => groupBySubject(questions), [questions]);
  const locked = submitting || timeUp;
  const answered = questions.filter(item => answers[item.id]).length;
  const firstOpen = questions.findIndex(item => !answers[item.id]);
  const left = questions.length - answered;
  const last = currentIdx === questions.length - 1;
  const short = remainingMs <= WARNING_MS;

  const head = useQuestionFocus<HTMLDivElement>(currentIdx, jump);
  const confirmBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!confirming) return;
    confirmBox.current?.focus({ preventScroll: true });
    confirmBox.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [confirming]);

  useAnswerKeys({
    enabled: active && !locked && !confirming && !quitting,
    question,
    onChoose: choiceId => onSelect(question.id, choiceId),
    onMove: by => onGoTo(currentIdx + by),
  });

  return (
    <section aria-label="실전 모의고사">
      <div className="ct-exam-bar">
        <p><strong>{currentIdx + 1} / {questions.length}</strong> {answered}문제 답함</p>
        <p className={short ? "is-short" : undefined} role="timer" aria-label="남은 시간"><span>남은 시간</span> <strong>{formatRemaining(remainingMs)}</strong></p>
        <button type="button" className="btn btn-secondary btn-small" disabled={submitting} onClick={() => setQuitting(true)}>그만두기</button>
      </div>
      {short && !timeUp && <Notice tone="warn">10분도 남지 않았어요. 시간이 끝나면 자동으로 제출돼요.</Notice>}
      {saveFailed && <Notice tone="danger">이 브라우저에 답안을 저장하지 못했어요. 새로고침하거나 창을 닫으면 답안이 사라져요.</Notice>}

      <div className="split ct-stage">
        <article>
          <div ref={head} className="ct-question-head" tabIndex={-1}>
            <p className="ct-meta">
              <strong>{question.subjectName}</strong>
              <span>{question.unitName}</span>
              {question.reviewed && <Tag tone="good">검수 완료</Tag>}
            </p>
            <h2>{currentIdx + 1}. {question.prompt}</h2>
          </div>
          <Choices
            format={question.format}
            choices={question.choices}
            selected={answers[question.id] ?? null}
            disabled={locked}
            onChoose={choiceId => onSelect(question.id, choiceId)}
          />

          {problem}
          {timeUp ? (
            <Notice tone="danger" action={<button type="button" className="btn btn-primary btn-small" disabled={submitting} onClick={onSubmit}>답안 제출하기</button>}>
              {submitting ? "시간이 끝나 답안을 제출하고 있어요." : "시험 시간이 끝났어요."}
            </Notice>
          ) : confirming && (
            <div ref={confirmBox} className="panel ct-confirm" role="group" aria-labelledby="ct-confirm-title" tabIndex={-1}>
              <h3 id="ct-confirm-title">답안을 제출할까요?</h3>
              <p>
                {left > 0 ? `아직 답하지 않은 문제가 ${left}개 있어요. 점수에서는 틀린 것으로 세고, 오답 복습에는 넣지 않아요.` : "모든 문제에 답했어요."}
                {" "}제출하면 답을 바꿀 수 없어요.
              </p>
              <div className="ct-actions">
                <button type="button" className="btn btn-primary" disabled={submitting} onClick={onSubmit}>{submitting ? "채점하는 중" : "제출하기"}</button>
                <button type="button" className="btn btn-secondary" disabled={submitting} onClick={() => setConfirming(false)}>계속 풀기</button>
                {left > 0 && (
                  <button type="button" className="btn btn-secondary" disabled={submitting} onClick={() => { setConfirming(false); onGoTo(firstOpen); }}>
                    안 푼 {firstOpen + 1}번으로 가기
                  </button>
                )}
              </div>
            </div>
          )}

          {!confirming && !timeUp && (
            <div className="ct-actions">
              <button type="button" className="btn btn-secondary" disabled={currentIdx === 0} onClick={() => onGoTo(currentIdx - 1)}>이전 문제</button>
              {!last && <button type="button" className={`btn ${left > 0 ? "btn-primary" : "btn-secondary"}`} onClick={() => onGoTo(currentIdx + 1)}>다음 문제</button>}
              <button type="button" className={`btn ct-submit ${last || left === 0 ? "btn-primary" : "btn-secondary"}`} disabled={submitting} onClick={() => setConfirming(true)}>제출하기</button>
            </div>
          )}
        </article>

        <aside className="ct-side" aria-label="답안 표시판">
          {groups.map(group => (
            <div key={group.first} className="ct-exam-group">
              <h3>{group.name}<span>{group.questions.filter(item => answers[item.id]).length} / {group.questions.length}</span></h3>
              <NumberBoard
                label={`${group.name} 문제 번호`}
                cells={group.questions.map(item => (answers[item.id] ? "answered" : "open"))}
                current={currentIdx}
                first={group.first}
                onPick={index => { setConfirming(false); onGoTo(index); }}
              />
            </div>
          ))}
          {left > 0 && (
            <button type="button" className="btn btn-secondary btn-small" onClick={() => { setConfirming(false); onGoTo(firstOpen); }}>안 푼 {firstOpen + 1}번으로 가기</button>
          )}
          <p className="ct-keys">숫자 키로 답을 고르고, 같은 답을 한 번 더 누르면 지워져요. 좌우 화살표로 문제를 옮길 수 있어요.</p>
        </aside>
      </div>

      {quitting && (
        <Modal labelledBy="ct-quit-title" onClose={() => setQuitting(false)}>
          <form method="dialog" onSubmit={() => { setQuitting(false); onAbandon(); }}>
            <h2 id="ct-quit-title">모의고사를 그만둘까요?</h2>
            <p>지금까지 고른 답은 남지 않아요. 성적과 오답 복습에도 기록되지 않고, 이 시험지는 다시 이어 풀 수 없어요.</p>
            <div className="modal-actions">
              {/* 창이 열리면 첫 단추에 초점이 간다. Enter를 눌러도 버려지지 않게 계속 풀기를 앞에 둔다. */}
              <button type="button" className="btn btn-secondary" onClick={() => setQuitting(false)}>계속 풀기</button>
              <button type="submit" className="btn btn-danger" disabled={submitting}>그만두기</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
