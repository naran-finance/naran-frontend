import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import KoreanStockChart from "../components/KoreanStockChart";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import ForeignChart from "../components/market/ForeignChart";
import IndicatorList from "../components/market/IndicatorList";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import "../styles/indicators.css";

export default function MarketPage() {
  return (
    <main className="page">
      <PageHead title="시장 지표" lead="금리와 환율이 지금 얼마이고, 그 숫자가 무슨 뜻인지 함께 보여 드려요." />
      <Rates />
      <ForeignChart />
      <KoreanStockChart />
    </main>
  );
}

function Rates() {
  const [again, setAgain] = useState(false);
  const { data, failed, reload } = useLoad("indicators", () => api.getMarketIndicators().finally(() => setAgain(false)));
  return (
    <section className="mk-rates" aria-labelledby="mk-rates-title">
      <div className="section-head">
        <h2 id="mk-rates-title">금리와 환율</h2>
        {data && data.indicators.length > 0 && (
          <button type="button" className="btn btn-secondary btn-small" disabled={again} onClick={() => { setAgain(true); reload(); }}>
            {again ? "불러오는 중…" : "다시 불러오기"}
          </button>
        )}
        <p>한국은행과 미국 연준이 발표한 값이에요. 관측한 날 기준이라 실시간 시세나 은행에서 환전하는 가격과는 달라요.</p>
      </div>
      {failed && <LoadError message={data ? "새 값을 불러오지 못했어요. 아래는 앞서 받은 값이에요." : "금리와 환율을 불러오지 못했어요."} onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={4} label="금리와 환율을 불러오는 중입니다" />}
      {data && (data.indicators.length > 0 ? <>
        <IndicatorList indicators={data.indicators} />
        <p className="mk-next">금리나 환율이 크게 움직이면 내 배분의 손익이 얼마나 달라지는지 <Link to="/practice">{pageLabel("/practice")}</Link>에서 계산해 볼 수 있어요.</p>
      </> : <div className="empty"><p>지금 보여 드릴 수 있는 지표가 없어요. 아래에서 주식 차트를 볼 수 있어요.</p></div>)}
    </section>
  );
}
