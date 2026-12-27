import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError, api } from "../../api/client";
import type { GlossaryQuiz as Quiz, GlossaryQuizResult } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { scrollBehavior } from "../../lib/motion";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { shuffled } from "../../lib/cards/deck";
import type { Catalog } from "./terms";
import { useSavedTerms } from "./useSavedTerms";
import "../../styles/learn.css";

/** 분야 대신 책갈피한 용어만 고르는 값 */
const SAVED = "saved";
const QUIZ_SIZE = 5;
const NO_QUIZ: Quiz = { contentVersion: "", questions: [], notice: "" };

/** 뜻을 읽고 용어를 고르는 확인 문제 다섯 개. 정답은 채점한 뒤에만 서버가 내려준다. */
export default function GlossaryQuiz({ category, onCategory, catalog }: {
  category: string;
  onCategory: (id: string) => void;
  catalog: Catalog;
}) {
  const [round, setRound] = useState(0);
  const saved = useSavedTerms(catalog);
  const onlySaved = category === SAVED;
  const quiz = useLoad(onlySaved && !saved.terms ? null : `${category}/${round}`, () => {
    if (!onlySaved) return api.getGlossaryQuiz(category || undefined);
    const slugs = shuffled((saved.terms ?? []).map(term => term.slug)).slice(0, QUIZ_SIZE);
    return slugs.length > 0 ? api.getGlossaryQuizForTerms(slugs) : Promise.resolve(NO_QUIZ);
  });
  const renew = () => setRound(value => value + 1);

  return (
    <div className="gl-quiz">
      <div className="toolbar">
        <label className="gl-quiz-pick">
          문제 분야
          <select className="field-input" value={category} onChange={event => onCategory(event.target.value)}>
            <option value="">전체</option>
            <option value={SAVED}>책갈피한 용어</option>
            {catalog.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>
      {onlySaved && !saved.terms && saved.failed ? <LoadError message="책갈피한 용어를 불러오지 못했어요." onRetry={saved.reload} />
        : quiz.failed ? <LoadError message="확인 문제를 불러오지 못했어요." onRetry={quiz.reload} />
        : !quiz.data ? <PageSkeleton rows={3} variant="article" label="확인 문제를 불러오는 중이에요" />
        : quiz.data.questions.length === 0 ? (
          <div className="empty">
            <p>{onlySaved ? "아직 책갈피한 용어가 없어요. 용어 설명에서 책갈피에 담으면 그 용어만 확인할 수 있어요." : "이 분야에는 아직 문제가 없어요."}</p>
            <button type="button" className="btn btn-secondary" onClick={() => onCategory("")}>전체 분야에서 풀기</button>
          </div>
        )
        : <QuizSheet key={`${category}/${round}`} quiz={quiz.data} catalog={catalog} onRenew={renew} />}
    </div>
  );
}

/** 문제지 한 장. 기사 읽기와 단어 카드도 고른 용어의 문제를 이 문제지로 푼다. onRenew가 없으면 새 문제를 받는 단추를 그리지 않는다. */
export function QuizSheet({ quiz, catalog, onRenew }: { quiz: Quiz; catalog: Catalog; onRenew?: () => void }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const { busy, error, run } = useAction();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<GlossaryQuizResult | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const left = quiz.questions.length - Object.keys(answers).length;

  // 채점하면 점수부터 보이게 올린다.
  useEffect(() => { if (graded) top.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() }); }, [graded]);

  async function grade() {
    try {
      setGraded(await api.gradeGlossaryQuiz(quiz, quiz.questions.map(question => ({ questionId: question.id, choiceId: answers[question.id] }))));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) throw new Error("그사이 용어 설명이 바뀌어 채점하지 못했어요. 새 문제를 받아 주세요.", { cause: reason });
      throw reason;
    }
  }

  return (
    <div ref={top} className="quiz">
      {graded && (
        <div className="quiz-score" role="status">
          <p><strong>{graded.total}문제 중 {graded.correctCount}개를 맞혔어요</strong>{graded.scorePercent}점</p>
          {!user ? <p>로그인하고 풀면 틀린 문제가 복습 일정에 들어가요. <Link to="/login" state={{ from: pathname + search }}>로그인</Link></p>
            : graded.correctCount < graded.total && <p>틀린 문제는 <Link to="/me">내 학습</Link>의 복습 일정에 넣어 두었어요.</p>}
        </div>
      )}
      <ol>
        {quiz.questions.map((question, index) => {
          const result = graded?.items.find(item => item.questionId === question.id);
          return (
            <li key={question.id}>
              <fieldset disabled={busy}>
                <legend>{index + 1}. {question.prompt}</legend>
                {question.choices.map(choice => {
                  const mine = answers[question.id] === choice.id;
                  const right = result?.correctChoiceId === choice.id;
                  const state = !result ? "" : right ? " is-correct" : mine ? " is-wrong" : " is-muted";
                  // 문제에 정답의 뜻이 이미 적혀 있으므로, 잘못 고른 용어의 뜻만 덧붙여 견주게 한다.
                  const meaning = result && mine && !right ? catalog.terms.find(term => term.term === choice.text)?.definition : undefined;
                  return (
                    <label key={choice.id} className={`quiz-choice${state}`}>
                      <input
                        type="radio"
                        name={question.id}
                        checked={mine}
                        disabled={!!graded}
                        onChange={() => setAnswers(before => ({ ...before, [question.id]: choice.id }))}
                      />
                      <span>{choice.text}{meaning && <small>{meaning}</small>}</span>
                      {result && (right || mine) && <em>{right ? (mine ? "내 답, 정답" : "정답") : "내 답"}</em>}
                    </label>
                  );
                })}
              </fieldset>
              {result && <p className="quiz-takeaway"><Link to={`/glossary/${encodeURIComponent(result.termSlug)}`}>{catalog.bySlug.get(result.termSlug)?.term ?? "정답"} 풀이 읽기</Link></p>}
            </li>
          );
        })}
      </ol>
      {error && <p className="error-text gl-quiz-error" role="alert">{error}</p>}
      <div className="gl-quiz-actions">
        {graded ? onRenew && <button type="button" className="btn btn-primary" onClick={onRenew}>새 문제 풀기</button> : (
          <>
            <button type="button" className="btn btn-primary" disabled={left > 0 || busy} onClick={() => void run(grade)}>{busy ? "채점하는 중" : left > 0 ? `${left}문제 남았어요` : "채점하기"}</button>
            {onRenew && <button type="button" className="btn btn-secondary" disabled={busy} onClick={onRenew}>다른 문제 받기</button>}
          </>
        )}
      </div>
    </div>
  );
}
