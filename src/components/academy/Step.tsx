import { useRef } from "react";
import { Link } from "react-router-dom";
import type { AcademyWorld } from "../../content/securitiesAcademy";
import { useMembership } from "../../context/MembershipContext";
import { scrollBehavior } from "../../lib/motion";
import Question from "./Question";
import { countCorrect } from "./format";

/** 단계 하나: 짧게 읽고 문제를 푼 뒤 다음 단계로 간다. */
export default function Step({ step, number, next }: { step: AcademyWorld; number: number; next: AcademyWorld | undefined }) {
  const { quizzes, recordQuizAnswer } = useMembership();
  const questions = useRef<HTMLElement>(null);
  const cleared = countCorrect(step.quizzes, quizzes) === step.quizzes.length;
  const look = cleared ? "btn btn-primary" : "btn btn-secondary";

  function skipReading() {
    questions.current?.focus({ preventScroll: true });
    questions.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }

  return (
    <article>
      <header className="ac-step-head">
        <h2>{number}단계. {step.title}</h2>
        <p>{step.subtitle}</p>
        <div>
          <span>{step.level}, 약 {step.estimatedMinutes}분</span>
          <button type="button" className="ac-link" onClick={skipReading}>문제부터 풀기</button>
        </div>
      </header>

      <dl className="facts ac-facts">
        {step.keyFacts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
      </dl>
      {step.concepts.map(concept => (
        <section key={concept.heading} className="ac-concept">
          <h3>{concept.heading}</h3>
          <p>{concept.body}</p>
        </section>
      ))}

      <section ref={questions} className="ac-quiz" aria-labelledby="ac-quiz-title" tabIndex={-1}>
        <h3 id="ac-quiz-title">문제 {step.quizzes.length}개</h3>
        <ol className="ac-questions">
          {step.quizzes.map((quiz, index) => (
            <Question
              key={quiz.id}
              number={index + 1}
              prompt={quiz.question}
              options={quiz.options}
              answer={quiz.correctIndex}
              points={quiz.xp}
              before={quizzes[quiz.id]}
              basis={`참고: ${quiz.sourceLabel}`}
              onAnswer={correct => recordQuizAnswer(quiz.id, correct, quiz.xp)}
            >
              <p>{quiz.explanation}</p>
            </Question>
          ))}
        </ol>
        <p className="ac-basis">점수와 연속 정답은 문제마다 처음 고른 답으로만 계산해요. 이어서 맞힐수록 최대 15점을 더 받아요.</p>
      </section>

      {next
        ? <Link className={look} to={{ search: `?step=${next.id}` }}>다음 단계: {next.title}</Link>
        : <Link className={look} to={{ search: "?tab=offers" }} onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}>투자 사기 가려내기</Link>}
    </article>
  );
}
