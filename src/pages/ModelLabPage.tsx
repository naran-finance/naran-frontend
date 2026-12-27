import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import ModelNotes from "../components/models/ModelNotes";
import StyleTry from "../components/models/StyleTry";
import TermTry from "../components/models/TermTry";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import "../styles/models.css";

const TABS = [
  { value: "style" as const, label: "내 말과 설문 결과 비교" },
  { value: "term" as const, label: "질문으로 용어 찾기" },
];
type Tab = (typeof TABS)[number]["value"];

/** 학습을 돕는 작은 모델 두 개를 써 보고, 바로 아래에서 얼마나 믿을 만한지 확인하는 화면. */
export default function ModelLabPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "term" ? "term" : "style";
  const models = useLoad("models", api.getModels);

  function notes(id: "style-signal" | "term-retrieval") {
    const card = models.data?.card.models.find(item => item.id === id);
    if (card) return <ModelNotes id={id} card={card} />;
    return (
      <div className="section">
        {models.data || models.failed
          ? <LoadError message="모델 설명을 불러오지 못했어요." onRetry={models.reload} />
          : <PageSkeleton rows={3} variant="article" label="모델 설명을 불러오는 중이에요" />}
      </div>
    );
  }

  return (
    <main className="page">
      <PageHead title={pageLabel("/models")} lead="학습을 도우려고 만든 작은 모델 두 개를 직접 써 보고, 얼마나 믿을 만한지 확인할 수 있어요." />
      <Tabs label="써 볼 모델" tabs={TABS} value={tab} onChange={value => setParams(value === "term" ? { tab: value } : {}, { replace: true, preventScrollReset: true })}>
        {/* 탭을 오가도 적던 글과 결과가 남도록 둘 다 그려 두고 하나만 보인다. */}
        <div hidden={tab !== "style"}><StyleTry />{notes("style-signal")}</div>
        <div hidden={tab !== "term"}><TermTry />{notes("term-retrieval")}</div>
      </Tabs>
    </main>
  );
}
