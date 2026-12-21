import { type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import LabSubnav from "../components/LabSubnav";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import {
  api,
  ApiError,
  type ChartDrawingItem,
  type ChartDrawingType,
  type ChartLabAnalysisResult,
  type ChartLabBarsResponse,
  type ChartLabQuotaDto,
  type ChartLabSavedDto,
  type ChartTimeframe,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import "../styles/studio.css";
import "../styles/chart-lab.css";

const TOOLS: { key: ChartDrawingType; label: string; points: 1 | 2; hint: string }[] = [
  { key: "TRENDLINE", label: "빗각 / 추세선", points: 2, hint: "시작점과 끝점을 순서대로 클릭" },
  { key: "HORIZONTAL", label: "수평 지지/저항", points: 1, hint: "가격 위치를 한 번 클릭" },
  { key: "FIBONACCI", label: "피보나치 되돌림", points: 2, hint: "고점과 저점을 순서대로 클릭" },
  { key: "ENTRY_LONG", label: "매수 타점", points: 1, hint: "진입하고 싶은 위치를 클릭" },
  { key: "TAKE_PROFIT", label: "목표가", points: 1, hint: "목표 청산 가격을 클릭" },
  { key: "STOP_LOSS", label: "손절가", points: 1, hint: "손절 기준 가격을 클릭" },
];

const TIMEFRAMES: { key: ChartTimeframe; label: string }[] = [
  { key: "1D", label: "일봉" },
  { key: "1H", label: "60분" },
  { key: "15M", label: "15분" },
  { key: "5M", label: "5분" },
];

const FIB_RATIOS = [0, 0.382, 0.5, 0.618, 1];
const SVG_W = 1040;
const SVG_H = 420;
const PAD = { l: 64, r: 24, t: 22, b: 32 };

function fmtSigned(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "-";
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

function projectY(d: ChartDrawingItem, idx: number): number | null {
  if (d.index1 == null || d.index2 == null || d.price1 == null || d.price2 == null) return null;
  if (d.index1 === d.index2) return null;
  return d.price1 + ((d.price2 - d.price1) * (idx - d.index1)) / (d.index2 - d.index1);
}

/** 커스텀 차트 작도 전략 검증기 (/chart-lab) — 회원 전용(비회원 차단), 무료 3회 영구 제한 / Pro 무제한. */
export default function ChartLabPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSymbol = searchParams.get("symbol")?.trim() ?? "";
  const svgRef = useRef<SVGSVGElement | null>(null);
  const requestedSymbolRef = useRef(requestedSymbol);

  useEffect(() => {
    requestedSymbolRef.current = requestedSymbol;
  }, [requestedSymbol]);

  const [quota, setQuota] = useState<ChartLabQuotaDto | null>(null);
  const [symbols, setSymbols] = useState<{ code: string; name: string; dataSource: string }[]>([]);
  const [symbol, setSymbol] = useState("");
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("1D");
  const [barsData, setBarsData] = useState<ChartLabBarsResponse | null>(null);
  const [tool, setTool] = useState<ChartDrawingType>("TRENDLINE");
  const [drawings, setDrawings] = useState<ChartDrawingItem[]>([]);
  const [pendingPt, setPendingPt] = useState<{ index: number; price: number } | null>(null);
  const [hoverPt, setHoverPt] = useState<{ index: number; price: number } | null>(null);
  const [feeBps, setFeeBps] = useState(15);
  const [horizonBars, setHorizonBars] = useState(15);
  const [showSma20, setShowSma20] = useState(true);
  const [showBb, setShowBb] = useState(false);
  const [showMtfa, setShowMtfa] = useState(true);
  const [dailyLevels, setDailyLevels] = useState<{ high20: number; low20: number } | null>(null);
  const [analysis, setAnalysis] = useState<ChartLabAnalysisResult | null>(null);
  const [savedList, setSavedList] = useState<ChartLabSavedDto[]>([]);
  const [saveName, setSaveName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaBlocked, setQuotaBlocked] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const refreshSaved = useCallback(async () => {
    if (!user) return;
    try {
      const s = await api.getChartLabSaved();
      setSavedList(s.items);
    } catch {
      setSavedList([]);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    Promise.all([api.getChartLabStatus(), api.getChartLabSymbols()])
      .then(([q, syms]) => {
        if (!alive) return;
        setQuota(q);
        setQuotaBlocked(!q.canAnalyze);
        setSymbols(syms.items);
        if (syms.items.length > 0) {
          const req = requestedSymbolRef.current;
          const matched = req
            ? syms.items.find(s => s.code.toUpperCase() === req.toUpperCase())
            : undefined;
          setSymbol(matched ? matched.code : syms.items[0].code);
        }
      })
      .catch(e => {
        if (alive) setError(e instanceof ApiError ? e.message : "차트 작도 랩 초기화에 실패했습니다.");
      });
    refreshSaved();
    return () => { alive = false; };
  }, [user, refreshSaved]);

  useEffect(() => {
    if (!user || symbols.length === 0 || !requestedSymbol) return;
    const matched = symbols.find(s => s.code.toUpperCase() === requestedSymbol.toUpperCase());
    if (!matched || matched.code === symbol) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setSymbol(matched.code);
    });
    return () => { active = false; };
  }, [user, requestedSymbol, symbols, symbol]);

  const handleSymbolChange = (nextCode: string) => {
    setSymbol(nextCode);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("symbol", nextCode);
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    if (!user || !symbol) return;
    let alive = true;
    setAnalysis(null);
    setPendingPt(null);
    setError(null);
    setDailyLevels(null);
    api.getChartLabBars(symbol, timeframe)
      .then(res => {
        if (!alive) return;
        setBarsData(res);
      })
      .catch(e => {
        if (alive) setError(e instanceof ApiError ? e.message : "시세 바 데이터를 불러오지 못했습니다.");
      });
    // MTFA: 상위 일봉 최근 20일 고점/저점 컨플루언스 라인 (분/시간봉에서만 별도 조회)
    if (timeframe !== "1D") {
      api.getChartLabBars(symbol, "1D")
        .then(res => {
          if (!alive) return;
          const tail = res.bars.slice(-20);
          const highs = tail.map(b => b.high).filter(Number.isFinite);
          const lows = tail.map(b => b.low).filter(Number.isFinite);
          if (highs.length === 0 || lows.length === 0) {
            setDailyLevels(null);
            return;
          }
          setDailyLevels({
            high20: Math.max(...highs),
            low20: Math.min(...lows),
          });
        })
        .catch(() => { if (alive) setDailyLevels(null); });
    }
    return () => { alive = false; };
  }, [user, symbol, timeframe]);

  // 가시 구간: 최근 90봉 + 미래 시나리오 여백(horizonBars)
  const view = useMemo(() => {
    const all = barsData?.bars ?? [];
    if (all.length === 0) return null;
    const visBars = all.slice(-90);
    const startIdx = visBars[0].index;
    const endIdx = visBars[visBars.length - 1].index;
    const totalSlots = visBars.length + horizonBars;

    // SMA20 + Bollinger Bands (20, 2σ) — 전체 히스토리로 웜업 후 가시 구간 매핑
    const sma20Pts: { index: number; val: number }[] = [];
    const bbUpperPts: { index: number; val: number }[] = [];
    const bbLowerPts: { index: number; val: number }[] = [];
    let latestSma: number | null = null;
    let latestBbPos: string | null = null;
    let latestVolPct: number | null = null;
    for (let i = 19; i < all.length; i++) {
      let sum = 0;
      for (let k = i - 19; k <= i; k++) sum += all[k].close;
      const mean = sum / 20;
      let vSum = 0;
      for (let k = i - 19; k <= i; k++) vSum += (all[k].close - mean) ** 2;
      const std = Math.sqrt(vSum / 20);
      const b = all[i];
      if (b.index >= startIdx) {
        sma20Pts.push({ index: b.index, val: mean });
        bbUpperPts.push({ index: b.index, val: mean + 2 * std });
        bbLowerPts.push({ index: b.index, val: Math.max(0.1, mean - 2 * std) });
      }
      if (i === all.length - 1) {
        latestSma = mean;
        latestVolPct = mean > 0 ? (std / mean) * 100 : 0;
        if (b.close >= mean + 2 * std) latestBbPos = "볼린저 상단 돌파";
        else if (b.close <= mean - 2 * std) latestBbPos = "볼린저 하단 이탈";
        else if (b.close >= mean) latestBbPos = "볼린저 중상단";
        else latestBbPos = "볼린저 중하단";
      }
    }
    const lastClose = visBars[visBars.length - 1].close;
    const signals: { label: string; cls: string }[] = [];
    if (latestSma != null) {
      const above = lastClose >= latestSma;
      signals.push({ label: above ? "SMA20 상회" : "SMA20 하회", cls: above ? "is-good" : "is-warn" });
    }
    if (latestBbPos) signals.push({ label: latestBbPos, cls: latestBbPos.includes("돌파") || latestBbPos.includes("이탈") ? "is-danger" : "" });
    if (latestVolPct != null) signals.push({ label: `20봉 변동폭 ${latestVolPct.toFixed(2)}%`, cls: "" });
    if (dailyLevels && timeframe !== "1D") {
      if (lastClose >= dailyLevels.high20 * 0.99) signals.push({ label: "일봉 20일 고점 근접(MTFA)", cls: "is-warn" });
      else if (lastClose <= dailyLevels.low20 * 1.01) signals.push({ label: "일봉 20일 저점 근접(MTFA)", cls: "is-good" });
    }

    const prices: number[] = [];
    for (const b of visBars) {
      prices.push(b.high, b.low);
    }
    if (showBb) {
      for (const p of bbUpperPts) prices.push(p.val);
      for (const p of bbLowerPts) prices.push(p.val);
    }
    if (showMtfa && dailyLevels && timeframe !== "1D") {
      prices.push(dailyLevels.high20, dailyLevels.low20);
    }
    for (const d of drawings) {
      if (d.price1 != null) prices.push(d.price1);
      if (d.price2 != null) prices.push(d.price2);
    }
    if (analysis) {
      for (const f of analysis.forecast) {
        prices.push(f.low95, f.high95);
        if (f.userLinePrice != null) prices.push(f.userLinePrice);
      }
    }
    const rawMin = Math.min(...prices);
    const rawMax = Math.max(...prices);
    const padPrice = Math.max((rawMax - rawMin) * 0.08, rawMax * 0.01, 1);
    const minP = Math.max(0.1, rawMin - padPrice);
    const maxP = rawMax + padPrice;
    const spanP = Math.max(maxP - minP, 1);

    const plotW = SVG_W - PAD.l - PAD.r;
    const plotH = SVG_H - PAD.t - PAD.b;
    const xOf = (idx: number) => PAD.l + ((idx - startIdx) / Math.max(totalSlots - 1, 1)) * plotW;
    const yOf = (price: number) => PAD.t + (1 - (price - minP) / spanP) * plotH;
    const idxFromX = (x: number) => {
      const ratio = (x - PAD.l) / plotW;
      const raw = startIdx + ratio * (totalSlots - 1);
      return Math.max(startIdx, Math.min(endIdx, Math.round(raw)));
    };
    const priceFromY = (y: number) => {
      const ratio = 1 - (y - PAD.t) / plotH;
      const raw = minP + ratio * spanP;
      return Math.max(1, Math.round(raw * 100) / 100);
    };

    return {
      visBars, startIdx, endIdx, totalSlots, minP, maxP, spanP, plotW, plotH, xOf, yOf, idxFromX, priceFromY,
      sma20Pts, bbUpperPts, bbLowerPts, signals,
    };
  }, [barsData, drawings, analysis, horizonBars, showBb, showMtfa, dailyLevels, timeframe]);

  const pointFromEvent = (e: MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current || !view) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SVG_W;
    const y = ((e.clientY - rect.top) / rect.height) * SVG_H;
    if (x < PAD.l || x > SVG_W - PAD.r || y < PAD.t || y > SVG_H - PAD.b) return null;
    return { index: view.idxFromX(x), price: view.priceFromY(y) };
  };

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    const pt = pointFromEvent(e);
    if (!pt) return;
    const meta = TOOLS.find(t => t.key === tool)!;
    if (meta.points === 1) {
      const next: ChartDrawingItem = {
        id: `d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: tool,
        index1: pt.index,
        price1: pt.price,
        label: meta.label,
      };
      setDrawings(prev => [...prev.slice(-19), next]);
      setPendingPt(null);
      return;
    }
    if (!pendingPt) {
      setPendingPt(pt);
      return;
    }
    if (pendingPt.index === pt.index) {
      setError("빗각이나 피보나치의 두 점은 서로 다른 봉(날짜) 위치에 찍어 주세요.");
      return;
    }
    setError(null);
    const next: ChartDrawingItem = {
      id: `d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: tool,
      index1: pendingPt.index,
      price1: pendingPt.price,
      index2: pt.index,
      price2: pt.price,
      label: tool === "TRENDLINE" ? `사용자 빗각 #${drawings.filter(d => d.type === "TRENDLINE").length + 1}` : "피보나치 되돌림",
    };
    setDrawings(prev => [...prev.slice(-19), next]);
    setPendingPt(null);
  };

  const handleAutoLines = () => {
    if (!barsData?.autoLines?.length) return;
    const withoutAuto = drawings.filter(d => !d.id.startsWith("auto-"));
    setDrawings([...withoutAuto, ...barsData.autoLines]);
    setInfo("알고리즘 자동 저항/지지 빗각 2개를 추가했습니다. 내 빗각과 기울기를 비교해 보세요.");
  };

  const handleAnalyze = async () => {
    if (drawings.length === 0) {
      setError("먼저 차트 위에 빗각, 수평선, 피보나치, 또는 타점을 최소 1개 그려 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await api.analyzeChartDrawings({ symbol, timeframe, drawings, feeBps, horizonBars });
      setQuota(res.quota);
      setQuotaBlocked(!res.quota.canAnalyze);
      setAnalysis(res.analysis);
    } catch (e) {
      if (e instanceof ApiError && e.code === "QUOTA_EXCEEDED") {
        setQuotaBlocked(true);
      }
      setError(e instanceof ApiError ? e.message : "전략 분석 실행에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (drawings.length === 0 || !barsData) return;
    const name = saveName.trim() || `${barsData.symbolName} ${timeframe} 작도`;
    try {
      await api.saveChartLabDrawing({ name, symbol, timeframe, drawings, feeBps, horizonBars });
      setSaveName("");
      setInfo(`작도 전략 '${name}'을 저장했습니다.`);
      await refreshSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "작도 저장에 실패했습니다.");
    }
  };

  const handleLoadSaved = (item: ChartLabSavedDto) => {
    try {
      const parsed = JSON.parse(item.drawingsJson) as ChartDrawingItem[];
      setSymbol(item.symbol);
      setTimeframe(item.timeframe);
      setDrawings(parsed);
      setInfo(`저장된 작도 '${item.name}'을 불러왔습니다.`);
    } catch {
      setError("저장된 작도 데이터를 해석하지 못했습니다.");
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await api.deleteChartLabSaved(id);
      await refreshSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "삭제에 실패했습니다.");
    }
  };

  const activeToolMeta = TOOLS.find(t => t.key === tool)!;
  const effectiveSymbol = symbol || requestedSymbol;
  const symbolQuery = effectiveSymbol ? `?symbol=${encodeURIComponent(effectiveSymbol)}` : "";
  const chartFlowHint = !user
    ? "3단계 차트 작도 검증은 회원 전용입니다. 먼저 2단계 전략 스튜디오나 4단계 예측 챌린지를 체험하거나 로그인 후 작도 검증을 시작하세요."
    : analysis
      ? "작도 괴리와 유사 패턴 검증을 마쳤습니다. 전략 스튜디오에서 같은 종목의 정량 규칙 백테스트와 비교해 보세요."
      : "3단계 차트 작도 검증에서 직접 그린 선과 과거 유사 패턴을 확인한 뒤, 전략 백테스트나 예측 편향 실험으로 이어가세요.";

  return (
    <div className="app-page cl-shell">
      <Header />
      <main className="cl-body">
        <LabSubnav
          active="chart-lab"
          symbol={effectiveSymbol}
          flowHint={chartFlowHint}
          nextCta={
            analysis
              ? { label: "02 이 종목 전략 백테스트 →", to: `/studio${symbolQuery}`, tone: "primary" }
              : { label: "04 예측 편향 실험 →", to: "/predict", tone: "primary" }
          }
          secondaryCta={
            analysis
              ? { label: "04 예측 편향 실험", to: "/predict", tone: "secondary" }
              : { label: "02 전략 스튜디오", to: `/studio${symbolQuery}`, tone: "secondary" }
          }
        />

        <section className="cl-hero">
          <div className="cl-hero-copy">
            <div className="cl-hero-title">
              <h1>차트 작도 랩</h1>
              <span className="cl-tag">회원 전용</span>
              {quota && (
                <span className={`cl-tag${quota.isPro ? " is-good" : (quota.remainingCount === 0 ? " is-danger" : " is-warn")}`}>
                  {quota.isPro ? "PRO 무제한" : `무료 잔여 ${quota.remainingCount}/${quota.freeLimit}회`}
                </span>
              )}
              {barsData && (
                <span className={`cl-tag${barsData.barSource === "SYNTHETIC_INTRADAY" ? " is-warn" : ""}`}>
                  {barsData.barSource}
                </span>
              )}
            </div>
            <div className="cl-hero-desc">
              <p>
                차트 위에 직접 빗각, 수평 지지/저항선, 피보나치 되돌림, 매수/목표/손절 타점을 그려
                과거 검증, 현재가 괴리, 유사 패턴 Top 3 및 미래 시나리오 밴드를 확인합니다.
              </p>
              <p>
                TradingView의 작도 UX와 TrendSpider의 자동 빗각을 오마주하고,
                편향 점검과 즉시 검증에 특화했습니다.
              </p>
            </div>
          </div>
          <Mascot pose="inspect" width={98} />
        </section>

        {!user ? (
          <section className="cl-gate" aria-label="회원 전용 안내">
            <span className="cl-gate-badge">회원 전용</span>
            <h2>회원 로그인 후 이용할 수 있습니다</h2>
            <div className="cl-gate-copy">
              <p>차트 작도 랩은 비회원 접근이 제한된 회원 전용 분석 도구입니다.</p>
              <p>
                무료 회원은 평생 3회까지 전체 검증 기능을 체험할 수 있으며,<br className="cl-br-desktop" />
                {" "}멤버십(Pro) 회원은 무제한으로 이용할 수 있습니다.
              </p>
            </div>
            <div className="cl-gate-actions">
              <Link
                to="/login"
                state={{ from: requestedSymbol ? `/chart-lab?symbol=${encodeURIComponent(requestedSymbol)}` : "/chart-lab" }}
                className="cl-btn is-primary cl-btn-lg"
              >
                로그인 / 회원가입
              </Link>
              <Link to="/pricing" className="cl-btn cl-btn-lg">멤버십 비교</Link>
            </div>
            <div className="cl-gate-grid">
              <div className="cl-gate-cell">
                <span className="cl-gate-step">01</span>
                <strong>커스텀 작도 + 타임프레임</strong>
                <p>
                  일봉과 합성 분/시간봉 위에 빗각, 수평선, 피보나치,
                  매수/목표/손절 타점과 자동 빗각을 그립니다.
                </p>
              </div>
              <div className="cl-gate-cell">
                <span className="cl-gate-step">02</span>
                <strong>괴리 + 과거 검증 + 유사 패턴</strong>
                <p>
                  현재가가 내 선 연장가 대비 얼마나 벗어났는지,
                  과거 유사 구간 Top 3 이후 수익률 분포가 어땠는지 확인합니다.
                </p>
              </div>
              <div className="cl-gate-cell">
                <span className="cl-gate-step">03</span>
                <strong>무료 3회 / Pro 무제한</strong>
                <p>
                  서버 DB 기준 무료 3회 체험 후, Pro 전환 시 횟수 제한 없이
                  작도 전략을 저장하고 반복 검증합니다.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <>
            <div className="cl-toolbar">
              <div className="cl-tool-group">
                <select className="cl-select" value={symbol} onChange={e => handleSymbolChange(e.target.value)} aria-label="종목 선택">
                  {symbols.map(s => (
                    <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                  ))}
                </select>
                <div className="cl-tf-group" role="group" aria-label="타임프레임 전환">
                  {TIMEFRAMES.map(tf => (
                    <button
                      key={tf.key}
                      type="button"
                      className={`cl-tf-btn${timeframe === tf.key ? " is-active" : ""}`}
                      onClick={() => setTimeframe(tf.key)}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cl-tool-group">
                {TOOLS.map(t => (
                  <button
                    key={t.key}
                    type="button"
                    className={`cl-btn${tool === t.key ? " is-active" : ""}`}
                    onClick={() => { setTool(t.key); setPendingPt(null); }}
                  >
                    {t.label}
                  </button>
                ))}
                <button type="button" className="cl-btn" onClick={handleAutoLines}>자동 빗각 추가</button>
                <button type="button" className="cl-btn" onClick={() => setDrawings(d => d.slice(0, -1))} disabled={drawings.length === 0}>
                  실행 취소
                </button>
                <button type="button" className="cl-btn" onClick={() => { setDrawings([]); setPendingPt(null); setAnalysis(null); }} disabled={drawings.length === 0}>
                  초기화
                </button>
              </div>

              <div className="cl-tool-group cl-toolbar-sub">
                <div className="cl-tool-group">
                  <button type="button" aria-pressed={showSma20} className={`cl-btn${showSma20 ? " is-active" : ""}`} onClick={() => setShowSma20(v => !v)}>
                    SMA 20
                  </button>
                  <button type="button" aria-pressed={showBb} className={`cl-btn${showBb ? " is-active" : ""}`} onClick={() => setShowBb(v => !v)}>
                    볼린저 밴드
                  </button>
                  <button type="button" aria-pressed={showMtfa} className={`cl-btn${showMtfa ? " is-active" : ""}`} onClick={() => setShowMtfa(v => !v)}>
                    일봉 주요선 (MTFA)
                  </button>
                </div>
                <div className="cl-tool-group">
                  {view?.signals.map((sig, i) => (
                    <span key={i} className={`cl-tag ${sig.cls}`}>{sig.label}</span>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <div className="cl-callout is-danger" role="alert">
                <p className="cl-callout-text">{error}</p>
                {quotaBlocked && <Link to="/pricing" className="cl-btn is-primary">멤버십 안내 보기</Link>}
              </div>
            )}
            {info && (
              <div className="cl-callout" role="status">
                <p className="cl-callout-text">{info}</p>
              </div>
            )}
            {barsData && (
              <div className="cl-callout is-warn is-stack">
                <p className="cl-callout-text">{barsData.notice}</p>
                <p className="cl-callout-meta">작도 안내: {activeToolMeta.label} ({activeToolMeta.hint})</p>
              </div>
            )}

            <div className="cl-canvas-wrap">
              <div className="cl-canvas-hint">
                <span className="cl-canvas-hint-main">
                  {pendingPt
                    ? `첫 번째 점 지정 완료 (봉 #${pendingPt.index}, ${Math.round(pendingPt.price).toLocaleString()}) - 두 번째 점을 클릭하세요`
                    : `현재 도구: ${activeToolMeta.label} / 우측 점선 영역은 미래 ${horizonBars}봉 시나리오 공간`}
                </span>
                <span className="cl-tabular">
                  {hoverPt ? `커서 가격 ${Math.round(hoverPt.price).toLocaleString()} (봉 #${hoverPt.index})` : "차트 위를 움직여 가격 확인"}
                </span>
              </div>

              <div className="cl-svg-frame">
                {view ? (
                  <svg
                    ref={svgRef}
                    viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                    onClick={handleSvgClick}
                    onMouseMove={e => setHoverPt(pointFromEvent(e))}
                    onMouseLeave={() => setHoverPt(null)}
                    role="img"
                    aria-label="커스텀 차트 작도 캔버스"
                  >
                    {/* 미래 영역 배경 */}
                    <rect
                      x={view.xOf(view.endIdx)}
                      y={PAD.t}
                      width={SVG_W - PAD.r - view.xOf(view.endIdx)}
                      height={view.plotH}
                      fill="var(--surface-soft)"
                      opacity="0.55"
                    />
                    <line
                      x1={view.xOf(view.endIdx)}
                      y1={PAD.t}
                      x2={view.xOf(view.endIdx)}
                      y2={SVG_H - PAD.b}
                      stroke="var(--border-strong)"
                      strokeDasharray="3 3"
                    />
                    <text x={view.xOf(view.endIdx) + 6} y={PAD.t + 12} fontSize="10" fill="var(--text-faint)">미래 시나리오</text>

                    {/* 수평 가격 격자 */}
                    {[0, 0.25, 0.5, 0.75, 1].map(g => {
                      const val = view.minP + view.spanP * g;
                      const y = view.yOf(val);
                      return (
                        <g key={g}>
                          <line x1={PAD.l} y1={y} x2={SVG_W - PAD.r} y2={y} stroke="var(--border)" strokeWidth="1" />
                          <text x={PAD.l - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-faint)">
                            {Math.round(val).toLocaleString()}
                          </text>
                        </g>
                      );
                    })}

                    {/* 미래 변동성 밴드 (분석 완료 시) */}
                    {analysis && analysis.forecast.length > 0 && (() => {
                      const lastBar = view.visBars[view.visBars.length - 1];
                      const ax = view.xOf(lastBar.index);
                      const ay = view.yOf(lastBar.close);
                      const fc = analysis.forecast;
                      const poly95 = [
                        `${ax},${ay}`,
                        ...fc.map(f => `${view.xOf(view.endIdx + f.step)},${view.yOf(f.high95)}`),
                        ...[...fc].reverse().map(f => `${view.xOf(view.endIdx + f.step)},${view.yOf(f.low95)}`),
                      ].join(" ");
                      const poly68 = [
                        `${ax},${ay}`,
                        ...fc.map(f => `${view.xOf(view.endIdx + f.step)},${view.yOf(f.high68)}`),
                        ...[...fc].reverse().map(f => `${view.xOf(view.endIdx + f.step)},${view.yOf(f.low68)}`),
                      ].join(" ");
                      const medPath = [`M${ax},${ay}`, ...fc.map(f => `L${view.xOf(view.endIdx + f.step)},${view.yOf(f.statMedian)}`)].join(" ");
                      const simPts = fc.filter(f => f.similarAvgPrice != null);
                      const simPath = simPts.length > 0
                        ? [`M${ax},${ay}`, ...simPts.map(f => `L${view.xOf(view.endIdx + f.step)},${view.yOf(f.similarAvgPrice!)}`)].join(" ")
                        : null;
                      return (
                        <g>
                          <polygon points={poly95} fill="var(--primary)" opacity="0.1" />
                          <polygon points={poly68} fill="var(--primary)" opacity="0.22" />
                          <path d={medPath} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
                          {simPath && <path d={simPath} fill="none" stroke="var(--good-text)" strokeWidth="1.8" strokeDasharray="2 2" />}
                        </g>
                      );
                    })()}

                    {/* MTFA: 일봉 20일 고점/저점 오버레이 (분/시간봉 전용) */}
                    {showMtfa && dailyLevels && timeframe !== "1D" && (
                      <g>
                        <line x1={PAD.l} y1={view.yOf(dailyLevels.high20)} x2={SVG_W - PAD.r} y2={view.yOf(dailyLevels.high20)} stroke="var(--danger-text)" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.8" />
                        <text x={PAD.l + 6} y={view.yOf(dailyLevels.high20) - 4} fontSize="9.5" fontWeight="700" fill="var(--danger-text)">일봉 20일 고점 {Math.round(dailyLevels.high20).toLocaleString()}</text>
                        <line x1={PAD.l} y1={view.yOf(dailyLevels.low20)} x2={SVG_W - PAD.r} y2={view.yOf(dailyLevels.low20)} stroke="var(--good-text)" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.8" />
                        <text x={PAD.l + 6} y={view.yOf(dailyLevels.low20) + 11} fontSize="9.5" fontWeight="700" fill="var(--good-text)">일봉 20일 저점 {Math.round(dailyLevels.low20).toLocaleString()}</text>
                      </g>
                    )}

                    {/* 볼린저 밴드 오버레이 */}
                    {showBb && view.bbUpperPts.length > 1 && (
                      <g>
                        <polygon
                          points={[
                            ...view.bbUpperPts.map(p => `${view.xOf(p.index)},${view.yOf(p.val)}`),
                            ...[...view.bbLowerPts].reverse().map(p => `${view.xOf(p.index)},${view.yOf(p.val)}`),
                          ].join(" ")}
                          fill="var(--down-text)"
                          opacity="0.08"
                        />
                        <path d={view.bbUpperPts.map((p, i) => `${i === 0 ? "M" : "L"}${view.xOf(p.index)},${view.yOf(p.val)}`).join(" ")} fill="none" stroke="var(--down-text)" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
                        <path d={view.bbLowerPts.map((p, i) => `${i === 0 ? "M" : "L"}${view.xOf(p.index)},${view.yOf(p.val)}`).join(" ")} fill="none" stroke="var(--down-text)" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
                      </g>
                    )}

                    {/* SMA 20 오버레이 */}
                    {showSma20 && view.sma20Pts.length > 1 && (
                      <path
                        d={view.sma20Pts.map((p, i) => `${i === 0 ? "M" : "L"}${view.xOf(p.index)},${view.yOf(p.val)}`).join(" ")}
                        fill="none"
                        stroke="var(--warn-text)"
                        strokeWidth="1.4"
                        opacity="0.85"
                      />
                    )}

                    {/* 캔들 바 */}
                    {view.visBars.map(b => {
                      const x = view.xOf(b.index);
                      const isUp = b.close >= b.open;
                      const col = isUp ? "var(--up-text)" : "var(--down-text)";
                      const bodyTop = view.yOf(Math.max(b.open, b.close));
                      const bodyH = Math.max(Math.abs(view.yOf(b.open) - view.yOf(b.close)), 1.2);
                      const bw = Math.max(2.5, Math.min(7, (view.plotW / view.totalSlots) * 0.65));
                      return (
                        <g key={b.index}>
                          <line x1={x} y1={view.yOf(b.high)} x2={x} y2={view.yOf(b.low)} stroke={col} strokeWidth="1" />
                          <rect x={x - bw / 2} y={bodyTop} width={bw} height={bodyH} fill={col} opacity="0.88" />
                        </g>
                      );
                    })}

                    {/* 작도된 선 / 피보나치 / 마커 */}
                    {drawings.map(d => {
                      if (d.type === "TRENDLINE" && d.index1 != null && d.index2 != null && d.price1 != null && d.price2 != null) {
                        const yExt = projectY(d, view.endIdx + horizonBars);
                        const isAuto = d.id.startsWith("auto-");
                        const stroke = isAuto ? "var(--good-text)" : "var(--primary)";
                        return (
                          <g key={d.id}>
                            <line x1={view.xOf(d.index1)} y1={view.yOf(d.price1)} x2={view.xOf(d.index2)} y2={view.yOf(d.price2)} stroke={stroke} strokeWidth="2.2" />
                            {yExt != null && (
                              <line x1={view.xOf(d.index2)} y1={view.yOf(d.price2)} x2={view.xOf(view.endIdx + horizonBars)} y2={view.yOf(yExt)} stroke={stroke} strokeWidth="1.5" strokeDasharray="5 3" opacity="0.85" />
                            )}
                            <circle cx={view.xOf(d.index1)} cy={view.yOf(d.price1)} r="3.5" fill={stroke} />
                            <circle cx={view.xOf(d.index2)} cy={view.yOf(d.price2)} r="3.5" fill={stroke} />
                          </g>
                        );
                      }
                      if (d.type === "HORIZONTAL" && d.price1 != null) {
                        const y = view.yOf(d.price1);
                        return (
                          <g key={d.id}>
                            <line x1={PAD.l} y1={y} x2={SVG_W - PAD.r} y2={y} stroke="var(--primary)" strokeWidth="1.5" strokeDasharray="6 3" />
                            <text x={PAD.l + 6} y={y - 4} fontSize="10" fontWeight="700" fill="var(--primary)">
                              {d.label ?? "수평선"} {Math.round(d.price1).toLocaleString()}
                            </text>
                          </g>
                        );
                      }
                      if (d.type === "FIBONACCI" && d.price1 != null && d.price2 != null) {
                        const hi = Math.max(d.price1, d.price2);
                        const lo = Math.min(d.price1, d.price2);
                        return (
                          <g key={d.id}>
                            {FIB_RATIOS.map(r => {
                              const lv = hi - (hi - lo) * r;
                              const y = view.yOf(lv);
                              return (
                                <g key={r}>
                                  <line x1={PAD.l} y1={y} x2={SVG_W - PAD.r} y2={y} stroke={r === 0.618 ? "var(--warn-text)" : "var(--border-strong)"} strokeWidth={r === 0.618 ? "1.6" : "1"} strokeDasharray="3 3" />
                                  <text x={SVG_W - PAD.r - 4} y={y - 3} textAnchor="end" fontSize="9.5" fill="var(--text-muted)">
                                    {(r * 100).toFixed(1)}% ({Math.round(lv).toLocaleString()})
                                  </text>
                                </g>
                              );
                            })}
                          </g>
                        );
                      }
                      if ((d.type === "ENTRY_LONG" || d.type === "TAKE_PROFIT" || d.type === "STOP_LOSS") && d.price1 != null) {
                        const x = d.index1 != null ? view.xOf(Math.max(view.startIdx, d.index1)) : view.xOf(view.endIdx);
                        const y = view.yOf(d.price1);
                        const col = d.type === "ENTRY_LONG" ? "var(--up-text)" : (d.type === "TAKE_PROFIT" ? "var(--good-text)" : "var(--down-text)");
                        const txt = d.type === "ENTRY_LONG" ? "진입" : (d.type === "TAKE_PROFIT" ? "목표" : "손절");
                        return (
                          <g key={d.id}>
                            <line x1={PAD.l} y1={y} x2={SVG_W - PAD.r} y2={y} stroke={col} strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
                            <circle cx={x} cy={y} r="5" fill={col} />
                            <text x={x + 8} y={y + 3} fontSize="10.5" fontWeight="700" fill={col}>
                              {txt} {Math.round(d.price1).toLocaleString()}
                            </text>
                          </g>
                        );
                      }
                      return null;
                    })}

                    {/* 두 점 작도 실시간 미리보기 */}
                    {pendingPt && hoverPt && (
                      <line
                        x1={view.xOf(pendingPt.index)}
                        y1={view.yOf(pendingPt.price)}
                        x2={view.xOf(hoverPt.index)}
                        y2={view.yOf(hoverPt.price)}
                        stroke="var(--primary)"
                        strokeWidth="1.6"
                        strokeDasharray="4 3"
                      />
                    )}
                    {pendingPt && (
                      <circle cx={view.xOf(pendingPt.index)} cy={view.yOf(pendingPt.price)} r="4" fill="var(--primary)" />
                    )}

                    {/* 하단 시간 축 */}
                    <text x={PAD.l} y={SVG_H - 10} fontSize="10" fill="var(--text-faint)">{view.visBars[0].label}</text>
                    <text x={view.xOf(view.endIdx)} y={SVG_H - 10} textAnchor="middle" fontSize="10" fill="var(--text-muted)">
                      {view.visBars[view.visBars.length - 1].label}
                    </text>
                  </svg>
                ) : (
                  <div className="cl-canvas-loading">
                    차트 데이터를 불러오는 중입니다.
                  </div>
                )}
              </div>
            </div>

            <div className="cl-draw-bar">
              <div className="cl-chips">
                {drawings.length === 0 ? (
                  <p className="cl-empty-hint">
                    아직 그린 선이 없습니다. 빗각을 직접 찍거나 '자동 빗각 추가' 버튼을 눌러 보세요.
                  </p>
                ) : (
                  drawings.map(d => (
                    <span key={d.id} className="cl-chip">
                      {d.label ?? d.type}
                      <button type="button" onClick={() => setDrawings(prev => prev.filter(x => x.id !== d.id))} aria-label="선 삭제">×</button>
                    </span>
                  ))
                )}
              </div>
              <div className="cl-tool-group">
                <label className="cl-field-label">
                  비용(bps)
                  <input className="cl-input cl-input-num" type="number" min={0} max={100} value={feeBps}
                    onChange={e => setFeeBps(Number(e.target.value))} />
                </label>
                <label className="cl-field-label">
                  미래(봉)
                  <input className="cl-input cl-input-num" type="number" min={5} max={25} value={horizonBars}
                    onChange={e => setHorizonBars(Number(e.target.value))} />
                </label>
                <button
                  type="button"
                  className="cl-btn is-primary"
                  disabled={busy || drawings.length === 0 || quotaBlocked}
                  onClick={handleAnalyze}
                >
                  {busy ? "분석 중" : (quota?.isPro ? "전략 검증 실행 (무제한)" : `전략 검증 실행 (잔여 ${quota?.remainingCount ?? 0}회)`)}
                </button>
              </div>
            </div>

            {analysis && (
              <section className="cl-results" aria-label="전략 검증 결과">
                <div className="cl-metrics">
                  <div className="cl-metric">
                    <span>규칙 백테스트 수익률</span>
                    <strong className={analysis.backtest.totalReturnPct >= 0 ? "is-up" : "is-down"}>
                      {fmtSigned(analysis.backtest.totalReturnPct)}
                    </strong>
                  </div>
                  <div className="cl-metric">
                    <span>승률 / 거래 수</span>
                    <strong>{analysis.backtest.winRatePct.toFixed(1)}% ({analysis.backtest.tradeCount}회)</strong>
                  </div>
                  <div className="cl-metric">
                    <span>최대 낙폭 (MDD)</span>
                    <strong className="is-down">{analysis.backtest.mddPct.toFixed(2)}%</strong>
                  </div>
                  <div className="cl-metric">
                    <span>타점 손익비 (R:R)</span>
                    <strong>{analysis.backtest.riskRewardRatio != null ? `${analysis.backtest.riskRewardRatio.toFixed(2)} : 1` : "미설정"}</strong>
                  </div>
                  <div className="cl-metric">
                    <span>대표 선 괴리율</span>
                    <strong>{analysis.gapReports.length > 0 ? fmtSigned(analysis.gapReports[0].gapPct) : "-"}</strong>
                  </div>
                </div>

                <div className="cl-callout is-stack">
                  <p className="cl-callout-text">
                    <strong>시나리오 요약:</strong> {analysis.scenarioSummary}
                  </p>
                  <p className="cl-callout-disclaimer">{analysis.disclaimer}</p>
                </div>

                <div className="cl-split">
                  <div className="cl-panel">
                    <h2>현재 가격 vs 예상 선 괴리 분석</h2>
                    {analysis.gapReports.length === 0 ? (
                      <p className="cl-empty-hint">비교할 선(빗각/수평선/피보나치)이 없습니다.</p>
                    ) : (
                      <div className="cl-table-scroll">
                        <table className="cl-table">
                          <thead>
                            <tr>
                              <th>선 이름</th>
                              <th>예상가</th>
                              <th>현재가</th>
                              <th>괴리</th>
                              <th>상태</th>
                              <th>교차/5봉 평균</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analysis.gapReports.map(g => (
                              <tr key={g.drawingId}>
                                <td>{g.label}</td>
                                <td>{Math.round(g.expectedPriceNow).toLocaleString()}</td>
                                <td>{Math.round(g.currentPrice).toLocaleString()}</td>
                                <td style={{ color: g.gapPct >= 0 ? "var(--up-text)" : "var(--down-text)", fontWeight: 700 }}>
                                  {fmtSigned(g.gapPct)}
                                </td>
                                <td>{g.state}</td>
                                <td>{g.touchOrCrossCount}회 / {fmtSigned(g.avgFwd5ReturnPct)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="cl-panel-note">
                      적용 규칙: {analysis.backtest.ruleBasis} ({analysis.backtest.honestyNote})
                    </p>
                  </div>

                  <div className="cl-panel">
                    <h2>과거 유사 패턴 Top 3 이후 분포</h2>
                    {analysis.similarMatches.length === 0 ? (
                      <p className="cl-empty-hint">유사 패턴을 찾을 수 있는 과거 길이가 부족합니다.</p>
                    ) : (
                      <div className="cl-table-scroll">
                        <table className="cl-table">
                          <thead>
                            <tr>
                              <th>과거 구간</th>
                              <th>유사도</th>
                              <th>+5봉</th>
                              <th>+10봉</th>
                              <th>+20봉</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analysis.similarMatches.map((m, idx) => (
                              <tr key={idx}>
                                <td>{m.startLabel} ~ {m.endLabel}</td>
                                <td><strong>{m.similarityPct.toFixed(1)}%</strong></td>
                                <td style={{ color: m.fwd5Pct >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{fmtSigned(m.fwd5Pct)}</td>
                                <td style={{ color: m.fwd10Pct >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{fmtSigned(m.fwd10Pct)}</td>
                                <td style={{ color: m.fwd20Pct >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{fmtSigned(m.fwd20Pct)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="cl-panel-note is-muted">
                      차트 우측 주황 영역은 통계적 변동성 밴드(68%/95%), 녹색 점선은 유사 패턴 평균 경로입니다.
                    </p>
                  </div>
                </div>

                <div className="cl-next-cta-row">
                  <div>
                    <strong>다음 추천 실험:</strong> 내 작도 기준선이 통계적 규칙과 일치하는지 <strong>전략 스튜디오</strong>에서 교차 검증하세요.
                  </div>
                  <div className="cl-tool-group">
                    <Link to={`/studio${symbolQuery}`} className="cl-btn is-primary">이 종목 전략 백테스트 →</Link>
                    <Link to="/predict" className="cl-btn">예측 편향 실험</Link>
                    <Link to="/replay" className="cl-btn">블라인드 복기</Link>
                  </div>
                </div>
              </section>
            )}

            <div className="cl-saved-bar">
              <div className="cl-saved-head">
                <strong className="cl-saved-title">내 저장 작도 전략 ({savedList.length}/30)</strong>
                <div className="cl-tool-group">
                  <input
                    className="cl-input"
                    placeholder="저장할 이름 (선택)"
                    maxLength={100}
                    value={saveName}
                    onChange={e => setSaveName(e.target.value)}
                  />
                  <button type="button" className="cl-btn" onClick={handleSave} disabled={drawings.length === 0}>
                    현재 작도 저장
                  </button>
                  <button
                    type="button"
                    className="cl-btn is-primary"
                    disabled={drawings.length === 0 || !barsData}
                    onClick={() => {
                      if (!barsData) return;
                      const title = `[작도 공유] ${barsData.symbolName} ${timeframe} 분석 메모`.slice(0, 160);
                      const winRateText = analysis && Number.isFinite(analysis.backtest.winRatePct)
                        ? `${analysis.backtest.winRatePct.toFixed(1)}%`
                        : "-";
                      const body = [
                        `종목: ${barsData.symbolName} (${barsData.symbol})`,
                        `타임프레임: ${timeframe} (데이터 출처: ${barsData.barSource})`,
                        `작도 구성: ${drawings.map(d => d.label ?? d.type).join(", ")}`,
                        analysis ? `검증 요약: ${analysis.scenarioSummary}` : "검증 전 아이디어 스케치입니다.",
                        analysis ? `규칙 백테스트: ${fmtSigned(analysis.backtest.totalReturnPct)} (승률 ${winRateText}, 거래 ${analysis.backtest.tradeCount}회)` : "",
                      ].filter(Boolean).join("\n").slice(0, 2000);
                      navigate(`/community?prefillTitle=${encodeURIComponent(title)}&prefillBody=${encodeURIComponent(body)}`);
                    }}
                  >
                    커뮤니티 공유
                  </button>
                </div>
              </div>
              {savedList.map(s => (
                <div key={s.id} className="cl-saved-row">
                  <span className="cl-saved-meta"><strong>{s.name}</strong> ({s.symbolName} {s.timeframe}, {s.dataSource})</span>
                  <div className="cl-tool-group">
                    <button type="button" className="cl-btn" onClick={() => handleLoadSaved(s)}>불러오기</button>
                    <button type="button" className="cl-btn is-danger-ghost" onClick={() => handleDeleteSaved(s.id)}>삭제</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
