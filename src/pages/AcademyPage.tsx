import { Link, useSearchParams } from "react-router-dom";
import MiniGames from "../components/academy/MiniGames";
import OfferGame from "../components/academy/OfferGame";
import StepQuiz from "../components/academy/StepQuiz";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { pageLabel } from "../content/nav";
import "../styles/academy.css";

type Tab = "quiz" | "games" | "offers";
const TABS: { value: Tab; label: string }[] = [
  { value: "quiz", label: "단계별 퀴즈" },
  { value: "games", label: "미니게임" },
  { value: "offers", label: "투자 사기 가려내기" },
];

const NEXT = [
  { to: "/academy/cert-lab", why: "투자자산운용사 시험 과목으로 더 많은 문제를 풀고 모의고사를 봐요." },
  { to: "/predict", why: "뒤를 가린 차트의 방향을 맞히고, 상품에 따라 손익이 얼마나 다른지 봐요." },
  { to: "/chart-lab", why: "추세선과 지지선을 직접 그리고 과거에 실제로 맞았는지 확인해요." },
];

/** 단계별 퀴즈: 단계마다 읽고 풀기, 파생상품 미니게임, 투자 사기 가려내기. 보는 탭은 주소(?tab=)에 있다. */
export default function AcademyPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(item => item.value === params.get("tab"))?.value ?? "quiz";

  const open = (value: Tab) => setParams(before => {
    const next = new URLSearchParams(before);
    if (value === "quiz") next.delete("tab");
    else next.set("tab", value);
    return next;
  }, { replace: true });

  return (
    <main className="page">
      <PageHead title="단계별 퀴즈" lead="증권 계좌와 주문부터 ETF, 선물, 옵션까지 짧게 읽고 바로 문제를 풀어요." />
      <Tabs label="학습 방식" tabs={TABS} value={tab} onChange={open}>
        <div className="ac-tab">
          {tab === "quiz" ? <StepQuiz /> : tab === "games" ? <MiniGames /> : <OfferGame />}
        </div>
      </Tabs>
      <section className="section" aria-labelledby="ac-next-title">
        <div className="section-head"><h2 id="ac-next-title">이어서 해 볼 것</h2></div>
        <ul className="rows">
          {NEXT.map(item => <li key={item.to}><Link to={item.to}><strong>{pageLabel(item.to)}</strong><span>{item.why}</span></Link></li>)}
        </ul>
      </section>
    </main>
  );
}
