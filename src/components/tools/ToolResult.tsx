import { useEffect, useId, useState } from "react";
import type { ChartFigure } from "../../api/courses";
import { shortAmount } from "../../lib/figureScale";
import { comma } from "../../lib/tools/money";
import type { Outcome, ToolFigure, ToolTable } from "../../lib/tools/types";
import FigureChart, { type ValueFormat } from "../learn/FigureChart";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";

/** 돈은 눈금과 그림 안에서는 억과 만으로 줄여 적고, 읽어 주는 줄과 표에서는 원 단위까지 적는다. */
const MONEY: ValueFormat = { short: shortAmount, full: value => comma(value) };
/** 표를 접어 둘 때 보여 주는 줄 수 */
const FIRST_ROWS = 12;
/** 값을 바꾸는 동안에는 읽어 주지 않고, 멈추면 결과 문장을 한 번 읽어 준다. */
const READ_AFTER_MS = 900;

/** 계산 결과: 말로 푼 문장, 큰 숫자 몇 개, 그림 하나, 계산식, 달마다 표. */
export default function ToolResult({ outcome, stale }: { outcome: Outcome; stale: boolean }) {
  return (
    <div className={stale ? "tl-out is-stale" : "tl-out"}>
      <p className="tl-sentence">{outcome.sentence}</p>
      <Spoken text={outcome.sentence} />
      <dl className="stats tl-stats">
        {outcome.stats.map(stat => (
          <div key={stat.label}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
            {stat.note && <dd>{stat.note}</dd>}
          </div>
        ))}
      </dl>
      {outcome.cautions?.map(text => <Notice key={text} tone="warn">{text}</Notice>)}
      <Figure figure={outcome.figure} />
      <details className="fold tl-steps">
        <summary>계산식 펼쳐 보기</summary>
        <ol>{outcome.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
      </details>
      {outcome.tables && outcome.tables.length > 0 && <Tables tables={outcome.tables} />}
    </div>
  );
}

function Spoken({ text }: { text: string }) {
  const [said, setSaid] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSaid(text), READ_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [text]);
  return <p className="sr-only" role="status">{said}</p>;
}

function Figure({ figure }: { figure: ToolFigure }) {
  const titleId = useId();
  const chart: ChartFigure = {
    type: figure.type, title: figure.title, caption: figure.caption, synthetic: false,
    unit: figure.unit, labels: figure.labels, series: figure.series,
  };
  return (
    <figure className="cf" aria-labelledby={titleId}>
      <div className="cf-head"><h3 id={titleId}>{figure.title}</h3></div>
      {/* 칸 수가 달라지면 짚어 둔 자리가 그림 밖일 수 있어 새로 그린다. */}
      <FigureChart key={`${figure.type}-${figure.labels.length}`} figure={chart} format={figure.money ? MONEY : undefined} />
      <figcaption>{figure.caption}</figcaption>
    </figure>
  );
}

function Tables({ tables }: { tables: ToolTable[] }) {
  const [picked, setPicked] = useState(tables[0].title);
  const [all, setAll] = useState(false);
  const table = tables.find(item => item.title === picked) ?? tables[0];
  const rows = all ? table.rows : table.rows.slice(0, FIRST_ROWS);
  const hidden = table.rows.length - rows.length;
  return (
    <details className="fold tl-tables">
      <summary>달마다 표로 보기</summary>
      <div>
        {tables.length > 1 && (
          <Segmented label="표로 볼 방식" options={tables.map(item => ({ value: item.title, label: item.title }))} value={table.title} onChange={setPicked} />
        )}
        <div className="table-wrap">
          <table className="table">
            <caption className="sr-only">{table.title}</caption>
            <thead><tr>{table.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>
              {rows.map(row => (
                <tr key={row[0]}>{row.map((cell, index) => (index === 0 ? <th key={index} scope="row">{cell}</th> : <td key={index}>{cell}</td>))}</tr>
              ))}
            </tbody>
          </table>
        </div>
        {(hidden > 0 || all) && table.rows.length > FIRST_ROWS && (
          <button type="button" className="btn btn-secondary btn-small" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? `처음 ${FIRST_ROWS}줄만 보기` : `나머지 ${hidden.toLocaleString("ko-KR")}줄 더 보기`}
          </button>
        )}
        {table.note && <p className="tl-note">{table.note}</p>}
      </div>
    </details>
  );
}
