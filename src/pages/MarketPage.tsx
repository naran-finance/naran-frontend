import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { MarketIndicator, MarketIndicatorsResponse } from "../api/types";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import LoadError from "../components/LoadError";
import SiteFooter from "../components/SiteFooter";
import SubPageHeader from "../components/SubPageHeader";
import TradingViewChart from "../components/TradingViewChart";
import KoreanStockChart from "../components/KoreanStockChart";
import { PageSkeleton } from "../components/Skeleton";
import "../styles/lab.css";

const STATUS_LABEL: Record<MarketIndicator["status"], string> = {
  AVAILABLE: "관측값",
  STALE: "이전 자료",
  UNAVAILABLE: "대기",
};

const STOCKS = [
  { symbol: "NASDAQ:AAPL", label: "Apple (미국 나스닥)" },
  { symbol: "NASDAQ:MSFT", label: "Microsoft (미국 나스닥)" },
  { symbol: "NYSE:KO", label: "Coca-Cola (미국 NYSE)" },
  { symbol: "AMEX:SPY", label: "SPDR S&P 500 ETF (미국)" },
];

function fmtNumber(value: number, id: string) {
  return value.toLocaleString("ko-KR", {
    minimumFractionDigits: id === "DEXUSEU" ? 4 : 2,
    maximumFractionDigits: id === "DEXUSEU" ? 4 : 2,
  });
}

