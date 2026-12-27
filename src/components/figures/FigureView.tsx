import { lazy, Suspense, useEffect, useId, useMemo, useState, type ComponentType, type LazyExoticComponent } from "react";
import Tag from "../ui/Tag";
import { useInView } from "../../hooks/useInView";
import { useWidth } from "../../hooks/useWidth";
import { formatValue, initialVals } from "../../lib/figures/format.ts";
import type { Control, FigureEntry, Model, Scene, SceneKind, Vals } from "../../lib/figures/types.ts";
import { loadModel } from "./load";
import "../../styles/figures.css";

type Renderer = LazyExoticComponent<ComponentType<{ scene: Scene; width: number }>>;
/** 그리는 틀은 그림이 쓸 때만 불러온다. */
const RENDERERS: Record<SceneKind, Renderer> = {
  plot: lazy(() => import("./PlotFigure")),
  rows: lazy(() => import("./RowsFigure")),
  book: lazy(() => import("./BookFigure")),
  days: lazy(() => import("./DaysFigure")),
  flow: lazy(() => import("./FlowFigure")),
  candle: lazy(() => import("./CandleFigure")),
  dots: lazy(() => import("./DotsFigure")),
};

function Controls({ controls, vals, change }: { controls: Control[]; vals: Vals; change: (key: string, value: number | string) => void }) {
  const id = useId();
  return (
    <div className="fg-controls">
      {controls.map(control => {
        if (control.type === "range") {
          const value = Number(vals[control.key]);
          const text = formatValue(control.fmt, value);
          return (
            <label key={control.key} className="fg-range">
              <span className="fg-range-head"><span>{control.label}</span><strong aria-hidden="true">{text}</strong></span>
              <input type="range" min={control.min} max={control.max} step={control.step} value={value} aria-valuetext={text}
                onChange={event => change(control.key, Number(event.target.value))} />
            </label>
          );
        }
        if (control.type === "pick") {
          return (
            <fieldset key={control.key} className="fg-pick">
              <legend>{control.label}</legend>
              <div className="fg-opts">
                {control.options.map(option => (
                  <label key={option.value} className="fg-opt">
                    <input type="radio" name={`${id}-${control.key}`} value={option.value} checked={vals[control.key] === option.value} onChange={() => change(control.key, option.value)} />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        const value = Number(vals[control.key]);
        return (
          <div key={control.key} className="fg-step" role="group" aria-label={control.label}>
            <button type="button" className="fg-btn" disabled={value <= 0} onClick={() => change(control.key, value - 1)}>이전</button>
            <span className="fg-step-at" aria-hidden="true">{value + 1} / {control.max + 1}</span>
            {value >= control.max
              ? <button type="button" className="fg-btn" onClick={() => change(control.key, 0)}>처음부터</button>
              : <button type="button" className="fg-btn is-main" onClick={() => change(control.key, value + 1)}>다음</button>}
          </div>
        );
      })}
    </div>
  );
}

/** "4.7%예요"가 % 뒤에서 끊기지 않게 줄을 나누지 않는 글자를 끼운다. */
const glued = (text: string) => text.replace(/%(?=[가-힣])/g, "%\u2060");

/** 개념 그림 하나: 제목, 한 문장, 그림, 결과 문장(값을 바꾸면 화면 낭독기가 읽는다), 만지는 것, 표 */
export default function FigureView({ entry }: { entry: FigureEntry }) {
  const [model, setModel] = useState<Model | null>(null);
  const [vals, setVals] = useState<Vals>(() => initialVals(entry.params, entry.controls));
  const [open, setOpen] = useState(false);
  const [box, width] = useWidth();
  const [seenRef, seen] = useInView<HTMLElement>("-12% 0px");
  const tableId = useId();
  const titleId = useId();

  useEffect(() => {
    let alive = true;
    void loadModel(entry.model).then(found => { if (alive && found) setModel(() => found); });
    return () => { alive = false; };
  }, [entry.model]);

  const view = useMemo(() => (model ? model(vals) : null), [model, vals]);
  const Renderer = RENDERERS[entry.scene];
  const change = (key: string, value: number | string) => setVals(before => ({ ...before, [key]: value }));

  return (
    <figure className={`fg is-${entry.scene}${seen ? " is-in" : ""}`} ref={seenRef} aria-labelledby={titleId}>
      <figcaption className="fg-head">
        <h3 id={titleId} className="fg-title">{entry.title}</h3>
        {!entry.real && <Tag>예시 숫자</Tag>}
      </figcaption>
      <p className="fg-point">{glued(entry.point)}</p>
      <div className="fg-stage" ref={box}>
        {view && <Suspense fallback={null}><Renderer scene={view.scene} width={width} /></Suspense>}
      </div>
      <p className="fg-result" aria-live="polite">{view && glued(view.sentence)}</p>
      {entry.controls && entry.controls.length > 0 && <Controls controls={entry.controls} vals={vals} change={change} />}
      <div className="fg-foot">
        <button type="button" className="fg-toggle" aria-expanded={open} aria-controls={tableId} onClick={() => setOpen(value => !value)}>{open ? "표 접기" : "표로 보기"}</button>
        {entry.note && <p className="fg-note">{glued(entry.note)}</p>}
      </div>
      {open && view && (
        <div className="fg-table-wrap" id={tableId}>
          <table className="fg-table">
            <caption className="sr-only">{entry.title}</caption>
            <thead><tr>{view.table.head.map((cell, index) => <th key={index} scope="col">{cell}</th>)}</tr></thead>
            <tbody>
              {view.table.rows.map((row, index) => (
                <tr key={index}>{row.map((cell, cellIndex) => cellIndex === 0 ? <th key={cellIndex} scope="row">{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}
