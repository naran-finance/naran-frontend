import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { AdminGlossaryTerm } from "../api/types";
import StaffOnly from "../components/admin/StaffOnly";
import EditorList from "../components/admin/EditorList";
import Loaded from "../components/admin/Loaded";
import NewTerm from "../components/admin/NewTerm";
import TermEditor from "../components/admin/TermEditor";
import { loadWords } from "../components/admin/termForm";
import { useAddress } from "../components/admin/useAddress";
import { levelName } from "../components/glossary/terms";
import { useReadingScroll } from "../hooks/useReadingScroll";
import Icon from "../components/Icon";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import "../styles/admin.css";

export default function AdminGlossaryPage() {
  return <StaffOnly need="CONTENT_EDIT"><Glossary /></StaffOnly>;
}

/** 왼쪽에서 용어를 고르고 오른쪽에서 고친다. 고른 용어는 주소에 남는다. */
function Glossary() {
  const { params, urlWith } = useAddress();
  const navigate = useNavigate();
  const words = useLoad("words", loadWords);
  // 방금 만들거나 고친 용어. 목록을 다시 받기 전에 열어도 이 내용으로 시작한다.
  const [latest, setLatest] = useState<AdminGlossaryTerm | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const slug = params.get("term");
  const creating = slug === null && params.has("new");
  const open = slug !== null || creating;
  useReadingScroll(open, slug, body);

  const urlOf = (term: string) => urlWith({ term, new: null });
  const changed = (term: AdminGlossaryTerm) => {
    setLatest(term);
    words.reload();
  };

  return (
    <main className="page">
      <PageHead
        title="용어 관리"
        lead="고친 내용은 초안으로 저장하고, 게시하면 용어 사전과 검색에 바로 나와요."
        actions={<Link className="btn btn-secondary" to={urlWith({ term: null, new: "1" })}>새 용어 만들기</Link>}
      />
      <Loaded from={words} what="용어를" rows={8} variant="split">
        {data => {
          const term = latest?.slug === slug ? latest : data.terms.find(item => item.slug === slug);
          return (
            <div className={open ? "ad-two is-open" : "ad-two"}>
              <EditorList
                label="용어"
                items={data.terms.map(item => ({
                  slug: item.slug,
                  title: item.term,
                  note: `${data.categories.find(category => category.id === item.categoryId)?.name ?? item.categoryId}, ${levelName(item.level)}`,
                  status: item.status,
                  hasDraft: item.hasDraft,
                }))}
                picked={slug}
                urlOf={urlOf}
              />
              <div ref={body} className="ad-work" tabIndex={-1}>
                <Link className="page-back ad-back" to={urlWith({ term: null, new: null })}><Icon name="prev" size={18} />용어 목록</Link>
                {creating ? <NewTerm words={data} onMade={made => { changed(made); void navigate(urlOf(made.slug), { replace: true }); }} />
                  : term ? <TermEditor key={term.slug} given={term} words={data} onChanged={changed} />
                  : <div className="empty"><p>{slug ? "이 주소 이름의 용어가 없어요. 목록에서 골라 주세요." : "목록에서 고칠 용어를 골라 주세요."}</p></div>}
              </div>
            </div>
          );
        }}
      </Loaded>
    </main>
  );
}
