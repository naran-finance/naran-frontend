import { useEffect, useMemo, useState } from "react";
import type { MockExamPaper } from "../../api/certExam";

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
  onSelect: (questionId: string, choiceId: string) => void;
  onGoTo: (idx: number) => void;
  onSubmit: () => void;
}

function formatRemaining(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function MockExamRunner({
  active, paper, answers, currentIdx, remainingMs, timeUp, submitting, saveFailed, onSelect, onGoTo, onSubmit,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const question = paper.questions[currentIdx];
  const locked = submitting || timeUp;
  const unanswered = useMemo(
    () => paper.questions.flatMap((q, idx) => (answers[q.id] ? [] : [idx])),
    [paper.questions, answers],
  );
  const answeredCount = paper.questions.length - unanswered.length;

  useEffect(() => {
    if (!active || locked || confirming) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const choice = /^[1-4]$/.test(e.key) ? question.choices[Number(e.key) - 1] : undefined;
      if (choice) onSelect(question.id, choice.id);
      else if (e.key === "ArrowRight") onGoTo(currentIdx + 1);
      else if (e.key === "ArrowLeft") onGoTo(currentIdx - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, locked, confirming, question, currentIdx, onSelect, onGoTo]);

  return (
    <section className="cert-stage-card" aria-label="실전 모의고사 응시">
      <div className="cert-stage-top">
        <div className="cert-stage-badges">
          <span className="cert-pill is-accent">{question.subjectName}</span>
          <span className="cert-pill">{question.unitName}</span>
        </div>
        <div className="cert-progress-meta">
          <span>응답 <strong>{answeredCount} / {paper.questions.length}</strong></span>
          <span className={`cert-pill${remainingMs <= WARNING_MS ? " is-warn" : ""}`} role="timer" aria-label="남은 시간">
            남은 시간 <strong>{formatRemaining(remainingMs)}</strong>
          </span>
        </div>
      </div>

      {remainingMs <= WARNING_MS && !timeUp && (
        <p role="status">시험 종료까지 10분이 남지 않았습니다. 시간이 끝나면 자동으로 제출합니다.</p>
      )}
      {saveFailed && (
        <div className="cert-notice-banner" role="alert">
          <span>이 브라우저에 답안을 저장하지 못했습니다. 새로고침하거나 창을 닫으면 답안이 사라집니다.</span>
        </div>
      )}

      <div className="cert-question-dots" role="group" aria-label="답안 표시판">
        {paper.questions.map((q, idx) => {
          const answered = Boolean(answers[q.id]);
          const current = idx === currentIdx;
          return (
            <button
              key={q.id}
              type="button"
              className={`cert-q-dot${current ? " is-current" : answered ? " is-answered" : ""}`}
              aria-current={current ? "true" : undefined}
              aria-label={`${idx + 1}번 문항, ${answered ? "응답함" : "미응답"}`}
              onClick={() => onGoTo(idx)}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <p className="cert-question-prompt">Q{currentIdx + 1}. {question.prompt}</p>
      <div className="cert-choice-grid" role="group" aria-label="보기">
        {question.choices.map((choice, idx) => {
          const selected = answers[question.id] === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              className={`cert-choice-btn${selected ? " is-selected" : ""}`}
              aria-pressed={selected}
              disabled={locked}
              onClick={() => onSelect(question.id, choice.id)}
            >
              <span className="cert-choice-key">{idx + 1}</span>
              <span>{choice.text}</span>
            </button>
          );
        })}
      </div>
      <div className="cert-shortcut-hint">단축키 안내: 숫자 1~4 키로 보기 선택, 같은 보기를 다시 누르면 선택 취소, 좌우 화살표 키로 문항 이동</div>

      {confirming && !timeUp && (
        <div className="cert-notice-banner" role="group" aria-label="제출 확인">
          <span>
            {unanswered.length > 0
              ? `아직 답하지 않은 문항이 ${unanswered.length}개 있습니다. 미응답은 오답으로 채점합니다.`
              : "모든 문항에 답했습니다."}
            {" "}제출하면 답안을 바꿀 수 없습니다.
          </span>
          {unanswered.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={submitting}
              onClick={() => { setConfirming(false); onGoTo(unanswered[0]); }}
            >
              첫 미응답 문항({unanswered[0] + 1}번)으로
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-small" disabled={submitting} onClick={() => setConfirming(false)}>
            계속 풀기
          </button>
          <button type="button" className="btn btn-primary btn-small" disabled={submitting} onClick={onSubmit}>
            {submitting ? "채점 중..." : "이대로 제출"}
          </button>
        </div>
      )}
      {timeUp && (
        <div className="cert-notice-banner" role="status">
          <span>{submitting ? "시간이 끝나 답안을 제출하고 있습니다." : "시험 시간이 끝났습니다."}</span>
          <button type="button" className="btn btn-primary btn-small" disabled={submitting} onClick={onSubmit}>답안 제출</button>
        </div>
      )}

      <div className="cert-stage-actions">
        <div className="cert-stage-badges">
          <button type="button" className="btn btn-secondary" disabled={currentIdx === 0} onClick={() => onGoTo(currentIdx - 1)}>
            이전 문항
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={currentIdx >= paper.questions.length - 1}
            onClick={() => onGoTo(currentIdx + 1)}
          >
            다음 문항
          </button>
        </div>
        <button type="button" className="btn btn-primary" disabled={locked || confirming} onClick={() => setConfirming(true)}>
          제출하기
        </button>
      </div>
    </section>
  );
}
