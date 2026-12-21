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

/** 시장 관찰 (/market) — 거시 지표 카드, 국내 일봉 현황, 해외 차트 + 투자 실험실 브리지. */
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

  const statusCounts = data
    ? data.indicators.reduce(
        (acc, item) => {
          acc[item.status] += 1;
          return acc;
        },
        { AVAILABLE: 0, STALE: 0, UNAVAILABLE: 0 } as Record<MarketIndicator["status"], number>,
      )
    : null;

  return (
    <div className="app-page lab-shell">
      <Header />
      <SubPageHeader
        section="practice"
        current="/market"
        title="시장 관찰"
        description="금리와 환율 관측값, 국내외 주식 차트를 기준 시각과 출처와 함께 확인하고 투자 실험실로 바로 이어갑니다."
        actions={<button type="button" className="lab-btn" onClick={() => setReload(v => v + 1)}>지표 다시 조회</button>}
        help={{
          what: "실시간 시세판이 아니라, 한국은행/미국 연방기금금리/환율/주식 차트의 출처와 기준 시각을 읽고 실험실 검증으로 잇는 시장 관찰 허브입니다.",
          steps: [
            "거시 지표 카드에서 기준금리, 환율, 수신 상태(관측값/이전 자료/대기)를 확인합니다.",
            "국내 주식 일별 시세 정책 및 일봉 차트를 확인합니다.",
            "해외 TradingView 차트 옆 실험실 브리지로 이동해 추세선 작도(/chart-lab)나 규칙 백테스트(/studio)를 실행합니다.",
          ],
          note: "일별 관측값이며 실시간 체결 시세가 아닙니다. 국내 시세는 재제공 승인 및 API 연결 상태에 따라 정직하게 표시됩니다.",
        }}
      />

      <main className="lab-body mkt-body">
        <section className="mkt-section mkt-auth-section" aria-label="계정 및 허브 바로가기">
          <div className="mkt-auth-copy">
            {user ? (
              <span><strong>{user.name} 님</strong> 현재 시장 지표와 내 보유 자산의 위험 비중, ETF 보수를 함께 점검할 수 있습니다.</span>
            ) : (
              <span>로그인하면 내 보유 자산을 등록해 현재 시장 레짐과 포트폴리오 집중도를 함께 진단할 수 있습니다.</span>
            )}
          </div>
          <div className="mkt-auth-actions">
            {user ? (
              <>
                <Link to="/wealth" className="lab-btn is-primary">내 자산 진단</Link>
                <Link to="/quant" className="lab-btn">Quant Lab 레짐</Link>
                <Link to="/funds" className="lab-btn">ETF/펀드 허브</Link>
              </>
            ) : (
              <>
                <Link to="/login" state={{ from: "/market" }} className="lab-btn is-primary">로그인 / 회원가입</Link>
                <Link to="/funds" className="lab-btn">ETF/펀드 허브</Link>
                <Link to="/studio" className="lab-btn">전략 스튜디오</Link>
              </>
            )}
          </div>
        </section>

        <section className="mkt-section mkt-macro-section" aria-labelledby="mkt-macro-title">
          <div className="mkt-section-head">
            <div className="mkt-section-title-group">
              <div className="mkt-title-row">
                <span className="mkt-step-tag">01 거시 환경</span>
                <h2 id="mkt-macro-title">금리와 환율 (일별 관측)</h2>
              </div>
              <p className="mkt-section-sub">{data?.notice ?? "한국은행 / FRED 기준 일별 관측값"}</p>
            </div>
            {statusCounts && (
              <div className="mkt-status-summary" aria-label="지표 수신 현황">
                <span className="lab-tag is-good">관측값 {statusCounts.AVAILABLE}</span>
                {statusCounts.STALE > 0 && <span className="lab-tag is-warn">이전 자료 {statusCounts.STALE}</span>}
                {statusCounts.UNAVAILABLE > 0 && <span className="lab-tag">대기 {statusCounts.UNAVAILABLE}</span>}
              </div>
            )}
          </div>

          {error && <div className="mkt-pad"><LoadError message={error} onRetry={() => setReload(v => v + 1)} /></div>}
          {!data && !error && <div className="mkt-pad"><PageSkeleton rows={4} variant="cards" label="금리, 환율 자료를 불러오는 중" /></div>}
          {data && (
            <div className="mkt-macro-grid" aria-label="금리와 환율 지표">
              {data.indicators.map(indicator => (
                <MacroCell key={indicator.id} indicator={indicator} />
              ))}
            </div>
          )}

          <div className="mkt-learning-bar">
            <div className="mkt-learning-links">
              <span className="mkt-learning-lbl">연계 학습</span>
              <Link to="/learn?concept=bond-price-yield">금리와 채권 가격</Link>
              <Link to="/glossary/exchange-rate">환율의 의미</Link>
              <Link to="/practice">가정값으로 실험하기</Link>
            </div>
            <Link to="/replay" className="mkt-learning-cta">차트 복기 연습 →</Link>
          </div>
        </section>

        <section className="mkt-section mkt-kr-section" aria-labelledby="mkt-kr-title">
          <div className="mkt-section-head">
            <div className="mkt-section-title-group">
              <div className="mkt-title-row">
                <span className="mkt-step-tag">02 국내 시세</span>
                <h2 id="mkt-kr-title">국내 주식 일별 관측 상태</h2>
              </div>
              <p className="mkt-section-sub">실시간 호가나 체결가 재배포 없이 기준일 다음 영업일(T+1) 일봉 자료를 확인합니다.</p>
            </div>
            <span className="mkt-policy-pill">일별 관측 전용 (실시간 아님)</span>
          </div>

          <div className="mkt-kr-policy-banner" role="note">
            <strong>국내 시세 제공 안내</strong>
            <span>
              국내 주식 시세는 재제공 승인(MARKET_KR_STOCK_REDISPLAY_APPROVED) 및 공공 API 연결 상태에 따라 일별 종가와 거래량을 표시합니다.
              미승인 또는 연결 대기 상태에서는 임의 수치를 생성하지 않고 원문 링크로 안내합니다.
            </span>
          </div>

          <div className="mkt-kr-wrap">
            <KoreanStockChart />
          </div>
        </section>

        <section className="mkt-section mkt-global-section" aria-labelledby="mkt-global-title">
          <div className="mkt-section-head">
            <div className="mkt-section-title-group">
              <div className="mkt-title-row">
                <span className="mkt-step-tag">03 해외 차트 및 실험실</span>
                <h2 id="mkt-global-title">해외 주식 차트 (TradingView 외부 연결)</h2>
              </div>
              <p className="mkt-section-sub">외부 차트로 가격 흐름을 살핀 뒤, 오른쪽 실험실에서 추세선 작도와 과적합 검증 백테스트를 실행하세요.</p>
            </div>
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="mkt-ext-link">
              {symbol} 원문 보기 ↗
            </a>
          </div>

          <div className="mkt-external-layout">
            <div className="mkt-tv-pane">
              <div className="mkt-tv-controls">
                <div className="mkt-tv-select-wrap">
                  <label htmlFor="stock-symbol" className="mkt-tv-label">관찰 종목</label>
                  <select id="stock-symbol" className="lab-input" value={symbol} onChange={e => setSymbol(e.target.value)} aria-label="차트 종목">
                    {STOCKS.map(s => <option key={s.symbol} value={s.symbol}>{s.label}</option>)}
                  </select>
                </div>
                <div className="mkt-tv-btns">
                  {!chartOpen ? (
                    <button type="button" className="lab-btn is-primary" onClick={() => setChartOpen(true)}>외부 차트 열기</button>
                  ) : (
                    <>
                      <button type="button" className="lab-btn" onClick={() => setChartReload(v => v + 1)}>다시 불러오기</button>
                      <button type="button" className="lab-btn" onClick={() => setChartOpen(false)}>차트 닫기</button>
                    </>
                  )}
                </div>
              </div>
              {chartOpen ? (
                <div className="mkt-tv-viewport"><TradingViewChart key={`${symbol}-${chartReload}`} symbol={symbol} /></div>
              ) : (
                <div className="mkt-tv-placeholder">
                  <strong>외부 차트 열기를 누르면 TradingView 차트를 직접 불러옵니다.</strong>
                  <p>외부 공급자 자료는 나란 학습 기록이나 합성 복기 데이터에 저장되지 않으며, 차트 위젯 내 기준 시각과 지연을 함께 확인하세요.</p>
                </div>
              )}
            </div>

            <aside className="mkt-bridge-pane" aria-label="투자 실험실 브리지">
              <div className="mkt-bridge-head">
                <span className="mkt-step-tag">투자 실험실 브리지</span>
                <h3>관찰한 차트를 실험실에서 직접 검증하기</h3>
                <p>외부 시세에서 찾은 지지/저항과 추세가 실제 통계와 검증 구간(OOS)에서도 유효한지 바로 확인하세요.</p>
              </div>
              <div className="mkt-bridge-cards">
                <Link to="/chart-lab" className="mkt-bridge-card is-primary">
                  <div className="mkt-bridge-card-meta">
                    <span className="mkt-bridge-badge">차트 작도 랩</span>
                    <span className="mkt-bridge-route">/chart-lab</span>
                  </div>
                  <strong>내 추세선 직접 검증하기 →</strong>
                  <p>빗각, 수평 지지/저항, 피보나치 되돌림을 차트 위에 직접 작도하고 진입 이후 성과 분포를 검증합니다.</p>
                </Link>
                <Link to="/studio" className="mkt-bridge-card">
                  <div className="mkt-bridge-card-meta">
                    <span className="mkt-bridge-badge">전략 스튜디오</span>
                    <span className="mkt-bridge-route">/studio</span>
                  </div>
                  <strong>과적합 없는 규칙 백테스트 →</strong>
                  <p>학습 구간(IS)과 검증 구간(OOS)을 분리해 이동평균, RSI, 변동성 돌파 규칙의 성과를 점검합니다.</p>
                </Link>
              </div>
              <div className="mkt-bridge-foot">
                <div className="mkt-bridge-sublinks">
                  <Link to="/wealth">자산/RA 계산기 →</Link>
                  <Link to="/compare">ETF/펀드 비교함 →</Link>
                </div>
                <p>모든 실험실 도구는 교육 및 전략 검증용이며 매매 권유나 투자 자문이 아닙니다.</p>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function MacroCell({ indicator }: { indicator: MarketIndicator }) {
  const cls = indicator.status === "AVAILABLE" ? "is-good" : indicator.status === "STALE" ? "is-warn" : "";
  const changeTone =
    indicator.change === null || Math.abs(indicator.change) < 0.0001
      ? "is-flat"
      : indicator.change > 0
        ? "is-up"
        : "is-down";
  const unitSuffix = indicator.id === "DFF" || indicator.id === "BOK_BASE_RATE" ? "%p" : indicator.unit;
  return (
    <article className="mkt-macro-card" data-testid={`market-indicator-${indicator.id}`}>
      <div className="mkt-macro-head">
        <h3>{indicator.name}</h3>
        <span className={`lab-tag ${cls}`}>{STATUS_LABEL[indicator.status]}</span>
      </div>
      <div className="mkt-macro-val-row">
        <p className="mkt-macro-val num">
          {indicator.value !== null ? fmtNumber(indicator.value, indicator.id) : "-"}
          <span>{indicator.unit}</span>
        </p>
        {indicator.change !== null && (
          <span className={`mkt-chg-pill num ${changeTone}`}>
            {indicator.change > 0 ? "+" : ""}
            {fmtNumber(indicator.change, indicator.id)} {unitSuffix}
          </span>
        )}
      </div>
      <p className="mkt-macro-desc">
        {indicator.change !== null
          ? `이전 관측값 대비 ${indicator.change > 0 ? "+" : ""}${fmtNumber(indicator.change, indicator.id)} ${unitSuffix}`
          : indicator.message}
      </p>
      {indicator.points.length > 1 && <MacroTrend indicator={indicator} />}
      <div className="mkt-macro-meta">
        <span>기준일 {indicator.asOf ?? "자료 없음"}</span>
        <a href={indicator.sourceUrl} target="_blank" rel="noopener noreferrer">{indicator.sourceName} ↗</a>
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
    <svg viewBox="0 0 240 60" className="mkt-macro-svg" role="img" aria-label={`${indicator.name} 추이`}>
      <polyline points={line} fill="none" />
    </svg>
  );
}
