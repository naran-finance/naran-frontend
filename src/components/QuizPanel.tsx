import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError, request } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { scrollBehavior } from "../lib/motion";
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

/** 개념 하나의 확인 문제. 정답은 채점한 뒤에만 서버가 내려준다. */
export default function QuizPanel({ slug }: { slug: string }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const path = `/learning/concepts/${encodeURIComponent(slug)}/quiz`;
  const quiz = useLoad(slug, () => request<Quiz>(path));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<Graded | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const top = useRef<HTMLDivElement>(null);

  // 채점하면 점수부터 보이게 올린다.
  useEffect(() => { if (graded) top.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() }); }, [graded]);

  if (quiz.failed) return <LoadError message="확인 문제를 불러오지 못했어요." onRetry={quiz.reload} />;
  if (!quiz.data) return <PageSkeleton rows={3} variant="article" label="확인 문제를 불러오는 중입니다" />;
  const { questions, contentVersion } = quiz.data;
  const left = questions.length - Object.keys(answers).length;

  async function submit() {
    setSending(true);
    setError("");
    try {
      setGraded(await request<Graded>(`${path}/attempts`, {
        method: "POST",
        body: JSON.stringify({ contentVersion, answers: Object.entries(answers).map(([questionId, choiceId]) => ({ questionId, choiceId })) }),
      }));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div ref={top} className="quiz">
      {graded && (
        <div className="quiz-score" role="status">
          <p><strong>{graded.total}문제 중 {graded.correctCount}개를 맞혔어요</strong>{graded.scorePercent}점</p>
          {!user && <p>로그인하고 풀면 점수가 남고, 틀린 문제를 나중에 다시 볼 수 있어요. <Link to="/login" state={{ from: pathname + search }}>로그인</Link></p>}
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
        ? <button type="button" className="btn btn-secondary" onClick={() => { setGraded(null); setAnswers({}); }}>다시 풀기</button>
        : <button type="button" className="btn btn-primary" disabled={left > 0 || sending} onClick={() => void submit()}>{sending ? "채점하는 중" : left > 0 ? `${left}문제 남았어요` : "채점하기"}</button>}
    </div>
  );
}
