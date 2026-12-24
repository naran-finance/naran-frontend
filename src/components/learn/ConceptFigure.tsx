import { useId, type CSSProperties } from "react";
import type { CompareFigure, ConceptFigure as Figure, StepsFigure, TableFigure } from "../../api/courses";
import { useWidth } from "../../hooks/useWidth";
import { planTable } from "../../lib/figureTable";
import Tag from "../ui/Tag";
import FigureChart from "./FigureChart";
import "../../styles/concept.css";

/**
 * 개념의 그림 하나. 종류는 막대, 선, 표, 순서, 견주기 다섯 가지다.
 * 그릴 수 있는지는 부르는 쪽이 drawableType으로 먼저 확인한다.
 */
export default function ConceptFigure({ figure }: { figure: Figure }) {
  const titleId = useId();
  return (
    <figure className="cf" aria-labelledby={titleId}>
      <div className="cf-head">
        <h3 id={titleId}>{figure.title}</h3>
        {figure.synthetic && <Tag>예시 숫자</Tag>}
      </div>
      {figure.type === "TABLE" ? <FigureTable figure={figure} />
        : figure.type === "STEPS" ? <FigureSteps figure={figure} />
        : figure.type === "COMPARE" ? <FigureCompare figure={figure} />
        : <FigureChart figure={figure} />}
      {figure.caption && <figcaption>{figure.caption}</figcaption>}
    </figure>
  );
}

/** 표. 좁은 화면에서 칸이 잘게 꺾이는 표는 줄마다 쌓아서 보여 준다. */
function FigureTable({ figure }: { figure: TableFigure }) {
  const [box, width] = useWidth();
  const { columns, rows } = figure;
  const plan = planTable(columns, rows, width - 2);
  const side = (index: number) => (plan.numeric[index] ? "is-num" : undefined);

  if (plan.stacked) {
    return (
      <div ref={box}>
        <ul className="cf-stack">
          {rows.map((row, index) => (
            <li key={index}>
              <strong><span className="sr-only">{columns[0]}: </span>{row[0]}</strong>
              {columns.length === 2 ? <p>{row[1]}</p> : (
                <dl>
                  {columns.slice(1).map((column, at) => (
                    <div key={at}><dt>{column}</dt><dd>{row[at + 1]}</dd></div>
                  ))}
                </dl>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div ref={box}>
      <div className={plan.tight ? "table-wrap cf-table is-tight" : "table-wrap cf-table"}>
        <table className="table">
          <thead>
            <tr>{columns.map((column, index) => <th key={index} scope="col" className={side(index)}>{column}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                {/* 첫 칸이 이름이면 줄의 머리로 삼는다. 호가창처럼 첫 칸도 숫자인 표에는 줄의 머리가 없다. */}
                {columns.map((_, at) => (at === 0 && !plan.numeric[0]
                  ? <th key={at} scope="row" className={plan.firmHead ? "is-firm" : undefined}>{row[at]}</th>
                  : <td key={at} className={side(at)}>{row[at]}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** 차례대로 일어나는 일. 번호를 선으로 이어 순서가 있음을 보여 준다. */
function FigureSteps({ figure }: { figure: StepsFigure }) {
  const { items } = figure;
  return (
    // 넷까지는 넓은 화면에서 옆으로 늘어놓고, 그보다 많으면 세로로 잇는다.
    <ol className={items.length <= 4 ? "cf-steps is-row" : "cf-steps"} style={{ "--cf-count": items.length } as CSSProperties}>
      {items.map((item, index) => (
        <li key={index}>
          <span className="cf-step-no" aria-hidden="true">{index + 1}</span>
          <strong>{item.title}</strong>
          <p>{item.body}</p>
        </li>
      ))}
    </ol>
  );
}

/**
 * 둘이나 셋을 나란히 견준다. 칸마다 항목 수가 같으면 같은 차례의 항목이 같은 높이에 오도록 줄을 맞춘다.
 * 수가 다르면 서로 짝이 아니므로 칸마다 따로 흘려 적는다(짝을 맞추면 짧은 칸에 빈 줄이 생긴다).
 */
function FigureCompare({ figure }: { figure: CompareFigure }) {
  const { columns } = figure;
  const lines = Math.max(0, ...columns.map(column => column.points.length));
  const paired = columns.every(column => column.points.length === lines);
  const name = ["cf-compare", columns.length > 2 && "is-many", !paired && "is-loose"].filter(Boolean).join(" ");
  return (
    <div className={name} style={{ "--cf-count": columns.length, "--cf-lines": lines + 1 } as CSSProperties}>
      {columns.map((column, index) => (
        <section key={index}>
          <h4>{column.title}</h4>
          <ul>{column.points.map((point, at) => <li key={at}>{point}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}
