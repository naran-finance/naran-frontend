import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../api/client";
import type { DailyQuestion as Question } from "../../api/daily";
import { messageOf } from "../../hooks/useDaily";
import { currentPath } from "../../lib/learnLinks";
import { scrollBehavior } from "../../lib/motion";
import References from "../cert/References";
import "../../styles/daily.css";

const KIND_LABEL: Record<Question["kind"], string> = { TERM: "용어", CONCEPT: "개념", CERT: "투운사" };

/** 문제 하나를 풀고 그 자리에서 해설을 본다. 오늘의 학습과 홈이 함께 쓴다. */
export default function DailyQuestion({ question, last, arrived = false, onAnswer, onNext, onReload }: {
  question: Question;
  /** 이 문제까지 모두 풀었는지 */
  last: boolean;
  /** 다른 문제에서 넘어왔는지 */
  arrived?: boolean;
  onAnswer: (choiceId: string | null) => Promise<void>;
  onNext: () => void;
  onReload: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ message: string; stale: boolean } | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const justAnswered = useRef(false);
  const { result } = question;

  const choose = async (choiceId: string | null) => {
    if (sending || result) return;
    setSending(true);
    setError(null);
    try {
      justAnswered.current = true;
      await onAnswer(choiceId);
    } catch (reason) {
      justAnswered.current = false;
      setError({ message: messageOf(reason), stale: reason instanceof ApiError && (reason.status === 409 || reason.status === 404) });
    } finally {
      setSending(false);
    }
  };

  // 다음 문제로 넘어오면 누른 단추가 사라져 초점을 잃으므로 새 문제로 옮긴다. 번호 단추로 옮겨 왔으면 초점이 남아 있어 그대로 둔다.
  useEffect(() => {
    if (arrived && document.activeElement === document.body) titleRef.current?.focus({ preventScroll: true });
  }, [arrived]);

  // 답을 고르면 Enter로 바로 넘어갈 수 있게 다음 단추에 초점을 두고, 해설이 화면 안에 들어오는 만큼만 내린다.
  useEffect(() => {
    if (!result || !justAnswered.current) return;
    nextRef.current?.focus({ preventScroll: true });
    feedbackRef.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [result]);

  // 숫자 키로 보기를 고른다.
  useEffect(() => {
    if (result) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
      // 축하 창 같은 창이 떠 있으면 숫자 키가 뒤에 가린 문제의 답을 고르지 않게 한다.
      if (document.querySelector("dialog[open]")) return;
      const choice = question.choices[Number(event.key) - 1];
      if (choice) void choose(choice.id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <article className="daily-question">
      <p className="daily-topic">
        <strong>{KIND_LABEL[question.kind]}</strong>
        {question.topic !== KIND_LABEL[question.kind] && <span>{question.topic}</span>}
        {question.review && <span>다시 보는 문제</span>}
      </p>
      <h2 ref={titleRef} tabIndex={-1}>{question.prompt}</h2>
      {question.passage && <p className="daily-passage">{question.passage}</p>}
      <ul className="daily-choices">
        {question.choices.map((choice, position) => {
          const isAnswer = result?.correctChoiceId === choice.id;
          const isMine = result?.selectedChoiceId === choice.id;
          const state = !result ? "" : isAnswer ? " is-correct" : isMine ? " is-wrong" : " is-muted";
          return (
            <li key={choice.id}>
              <button type="button" className={`daily-choice${state}`} disabled={!!result || sending} onClick={() => void choose(choice.id)}>
                <span className="daily-choice-num" aria-hidden="true">{position + 1}</span>
                <span>{choice.text}</span>
                {result && (isAnswer || isMine) && <span className="daily-choice-mark">{isAnswer ? (isMine ? "내 답, 정답" : "정답") : "내 답"}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {error && (
        <div className="daily-error" role="alert">
          <span>{error.message}</span>
          {error.stale && <button type="button" className="btn btn-secondary btn-small" onClick={onReload}>다시 불러오기</button>}
        </div>
      )}

      {!result && (
        <button type="button" className="daily-skip" disabled={sending} onClick={() => void choose(null)}>
          {sending ? "채점하는 중" : "모르겠어요, 해설 볼게요"}
        </button>
      )}

      <div ref={feedbackRef} className="daily-feedback">
        <div aria-live="polite">
          {result && (
            <section className={`daily-result${result.correct ? " is-correct" : " is-wrong"}`}>
              <h3>{result.correct ? "맞았어요" : result.selectedChoiceId === null ? "이번에 알아 두면 돼요" : "다른 답이에요"}</h3>
              {result.note && <p><strong>고른 보기</strong> {result.note}</p>}
              <p>{result.explanation}</p>
              {result.takeaway && <p><strong>기억할 점</strong> {result.takeaway}</p>}
              <References items={result.references} open />
            </section>
          )}
        </div>
        {result && (
          <div className="daily-next">
            <button ref={nextRef} type="button" className="btn btn-primary" onClick={onNext}>{last ? "결과 보기" : "다음 문제"}</button>
            <Link to={currentPath(result.link.to)}>{result.link.label}</Link>
          </div>
        )}
      </div>
    </article>
  );
}
