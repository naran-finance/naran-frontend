import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { scrollBehavior } from "../../lib/motion";
import { conceptPath } from "../../lib/learnLinks";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import Experiment from "./Experiment";
import { QUESTIONS } from "./questions";

const NUMBERS = QUESTIONS.map((_, index) => ({ value: `${index + 1}`, label: `${index + 1}번` }));

/** 파생상품 계산 문제. 답을 고르면 풀이가 열리고, 그 자리에서 숫자를 바꿔 확인한 뒤 다음 문제로 간다. */
export default function DerivativeQuiz({ picks, onPicks }: {
  /** 문제마다 고른 답 */
  picks: Record<string, number>;
  onPicks: (next: Record<string, number>) => void;
}) {
  const [params, setParams] = useSearchParams();
  const [finished, setFinished] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const justPicked = useRef(false);

  const index = Math.max(0, NUMBERS.findIndex(item => item.value === params.get("q")));
  const question = QUESTIONS[index];
  const pick = picks[question.id];
  const answered = pick !== undefined;
  // 지금 문제 다음부터 돌아가며 아직 안 푼 문제를 찾는다.
  const left = QUESTIONS.map((_, step) => (index + step + 1) % QUESTIONS.length).find(at => picks[QUESTIONS[at].id] === undefined);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }, [index, finished]);

  // 답을 고르면 누른 단추가 잠기므로 초점을 풀이로 옮기고, 화면 밖에 있으면 보이는 만큼만 내린다.
  useEffect(() => {
    if (!justPicked.current) return;
    justPicked.current = false;
    answer.current?.focus({ preventScroll: true });
    answer.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [picks]);

  function open(at: number) {
    moved.current = true;
    setFinished(false);
    setParams(before => {
      const next = new URLSearchParams(before);
      next.set("q", `${at + 1}`);
      return next;
    }, { replace: true, preventScrollReset: true });
  }

  function choose(option: number) {
    justPicked.current = true;
    onPicks({ ...picks, [question.id]: option });
  }

  if (finished) {
    const right = QUESTIONS.filter(item => picks[item.id] === item.answer).length;
    return (
      <div ref={top} className="pr-quiz" tabIndex={-1}>
        <h2>{QUESTIONS.length}문제 중 {right}개를 맞혔어요</h2>
        <ul className="rows">
          {QUESTIONS.map((item, at) => (
            <li key={item.id}>
              <div><h3>{item.title}</h3><p>정답: {item.options[item.answer]}</p></div>
              <div className="pr-again">
                <Tag tone={picks[item.id] === item.answer ? "good" : "danger"}>{picks[item.id] === item.answer ? "맞음" : "틀림"}</Tag>
                <button type="button" className="btn btn-secondary btn-small" aria-label={`${item.title} 풀이 보기`} onClick={() => open(at)}>풀이 보기</button>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-secondary" onClick={() => { onPicks({}); open(0); }}>처음부터 다시 풀기</button>
      </div>
    );
  }

  return (
    <div ref={top} className="pr-quiz" tabIndex={-1}>
      <p className="pr-note">레버리지 ETF, 선물, 옵션에서 헷갈리기 쉬운 계산이에요. 금융투자협회 사전교육을 대신하지는 않아요.</p>
      <Segmented label="문제 고르기" options={NUMBERS} value={`${index + 1}`} onChange={value => open(Number(value) - 1)} />
      <h2>{question.prompt}</h2>
      <ul className="pr-options">
        {question.options.map((option, at) => {
          const mark = !answered ? "" : at === question.answer ? " is-correct" : at === pick ? " is-wrong" : " is-muted";
          return (
            <li key={option}>
              <button type="button" className={`pr-option${mark}`} disabled={answered} onClick={() => choose(at)}>
                <span>{option}</span>
                {answered && (at === question.answer || at === pick) && <em>{at === question.answer ? (at === pick ? "내 답, 정답" : "정답") : "내 답"}</em>}
              </button>
            </li>
          );
        })}
      </ul>
      <div ref={answer} className="pr-answer" tabIndex={-1}>
        <div role="status">
          {answered && (
            <>
              <h3>{pick === question.answer ? "맞았어요" : "다른 답이에요"}</h3>
              <p>{question.explain}</p>
            </>
          )}
        </div>
        {answered && (
          <>
            <section className="pr-try" aria-labelledby="pr-try-title">
              <h3 id="pr-try-title">숫자를 바꿔 확인해 보세요</h3>
              <Experiment key={question.id} question={question} />
            </section>
            <div className="pr-go">
              {left === undefined
                ? <button type="button" className="btn btn-primary" onClick={() => { moved.current = true; setFinished(true); }}>결과 보기</button>
                : <button type="button" className="btn btn-primary" onClick={() => open(left)}>다음 문제</button>}
              <Link to={conceptPath(question.concept.slug)}>{question.concept.title}</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
