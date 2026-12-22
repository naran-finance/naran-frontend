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
  const progressPct = paper.questions.length > 0 ? Math.round((answeredCount / paper.questions.length) * 100) : 0;
  const isWarningTime = remainingMs <= WARNING_MS;

  const subjectGroups = useMemo(() => {
    const groups: { key: string; code: string; name: string; items: { id: string; idx: number }[] }[] = [];
    paper.questions.forEach((q, idx) => {
      const last = groups[groups.length - 1];
      if (last && last.code === q.subject) {
        last.items.push({ id: q.id, idx });
      } else {
        groups.push({ key: `${q.subject}-${idx}`, code: q.subject, name: q.subjectName, items: [{ id: q.id, idx }] });
      }
    });
    return groups;
  }, [paper.questions]);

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
    <section className="mex-runner" aria-label="실전 모의고사 응시">
      <header className="mex-topbar">
        <div className="mex-topbar-main">
          <div className="mex-topbar-info">
            <span className="mex-q-counter">문항 {currentIdx + 1} / {paper.questions.length}</span>
            <span className="cert-pill is-accent">{question.subjectName}</span>
            <span className="cert-pill">{question.unitName}</span>
          </div>

          <div className="mex-topbar-right">
            <div className="mex-answer-tally">
              <span>응답 <strong>{answeredCount} / {paper.questions.length}</strong></span>
              <span>미응답 <strong>{unanswered.length}</strong></span>
            </div>

            <div className={`mex-timer${isWarningTime ? " is-warn" : ""}`} role="timer" aria-label="남은 시간">
              <span className="mex-timer-label">남은 시간</span>
              <strong className="mex-timer-value">{formatRemaining(remainingMs)}</strong>
              {timeUp ? (
                <span className="mex-timer-state">종료</span>
              ) : isWarningTime ? (
                <span className="mex-timer-state">10분 미만</span>
              ) : null}
            </div>
          </div>
        </div>

        <div
          className="cert-bar-track"
          role="progressbar"
          aria-label="모의고사 응답 진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
        >
          <i style={{ width: `${progressPct}%` }} />
        </div>
      </header>

      {isWarningTime && !timeUp && (
        <div className="mex-alert is-danger" role="status">
          <span>시험 종료까지 10분이 남지 않았습니다. 시간이 끝나면 자동으로 제출합니다.</span>
        </div>
      )}
      {saveFailed && (
        <div className="mex-alert is-danger" role="alert">
          <span>이 브라우저에 답안을 저장하지 못했습니다. 새로고침하거나 창을 닫으면 답안이 사라집니다.</span>
        </div>
      )}

      <div className="mex-runner-grid">
        <div className="mex-question-pane">
          <div className="mex-question-meta">
            <div className="cert-stage-badges">
              <span className="cert-pill is-accent">Q{currentIdx + 1}</span>
              <span className="cert-pill">{question.subject}</span>
              <span className={`cert-pill${answers[question.id] ? " is-good" : ""}`}>
                {answers[question.id] ? "응답 완료" : "미응답"}
              </span>
            </div>
          </div>

          <p className="cert-question-prompt">Q{currentIdx + 1}. {question.prompt}</p>

          <div className="cert-choice-grid" role="group" aria-label="보기">
            {question.choices.map((choice, idx) => {
              const selected = answers[question.id] === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  className={`cert-choice-btn mex-choice-btn${selected ? " is-selected" : ""}`}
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

          <div className="cert-shortcut-hint">
            단축키 안내: 숫자 1~4 키로 보기 선택, 같은 보기를 다시 누르면 선택 취소, 좌우 화살표 키로 문항 이동
          </div>

          {confirming && !timeUp && (
            <div className="mex-confirm-panel" role="group" aria-label="제출 확인">
              <div className="mex-confirm-head">
                <h3>답안을 제출할까요?</h3>
                <span className={`cert-pill ${unanswered.length > 0 ? "is-warn" : "is-good"}`}>
                  {unanswered.length > 0 ? `미응답 ${unanswered.length}문항` : "전 문항 응답 완료"}
                </span>
              </div>

              <div className="mex-confirm-stats">
                <div className="mex-confirm-stat">
                  <span>응답 문항</span>
                  <strong>{answeredCount} / {paper.questions.length}</strong>
                </div>
                <div className="mex-confirm-stat">
                  <span>미응답 문항</span>
                  <strong className={unanswered.length > 0 ? "is-warn" : undefined}>{unanswered.length}문항</strong>
                </div>
                <div className="mex-confirm-stat">
                  <span>남은 시간</span>
                  <strong>{formatRemaining(remainingMs)}</strong>
                </div>
              </div>

              <p className="mex-confirm-copy">
                {unanswered.length > 0
                  ? `아직 답하지 않은 문항이 ${unanswered.length}개 있습니다. 미응답은 오답으로 채점합니다.`
                  : "모든 문항에 답했습니다."}
                {" "}제출하면 답안을 바꿀 수 없습니다.
              </p>

              <div className="mex-confirm-actions">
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
            </div>
          )}

          {timeUp && (
            <div className="mex-alert is-danger" role="status">
              <span>{submitting ? "시간이 끝나 답안을 제출하고 있습니다." : "시험 시간이 끝났습니다."}</span>
              <button type="button" className="btn btn-primary btn-small" disabled={submitting} onClick={onSubmit}>답안 제출</button>
            </div>
          )}

          <div className="cert-stage-actions">
            <div className="cert-nav-buttons">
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
        </div>

        <aside className="mex-omr-pane" aria-label="답안 표시판">
          <div className="mex-omr-head">
            <h3>답안 표시판</h3>
            <span className="mex-omr-ratio">{answeredCount} / {paper.questions.length}</span>
          </div>

          <div className="mex-omr-legend" aria-hidden="true">
            <span className="mex-legend-item">
              <i className="mex-legend-swatch is-current" />
              현재
            </span>
            <span className="mex-legend-item">
              <i className="mex-legend-swatch is-answered" />
              응답
            </span>
            <span className="mex-legend-item">
              <i className="mex-legend-swatch" />
              미응답
            </span>
          </div>

          {unanswered.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-small mex-omr-jump"
              onClick={() => onGoTo(unanswered[0])}
            >
              첫 미응답 ({unanswered[0] + 1}번) 이동
            </button>
          )}

          <div className="mex-omr-scroll" role="group" aria-label="문항 번호 선택">
            {subjectGroups.map(group => {
              const groupAnswered = group.items.filter(item => Boolean(answers[item.id])).length;
              return (
                <div key={group.key} className="mex-omr-group">
                  <div className="mex-omr-group-head">
                    <strong>{group.code} {group.name}</strong>
                    <span>{groupAnswered}/{group.items.length}</span>
                  </div>
                  <div className="mex-omr-grid">
                    {group.items.map(({ id, idx }) => {
                      const answered = Boolean(answers[id]);
                      const current = idx === currentIdx;
                      return (
                        <button
                          key={id}
                          type="button"
                          className={`mex-omr-cell${current ? " is-current" : ""}${answered ? " is-answered" : ""}`}
                          aria-current={current ? "true" : undefined}
                          aria-label={`${idx + 1}번 문항, ${answered ? "응답함" : "미응답"}`}
                          onClick={() => onGoTo(idx)}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
