import { Link, useParams } from "react-router-dom";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import TopicThread from "../components/community/TopicThread";
import TermText from "../components/glossary/TermText";
import { loadCatalog, loadTerm } from "../components/glossary/terms";
import BookmarkButton from "../components/notebook/BookmarkButton";
import NoteBox from "../components/notebook/NoteBox";
import AskAi from "../components/ui/AskAi";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import { termPrompt } from "../lib/aiPrompt";
import "../styles/glossary.css";

/** 용어 하나만 보는 화면. 검색, 시장 지표, 내 학습처럼 다른 화면의 용어 링크가 여기로 온다. */
export default function GlossaryDetailPage() {
  const { slug = "" } = useParams();
  const { data, failed, reload } = useLoad(slug, () => loadTerm(slug));
  const catalog = useLoad("catalog", loadCatalog).data;
  const term = data === "missing" ? null : data;

  return (
    <main className="page">
      <PageHead
        title={term?.term ?? "용어 풀이"}
        lead={term?.definition}
        back={{ to: "/glossary", label: "용어 사전" }}
        actions={term && <BookmarkButton type="TERM" itemKey={term.slug} label={term.term} />}
      />
      <div className="gl-page">
        {term ? <TermText term={term} catalog={catalog} urlOf={other => `/glossary/${encodeURIComponent(other)}`} heading="h2" />
          : data === "missing" ? (
            <div className="empty">
              <p>사전에 없는 용어예요. 이름이 바뀌었거나 주소가 잘못되었을 수 있어요.</p>
              <Link className="btn btn-primary" to="/glossary">용어 사전에서 찾기</Link>
            </div>
          )
          : failed ? <LoadError message="용어 설명을 불러오지 못했어요." onRetry={reload} />
          : <PageSkeleton variant="article" label="용어 설명을 불러오는 중이에요" />}
        {term && <AskAi key={term.slug} text={termPrompt(term)} />}
        {term && <NoteBox type="TERM" itemKey={term.slug} />}
        {term && <TopicThread type="TERM" topicKey={term.slug} label={term.term} />}
      </div>
    </main>
  );
}
