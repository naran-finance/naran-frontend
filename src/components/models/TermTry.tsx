import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { TermSearchResponse } from "../../api/types";
import { scrollBehavior } from "../../lib/motion";
import Examples, { type Example } from "./Examples";
import { useAsk } from "./useAsk";

const EXAMPLES: Example[] = [
  { text: "빌린 돈을 못 갚으면 증권사가 내 주식을 마음대로 팔아 버리는 것" },
  { text: "회사가 버는 돈에 비해 주가가 몇 배인지 보는 숫자" },
  { text: "회사가 번 돈을 주주에게 나눠 주는 것" },
  { text: "경기는 나쁜데 물가는 오르는 최악의 상황", hint: "모델이 틀리기 쉬운 질문이에요. 맞는 답은 스태그플레이션이에요." },
];

/** 용어 이름을 몰라도 문장으로 물어 관련 용어를 찾는다. */
export default function TermTry() {
  const [question, setQuestion] = useState("");
  const { busy, result, error, send } = useAsk(value => api.searchTermsByQuestion(value));
  const output = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result) output.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() }); }, [result]);

  return (
    <div className="ml-try">
      <div>
        <form onSubmit={event => { event.preventDefault(); void send(question); }}>
          <label className="field-label" htmlFor="ml-question">궁금한 것</label>
          <textarea
            id="ml-question"
            className="field-input"
            value={question}
            onChange={event => setQuestion(event.target.value)}
            maxLength={500}
            placeholder="이름이 생각나지 않아도 뜻을 풀어서 적으면 돼요."
            required
          />
          <button type="submit" className="btn btn-primary" disabled={busy || question.trim().length < 2}>{busy ? "찾는 중" : "용어 찾기"}</button>
        </form>
        <Examples items={EXAMPLES} disabled={busy} onPick={value => { setQuestion(value); void send(value); }} />
      </div>
      <div ref={output} role="status">
        {error ? <p className="error-text">{error}</p>
          : result ? <Found found={result} />
          : <div className="empty"><p>{busy ? "용어를 찾고 있어요." : "질문을 적거나 예시를 누르면 결과가 여기에 나와요."}</p></div>}
      </div>
    </div>
  );
}

function Found({ found: { results, indexedTerms } }: { found: TermSearchResponse }) {
  if (results.length === 0) return <div className="empty"><p>맞는 용어를 찾지 못했어요. 다른 말로 풀어서 다시 물어봐 주세요.</p></div>;
  return (
    <div className="ml-result">
      <p>용어 {indexedTerms}개 가운데 질문과 많이 겹치는 순서예요. 옆의 숫자가 클수록 많이 겹쳐요.</p>
      <ol className="rows">
        {results.map(hit => (
          <li key={hit.slug}>
            <Link to={`/glossary/${encodeURIComponent(hit.slug)}`}><strong>{hit.term}</strong><span>{hit.definition}</span></Link>
            <span className="ml-score">{hit.score.toFixed(2)}{hit.nameMatched && <small>이름이 같아요</small>}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
