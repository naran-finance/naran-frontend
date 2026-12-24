import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError, request } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { notifyActivity } from "../lib/activity";
import { scrollBehavior } from "../lib/motion";
import Icon from "./Icon";
import LoadError from "./LoadError";
import { PageSkeleton } from "./Skeleton";

interface Quiz {
  contentVersion: string;
  questions: { id: string; prompt: string; choices: { id: string; text: string }[] }[];
}

interface Graded {
  total: number;
  correctCount: number;
  scorePercent: number;
  summary: string;
  items: {
    questionId: string;
    selectedChoiceId: string | null;
    correct: boolean;
    choices: { id: string; correct: boolean; rationale: string }[];
    takeaway: string;
  }[];
}

/**
 * 개념 하나의 확인 문제. 정답은 채점한 뒤에만 서버가 내려준다.
 * 채점 응답에는 통과 여부가 없어 과정의 통과 기준(passScore)과 점수를 견줘 알린다.
 */
export default function QuizPanel({ slug, passScore, onGraded, whenPassed }: {
  slug: string;
  /** 통과 기준 점수. 아직 모르면 null이고 그때는 통과 여부를 말하지 않는다. */
  passScore: number | null;
  /** 채점 응답을 받을 때마다 한 번 부른다. */
  onGraded?: () => void;
  /** 통과 기준을 넘겼을 때 점수 아래에 놓을 것. 과정 진도와 다음에 갈 곳처럼 화면이 아는 것을 넣는다. */
  whenPassed?: ReactNode;
}) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const path = `/learning/concepts/${encodeURIComponent(slug)}/quiz`;
  const quiz = useLoad(slug, () => request<Quiz>(path));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<Graded | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const top = useRef<HTMLDivElement>(null);
  /** 채점하거나 다시 풀 때마다 올라간다. 처음 그릴 때는 화면을 옮기지 않으려는 것이다. */
  const [round, setRound] = useState(0);

  // 채점하면 점수부터, 다시 풀면 첫 문제부터 보이게 올린다. 누른 단추가 사라지므로 초점도 함께 옮긴다.
  useEffect(() => {
    if (round === 0) return;
    top.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    top.current?.focus({ preventScroll: true });
  }, [round]);

  if (quiz.failed) return <LoadError message="확인 문제를 불러오지 못했어요." onRetry={quiz.reload} />;
  if (!quiz.data) return <PageSkeleton rows={3} variant="article" label="확인 문제를 불러오는 중이에요" />;
  const { questions, contentVersion } = quiz.data;
  const left = questions.length - Object.keys(answers).length;
  const passed = graded && passScore !== null ? graded.scorePercent >= passScore : null;

  async function submit() {
    setSending(true);
    setError("");
    try {
      setGraded(await request<Graded>(`${path}/attempts`, {
        method: "POST",
        body: JSON.stringify({ contentVersion, answers: Object.entries(answers).map(([questionId, choiceId]) => ({ questionId, choiceId })) }),
      }));
      setRound(value => value + 1);
      notifyActivity("concept");
      onGraded?.();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setSending(false);
    }
  }

  function retry() {
    setGraded(null);
    setAnswers({});
    setRound(value => value + 1);
  }

  return (
    <div ref={top} className="quiz" tabIndex={-1}>
      {graded && (
        <div className={passed ? "quiz-result is-passed" : "quiz-result"}>
          <div className="quiz-score" role="status">
            {passed && <p className="quiz-verdict"><Icon name="check" size={20} />{user ? "통과했어요" : "통과 기준을 넘었어요"}</p>}
            <p><strong>{graded.total}문제 중 {graded.correctCount}개를 맞혔어요</strong>{graded.scorePercent}점</p>
            {passed === false && <p>{passScore}점 이상이면 통과예요. 틀린 문제의 설명을 읽고 다시 풀어 보세요.</p>}
            {!user && (
              <p>
                로그인하고 풀면 {passed ? "통과한 곳이" : "점수가"} 남고, 틀린 문제를 나중에 다시 볼 수 있어요.{" "}
                <Link to="/login" state={{ from: `${pathname}${search}#quiz` }}>로그인</Link>
              </p>
            )}
          </div>
          {passed && whenPassed}
        </div>
      )}
      <ol>
        {questions.map((question, index) => {
          const result = graded?.items.find(item => item.questionId === question.id);
          return (
            <li key={question.id}>
              <fieldset disabled={sending}>
                <legend>{index + 1}. {question.prompt}</legend>
                {question.choices.map(choice => {
                  const mine = answers[question.id] === choice.id;
                  const feedback = result?.choices.find(item => item.id === choice.id);
                  const state = !feedback ? "" : feedback.correct ? " is-correct" : mine ? " is-wrong" : " is-muted";
                  return (
                    <label key={choice.id} className={`quiz-choice${state}`}>
                      <input
                        type="radio"
                        name={question.id}
                        checked={mine}
                        disabled={!!graded}
                        onChange={() => setAnswers(previous => ({ ...previous, [question.id]: choice.id }))}
                      />
                      <span>{choice.text}{feedback && <small>{feedback.rationale}</small>}</span>
                      {feedback && (feedback.correct || mine) && <em>{feedback.correct ? (mine ? "내 답, 정답" : "정답") : "내 답"}</em>}
                    </label>
                  );
                })}
              </fieldset>
              {result && <p className="quiz-takeaway"><strong>기억할 점</strong> {result.takeaway}</p>}
            </li>
          );
        })}
      </ol>
      {error && <p className="error-text" role="alert">{error}</p>}
      {graded
        // 통과하지 못했으면 설명을 읽고 내려온 이 자리의 다시 풀기가 다음에 할 일이다.
        ? <button type="button" className={passed === false ? "btn btn-primary" : "btn btn-secondary"} onClick={retry}>다시 풀기</button>
        : <button type="button" className="btn btn-primary" disabled={left > 0 || sending} onClick={() => void submit()}>{sending ? "채점하는 중" : left > 0 ? `${left}문제 남았어요` : "채점하기"}</button>}
    </div>
  );
}
