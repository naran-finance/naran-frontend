import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import ToolFields from "../components/tools/ToolFields";
import ToolResult from "../components/tools/ToolResult";
import { loadMemory, saveMemory } from "../components/tools/memory";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import SectionHead from "../components/ui/SectionHead";
import { useToast } from "../hooks/useToast";
import { compute, findTool } from "../lib/tools/defs";
import { fromQuery, hasQuery, initialValues, isInitial, problems, toQuery } from "../lib/tools/fields";
import { TOOLS_PATH, TOOL_NOTE, nextTools, toolPath } from "../lib/tools/list";
import { keepValues, opened } from "../lib/tools/recent";
import { RULES_AS_OF } from "../lib/tools/rules";
import type { ToolDef, Value, Values } from "../lib/tools/types";
import NotFoundPage from "./NotFoundPage";
import "../styles/tools.css";

/** 값을 바꾸다 멈춘 뒤 주소와 이 기기에 남기기까지의 시간 */
const KEEP_AFTER_MS = 300;

const dayText = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${year}년 ${month}월 ${day}일`;
};

/** 계산기 하나. 주소에 값이 있으면 그 값으로, 없으면 이 기기에서 마지막으로 넣은 값으로, 그것도 없으면 처음 값으로 연다. */
export default function ToolPage() {
  const { id } = useParams();
  const tool = findTool(id);
  if (!tool) return <NotFoundPage />;
  return <Calculator key={tool.id} tool={tool} />;
}

function startValues(tool: ToolDef, search: string): Values {
  if (hasQuery(tool.fields, search)) return fromQuery(tool.fields, search);
  const last = loadMemory().last[tool.id];
  return last ? fromQuery(tool.fields, last) : initialValues(tool.fields);
}

function Calculator({ tool }: { tool: ToolDef }) {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState(() => startValues(tool, location.search));
  const wrong = useMemo(() => problems(tool.fields, values), [tool, values]);
  const outcome = useMemo(() => compute(tool, values), [tool, values]);
  // 잘못된 값을 고치는 동안에는 마지막으로 맞았던 결과를 흐리게 남겨 둔다.
  const [good, setGood] = useState(outcome);
  if (outcome && outcome !== good) setGood(outcome);
  const query = toQuery(tool.fields, values);
  const untouched = isInitial(tool.fields, values);

  useEffect(() => saveMemory(memory => opened(memory, tool.id)), [tool.id]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      // 다른 곳에서 붙인 값(유입 경로 등)은 그대로 두고 이 계산기의 칸만 바꿔 적는다.
      const params = new URLSearchParams(window.location.search);
      for (const field of tool.fields) params.delete(field.id);
      for (const [name, value] of new URLSearchParams(query)) params.set(name, value);
      const next = params.toString();
      if (next !== new URLSearchParams(window.location.search).toString()) {
        navigate({ search: next ? `?${next}` : "" }, { replace: true, preventScrollReset: true });
      }
      saveMemory(memory => keepValues(memory, tool.id, query));
    }, KEEP_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [query, tool, navigate]);

  const change = (id: string, value: Value) => setValues(before => ({ ...before, [id]: value }));
  const copy = async () => {
    const link = `${window.location.origin}${window.location.pathname}?${toQuery(tool.fields, values, true)}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.show("링크를 복사했어요. 열면 지금 넣은 값 그대로 보여요.");
    } catch {
      toast.show("복사하지 못했어요. 주소창의 주소를 복사해 주세요.");
    }
  };
  const next = nextTools(tool);
  const shownOutcome = outcome ?? good;
  const wrongCount = Object.keys(wrong).length;

  return (
    <main className="page tl-page">
      <PageHead
        title={tool.name}
        lead={tool.lead}
        trail={[{ to: TOOLS_PATH, label: "계산기" }]}
        actions={<>
          <button type="button" className="btn btn-secondary btn-small" onClick={copy}>링크 복사</button>
          <button type="button" className="btn btn-secondary btn-small" disabled={untouched} onClick={() => setValues(initialValues(tool.fields))}>처음 값으로</button>
        </>}
      />

      <div className="tl-work">
        <form className="panel tl-form" aria-label="넣는 값" onSubmit={event => event.preventDefault()}>
          <ToolFields fields={tool.fields} values={values} problems={wrong} onChange={change} />
          <p className="tl-note">값을 바꾸면 바로 다시 계산해요. 넣은 값은 주소에 남고, 이 기기에만 기억해 둬요.</p>
        </form>

        <section className="tl-result" aria-labelledby="tl-result">
          {/* 결과 그림의 제목이 h3이라, 그 위에 눈에 보이지 않는 h2를 둔다. */}
          <h2 id="tl-result" className="sr-only">결과</h2>
          {wrongCount > 0 && (
            <Notice tone="warn">
              {shownOutcome ? "고칠 값이 있어요. 고치면 바로 다시 계산해요. 아래는 고치기 전의 결과예요." : "고칠 값이 있어요. 표시한 칸을 고치면 바로 계산해요."}
            </Notice>
          )}
          {shownOutcome && <ToolResult outcome={shownOutcome} stale={!outcome} />}
        </section>
      </div>

      <section className="section" aria-labelledby="tl-myths">
        <SectionHead id="tl-myths" title="자주 하는 오해" />
        <ul className="tl-myths">
          {tool.myths.map(item => (
            <li key={item.myth}>
              <h3><span>오해</span>{item.myth}</h3>
              <p>{item.fact}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="tl-method">
        <SectionHead id="tl-method" title="계산 방식과 기준" lead="금융회사마다 다를 수 있는 것은 어떤 방식으로 셈했는지 적었어요." />
        <ul className="tl-method">{tool.method.map(line => <li key={line}>{line}</li>)}</ul>
        {tool.sources.length > 0 && (
          <div className="tl-sources">
            <p>세율과 제도는 {dayText(RULES_AS_OF)}에 아래 자료로 확인했어요. 법이 바뀌면 달라질 수 있어요.</p>
            <ul>
              {tool.sources.map(source => (
                <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.name}<span className="sr-only"> (새 창)</span></a></li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="tl-learn">
        <SectionHead id="tl-learn" title="관련 개념과 용어" lead="계산에 쓰인 말을 더 알고 싶다면 이어서 읽어 보세요." />
        <div className="tl-refs">
          <div>
            <h3>개념</h3>
            <ul>{tool.concepts.map(ref => <li key={ref.slug}><Link to={`/learn/${ref.slug}`}>{ref.title}</Link></li>)}</ul>
          </div>
          <div>
            <h3>용어</h3>
            <ul>{tool.terms.map(ref => <li key={ref.slug}><Link to={`/glossary/${ref.slug}`}>{ref.title}</Link></li>)}</ul>
          </div>
        </div>
      </section>

      {next.length > 0 && (
        <section className="section" aria-labelledby="tl-next">
          <SectionHead id="tl-next" title="이어서 쓸 계산기" to={TOOLS_PATH} linkLabel="모든 계산기" />
          <ul className="tiles">
            {next.map(item => (
              <li key={item.id}><Link className="tile" to={toolPath(item.id)}><h3>{item.name}</h3><p>{item.short}</p></Link></li>
            ))}
          </ul>
        </section>
      )}

      <p className="page-note">{TOOL_NOTE}</p>
      {toast.node}
    </main>
  );
}
