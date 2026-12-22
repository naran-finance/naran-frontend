import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DerivativeQuiz from "../components/predict/DerivativeQuiz";
import DirectionGame from "../components/predict/DirectionGame";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { pageLabel } from "../content/nav";
import "../styles/predict.css";

type Tab = "direction" | "derivatives";
const TABS: { value: Tab; label: string }[] = [
  { value: "direction", label: "차트 방향 맞히기" },
  { value: "derivatives", label: "파생상품 이해 문제" },
];

const NEXT = [
  { to: "/studio", why: "감으로 고른 방향 대신 정한 규칙이 통하는지, 비용까지 빼고 과거로 확인해요." },
  { to: "/replay", why: "뒤를 가린 차트에서 얼마나 보유할지 정하고 근거를 남겨요." },
  { to: "/academy", why: "파생상품과 투자 개념을 난이도별 문제로 점검해요." },
];

/** 예측 챌린지: 가려진 차트의 방향 맞히기와 파생상품 계산 문제 */
export default function PredictArenaPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(item => item.value === params.get("tab"))?.value ?? "direction";
  // 다른 탭을 보고 와도 푼 문제가 남는다.
  const [picks, setPicks] = useState<Record<string, number>>({});
  return (
    <main className="page">
      <PageHead title="예측 챌린지" lead="뒤를 가린 차트의 다음 방향을 맞혀 보세요." />
      <Tabs
        label="문제 종류"
        tabs={TABS}
        value={tab}
        onChange={value => setParams(value === "direction" ? {} : { tab: value }, { replace: true, preventScrollReset: true })}
      >
        {tab === "direction" ? <DirectionGame /> : <DerivativeQuiz picks={picks} onPicks={setPicks} />}
      </Tabs>
      <section className="section" aria-labelledby="pr-next-title">
        <div className="section-head"><h2 id="pr-next-title">이어서 해 볼 것</h2></div>
        <ul className="rows">
          {NEXT.map(item => <li key={item.to}><Link to={item.to}><strong>{pageLabel(item.to)}</strong><span>{item.why}</span></Link></li>)}
        </ul>
      </section>
    </main>
  );
}
