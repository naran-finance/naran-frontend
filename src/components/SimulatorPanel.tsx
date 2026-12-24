import { useState } from "react";
import { api } from "../api/client";
import type { SimulationRunResponse, SimulationScenario } from "../api/types";
import { useLoad } from "../hooks/useLoad";
import LoadError from "./LoadError";
import SimulationChart from "./SimulationChart";
import { PageSkeleton } from "./Skeleton";
import Segmented from "./ui/Segmented";

/**
 * 개념 하나가 돈에 어떻게 작용하는지 숫자를 바꿔 가며 보는 실험. 계산과 입력 항목은 서버가 정한다.
 * 무작위가 섞인 실험은 "다른 상황 보기"로 같은 조건에서도 결과가 흩어지는 것을 보게 한다.
 */
export default function SimulatorPanel({ slug }: { slug: string }) {
  const scenarios = useLoad(slug, () => api.getConceptSimulations(slug));
  const [picked, setPicked] = useState("");
  if (scenarios.failed) return <LoadError message="실험을 불러오지 못했어요." onRetry={scenarios.reload} />;
  if (!scenarios.data) return <PageSkeleton rows={3} variant="article" label="실험을 불러오는 중이에요" />;
  const active = scenarios.data.find(scenario => scenario.id === picked) ?? scenarios.data[0];
  if (!active) return <p className="empty">이 개념에는 아직 실험이 없어요.</p>;
  return (
    <div className="sim">
      {scenarios.data.length > 1 && (
        <Segmented
          label="실험 고르기"
          options={scenarios.data.map(scenario => ({ value: scenario.id, label: scenario.title }))}
          value={active.id}
          onChange={setPicked}
        />
      )}
      <Experiment key={active.id} scenario={active} />
    </div>
  );
}

function Experiment({ scenario }: { scenario: SimulationScenario }) {
  const [values, setValues] = useState(() => Object.fromEntries(scenario.inputs.map(field => [field.key, field.defaultValue])));
  const [result, setResult] = useState<SimulationRunResponse | null>(null);
  const [state, setState] = useState<"idle" | "running" | "failed">("idle");
  const running = state === "running";

  async function run(seed?: number) {
    setState("running");
    try {
      setResult(await api.runSimulation(scenario.id, values, seed));
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <div className="sim-head">
        <h3>{scenario.question}</h3>
        <p>{scenario.summary}</p>
        <p>{scenario.mechanism}</p>
      </div>
      <form className="sim-form" onSubmit={event => { event.preventDefault(); void run(result?.seed); }}>
        {scenario.inputs.map(field => {
          const id = `${scenario.id}-${field.key}`;
          const change = (value: string) => setValues(previous => ({ ...previous, [field.key]: value }));
          return (
            <div key={field.key}>
              <label className="field-label" htmlFor={id}>{field.label}{field.unit ? ` (${field.unit})` : ""}</label>
              {field.type === "NUMBER" ? (
                <input
                  id={id}
                  className="field-input"
                  type="number"
                  inputMode="decimal"
                  min={field.min ?? undefined}
                  max={field.max ?? undefined}
                  step={field.step ?? undefined}
                  required
                  value={values[field.key]}
                  onChange={event => change(event.target.value)}
                  aria-describedby={`${id}-help`}
                />
              ) : (
                <select id={id} className="field-input" value={values[field.key]} onChange={event => change(event.target.value)} aria-describedby={`${id}-help`}>
                  {field.choices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
                </select>
              )}
              <small id={`${id}-help`}>{field.help}</small>
            </div>
          );
        })}
        <div className="sim-actions">
          <button className="btn btn-primary" type="submit" disabled={running}>{running ? "계산하는 중" : result ? "다시 계산하기" : "계산하기"}</button>
          {scenario.randomised && result && (
            <button className="btn btn-secondary" type="button" disabled={running} onClick={() => void run(Math.floor(Math.random() * 1_000_000))}>다른 상황 보기</button>
          )}
        </div>
      </form>
      {state === "failed" && <p className="error-text" role="alert">계산하지 못했어요. 입력한 값을 확인하고 다시 눌러 주세요.</p>}
      {result && <Outcome result={result} randomised={scenario.randomised} />}
    </>
  );
}

function Outcome({ result, randomised }: { result: SimulationRunResponse; randomised: boolean }) {
  return (
    <div className="sim-result" aria-live="polite">
      <h3>{result.headline}</h3>
      <dl className="stats">
        {result.metrics.map(metric => (
          <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd className={metric.tone === "GOOD" ? "is-good" : metric.tone === "BAD" ? "is-bad" : undefined}>{metric.value}</dd>
            <dd>{metric.note}</dd>
          </div>
        ))}
      </dl>
      {groupSeries(result).map((group, index) => <SimulationChart key={index} series={group} />)}
      {result.tables.map(table => (
        <figure key={table.title}>
          <figcaption>{table.title}</figcaption>
          <div className="table-wrap">
            <table className="table">
              <thead><tr>{table.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>
                {table.rows.map(row => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {row.cells.map((cell, index) => <td key={index}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="page-note">{table.note}</p>
        </figure>
      ))}
      <section>
        <h4>이번 계산에서 볼 점</h4>
        <ul>{result.lessons.map(lesson => <li key={lesson}>{lesson}</li>)}</ul>
      </section>
      <details className="fold">
        <summary>계산에 쓴 가정</summary>
        <ul>
          {result.assumptions.map(assumption => <li key={assumption}>{assumption}</li>)}
          {randomised && <li>무작위 번호 {result.seed}. 같은 번호와 같은 입력이면 늘 같은 결과가 나옵니다.</li>}
        </ul>
      </details>
    </div>
  );
}

/** 단위가 같은 선끼리 한 차트에 둔다. 원과 지수를 한 축에 그리면 한쪽이 직선처럼 눌려 보인다. */
function groupSeries(result: SimulationRunResponse) {
  const groups: SimulationRunResponse["series"][] = [];
  for (const entry of result.series) {
    const existing = entry.kind === "line" ? groups.find(group => group[0].kind === "line" && group[0].unit === entry.unit) : undefined;
    if (existing) existing.push(entry);
    else groups.push([entry]);
  }
  return groups;
}
