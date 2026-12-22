import { useRef } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { AdminConcept } from "../api/types";
import StaffOnly from "../components/admin/StaffOnly";
import ConceptEditor from "../components/admin/ConceptEditor";
import type { ConceptChoices } from "../components/admin/ConceptFields";
import EditorList from "../components/admin/EditorList";
import Loaded from "../components/admin/Loaded";
import { useAddress } from "../components/admin/useAddress";
import { useReadingScroll } from "../hooks/useReadingScroll";
import Icon from "../components/Icon";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import "../styles/admin.css";

const loadConcepts = () => api.getAdminConcepts().then(data => data.items);
const loadScenarios = () => api.getSimulations().then(data => data.scenarios);
const loadDiagrams = () => api.getLearningConcepts().then(items => [...new Set(items.map(item => item.diagramKey))].sort());

export default function AdminLearningPage() {
  return <StaffOnly need="CONTENT_EDIT"><Concepts /></StaffOnly>;
}

/** 왼쪽에서 개념을 고르고 오른쪽에서 본문과 확인 문제를 고친다. 고른 개념은 주소에 남는다. */
function Concepts() {
  const { params, urlWith } = useAddress();
  const concepts = useLoad("concepts", loadConcepts);
  const scenarios = useLoad("scenarios", loadScenarios);
  const diagrams = useLoad("diagrams", loadDiagrams);
  const body = useRef<HTMLDivElement>(null);
  const slug = params.get("concept");
  useReadingScroll(slug !== null, slug, body);

  return (
    <main className="page">
      <PageHead title="학습 개념 관리" lead="고친 내용은 초안으로 저장하고, 게시하면 개념 학습과 확인 문제에 바로 나와요." />
      <Loaded from={concepts} what="학습 개념을" rows={8} variant="split">
        {items => (
          <div className={slug ? "ad-two is-open" : "ad-two"}>
            <EditorList
              label="개념"
              items={items.map(item => ({ slug: item.slug, title: item.title, note: `확인 문제 ${item.quizCount}개`, level: item.level, status: item.status, hasDraft: item.hasDraft }))}
              picked={slug}
              urlOf={concept => urlWith({ concept })}
            />
            <div ref={body} className="ad-work" tabIndex={-1}>
              <Link className="page-back ad-back" to={urlWith({ concept: null })}><Icon name="prev" size={18} />개념 목록</Link>
              {slug && items.some(item => item.slug === slug)
                ? <Concept slug={slug} choices={{ concepts: items, scenarios, diagrams: diagrams.data ?? [] }} onChanged={concepts.reload} />
                : <div className="empty"><p>{slug ? "이 주소 이름의 개념이 없어요. 목록에서 골라 주세요." : "목록에서 고칠 개념을 골라 주세요."}</p></div>}
            </div>
          </div>
        )}
      </Loaded>
    </main>
  );
}

function Concept({ slug, choices, onChanged }: { slug: string; choices: ConceptChoices; onChanged: () => void }) {
  const concept = useLoad<AdminConcept>(slug, () => api.getAdminConcept(slug));
  return (
    <Loaded from={concept} what="개념을" variant="article">
      {/* 고친 때까지 key에 넣어, 앞서 받아 둔 옛 내용이 잠깐 보였어도 새로 받은 내용으로 다시 시작한다. */}
      {data => <ConceptEditor key={`${data.slug}:${data.updatedAt}`} given={data} choices={choices} onChanged={onChanged} />}
    </Loaded>
  );
}