/** 시장 관찰 (/market) — 평면 1px 헤어라인 거시 지표 스트립 + 국내/해외 차트. */
export default function MarketPage() {
  const { user } = useAuth();
  const [result, setResult] = useState<{ reload: number; data: MarketIndicatorsResponse | null; error: string | null } | null>(null);
  const [reload, setReload] = useState(0);
  const [symbol, setSymbol] = useState(STOCKS[0].symbol);
  const [chartOpen, setChartOpen] = useState(false);
  const [chartReload, setChartReload] = useState(0);
  const sourceUrl = `https://www.tradingview.com/symbols/${symbol.replace(":", "-")}/`;

  useEffect(() => {
    let current = true;
    api.getMarketIndicators()
      .then(value => { if (current) setResult({ reload, data: value, error: null }); })
      .catch(() => { if (current) setResult({ reload, data: null, error: "금리, 환율 자료를 불러오지 못했습니다." }); });
    return () => { current = false; };
  }, [reload]);

  const data = result?.reload === reload ? result.data : null;
  const error = result?.reload === reload ? result.error : null;

  return (
    <div className="app-page lab-shell">
      <Header />
      <SubPageHeader
        section="practice"
        current="/market"
        title="시장 관찰"
        description="금리와 환율 관측값, 국내외 주식 차트를 기준 시각과 출처와 함께 확인합니다."
        actions={<button type="button" className="lab-btn" onClick={() => setReload(v => v + 1)}>지표 다시 조회</button>}
        help={{
          what: "실시간 시세판이 아니라, 한국은행/미국 연방기금금리/환율/주식 차트의 출처와 기준 시각을 읽는 기초 시장 관찰 화면입니다.",
          steps: [
            "상단 4칸 스트립에서 기준금리, 환율, 수신 상태(관측값/이전 자료/대기)를 확인합니다.",
            "아래 국내 주식 일별 차트와 해외 TradingView 차트를 열어 추세를 확인합니다.",
            "숫자가 의미하는 바가 궁금하면 Quant Lab(레짐/드리프트)이나 모의투자 가정 실험으로 이어갑니다.",
          ],
          note: "일별 관측값이며 실시간 체결 시세가 아닙니다. API 키가 미연결된 항목은 '대기' 또는 원문 링크로 정직하게 표시됩니다.",
        }}
      />

      <main className="lab-body" style={{ wordBreak: "keep-all", overflowWrap: "break-word" }}>
        <div className="lab-auth-bar">
          {user ? (
            <>
              <span><strong>{user.name} 님</strong> 현재 시장 지표와 내 보유 자산의 위험 비중을 함께 점검할 수 있습니다.</span>
              <div className="lab-auth-actions">
                <Link to="/wealth" className="lab-btn is-primary">내 자산 진단</Link>
                <Link to="/quant" className="lab-btn">Quant Lab 레짐</Link>
              </div>
            </>
          ) : (
            <>
              <span>로그인하면 내 보유 자산을 등록해 현재 시장 레짐과 포트폴리오 집중도를 함께 진단할 수 있습니다.</span>
              <div className="lab-auth-actions">
                <Link to="/login" state={{ from: "/market" }} className="lab-btn is-primary">로그인 / 회원가입</Link>
              </div>
            </>
          )}
        </div>

        <div className="lab-pane-head">
          <h2>금리와 환율 (일별 관측)</h2>
          <span className="lab-meta">{data?.notice ?? "한국은행 / FRED 기준"}</span>
        </div>

        {error && <div className="lab-pad"><LoadError message={error} onRetry={() => setReload(v => v + 1)} /></div>}
        {!data && !error && <div className="lab-pad"><PageSkeleton rows={4} variant="cards" label="금리, 환율 자료를 불러오는 중" /></div>}
        {data && (
          <section className="lab-macro-strip" aria-label="금리와 환율 지표">
            {data.indicators.map(indicator => (
              <MacroCell key={indicator.id} indicator={indicator} />
            ))}
          </section>
        )}

        <div className="lab-foot-strip" style={{ borderBottom: "1px solid var(--border)", background: "var(--surface-paper)" }}>
          <span>연계 학습: <Link to="/learn?concept=bond-price-yield">금리와 채권 가격</Link> / <Link to="/glossary/exchange-rate">환율의 의미</Link> / <Link to="/practice">가정값으로 실험하기</Link></span>
          <span><Link to="/replay">차트 복기 연습 →</Link></span>
        </div>

        <section className="lab-pad" style={{ borderBottom: "1px solid var(--border)" }}>
          <KoreanStockChart />
        </section>

        <section aria-label="해외 주식 차트">
          <div className="lab-pane-head">
            <h2>해외 주식 차트 (TradingView 외부 연결)</h2>
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="lab-meta" style={{ color: "var(--primary)" }}>
              {symbol} 원문 보기 ↗
            </a>
          </div>
          <div className="lab-chart-controls">
            <select id="stock-symbol" className="lab-input" style={{ width: "240px" }} value={symbol} onChange={e => setSymbol(e.target.value)} aria-label="차트 종목">
              {STOCKS.map(s => <option key={s.symbol} value={s.symbol}>{s.label}</option>)}
            </select>
            {!chartOpen ? (
              <button type="button" className="lab-btn is-primary" onClick={() => setChartOpen(true)}>외부 차트 열기</button>
            ) : (
              <>
                <button type="button" className="lab-btn" onClick={() => setChartReload(v => v + 1)}>다시 불러오기</button>
                <button type="button" className="lab-btn" onClick={() => setChartOpen(false)}>차트 닫기</button>
              </>
            )}
          </div>
          {chartOpen ? (
            <div className="lab-pad"><TradingViewChart key={`${symbol}-${chartReload}`} symbol={symbol} /></div>
          ) : (
            <div className="lab-chart-placeholder" style={{ lineHeight: 1.65 }}>
              <strong style={{ color: "var(--text)" }}>'외부 차트 열기'를 누르면 TradingView 차트를 직접 불러옵니다.</strong>
              <p style={{ margin: "6px 0 0" }}>외부 공급자 자료는 나란 학습 기록이나 합성 복기 데이터에 저장되지 않습니다.</p>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function MacroCell({ indicator }: { indicator: MarketIndicator }) {
  const cls = indicator.status === "AVAILABLE" ? "is-good" : indicator.status === "STALE" ? "is-warn" : "";
  return (
    <article className="lab-macro-cell" data-testid={`market-indicator-${indicator.id}`}>
      <div className="lab-macro-head">
        <h3>{indicator.name}</h3>
        <span className={`lab-tag ${cls}`}>{STATUS_LABEL[indicator.status]}</span>
      </div>
      <p className="lab-macro-val">
        {indicator.value !== null ? fmtNumber(indicator.value, indicator.id) : "-"}
        <span>{indicator.unit}</span>
      </p>
      <p className="lab-macro-desc" style={{ lineHeight: 1.6 }}>
        {indicator.change !== null
          ? `이전 대비 ${indicator.change > 0 ? "+" : ""}${fmtNumber(indicator.change, indicator.id)} ${indicator.id === "DFF" || indicator.id === "BOK_BASE_RATE" ? "%p" : indicator.unit}`
          : indicator.message}
      </p>
      {indicator.points.length > 1 && <MacroTrend indicator={indicator} />}
      <div className="lab-macro-meta">
        <div>기준일: {indicator.asOf ?? "자료 없음"}</div>
        <div><a href={indicator.sourceUrl} target="_blank" rel="noopener noreferrer">{indicator.sourceName} ↗</a></div>
      </div>
    </article>
  );
}

function MacroTrend({ indicator }: { indicator: MarketIndicator }) {
  const values = indicator.points.map(p => p.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const start = Date.parse(`${indicator.points[0].date}T00:00:00Z`);
  const end = Date.parse(`${indicator.points[indicator.points.length - 1].date}T00:00:00Z`);
  const line = indicator.points.map(p => {
    const x = 4 + (Date.parse(`${p.date}T00:00:00Z`) - start) / Math.max(1, end - start) * 232;
    const y = high === low ? 30 : 52 - (p.value - low) / (high - low) * 44;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 240 60" className="lab-macro-svg" role="img" aria-label={`${indicator.name} 추이`}>
      <polyline points={line} fill="none" />
    </svg>
  );
}
