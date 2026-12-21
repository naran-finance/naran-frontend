import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Icon from "../components/Icon";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import { Skeleton } from "../components/Skeleton";
import { api } from "../api/client";
import { fundsApi, type FundRow, type Meta, type SortKey } from "../api/funds";
import type { CourseView, GlossaryCategory, GlossaryTerm, KoreanStock, KoreanStockHistory } from "../api/types";
import { useAuth } from "../context/AuthContext";
import { useMembership } from "../context/MembershipContext";
import { useShelf } from "../context/ShelfContext";
import { ACADEMY_WORLDS } from "../content/securitiesAcademy";
import { bigWon, date, leverageLabel, pct, price, signedPct, tone } from "../lib/format";

const SUGGESTED_TERMS = [
  { slug: "per", label: "PER" },
  { slug: "etf", label: "ETF" },
  { slug: "compound-interest", label: "복리" },
  { slug: "short-selling", label: "공매도" },
  { slug: "dividend", label: "배당" },
  { slug: "market-cap", label: "시가총액" },
];

const ETF_TABS: { key: SortKey; dir: "asc" | "desc"; label: string }[] = [
  { key: "tradeValue", dir: "desc", label: "거래대금 순" },
  { key: "netAssets", dir: "desc", label: "순자산 순" },
  { key: "change", dir: "desc", label: "기준일 상승" },
  { key: "fee", dir: "asc", label: "보수 낮은 순" },
];

interface LabWorkflowStep {
  step: string;
  to: string;
  title: string;
  badge: string;
  summary: string;
  detail: string;
  cta: string;
}

const LAB_WORKFLOW_STEPS: LabWorkflowStep[] = [
  {
    step: "01",
    to: "/predict",
    title: "편향 실험",
    badge: "무료 체험",
    summary: "내 방향 감각과 레버리지 착시 검증",
    detail: "상승, 횡보, 하락 예측과 일간 복리 잠식 구조를 직접 확인합니다.",
    cta: "예측 챌린지 →",
  },
  {
    step: "02",
    to: "/chart-lab",
    title: "차트 작도 검증",
    badge: "무료 3회",
    summary: "추세선, 피보나치, 과거 유사패턴 점검",
    detail: "내가 그린 지지선과 저항선의 과거 승률 및 비용 후 손익을 점검합니다.",
    cta: "작도 검증하기 →",
  },
  {
    step: "03",
    to: "/studio",
    title: "전략 백테스트",
    badge: "과적합 방어",
    summary: "규칙 매매, 수수료, Strict OOS 과적합 점검",
    detail: "학습 구간과 검증 구간(OOS)을 분리해 전략의 재현성을 점검합니다.",
    cta: "스튜디오 열기 →",
  },
  {
    step: "04",
    to: "/wealth",
    title: "비용 및 배분 점검",
    badge: "Zero-Upload",
    summary: "보유 자산 집중도(HHI)와 연 보수 누수 계산",
    detail: "서버 전송 없이 브라우저 로컬에서 자산 집중도와 연 보수를 계산합니다.",
    cta: "자산/배분 점검 →",
  },
];

type SpotlightMode = "tradeValue" | "popular" | "watch";

const SPOTLIGHT_STORAGE_KEY = "naran.spotlight.v1";

function readSpotlightPref(): { mode: SpotlightMode; pinnedCode: string | null } {
  try {
    const raw = localStorage.getItem(SPOTLIGHT_STORAGE_KEY);
    if (!raw) return { mode: "tradeValue", pinnedCode: null };
    const parsed = JSON.parse(raw) as { mode?: string; pinnedCode?: string | null };
    const mode: SpotlightMode =
      parsed.mode === "popular" || parsed.mode === "watch" || parsed.mode === "tradeValue"
        ? parsed.mode
        : "tradeValue";
    return { mode, pinnedCode: typeof parsed.pinnedCode === "string" ? parsed.pinnedCode : null };
  } catch {
    return { mode: "tradeValue", pinnedCode: null };
  }
}

const TERM_CHOICES = [
  { slug: "per", label: "PER" },
  { slug: "etf", label: "ETF" },
  { slug: "compound-interest", label: "복리" },
];

const COURSE_ID = "securities-intro";

const OVERSEAS_STOCKS = [
  { symbol: "NASDAQ:AAPL", name: "Apple", market: "NASDAQ" },
  { symbol: "NASDAQ:MSFT", name: "Microsoft", market: "NASDAQ" },
  { symbol: "NYSE:KO", name: "Coca-Cola", market: "NYSE" },
  { symbol: "AMEX:SPY", name: "SPDR S&P 500", market: "AMEX" },
];

