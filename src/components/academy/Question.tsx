import { useRef, useState, type ReactNode } from "react";
import Tag from "../ui/Tag";

/** 보기를 누르면 바로 채점하고 해설을 보여 주는 문제 하나 */
export default function Question({ number, prompt, options, answer, points, before, basis, onAnswer, children }: {
  number: number;
  prompt: string;
  options: string[];
  /** 몇 번째 보기가 정답인지 */
  answer: number;
  /** 처음 고른 답이 맞았을 때 받는 점수 */
  points: number;
  /** 전에 풀었으면 맞혔는지. 처음 보는 문제면 undefined */
  before: boolean | undefined;
  /** 해설의 근거 */
  basis: string;
  /** 답을 기록하고 얻은 점수를 돌려준다. */
  onAnswer: (correct: boolean) => number;
  /** 해설 */
  children: ReactNode;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [gained, setGained] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const correct = picked === answer;

  function choose(index: number) {
    if (picked !== null) return;
    setPicked(index);
    setGained(onAnswer(index === answer));
  }

  function retry() {
    setPicked(null);
    list.current?.querySelector("button")?.focus();
  }

  return (
    <li>
      <p className="ac-meta">
        <strong>{number}번</strong>
        <span>{points}점</span>
        {picked === null && before !== undefined && <Tag tone={before ? "good" : "warn"}>{before ? "맞힌 문제" : "틀린 문제"}</Tag>}
      </p>
      <h3>{prompt}</h3>
      <ul ref={list} className={options.length === 2 ? "ac-options is-pair" : "ac-options"}>
        {options.map((option, index) => {
          const state = picked === null ? "" : index === answer ? " is-correct" : index === picked ? " is-wrong" : " is-muted";
          return (
            <li key={option}>
              {/* 누른 단추를 막아 버리면 키보드 초점이 사라지므로 막힌 것처럼만 알린다. */}
              <button type="button" className={`ac-option${state}`} aria-disabled={picked !== null} onClick={() => choose(index)}>
                {option}
                {picked !== null && (index === answer || index === picked) && <em>{index !== answer ? "내 답" : correct ? "내 답, 정답" : "정답"}</em>}
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {picked !== null && (
          <div className={correct ? "ac-outcome is-correct" : "ac-outcome is-wrong"}>
            <p><strong>{!correct ? "다른 답이에요" : gained > 0 ? `맞았어요. ${gained}점을 얻었어요` : "맞았어요. 점수는 처음 고른 답으로만 받아요"}</strong></p>
            {children}
            <p className="ac-basis">{basis}</p>
          </div>
        )}
      </div>
      {picked !== null && !correct && <button type="button" className="ac-link" onClick={retry}>다시 풀기</button>}
    </li>
  );
}
