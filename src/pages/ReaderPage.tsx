import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import { loadCatalog } from "../components/glossary/terms";
import ReaderInput from "../components/reader/ReaderInput";
import ReaderView from "../components/reader/ReaderView";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import { buildLexicon } from "../lib/reader/lexicon";
import { readerSession, type ReaderSession } from "../lib/reader/session";
import "../styles/reader.css";

/**
 * 경제 기사를 붙여 넣으면 용어 사전에 있는 말에 밑줄을 긋고 그 자리에서 뜻을 풀어 주는 화면.
 * 붙여 넣은 글은 서버로 보내지 않고 주소에도 넣지 않는다. 용어는 받아 둔 용어 목록으로 브라우저 안에서 찾는다.
 */
export default function ReaderPage() {
  const catalog = useLoad("catalog", loadCatalog);
  const lexicon = useMemo(() => (catalog.data ? buildLexicon(catalog.data.terms) : null), [catalog.data]);
  const [state, setState] = useState<ReaderSession>(readerSession.get);
  const change = (next: ReaderSession) => {
    readerSession.set(next);
    setState(next);
  };

  return (
    <main className="page">
      <PageHead
        title="기사 읽기"
        lead="경제 기사나 문장을 붙여 넣으면 용어 사전에 있는 말에 밑줄을 그어 드려요. 밑줄을 누르면 그 자리에서 뜻이 열려요."
        actions={<Link className="btn btn-secondary btn-small" to="/glossary">용어 사전</Link>}
      />
      {state.reading === null ? (
        <ReaderInput
          draft={state.draft}
          onDraft={draft => change({ ...state, draft })}
          onRead={(raw, sampleId) => change({ ...state, reading: { raw, tidy: true, sampleId, opened: [] } })}
        />
      ) : !catalog.data || !lexicon ? (
        <div className="rd-wait">
          {catalog.failed
            ? <LoadError message="용어 사전을 불러오지 못해 용어를 찾지 못했어요. 붙여 넣은 글은 그대로 있어요." onRetry={catalog.reload} />
            : <PageSkeleton rows={6} variant="article" label="용어 사전을 불러오는 중이에요" />}
          <button type="button" className="btn btn-secondary btn-small" onClick={() => change({ ...state, reading: null })}>글 고치기</button>
        </div>
      ) : (
        <ReaderView
          // 글이 바뀌면 열어 둔 뜻과 고른 용어를 처음으로 돌린다.
          key={state.reading.raw}
          text={state.reading}
          catalog={catalog.data}
          lexicon={lexicon}
          onChange={reading => change({ ...state, reading })}
          onLeave={() => change({ ...state, reading: null })}
        />
      )}
    </main>
  );
}