/** 토스증권 / 키움 영웅문 WTS 스타일의 나란 메인 워크스페이스 (증권 기본기 +@ 투자 실험실). */
export default function HomePage() {
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  return (
    <div className="app-page wts-page">
      <Header />
      <MarketTickerStrip />
      {notice && <p className="home-notice" role="status">{notice}</p>}
      <main className="wts-main">
        <HomeTopBar />
        <div className="wts-workspace">
          <div className="wts-col-main">
            <InvestmentLabWorkflowPanel />
            <SecuritiesPrimaryBoard />
            <AcademyTrackPanel />
            <CourseCompactPanel />
          </div>
          <aside className="wts-col-side" aria-label="주목 종목과 학습 요약">
            <SpotlightFocusCard />
            <DailyQuizCard />
            <AccountToolsCard />
            <TermNoteCard />
            <CategoryPillsCard />
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

interface TickerItem {
  key: string;
  label: string;
  value: string;
  badge?: string;
  badgeTone?: "up" | "down" | "flat";
  to: string;
  external?: boolean;
}

interface TickerGroup {
  id: string;
  title: string;
  items: TickerItem[];
}

const TICKER_INTERVAL_MS = 4000;

/** 상단 롤링 티커 바: 4초 주기로 거래대금, 상승률, 저보수, 거시/국내외 증권 그룹을 부드럽게 전환한다. */
function MarketTickerStrip() {
  const [groups, setGroups] = useState<TickerGroup[] | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      api.getMarketIndicators(),
      fundsApi.list({ sort: "tradeValue", dir: "desc", page: 0, size: 4 }),
      fundsApi.list({ sort: "change", dir: "desc", page: 0, size: 4 }),
      fundsApi.list({ sort: "fee", dir: "asc", page: 0, size: 4 }),
      api.getKoreanStocks(),
    ]).then(([macroRes, tradeRes, riseRes, feeRes, stockRes]) => {
      if (!alive) return;
      const built: TickerGroup[] = [];

      if (macroRes.status === "fulfilled") {
        const available = macroRes.value.indicators.filter(ind => ind.value !== null).slice(0, 4);
        if (available.length > 0) {
          built.push({
            id: "macro",
            title: "금리/환율",
            items: available.map(ind => {
              const digits = ind.id === "DEXUSEU" ? 4 : 2;
              const val = ind.value?.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits }) ?? "-";
              const badgeTone: "up" | "down" | "flat" =
                ind.change === null || Math.abs(ind.change) < 0.0001 ? "flat" : ind.change > 0 ? "up" : "down";
              const badge = ind.change === null
                ? undefined
                : `${ind.change > 0 ? "+" : ""}${ind.change.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
              return { key: ind.id, label: ind.name, value: val, badge, badgeTone, to: "/market" };
            }),
          });
        }
      }

      if (tradeRes.status === "fulfilled" && tradeRes.value.items.length > 0) {
        const isSample = tradeRes.value.items.some(item => item.sample);
        built.push({
          id: "tradeValue",
          title: isSample ? "거래대금 (예시)" : "거래대금 상위",
          items: tradeRes.value.items.map(item => ({
            key: item.code,
            label: item.name,
            value: price(item.close),
            badge: signedPct(item.changeRate),
            badgeTone: tone(item.changeRate),
            to: `/funds/${item.code}`,
          })),
        });
      }

      if (riseRes.status === "fulfilled" && riseRes.value.items.length > 0) {
        const isSample = riseRes.value.items.some(item => item.sample);
        built.push({
          id: "rise",
          title: isSample ? "기준일 상승 (예시)" : "기준일 상승",
          items: riseRes.value.items.map(item => ({
            key: item.code,
            label: item.name,
            value: price(item.close),
            badge: signedPct(item.changeRate),
            badgeTone: tone(item.changeRate),
            to: `/funds/${item.code}`,
          })),
        });
      }

      if (feeRes.status === "fulfilled" && feeRes.value.items.length > 0) {
        const isSample = feeRes.value.items.some(item => item.sample);
        built.push({
          id: "fee",
          title: isSample ? "저보수 ETF (예시)" : "저보수 ETF",
          items: feeRes.value.items.map(item => ({
            key: item.code,
            label: item.name,
            value: item.totalExpenseRatio === null ? "-" : `보수 ${pct(item.totalExpenseRatio, 3)}`,
            badge: bigWon(item.netAssets),
            badgeTone: "flat",
            to: `/funds/${item.code}`,
          })),
        });
      }

      if (built.every(g => g.id !== "macro")) {
        const krStocks = stockRes.status === "fulfilled" ? stockRes.value.stocks.slice(0, 2) : [];
        const stockItems: TickerItem[] = [
          ...krStocks.map(s => ({
            key: s.symbol,
            label: s.name,
            value: s.market,
            badge: "API 대기",
            badgeTone: "flat" as const,
            to: "/market",
          })),
          {
            key: "AAPL",
            label: "Apple",
            value: "NASDAQ",
            badge: "원문 ↗",
            badgeTone: "flat",
            to: "https://www.tradingview.com/symbols/NASDAQ-AAPL/",
            external: true,
          },
          {
            key: "SPY",
            label: "SPDR S&P 500",
            value: "AMEX",
            badge: "원문 ↗",
            badgeTone: "flat",
            to: "https://www.tradingview.com/symbols/AMEX-SPY/",
            external: true,
          },
        ];
        built.push({ id: "stocks", title: "국내/해외 증권", items: stockItems });
      }

      setGroups(built);
    });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!groups || groups.length < 2 || paused || holding) return;
    const timer = window.setTimeout(() => {
      setIndex(prev => (prev + 1) % groups.length);
    }, TICKER_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [groups, index, paused, holding]);

  const active = groups && groups.length > 0 ? groups[index % groups.length] : null;
  const move = (step: number) => {
    if (!groups || groups.length === 0) return;
    setIndex(prev => (prev + step + groups.length) % groups.length);
  };

  return (
    <div
      className="wts-ticker"
      aria-label="시장 주요 지표"
      onMouseEnter={() => setHolding(true)}
      onMouseLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHolding(false); }}
    >
      <div className="wts-ticker-in">
        <span className="wts-ticker-label">{active ? active.title : "기준일 요약"}</span>
        <div key={active?.id ?? "loading"} className="wts-ticker-items">
          {!groups && (
            <>
              <Skeleton width={120} height={14} />
              <Skeleton width={120} height={14} />
              <Skeleton width={120} height={14} />
            </>
          )}
          {active && active.items.map(item =>
            item.external ? (
              <a
                key={item.key}
                href={item.to}
                target="_blank"
                rel="noopener noreferrer"
                className="wts-ticker-item"
              >
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                {item.badge && <span className={`wts-ticker-chg is-${item.badgeTone ?? "flat"}`}>{item.badge}</span>}
              </a>
            ) : (
              <Link key={item.key} to={item.to} className="wts-ticker-item">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                {item.badge && <span className={`wts-ticker-chg is-${item.badgeTone ?? "flat"}`}>{item.badge}</span>}
              </Link>
            ),
          )}
          {groups && groups.length === 0 && (
            <span className="wts-ticker-item">
              <span>금리, 환율, 국내주식 일봉은 증권/시장 화면에서 확인할 수 있습니다.</span>
            </span>
          )}
        </div>
        {groups && groups.length > 1 && (
          <div className="wts-ticker-ctrl" aria-label="티커 전환 컨트롤">
            <span>{(index % groups.length) + 1}/{groups.length}</span>
            <button type="button" onClick={() => move(-1)} aria-label="이전 지표"><Icon name="prev" size={12} /></button>
            <button type="button" onClick={() => setPaused(prev => !prev)} aria-label={paused ? "자동 전환 시작" : "자동 전환 멈춤"}>
              <Icon name={paused ? "play" : "pause"} size={11} />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="다음 지표"><Icon name="next" size={12} /></button>
          </div>
        )}
        <Link to="/market" className="wts-ticker-more">증권/시장 →</Link>
      </div>
    </div>
  );
}

/** 상단 커맨드 헤더: 서비스 정체성 포지셔닝 + 빠른 진입 액션 + 통합 용어/개념 검색. */
function HomeTopBar() {
  const navigate = useNavigate();
  const [value, setValue] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = value.trim();
    navigate(q ? `/glossary?q=${encodeURIComponent(q)}` : "/glossary");
  };

  return (
    <section className="wts-top" aria-label="서비스 소개와 검색">
      <div className="wts-headline">
        <div className="wts-kicker-row">
          <span className="wts-kicker-base">기본 증권 시세 및 비교</span>
          <span className="wts-kicker-plus">+@</span>
          <span className="wts-kicker-lab">투자 실험실</span>
        </div>
        <h1>감으로 매매하기 전에, 숫자로 먼저 검증하는 나란</h1>
        <p className="wts-positioning">
          증권 기본기 +@ 투자 실험실 — 매매 전에 가설, 편향, 비용, 구조를 먼저 검증합니다.
        </p>
        <div className="wts-hero-actions">
          <Link to="/predict" className="btn btn-primary btn-small">1단계 편향 실험 시작 →</Link>
          <Link to="/quant" className="btn btn-secondary btn-small">5개 투자 실험실 허브</Link>
          <a href="#wts-etf-title" className="wts-inline-jump">ETF/펀드 비교 보드 ↓</a>
        </div>
      </div>
      <div className="wts-search-wrap">
        <form className="wts-search-form" role="search" onSubmit={submit}>
          <Icon name="search" size={18} />
          <label className="sr-only" htmlFor="wts-search-input">금융 용어나 궁금한 내용</label>
          <input
            id="wts-search-input"
            type="search"
            value={value}
            onChange={event => setValue(event.target.value)}
            placeholder="용어, 개념 검색 (예: PER, 공매도, HHI)"
          />
          <button type="submit" className="wts-search-submit">검색</button>
        </form>
        <div className="wts-search-chips" aria-label="추천 용어 빠른 진입">
          <span className="wts-chips-label">자주 찾는 용어</span>
          {SUGGESTED_TERMS.map(term => (
            <Link key={term.slug} to={`/glossary/${term.slug}`} className="wts-chip">{term.label}</Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 좌측 최상단 차별화 허브: 매매 전 4단계 투자 실험실 워크플로우 + 5단계 레짐 모니터 연결. */
function InvestmentLabWorkflowPanel() {
  return (
    <section className="wts-panel wts-lab-panel" aria-labelledby="wts-lab-title">
      <div className="wts-panel-head">
        <div>
          <div className="wts-panel-title-row">
            <span className="wts-section-tag is-lab">+@ 투자 실험실</span>
            <h2 id="wts-lab-title">매매 전 4단계 검증 워크플로우</h2>
          </div>
          <p className="wts-panel-sub">
            시세를 본 뒤 주문하기 전에 방향 편향, 차트 작도, 전략 과적합, 포트폴리오 비용을 순서대로 점검합니다.
          </p>
        </div>
        <Link to="/quant" className="wts-more-link">5개 실험실 허브 →</Link>
      </div>

      <div className="wts-lab-grid" role="list" aria-label="매매 전 4단계 실험실 목록">
        {LAB_WORKFLOW_STEPS.map(item => (
          <Link key={item.step} to={item.to} className="wts-lab-step" role="listitem">
            <div className="wts-lab-step-top">
              <span className="wts-lab-num">STEP {item.step}</span>
              <span className="wts-lab-badge">{item.badge}</span>
            </div>
            <strong className="wts-lab-title">{item.title}</strong>
            <p className="wts-lab-desc">{item.summary}</p>
            <p className="wts-lab-note">{item.detail}</p>
            <span className="wts-lab-cta">{item.cta}</span>
          </Link>
        ))}
      </div>

      <div className="wts-table-foot">
        <span>과거 데이터 또는 예시 시뮬레이션 기반의 교육 및 검증 도구이며, 투자 권유나 수익을 보장하지 않습니다.</span>
        <Link to="/quant" className="wts-more-link">5단계 레짐 및 드리프트 모니터 →</Link>
      </div>
    </section>
  );
}

/** 좌측 기본 보드: 국내/해외 증권(KRX/TradingView)을 배치하고, 아래에서 ETF/펀드 비교 보드를 제공한다. */
function SecuritiesPrimaryBoard() {
  const [stocks, setStocks] = useState<KoreanStock[] | null>(null);
  const [histories, setHistories] = useState<Record<string, KoreanStockHistory>>({});
  const [stockError, setStockError] = useState(false);

  useEffect(() => {
    let alive = true;
    api.getKoreanStocks()
      .then(cat => {
        if (!alive) return;
        setStocks(cat.stocks);
        cat.stocks.forEach(stock => {
          api.getKoreanStockHistory(stock.symbol)
            .then(hist => {
              if (alive) setHistories(prev => ({ ...prev, [stock.symbol]: hist }));
            })
            .catch(() => undefined);
        });
      })
      .catch(() => { if (alive) setStockError(true); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="wts-board-wrap">
      <section className="wts-panel" aria-labelledby="wts-stock-title">
        <div className="wts-panel-head">
          <div>
            <div className="wts-panel-title-row">
              <span className="wts-section-tag">기본 증권</span>
              <h2 id="wts-stock-title">국내 주요 증권 (KRX)</h2>
            </div>
            <p className="wts-panel-sub">금융위원회/KRX 일별 시세 연동 슬롯 (실시간 재배포 라이선스 보호)</p>
          </div>
          <Link to="/market" className="wts-more-link">일봉/시장 지표 →</Link>
        </div>

        {stockError ? (
          <div className="wts-account-row">
            <p>국내 종목 목록을 불러오지 못했습니다. 시장 화면에서 다시 확인해 주세요.</p>
            <Link to="/market" className="btn btn-secondary btn-small">증권/시장 열기</Link>
          </div>
        ) : (
          <div className="wts-table-scroll">
            <table className="wts-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">종목명</th>
                  <th scope="col">기준 종가</th>
                  <th scope="col">등락률</th>
                  <th scope="col" className="wts-hide-sm">거래대금</th>
                  <th scope="col">차트</th>
                </tr>
              </thead>
              <tbody>
                {!stocks && Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td><Skeleton width={18} height={14} /></td>
                    <td><Skeleton width="60%" height={15} /></td>
                    <td><Skeleton width={60} height={15} /></td>
                    <td><Skeleton width={58} height={22} /></td>
                    <td className="wts-hide-sm"><Skeleton width={52} height={14} /></td>
                    <td><Skeleton width={46} height={22} /></td>
                  </tr>
                ))}
                {stocks && stocks.map((stock, idx) => {
                  const hist = histories[stock.symbol];
                  const bars = hist?.status !== "UNAVAILABLE" ? hist?.bars ?? [] : [];
                  const last = bars.length > 0 ? bars[bars.length - 1] : null;
                  const prev = bars.length > 1 ? bars[bars.length - 2] : null;
                  const chgPct = last && prev && prev.close > 0 ? ((last.close - prev.close) / prev.close) * 100 : null;
                  const tradeVal = last ? Math.round(last.close * last.volume) : null;
                  return (
                    <tr key={stock.symbol}>
                      <td className="wts-td-rank">{idx + 1}</td>
                      <td className="wts-td-name">
                        <Link to="/market" className="wts-fund-link">{stock.name}</Link>
                        <span className="wts-fund-meta">
                          <span className="type-pill is-stock">{stock.market}</span>{" "}
                          {stock.symbol}
                        </span>
                      </td>
                      <td>{last ? `${price(last.close)}원` : "API 키 대기"}</td>
                      <td>
                        {chgPct !== null ? (
                          <span className={`wts-rate-pill is-${tone(chgPct)}`}>{signedPct(chgPct)}</span>
                        ) : (
                          <span className="wts-status-pill">연동 전</span>
                        )}
                      </td>
                      <td className="wts-hide-sm">{tradeVal !== null ? bigWon(tradeVal) : "-"}</td>
                      <td>
                        <a
                          href={`https://kr.tradingview.com/symbols/KRX-${stock.symbol}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wts-more-link"
                        >
                          외부 ↗
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="wts-global-strip" aria-label="해외 주요 증권">
          <div className="wts-global-head">
            <strong>해외 증권 바로보기</strong>
            <span>TradingView 외부 원문 (실시간 재배포 없이 연결)</span>
          </div>
          <div className="wts-global-grid">
            {OVERSEAS_STOCKS.map(item => (
              <a
                key={item.symbol}
                href={`https://www.tradingview.com/symbols/${item.symbol.replace(":", "-")}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="wts-global-item"
              >
                <strong>{item.name}</strong>
                <span>{item.market} ↗</span>
              </a>
            ))}
          </div>
        </div>

        <div className="wts-table-foot">
          <span>국내 시세는 FSC_DATA_API_KEY 및 재제공 승인 설정 시 T+1 일별 종가로 자동 채워집니다.</span>
          <a href="#wts-etf-title" className="wts-more-link">아래 ETF/펀드 비교 ↓</a>
        </div>
      </section>
      <LiveEtfBoard />
    </div>
  );
}

/** 좌측: 실제 백엔드 ETF/펀드 목록을 거래대금/순자산/상승률/보수 순으로 정렬해 보여 주는 보드. */
function LiveEtfBoard() {
  const { basket, inBasket, toggleBasket, isWatched, toggleWatch } = useShelf();
  const [tab, setTab] = useState(ETF_TABS[0]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [rows, setRows] = useState<FundRow[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fundsApi.meta().then(m => { if (alive) setMeta(m); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    setRows(null);
    setError(false);
    fundsApi
      .list({ sort: tab.key, dir: tab.dir, page: 0, size: 8 })
      .then(res => { if (alive) setRows(res.items); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [tab]);

  return (
    <section className="wts-panel" aria-labelledby="wts-etf-title">
      <div className="wts-panel-head">
        <div>
          <div className="wts-panel-title-row">
            <span className="wts-section-tag">기본 증권</span>
            <h2 id="wts-etf-title">ETF/펀드 한눈에 비교</h2>
          </div>
          <p className="wts-panel-sub">
            {meta ? `기준일 ${date(meta.asOf)}, ETF ${meta.etfCount}개${meta.fundCount > 0 ? `, 펀드 ${meta.fundCount}개` : ""}${meta.sample ? " (예시 데이터)" : ""}` : "거래대금, 기준일 종가, 보수, 순자산 비교"}
          </p>
        </div>
        <div className="wts-seg" role="tablist" aria-label="ETF/펀드 정렬">
          {ETF_TABS.map(item => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab.key === item.key}
              className={tab.key === item.key ? "is-active" : ""}
              onClick={() => setTab(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="wts-account-row">
          <p>상품 목록을 불러오지 못했습니다. 잠시 후 다시 시도하거나 ETF/펀드 비교 화면을 열어 주세요.</p>
          <Link to="/funds" className="btn btn-secondary btn-small">상품 찾기</Link>
        </div>
      ) : (
        <div className="wts-table-scroll">
          <table className="wts-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">상품명</th>
                <th scope="col">기준가</th>
                <th scope="col">등락률</th>
                <th scope="col" className="wts-hide-sm">거래대금</th>
                <th scope="col" className="wts-hide-sm">총보수</th>
                <th scope="col">비교</th>
              </tr>
            </thead>
            <tbody>
              {!rows && Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx}>
                  <td><Skeleton width={18} height={14} /></td>
                  <td><Skeleton width="70%" height={15} /></td>
                  <td><Skeleton width={56} height={15} /></td>
                  <td><Skeleton width={58} height={22} /></td>
                  <td className="wts-hide-sm"><Skeleton width={48} height={14} /></td>
                  <td className="wts-hide-sm"><Skeleton width={44} height={14} /></td>
                  <td><Skeleton width={42} height={24} /></td>
                </tr>
              ))}
              {rows && rows.map((row, idx) => {
                const dir = tone(row.changeRate);
                const lev = leverageLabel(row.leverage);
                const active = inBasket(row.code);
                const fav = isWatched(row.code);
                return (
                  <tr key={row.code}>
                    <td className="wts-td-rank">{idx + 1}</td>
                    <td className="wts-td-name">
                      <div className="wts-name-cell">
                        <button
                          type="button"
                          className={`wts-heart-btn${fav ? " is-on" : ""}`}
                          aria-pressed={fav}
                          aria-label={fav ? `${row.name} 즐겨찾기 해제` : `${row.name} 즐겨찾기 추가`}
                          onClick={() => toggleWatch({ code: row.code, name: row.name })}
                        >
                          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                            <path
                              d="M12 21s-7.2-4.6-9.5-9A5.4 5.4 0 0 1 12 6.4 5.4 5.4 0 0 1 21.5 12c-2.3 4.4-9.5 9-9.5 9Z"
                              fill={fav ? "currentColor" : "none"}
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                        </button>
                        <div>
                          <Link to={`/funds/${row.code}`} className="wts-fund-link">{row.name}</Link>
                          <span className="wts-fund-meta">
                            <span className={`type-pill is-${(row.type ?? "ETF").toLowerCase()}`}>{row.type === "FUND" ? "펀드" : "ETF"}</span>{" "}
                            {[row.manager, row.category.label].filter(Boolean).join(", ")}
                            {lev ? ` (${lev})` : ""}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{price(row.close)}</td>
                    <td><span className={`wts-rate-pill is-${dir}`}>{signedPct(row.changeRate)}</span></td>
                    <td className="wts-hide-sm">{bigWon(row.tradeValue)}</td>
                    <td className="wts-hide-sm">{row.totalExpenseRatio === null ? "-" : pct(row.totalExpenseRatio, 3)}</td>
                    <td>
                      <button
                        type="button"
                        className={`wts-cmp-btn${active ? " is-on" : ""}`}
                        aria-pressed={active}
                        onClick={() => toggleBasket({ code: row.code, name: row.name })}
                      >
                        {active ? "담김" : "담기"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="wts-table-foot">
        <span>실시간 시세 재배포가 아닌 기준일 데이터이며 투자 권유가 아닙니다.</span>
        <div className="wts-foot-links">
          <Link to="/compare" className="wts-more-link">비교함{basket.length > 0 ? ` (${basket.length})` : ""} →</Link>
          <Link to="/funds" className="wts-more-link">전체 보기 →</Link>
        </div>
      </div>
    </section>
  );
}

/** 우측 상단 Spotlight 위젯: 거래대금(기본) / 인기종목 랜덤 / 즐겨찾기 랜덤 + 고정(pin) 저장. */
function SpotlightFocusCard() {
  const { watch, isWatched, toggleWatch } = useShelf();
  const [pref, setPref] = useState(readSpotlightPref);
  const [byTrade, setByTrade] = useState<FundRow[] | null>(null);
  const [byPop, setByPop] = useState<FundRow[] | null>(null);
  const [rollSeed, setRollSeed] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(SPOTLIGHT_STORAGE_KEY, JSON.stringify(pref));
    } catch {
      /* 저장소를 못 써도 화면은 동작한다 */
    }
  }, [pref]);

  useEffect(() => {
    let alive = true;
    fundsApi.list({ sort: "tradeValue", dir: "desc", page: 0, size: 24 })
      .then(res => { if (alive) setByTrade(res.items); })
      .catch(() => { if (alive) setByTrade([]); });
    fundsApi.list({ sort: "netAssets", dir: "desc", page: 0, size: 12 })
      .then(res => { if (alive) setByPop(res.items); })
      .catch(() => { if (alive) setByPop([]); });
    return () => { alive = false; };
  }, []);

  const allPool = byTrade ?? [];
  const watchPool = allPool.filter(item => watch.some(w => w.code === item.code));
  const popularPool = byPop ?? [];

  const pickItem = (): FundRow | null => {
    if (pref.pinnedCode) {
      const pinned = allPool.find(item => item.code === pref.pinnedCode);
      if (pinned) return pinned;
    }
    if (pref.mode === "tradeValue") return allPool[0] ?? null;
    if (pref.mode === "popular") {
      if (popularPool.length === 0) return null;
      const idx = Math.abs(rollSeed * 7 + 3) % popularPool.length;
      return popularPool[idx];
    }
    if (watchPool.length === 0) return null;
    const idx = Math.abs(rollSeed * 5 + 1) % watchPool.length;
    return watchPool[idx];
  };

  const current = pickItem();
  const isPinned = Boolean(current && pref.pinnedCode === current.code);
  const loading = byTrade === null || byPop === null;

  const setMode = (mode: SpotlightMode) => {
    setPref({ mode, pinnedCode: null });
    setRollSeed(prev => prev + 1);
  };

  const togglePin = () => {
    if (!current) return;
    setPref(prev => ({
      ...prev,
      pinnedCode: prev.pinnedCode === current.code ? null : current.code,
    }));
  };

  return (
    <section className="wts-panel" aria-label="주목 종목 위젯">
      <div className="wts-spot-head">
        <div className="wts-seg" role="tablist" aria-label="주목 종목 기준">
          <button
            type="button"
            role="tab"
            aria-selected={pref.mode === "tradeValue"}
            className={pref.mode === "tradeValue" ? "is-active" : ""}
            onClick={() => setMode("tradeValue")}
          >
            거래대금
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pref.mode === "popular"}
            className={pref.mode === "popular" ? "is-active" : ""}
            onClick={() => setMode("popular")}
          >
            인기종목
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pref.mode === "watch"}
            className={pref.mode === "watch" ? "is-active" : ""}
            onClick={() => setMode("watch")}
          >
            즐겨찾기{watch.length > 0 ? ` (${watch.length})` : ""}
          </button>
        </div>
        <button
          type="button"
          className={`wts-pin-btn${isPinned ? " is-pinned" : ""}`}
          aria-pressed={isPinned}
          disabled={!current}
          onClick={togglePin}
        >
          <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
            <path
              d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6Zm3 11v5"
              fill={isPinned ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {isPinned ? "고정됨" : "고정"}
        </button>
      </div>

      {loading && (
        <div className="sk-stack">
          <Skeleton width="60%" height={20} />
          <Skeleton width="45%" height={30} />
          <Skeleton height={52} />
        </div>
      )}

      {!loading && pref.mode === "watch" && !current && (
        <div className="wts-empty-spot">
          아직 즐겨찾기한 상품이 없습니다.<br />
          왼쪽 표에서 <strong>♡</strong>를 눌러 담아 두면 여기에서 랜덤으로 보여 드리거나 고정할 수 있습니다.
        </div>
      )}

      {!loading && current && (
        <>
          <div className="wts-spot-title-row">
            <div className="wts-spot-heading">
              <Link to={`/funds/${current.code}`} className="wts-spot-name">{current.name}</Link>
              <div className="wts-spot-meta">
                <span className={`type-pill is-${(current.type ?? "ETF").toLowerCase()}`}>{current.type === "FUND" ? "펀드" : "ETF"}</span>
                <span>{current.manager}</span>
                <span>{current.category.label}</span>
              </div>
            </div>
            <button
              type="button"
              className={`wts-heart-btn${isWatched(current.code) ? " is-on" : ""}`}
              aria-pressed={isWatched(current.code)}
              aria-label={isWatched(current.code) ? `${current.name} 즐겨찾기 해제` : `${current.name} 즐겨찾기 추가`}
              onClick={() => toggleWatch({ code: current.code, name: current.name })}
            >
              <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                <path
                  d="M12 21s-7.2-4.6-9.5-9A5.4 5.4 0 0 1 12 6.4 5.4 5.4 0 0 1 21.5 12c-2.3 4.4-9.5 9-9.5 9Z"
                  fill={isWatched(current.code) ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </button>
          </div>

          <div className="wts-spot-price-row">
            <span className="wts-spot-price">{price(current.close)}원</span>
            <span className={`wts-rate-pill is-${tone(current.changeRate)}`}>{signedPct(current.changeRate)}</span>
          </div>

          <dl className="wts-spot-stats">
            <div>
              <dt>기준일 거래대금</dt>
              <dd>{bigWon(current.tradeValue)}</dd>
            </div>
            <div>
              <dt>거래량</dt>
              <dd>{current.volume !== null ? `${current.volume.toLocaleString("ko-KR")}주` : "-"}</dd>
            </div>
            <div>
              <dt>순자산</dt>
              <dd>{bigWon(current.netAssets)}</dd>
            </div>
            <div>
              <dt>총보수</dt>
              <dd>{current.totalExpenseRatio === null ? "-" : pct(current.totalExpenseRatio, 3)}</dd>
            </div>
          </dl>

          <div className="wts-spot-actions">
            {pref.mode !== "tradeValue" && !isPinned ? (
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => setRollSeed(prev => prev + 1)}
              >
                다른 종목 뽑기
              </button>
            ) : (
              <span className="wts-panel-sub">
                {current.sample ? "예시 데이터 (기준일 기준)" : "기준일 관측값"}
              </span>
            )}
            <Link to={`/funds/${current.code}`} className="wts-more-link">상세 보기 →</Link>
          </div>

          {pref.mode === "tradeValue" && allPool.length > 1 && (
            <ol className="wts-spot-mini" aria-label="거래대금 상위 3">
              {allPool.slice(0, 3).map((item, idx) => (
                <li key={item.code}>
                  <Link to={`/funds/${item.code}`}>
                    <span className="wts-spot-mini-rank">{idx + 1}</span>
                    <span className="wts-spot-mini-name">{item.name}</span>
                    <span className="wts-spot-mini-val">{bigWon(item.tradeValue)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}

/** 좌측 하단: 증권 아카데미 5단계 요약 (W1-W5 진행 현황과 단계별 진입). */
function AcademyTrackPanel() {
  const { hasProAccess, isQuizCorrect } = useMembership();
  const totalQuizzes = ACADEMY_WORLDS.reduce((sum, w) => sum + w.quizzes.length, 0);
  const totalCleared = ACADEMY_WORLDS.reduce(
    (sum, w) => sum + w.quizzes.filter(q => isQuizCorrect(q.id) === true).length,
    0,
  );
  const progressPct = totalQuizzes > 0 ? Math.round((totalCleared / totalQuizzes) * 100) : 0;

  return (
    <section className="wts-panel" aria-labelledby="wts-academy-title">
      <div className="wts-panel-head">
        <div>
          <div className="wts-panel-title-row">
            <span className="wts-section-tag">학습 트랙</span>
            <h2 id="wts-academy-title">증권 아카데미</h2>
          </div>
          <p className="wts-panel-sub">금투협, 금감원, KRX 기준 퀴즈와 파생 손익 시뮬레이션</p>
        </div>
        <Link to="/academy" className="wts-more-link">아카데미 전체 보기 →</Link>
      </div>

      <div className="wts-academy-summary">
        <div className="wts-academy-summary-top">
          <span>전체 확인 퀴즈 달성 현황</span>
          <strong>{totalCleared} / {totalQuizzes} 문항 ({progressPct}%)</strong>
        </div>
        <div className="wts-meter-track" aria-hidden="true">
          <i style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="wts-world-list">
        {ACADEMY_WORLDS.map(world => {
          const cleared = world.quizzes.filter(q => isQuizCorrect(q.id) === true).length;
          const locked = world.tier === "PRO" && !hasProAccess;
          return (
            <Link key={world.id} to="/academy" className="wts-world-item">
              <span className="wts-world-code">{world.code}</span>
              <div className="wts-world-info">
                <strong>{world.title}</strong>
                <span>{world.subtitle}</span>
              </div>
              <div className="wts-world-meta">
                <span className="wts-world-progress">{cleared}/{world.quizzes.length}</span>
                <span className={`academy-badge ${world.tier === "PRO" ? "is-pro" : "is-free"}`}>
                  {locked ? "PRO 잠금" : world.tier}
                </span>
                <span className="wts-world-arrow" aria-hidden="true">→</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** 좌측 하단: 입문 과정 단계별 목차 (라운딩 필 탭 + 목표 박스 + 헤어라인 표). */
function CourseCompactPanel() {
  const [course, setCourse] = useState<CourseView | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    api.getCourse(COURSE_ID)
      .then(data => { if (alive) setCourse(data); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, []);

  const stage = course?.stages.find(s => s.id === selectedId) ?? course?.stages[0];

  return (
    <section className="wts-panel" aria-labelledby="wts-course-title">
      <div className="wts-panel-head">
        <div>
          <div className="wts-panel-title-row">
            <span className="wts-section-tag">기초 커리큘럼</span>
            <h2 id="wts-course-title">입문 과정 단계별 목차</h2>
          </div>
          <p className="wts-panel-sub">
            {course ? `${course.stages.length}단계, ${course.stages.reduce((sum, s) => sum + s.concepts.length, 0)}개 개념` : "증권업 구조부터 파생상품까지"}
          </p>
        </div>
        <Link to="/course" className="wts-more-link">전체 과정 →</Link>
      </div>

      {error && <p className="wts-panel-sub">목차를 불러오지 못했습니다. <Link to="/course">전체 과정 열기</Link></p>}
      {!course && !error && <div className="sk-stack"><Skeleton height={34} width="65%" /><Skeleton height={44} /><Skeleton height={44} /></div>}

      {course && stage && (
        <>
          <div className="wts-stage-chips" role="group" aria-label="입문 과정 단계">
            {course.stages.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`wts-stage-chip${stage.id === item.id ? " is-active" : ""}`}
                onClick={() => setSelectedId(item.id)}
              >
                {idx + 1}단계 {item.title}
              </button>
            ))}
          </div>
          <div className="wts-stage-goal">
            <span className="wts-goal-badge">학습 목표</span>
            <p className="wts-goal-text">{stage.goal}</p>
          </div>
          <div className="wts-table-scroll">
            <table className="wts-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">주제</th>
                  <th scope="col" className="wts-hide-sm">문항</th>
                  <th scope="col">열기</th>
                </tr>
              </thead>
              <tbody>
                {stage.concepts.map((concept, idx) => (
                  <tr key={concept.slug}>
                    <td className="wts-td-rank">{idx + 1}</td>
                    <td className="wts-td-name">
                      <Link to={`/learn?concept=${encodeURIComponent(concept.slug)}`} className="wts-fund-link">{concept.title}</Link>
                      <span className="wts-fund-meta">{concept.summary}</span>
                    </td>
                    <td className="wts-hide-sm">{concept.quizCount}문항</td>
                    <td><Link to={`/learn?concept=${encodeURIComponent(concept.slug)}`} className="wts-course-go">학습 →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

/** 우측 레일 상단: 도란 마스코트와 오늘의 10초 퀴즈. */
function DailyQuizCard() {
  const { xp, recordQuizAnswer, isQuizCorrect } = useMembership();
  const sample = ACADEMY_WORLDS[2].quizzes[0];
  const [picked, setPicked] = useState<number | null>(null);
  const saved = isQuizCorrect(sample.id);
  const revealed = picked !== null || saved !== null;

  return (
    <section className="wts-panel" aria-labelledby="wts-quiz-title">
      <div className="wts-quiz-head">
        <span id="wts-quiz-title" className="wts-quiz-badge">오늘의 10초 퀴즈</span>
        <span className="wts-xp-pill">누적 {xp} XP</span>
      </div>
      <div className="wts-quiz-top">
        <p className="wts-quiz-q">{sample.question}</p>
        <Mascot pose="hero" width={82} />
      </div>
      <div className="wts-quiz-opts">
        {sample.options.map((opt, idx) => {
          let cls = "academy-opt";
          if (revealed) {
            if (idx === sample.correctIndex) cls += " is-correct quiz-pop";
            else if (idx === picked) cls += " is-wrong quiz-shake";
          }
          return (
            <button
              key={opt}
              type="button"
              className={cls}
              onClick={() => {
                setPicked(idx);
                recordQuizAnswer(sample.id, idx === sample.correctIndex, sample.xp);
              }}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {revealed && (
        <p className="wts-quiz-explain">
          <strong>{picked === sample.correctIndex || saved ? "정답입니다." : "해설을 확인하세요."}</strong> {sample.explanation}{" "}
          <Link to="/academy">다음 문제 →</Link>
        </p>
      )}
    </section>
  );
}

/** 우측 레일 중단: 내 학습 현황과 핵심 도구 4개. */
function AccountToolsCard() {
  const { user } = useAuth();
  const [course, setCourse] = useState<CourseView | null>(null);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    api.getCourseProgress(COURSE_ID).then(d => { if (alive) setCourse(d); }).catch(() => undefined);
    return () => { alive = false; };
  }, [user]);

  return (
    <section className="wts-panel" aria-labelledby="wts-tools-title">
      <div className="wts-panel-head is-compact">
        <h2 id="wts-tools-title">{user ? `${user.name} 님의 학습` : "내 학습"}</h2>
        {user && <Link to="/me" className="wts-more-link">기록 →</Link>}
      </div>

      {user ? (
        <div className="wts-account-row">
          <p>
            {course?.progress ? (
              <>입문 과정 <strong>{course.progress.passed} / {course.progress.total}</strong> 개념 통과 ({course.progress.percent}%)</>
            ) : (
              "진척을 불러오는 중입니다."
            )}
          </p>
          <Link to="/history" className="btn btn-secondary btn-small">진단 이력</Link>
        </div>
      ) : (
        <div className="wts-account-row">
          <p>로그인하면 <strong>과정 진척</strong>과 <strong>확인 문제 기록</strong>을 저장할 수 있어요.</p>
          <Link to="/login" state={{ from: "/me" }} className="btn btn-primary btn-small">로그인</Link>
        </div>
      )}

      <div className="wts-quick-grid">
        <Link to="/market" className="wts-quick-item">
          <div className="wts-quick-top">
            <strong>증권/시장</strong>
            <span aria-hidden="true">→</span>
          </div>
          <span>국내외 주식, 금리, 환율</span>
        </Link>
        <Link to="/etf" className="wts-quick-item">
          <div className="wts-quick-top">
            <strong>ETF/펀드</strong>
            <span aria-hidden="true">→</span>
          </div>
          <span>보수, 수익률, 비교함</span>
        </Link>
        <Link to="/practice" className="wts-quick-item">
          <div className="wts-quick-top">
            <strong>모의투자 실험</strong>
            <span aria-hidden="true">→</span>
          </div>
          <span>금리, 비중, 수수료</span>
        </Link>
        <Link to="/replay" className="wts-quick-item">
          <div className="wts-quick-top">
            <strong>차트 복기</strong>
            <span aria-hidden="true">→</span>
          </div>
          <span>구간별 판단 연습</span>
        </Link>
      </div>
    </section>
  );
}

/** 우측 레일: 오늘의 추천 용어 노트. */
function TermNoteCard() {
  const [index, setIndex] = useState(0);
  const [term, setTerm] = useState<GlossaryTerm | null>(null);
  const [error, setError] = useState(false);
  const choice = TERM_CHOICES[index];

  useEffect(() => {
    let alive = true;
    setTerm(null);
    setError(false);
    api.getGlossaryTerm(choice.slug)
      .then(data => { if (alive) setTerm(data); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [choice.slug]);

  const move = (step: number) => setIndex(prev => (prev + step + TERM_CHOICES.length) % TERM_CHOICES.length);

  return (
    <section className="wts-panel" aria-labelledby="wts-term-title">
      <div className="wts-panel-head is-compact">
        <h2 id="wts-term-title">추천 용어 노트</h2>
        <div className="wts-term-pager">
          <button type="button" onClick={() => move(-1)} aria-label="이전 용어"><Icon name="prev" size={13} /></button>
          <span>{index + 1}/{TERM_CHOICES.length}</span>
          <button type="button" onClick={() => move(1)} aria-label="다음 용어"><Icon name="next" size={13} /></button>
        </div>
      </div>

      {error && <p className="wts-panel-sub">용어를 불러오지 못했습니다. <Link to={`/glossary/${choice.slug}`}>직접 보기</Link></p>}
      {!term && !error && <div className="sk-stack"><Skeleton width="45%" height={20} /><Skeleton height={14} /><Skeleton height={14} width="85%" /></div>}
      {term && (
        <div className="wts-term-body">
          <h3>{term.term}{term.fullName && term.fullName !== term.term && <small>{term.fullName}</small>}</h3>
          <p>{term.definition}</p>
          {term.formula && <p className="wts-term-formula">{term.formula}</p>}
          <div className="wts-term-foot">
            <span>출처 {term.sourceName}</span>
            <Link to={`/glossary/${term.slug}`}>자세히 →</Link>
          </div>
        </div>
      )}
    </section>
  );
}

/** 우측 레일 하단: 분야별 용어 태그. */
function CategoryPillsCard() {
  const [categories, setCategories] = useState<GlossaryCategory[] | null>(null);

  useEffect(() => {
    let alive = true;
    api.getGlossaryCategories()
      .then(data => { if (alive) setCategories([...data.categories].sort((a, b) => a.order - b.order)); })
      .catch(() => { if (alive) setCategories([]); });
    return () => { alive = false; };
  }, []);

  if (categories && categories.length === 0) return null;

  return (
    <section className="wts-panel" aria-labelledby="wts-cat-title">
      <div className="wts-panel-head is-compact">
        <h2 id="wts-cat-title">분야별 금융 용어</h2>
        <Link to="/glossary" className="wts-more-link">사전 →</Link>
      </div>
      {!categories ? (
        <div className="sk-stack"><Skeleton height={32} width="80%" /><Skeleton height={32} width="65%" /></div>
      ) : (
        <ul className="wts-cat-pills">
          {categories.map(item => (
            <li key={item.id}>
              <Link to={`/glossary?category=${encodeURIComponent(item.id)}`} title={item.description}>
                {item.name} <span>{item.termCount}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
