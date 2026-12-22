import { Link } from "react-router-dom";
import { pageLabel } from "../../content/nav";
import type { IndicatorView } from "../../lib/biasReport";
import { meaning, plain, TENDENCIES } from "./words";

/** 점수가 나온 경향. 이름, 내 값, 그 값이 뜻하는 것, 다음에 해 볼 것을 차례로 적는다. */
export default function BiasIndicatorList({ items }: { items: IndicatorView[] }) {
  return (
    <ul className="rows br-list">
      {items.map(item => {
        const { title, next } = TENDENCIES[item.key];
        const { source } = item;
        const link = source.learnLink;
        return (
          <li key={item.key}>
            <div className="br-head">
              <h3>{title} <span>{item.name}</span></h3>
              <p><strong>{item.scoreText}</strong> {item.statusLabel}</p>
            </div>
            <div className="br-bar" aria-hidden="true"><i style={{ width: `${item.score ?? 0}%` }} /></div>
            <p className="br-meaning">{meaning(source)}</p>
            <p className="br-next">
              <strong>다음에 해 볼 것</strong> {next}{" "}
              {link && <Link to={link.path}>{link.path.startsWith("/learn") ? link.label : pageLabel(link.path)}</Link>}
            </p>
            <details className="fold">
              <summary>어떻게 계산했나요?</summary>
              <p>{plain(source.formula)}</p>
              <dl className="facts">
                {item.evidence.map(entry => <div key={entry.key}><dt>{entry.label}</dt><dd>{entry.text}</dd></div>)}
                <div><dt>계산에 쓴 기록</dt><dd>{item.sampleText}</dd></div>
                <div><dt>시세</dt><dd>{item.dataLabel}</dd></div>
              </dl>
              <p>{source.limitation}</p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
