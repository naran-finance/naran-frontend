import { useState } from "react";
import { Link } from "react-router-dom";
import type { CertFormula } from "../../../api/certNotes";
import { formulaAnchor, notePath, questionPath } from "../../../lib/certNotes";
import References from "../References";

/** 공식 하나. 접힌 동안에는 이름만 보여, 식을 떠올려 본 뒤에 펼친다. 풀이 예의 답도 한 번 더 눌러야 나온다. */
export default function FormulaCard({ formula, open = false, linkChapter = false }: { formula: CertFormula; open?: boolean; linkChapter?: boolean }) {
  const { example } = formula;
  return (
    <details className="cn-formula" id={formulaAnchor(formula.id)} open={open}>
      <summary><h3>{formula.name}</h3></summary>
      <div className="cn-formula-body">
        <p className="cn-expression">{formula.expression}</p>
        <p>{formula.when}</p>
        <dl className="cn-symbols">
          {formula.symbols.map(item => <div key={item.symbol}><dt>{item.symbol}</dt><dd>{item.meaning}</dd></div>)}
        </dl>
        <div className="cn-example">
          <h4>숫자로 풀어 보기</h4>
          <p>{example.prompt}</p>
          <Answer steps={example.steps} answer={example.answerText} />
        </div>
        <div className="cn-pitfalls">
          <h4>틀리기 쉬운 곳</h4>
          <ul>{formula.pitfalls.map(line => <li key={line}>{line}</li>)}</ul>
        </div>
        <div className="cn-formula-links">
          {formula.questionIds.map((id, index) => <Link key={id} to={questionPath(id)}>관련 문제{formula.questionIds.length > 1 && ` ${index + 1}`}</Link>)}
          {linkChapter && <Link to={notePath(formula.chapter)}>{formula.chapterName} 정리</Link>}
        </div>
        <References items={formula.basis} />
      </div>
    </details>
  );
}

function Answer({ steps, answer }: { steps: string[]; answer: string }) {
  const [shown, setShown] = useState(false);
  // 인쇄할 때는 늘 나오도록 감추기만 하고 지우지 않는다.
  return (
    <>
      {!shown && <button type="button" className="btn btn-secondary btn-small" onClick={() => setShown(true)}>풀이 보기</button>}
      <div className="cn-steps" hidden={!shown}>
        <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
        <p>답 <strong>{answer}</strong></p>
      </div>
    </>
  );
}
