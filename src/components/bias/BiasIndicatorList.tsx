import { Link } from "react-router-dom";
import type { IndicatorView } from "../../lib/biasReport";

/** 5지표 목록. 시각화는 items의 score(표본 부족이면 null)를 쓴다. */
export default function BiasIndicatorList({ items }: { items: IndicatorView[] }) {
  return (
    <div className="my-list">
      {items.map(item => (
        <article key={item.key} className="card my-item" aria-labelledby={`bias-${item.key}`}>
          <div>
            <span className={`badge ${item.score === null ? "badge-muted" : "badge-primary"}`}>{item.statusLabel}</span>{" "}
            <span className="badge badge-muted">{item.dataLabel}</span>
            <h2 id={`bias-${item.key}`}>{item.name}</h2>
            <p>{item.description}</p>
            <p>{item.source.interpretation}</p>
            <p className="subtle">{item.sampleText}</p>
            <details>
              <summary>계산식과 근거 수치</summary>
              <p>{item.source.formula}</p>
              <ul>
                {item.evidence.map(e => <li key={e.key}>{e.label}: {e.text}</li>)}
              </ul>
              <p className="subtle">한계: {item.source.limitation}</p>
              <p className="subtle">데이터: {item.source.dataNotice}</p>
            </details>
            {item.source.learnLink && (
              <Link className="btn btn-secondary btn-small" to={item.source.learnLink.path}>{item.source.learnLink.label} 보기</Link>
            )}
          </div>
          {item.score !== null && <strong>{item.scoreText}</strong>}
        </article>
      ))}
    </div>
  );
}
