import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SearchField from "../components/glossary/SearchField";
import { forgetMemory, loadMemory } from "../components/tools/memory";
import PageHead from "../components/ui/PageHead";
import SectionHead from "../components/ui/SectionHead";
import { useParam } from "../hooks/useParam";
import { onRecordsCleared } from "../lib/personalRecords";
import { GROUPS, TOOL_LIST, findTools, toolInfo, toolPath } from "../lib/tools/list";
import type { ToolInfo } from "../lib/tools/types";
import "../styles/tools.css";

const Tiles = ({ tools }: { tools: ToolInfo[] }) => (
  <ul className="tiles">
    {tools.map(tool => (
      <li key={tool.id}><Link className="tile" to={toolPath(tool.id)}><h3>{tool.name}</h3><p>{tool.short}</p></Link></li>
    ))}
  </ul>
);

/** 계산기 목록. 쓰임새로 묶어 보여 주고, 이름이나 다른 말로 찾을 수 있다. 가입 없이 쓴다. */
export default function ToolsPage() {
  const [q, setQ] = useParam("q");
  const [recent, setRecent] = useState(() => loadMemory().recent.flatMap(id => toolInfo(id) ?? []));
  // 로그아웃이나 탈퇴로 기록을 지우면 열어 둔 화면에서도 바로 없앤다.
  useEffect(() => onRecordsCleared(() => setRecent([])), []);
  const word = q.trim();
  const found = word ? findTools(word) : [];

  return (
    <main className="page">
      <PageHead title="계산기" lead="이자, 대출, 투자 비용을 가입 없이 바로 계산해 봐요. 넣은 값은 주소에 남아서 그대로 공유할 수 있어요." />
      <div className="toolbar tl-find">
        <SearchField value={q} onSearch={setQ} label="계산기 찾기" placeholder="예금 이자, 대출, 환전처럼 찾아 보세요" />
      </div>

      {word ? (
        <section aria-labelledby="tl-found">
          <h2 className="sr-only" id="tl-found">찾은 계산기</h2>
          <p className="tl-count" role="status">
            {found.length > 0 ? `‘${word}’에 맞는 계산기 ${found.length}개` : `‘${word}’에 맞는 계산기가 없어요. 다른 말로 찾거나 아래에서 골라 보세요.`}
          </p>
          {found.length > 0 ? <Tiles tools={found} /> : (
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setQ("")}>모든 계산기 보기</button>
          )}
        </section>
      ) : (
        <>
          {recent.length > 0 && (
            <section className="tl-recent" aria-labelledby="tl-recent">
              <div className="section-head">
                <h2 id="tl-recent">최근 쓴 계산기</h2>
                <button type="button" className="tl-forget" onClick={() => { forgetMemory(); setRecent([]); }}>기록 지우기</button>
                <p>마지막으로 넣은 값과 함께 이 기기에만 남아요.</p>
              </div>
              <ul className="tl-chips">
                {recent.map(tool => <li key={tool.id}><Link to={toolPath(tool.id)}>{tool.name}</Link></li>)}
              </ul>
            </section>
          )}
          {GROUPS.map(group => {
            const tools = TOOL_LIST.filter(tool => tool.group === group.id);
            if (tools.length === 0) return null;
            return (
              <section key={group.id} className="section" aria-labelledby={`tl-${group.id}`}>
                <SectionHead id={`tl-${group.id}`} title={group.name} lead={group.lead} />
                <Tiles tools={tools} />
              </section>
            );
          })}
        </>
      )}

      <p className="page-note">배우려고 쓰는 계산기예요. 실제 금액은 금융회사의 계산 방식과 가입 조건에 따라 달라질 수 있고, 어떤 상품도 권하지 않아요.</p>
    </main>
  );
}
