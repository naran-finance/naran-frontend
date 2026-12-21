import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import LabSubnav from "../components/LabSubnav";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import {
  api,
  ApiError,
  type ForecastModel,
  type StrategyType,
  type StudioSavedRunDto,
  type StudioSimulateRequest,
  type StudioSimulationResult,
  type StudioSymbolDto,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import "../styles/studio.css";

const STRATEGY_OPTS: { key: StrategyType; label: string; desc: string }[] = [
  { key: "MA_CROSS", label: "이동평균 크로스", desc: "단기 MA가 장기 MA 위일 때 보유" },
  { key: "RSI_MEAN_REV", label: "RSI 평균회귀", desc: "과매도 진입, 과매수 청산" },
  { key: "VOL_BREAKOUT", label: "변동성 돌파", desc: "전일 변동폭 배수 상향 돌파 진입" },
  { key: "DUAL_MOMENTUM", label: "듀얼 모멘텀", desc: "룩백 수익률 양수 + 장기 MA 필터" },
];

const FORECAST_OPTS: { key: ForecastModel; label: string }[] = [
  { key: "RIDGE_AR", label: "Ridge 자기회귀 (L2)" },
  { key: "NAIVE_DRIFT", label: "기준선 (평균 드리프트)" },
  { key: "EXPONENTIAL_SMOOTH", label: "감쇠 지수평활" },
  { key: "ENSEMBLE_EQUAL", label: "균등 앙상블" },
];

const DEFAULT_CFG: StudioSimulateRequest = {
  symbol: "",
  strategyType: "MA_CROSS",
  forecastModel: "RIDGE_AR",
  fastWindow: 5,
  slowWindow: 20,
  rsiPeriod: 14,
  rsiOversold: 30,
  rsiOverbought: 70,
  breakoutK: 0.5,
  momentumLookback: 20,
  stopLossPct: 8,
  takeProfitPct: 18,
  feeBps: 15,
  positionPct: 100,
  trainRatioPct: 70,
  horizonDays: 15,
};

function linePath(points: { x: number; y: number }[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

function fmtSigned(v: number, digits = 2): string {
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

function buildPythonSnippet(cfg: StudioSimulateRequest): string {
  return `# omf-quant-batch / 로컬 BYOK 매매봇 연동용 전략 스펙
STRATEGY_CONFIG = {
    "symbol": "${cfg.symbol}",
    "strategy_type": "${cfg.strategyType}",
    "forecast_model": "${cfg.forecastModel}",
    "fast_window": ${cfg.fastWindow},
    "slow_window": ${cfg.slowWindow},
    "rsi_period": ${cfg.rsiPeriod},
    "rsi_oversold": ${cfg.rsiOversold},
    "rsi_overbought": ${cfg.rsiOverbought},
    "breakout_k": ${cfg.breakoutK},
    "momentum_lookback": ${cfg.momentumLookback},
    "stop_loss_pct": ${cfg.stopLossPct},
    "take_profit_pct": ${cfg.takeProfitPct},
    "fee_bps": ${cfg.feeBps},
    "position_pct": ${cfg.positionPct},
    "train_ratio_pct": ${cfg.trainRatioPct},
    "horizon_days": ${cfg.horizonDays},
}
# 주의: 실계좌 자동주문은 공개 웹과 분리된 본인 로컬 KIS OpenAPI 환경에서만 실행하세요.`;
}

/** 전략 스튜디오 및 차트 예측 랩 (/studio). */
export default function StrategyStudioPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSymbol = searchParams.get("symbol")?.trim() ?? "";

  const [symbols, setSymbols] = useState<StudioSymbolDto[]>([]);
  const [cfg, setCfg] = useState<StudioSimulateRequest>(DEFAULT_CFG);
  const [result, setResult] = useState<StudioSimulationResult | null>(null);
  const [savedRuns, setSavedRuns] = useState<StudioSavedRunDto[]>([]);
  const [runName, setRunName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [exportTab, setExportTab] = useState<"NONE" | "JSON" | "PYTHON">("NONE");
  const initialLoadedRef = useRef(false);
  const cfgRef = useRef<StudioSimulateRequest>(DEFAULT_CFG);
  const requestedSymbolRef = useRef(requestedSymbol);

  useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);

  useEffect(() => {
    requestedSymbolRef.current = requestedSymbol;
  }, [requestedSymbol]);

  const runSim = useCallback(async (nextCfg: StudioSimulateRequest) => {
    if (!nextCfg.symbol) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await api.simulateStrategy(nextCfg);
      setResult(res);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "시뮬레이션 실행에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshRuns = useCallback(async () => {
    if (!user) {
      setSavedRuns([]);
      return;
    }
    try {
      const r = await api.getStudioRuns();
      setSavedRuns(r.items);
    } catch {
      setSavedRuns([]);
    }
  }, [user]);

  useEffect(() => {
    let alive = true;
    api.getStudioSymbols()
      .then(res => {
        if (!alive) return;
        setSymbols(res.items);
        if (res.items.length > 0) {
          const req = requestedSymbolRef.current;
          const matched = req
            ? res.items.find(s => s.code.toUpperCase() === req.toUpperCase())
            : undefined;
          const initial = { ...DEFAULT_CFG, symbol: matched ? matched.code : res.items[0].code };
          initialLoadedRef.current = true;
          cfgRef.current = initial;
          setCfg(initial);
          runSim(initial);
        }
      })
      .catch(e => {
        if (alive) setError(e instanceof ApiError ? e.message : "종목 목록을 불러오지 못했습니다.");
      });
    return () => { alive = false; };
  }, [runSim]);

  useEffect(() => {
    if (!initialLoadedRef.current || symbols.length === 0 || !requestedSymbol) return;
    const matched = symbols.find(s => s.code.toUpperCase() === requestedSymbol.toUpperCase());
    if (!matched || matched.code === cfgRef.current.symbol) return;
    let active = true;
    const next = { ...cfgRef.current, symbol: matched.code };
    Promise.resolve().then(() => {
      if (!active) return;
      cfgRef.current = next;
      setCfg(next);
      void runSim(next);
    });
    return () => { active = false; };
  }, [requestedSymbol, symbols, runSim]);

  useEffect(() => {
    refreshRuns();
  }, [refreshRuns]);

  const handleSymbolChange = (nextCode: string) => {
    cfgRef.current = { ...cfgRef.current, symbol: nextCode };
    setCfg(prev => ({ ...prev, symbol: nextCode }));
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("symbol", nextCode);
    setSearchParams(nextParams, { replace: true });
  };

  const handleSaveRun = async () => {
    if (!user || !result) return;
    const label = runName.trim() || `${result.symbolName} ${STRATEGY_OPTS.find(s => s.key === cfg.strategyType)?.label ?? ""}`;
    try {
      const saved = await api.saveStudioRun(label, cfg);
      setRunName("");
      setInfo(`전략을 저장했습니다: ${saved.name}`);
      await refreshRuns();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "전략 저장에 실패했습니다.");
    }
  };

  const handleSaveAndShare = async () => {
    if (!user || !result) {
      navigate("/login");
      return;
    }
    try {
      const label = runName.trim() || `${result.symbolName} ${STRATEGY_OPTS.find(s => s.key === cfg.strategyType)?.label ?? ""}`;
      const saved = await api.saveStudioRun(label, cfg);
      navigate(`/community?shareRun=${encodeURIComponent(saved.id)}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "커뮤니티 공유 준비에 실패했습니다.");
    }
  };

  const handleDeleteRun = async (id: string) => {
    try {
      await api.deleteStudioRun(id);
      await refreshRuns();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "전략 삭제에 실패했습니다.");
    }
  };

  const handleLoadRun = (r: StudioSavedRunDto) => {
    try {
      const parsed = JSON.parse(r.configJson) as StudioSimulateRequest;
      const merged: StudioSimulateRequest = { ...DEFAULT_CFG, ...parsed, symbol: r.symbol };
      setCfg(merged);
      runSim(merged);
      setInfo(`저장된 전략 '${r.name}' 설정을 불러왔습니다.`);
    } catch {
      setError("저장된 설정을 해석하지 못했습니다.");
    }
  };

  const exportText = useMemo(() => {
    if (exportTab === "JSON") return JSON.stringify(cfg, null, 2);
    if (exportTab === "PYTHON") return buildPythonSnippet(cfg);
    return "";
  }, [exportTab, cfg]);

  const copyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setInfo(`${exportTab} 스펙을 클립보드에 복사했습니다.`);
    } catch {
      setInfo("클립보드 권한이 없어 직접 복사해 주세요.");
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `naran-strategy-${cfg.symbol || "spec"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // SVG 1: 자산 곡선 (전략 vs Buy & Hold + OOS 경계)
  const equitySvg = useMemo(() => {
    if (!result || result.series.length < 2) return null;
    const W = 760;
    const H = 220;
    const pad = { l: 48, r: 16, t: 16, b: 26 };
    const vals = result.series.flatMap(p => [p.strategyEquity, p.benchmarkEquity]);
    const minV = Math.min(...vals) * 0.98;
    const maxV = Math.max(...vals) * 1.02;
    const span = Math.max(maxV - minV, 1);
    const xOf = (i: number) => pad.l + (i / (result.series.length - 1)) * (W - pad.l - pad.r);
    const yOf = (v: number) => pad.t + (1 - (v - minV) / span) * (H - pad.t - pad.b);
    const stratPts = result.series.map((p, i) => ({ x: xOf(i), y: yOf(p.strategyEquity) }));
    const benchPts = result.series.map((p, i) => ({ x: xOf(i), y: yOf(p.benchmarkEquity) }));
    const splitX = xOf(result.splitIndex);
    return (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="자산 곡선 비교 차트">
        <rect x={splitX} y={pad.t} width={W - pad.r - splitX} height={H - pad.t - pad.b} fill="var(--surface-soft)" opacity="0.65" />
        {[0, 0.25, 0.5, 0.75, 1].map(g => {
          const val = minV + span * g;
          const y = yOf(val);
          return (
            <g key={g}>
              <line x1={pad.l} y1={y} x2={W - pad.r} y2={y} stroke="var(--border)" strokeWidth="1" />
              <text x={pad.l - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-faint)">{val.toFixed(0)}</text>
            </g>
          );
        })}
        <line x1={splitX} y1={pad.t} x2={splitX} y2={H - pad.b} stroke="var(--primary)" strokeWidth="1" strokeDasharray="4 3" />
        <text x={splitX + 4} y={pad.t + 11} fontSize="10" fontWeight="700" fill="var(--warn-text)">검증 구간 (OOS)</text>
        <path d={linePath(benchPts)} fill="none" stroke="var(--text-faint)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={linePath(stratPts)} fill="none" stroke="var(--primary)" strokeWidth="2.2" />
        <text x={pad.l} y={H - 8} fontSize="10" fill="var(--text-faint)">{result.series[0].date}</text>
        <text x={W - pad.r} y={H - 8} textAnchor="end" fontSize="10" fill="var(--text-faint)">{result.series[result.series.length - 1].date}</text>
      </svg>
    );
  }, [result]);

  // SVG 2: 가격 + MA + 매매 타점
  const priceSvg = useMemo(() => {
    if (!result || result.series.length < 2) return null;
    const W = 760;
    const H = 210;
    const pad = { l: 56, r: 16, t: 14, b: 24 };
    const vals = result.series.map(p => p.close);
    const minV = Math.min(...vals) * 0.98;
    const maxV = Math.max(...vals) * 1.02;
    const span = Math.max(maxV - minV, 1);
    const idxByDate = new Map(result.series.map((p, i) => [p.date, i]));
    const xOf = (i: number) => pad.l + (i / (result.series.length - 1)) * (W - pad.l - pad.r);
    const yOf = (v: number) => pad.t + (1 - (v - minV) / span) * (H - pad.t - pad.b);
    const closePts = result.series.map((p, i) => ({ x: xOf(i), y: yOf(p.close) }));
    const fastPts = result.series
      .map((p, i) => (p.fastMa !== null ? { x: xOf(i), y: yOf(p.fastMa) } : null))
      .filter((x): x is { x: number; y: number } => x !== null);
    const slowPts = result.series
      .map((p, i) => (p.slowMa !== null ? { x: xOf(i), y: yOf(p.slowMa) } : null))
      .filter((x): x is { x: number; y: number } => x !== null);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="가격 및 매매 타점 차트">
        {[0, 0.5, 1].map(g => {
          const val = minV + span * g;
          const y = yOf(val);
          return (
            <g key={g}>
              <line x1={pad.l} y1={y} x2={W - pad.r} y2={y} stroke="var(--border)" strokeWidth="1" />
              <text x={pad.l - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-faint)">
                {Math.round(val).toLocaleString()}
              </text>
            </g>
          );
        })}
        <path d={linePath(closePts)} fill="none" stroke="var(--text)" strokeWidth="1.5" />
        {fastPts.length > 1 && <path d={linePath(fastPts)} fill="none" stroke="var(--up-text)" strokeWidth="1.2" opacity="0.8" />}
        {slowPts.length > 1 && <path d={linePath(slowPts)} fill="none" stroke="var(--down-text)" strokeWidth="1.2" opacity="0.8" />}
        {result.trades.map((tr, k) => {
          const i = idxByDate.get(tr.date);
          if (i === undefined) return null;
          const x = xOf(i);
          const y = yOf(tr.price);
          return tr.side === "BUY" ? (
            <polygon key={k} points={`${x},${y - 7} ${x - 4.5},${y + 1} ${x + 4.5},${y + 1}`} fill="var(--up-text)" />
          ) : (
            <polygon key={k} points={`${x},${y + 7} ${x - 4.5},${y - 1} ${x + 4.5},${y - 1}`} fill="var(--down-text)" />
          );
        })}
        <text x={pad.l} y={H - 6} fontSize="10" fill="var(--text-faint)">{result.series[0].date}</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" fontSize="10" fill="var(--text-faint)">{result.series[result.series.length - 1].date}</text>
      </svg>
    );
  }, [result]);

  // SVG 3: 예측 신뢰 밴드 팬 차트 (최근 60일 실제 + N일 예측 68%/95%)
  const forecastSvg = useMemo(() => {
    if (!result || result.forecast.length === 0) return null;
    const hist = result.series.slice(-60);
    const fc = result.forecast;
    const total = hist.length + fc.length;
    const W = 760;
    const H = 220;
    const pad = { l: 56, r: 16, t: 16, b: 26 };
    const allVals = [
      ...hist.map(p => p.close),
      ...fc.flatMap(p => [p.low95, p.high95]),
    ];
    const minV = Math.min(...allVals) * 0.985;
    const maxV = Math.max(...allVals) * 1.015;
    const span = Math.max(maxV - minV, 1);
    const xOf = (i: number) => pad.l + (i / (total - 1)) * (W - pad.l - pad.r);
    const yOf = (v: number) => pad.t + (1 - (v - minV) / span) * (H - pad.t - pad.b);

    const histPts = hist.map((p, i) => ({ x: xOf(i), y: yOf(p.close) }));
    const anchor = histPts[histPts.length - 1];
    const medPts = [anchor, ...fc.map((p, i) => ({ x: xOf(hist.length + i), y: yOf(p.median) }))];

    const poly95 = [
      `${anchor.x.toFixed(1)},${anchor.y.toFixed(1)}`,
      ...fc.map((p, i) => `${xOf(hist.length + i).toFixed(1)},${yOf(p.high95).toFixed(1)}`),
      ...[...fc].reverse().map((p, i) => `${xOf(total - 1 - i).toFixed(1)},${yOf(p.low95).toFixed(1)}`),
    ].join(" ");
    const poly68 = [
      `${anchor.x.toFixed(1)},${anchor.y.toFixed(1)}`,
      ...fc.map((p, i) => `${xOf(hist.length + i).toFixed(1)},${yOf(p.high68).toFixed(1)}`),
      ...[...fc].reverse().map((p, i) => `${xOf(total - 1 - i).toFixed(1)},${yOf(p.low68).toFixed(1)}`),
    ].join(" ");

    return (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="차트 예측 신뢰 밴드">
        {[0, 0.25, 0.5, 0.75, 1].map(g => {
          const val = minV + span * g;
          const y = yOf(val);
          return (
            <g key={g}>
              <line x1={pad.l} y1={y} x2={W - pad.r} y2={y} stroke="var(--border)" strokeWidth="1" />
              <text x={pad.l - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-faint)">
                {Math.round(val).toLocaleString()}
              </text>
            </g>
          );
        })}
        <polygon points={poly95} fill="var(--primary)" opacity="0.12" />
        <polygon points={poly68} fill="var(--primary)" opacity="0.24" />
        <line x1={anchor.x} y1={pad.t} x2={anchor.x} y2={H - pad.b} stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="3 3" />
        <path d={linePath(histPts)} fill="none" stroke="var(--text)" strokeWidth="1.7" />
        <path d={linePath(medPts)} fill="none" stroke="var(--primary)" strokeWidth="2.1" strokeDasharray="5 3" />
        <text x={pad.l} y={H - 8} fontSize="10" fill="var(--text-faint)">{hist[0].date}</text>
        <text x={anchor.x} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--text-muted)">현재</text>
        <text x={W - pad.r} y={H - 8} textAnchor="end" fontSize="10" fill="var(--text-faint)">{fc[fc.length - 1].approxDate}</text>
      </svg>
    );
  }, [result]);

  const studioSymbolQuery = cfg.symbol ? `?symbol=${encodeURIComponent(cfg.symbol)}` : "";
  const isOverfit = Boolean(result?.metrics.overfitWarning);
  const studioFlowHint = isOverfit
    ? "학습 구간 대비 검증(OOS) 성과가 낮아 과적합 주의가 표시되었습니다. 블라인드 차트 복기와 직접 작도로 기준을 점검하세요."
    : "2단계 전략 백테스트로 비용(bps)과 OOS 수익률을 검증한 뒤, 같은 종목의 차트 작도 랩에서 기준선을 대조하세요.";

  return (
    <div className="app-page st-shell">
      <Header />
      <main className="st-body">
        <LabSubnav
          active="studio"
          symbol={cfg.symbol}
          flowHint={studioFlowHint}
          nextCta={
            isOverfit
              ? { label: "05 블라인드 차트 복기 →", to: "/replay", tone: "primary" }
              : { label: "03 차트 작도 검증 →", to: `/chart-lab${studioSymbolQuery}`, tone: "primary" }
          }
          secondaryCta={
            isOverfit
              ? { label: "03 이 종목 차트 작도 검증", to: `/chart-lab${studioSymbolQuery}`, tone: "secondary" }
              : { label: "04 예측 편향 실험", to: "/predict", tone: "secondary" }
          }
        />

        <section className="st-hero">
          <div className="st-hero-copy">
            <div className="st-hero-title">
              <h1>전략 스튜디오 및 예측 랩</h1>
              <span className="st-tag is-warn">{result?.dataSource ?? "SAMPLE"}</span>
              <span className="st-tag">No Look-Ahead</span>
              <span className="st-tag">Strict OOS</span>
            </div>
            <div className="st-hero-desc-group">
              <p>
                원하는 매매 규칙, 리스크 한도, 거래비용(bps), 예측 모델을 조합해 Walk-Forward 검증과 불확실성 밴드를 실험합니다.
              </p>
              <p>
                실계좌 주문은 실행하지 않으며, 만든 스펙은 JSON 또는 Python으로 내려받아 별도 로컬 KIS OpenAPI 환경으로 옮길 수 있습니다.
              </p>
            </div>
          </div>
          <Mascot pose="quant" width={104} />
        </section>

        <div className="st-layout">
          {/* 좌측 빌더 레일 */}
          <aside className="st-rail" aria-label="전략 규칙 설정">
            <div className="st-group">
              <h2>1. 대상 종목</h2>
              <div className="st-field">
                <select
                  className="st-select"
                  value={cfg.symbol}
                  onChange={e => handleSymbolChange(e.target.value)}
                  aria-label="시뮬레이션 종목 선택"
                >
                  {symbols.map(s => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.barCount}일, {s.dataSource})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="st-group">
              <h2>2. 매매봇 규칙</h2>
              <div className="st-field">
                <select
                  className="st-select"
                  value={cfg.strategyType}
                  onChange={e => setCfg(prev => ({ ...prev, strategyType: e.target.value as StrategyType }))}
                >
                  {STRATEGY_OPTS.map(o => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
                <p className="st-field-note">
                  {STRATEGY_OPTS.find(o => o.key === cfg.strategyType)?.desc}
                </p>
              </div>

              {cfg.strategyType === "MA_CROSS" && (
                <div className="st-field-grid">
                  <div className="st-field">
                    <label>단기 MA <span>{cfg.fastWindow}일</span></label>
                    <input className="st-input" type="number" min={3} max={30} value={cfg.fastWindow}
                      onChange={e => setCfg(p => ({ ...p, fastWindow: Number(e.target.value) }))} />
                  </div>
                  <div className="st-field">
                    <label>장기 MA <span>{cfg.slowWindow}일</span></label>
                    <input className="st-input" type="number" min={10} max={90} value={cfg.slowWindow}
                      onChange={e => setCfg(p => ({ ...p, slowWindow: Number(e.target.value) }))} />
                  </div>
                </div>
              )}

              {cfg.strategyType === "RSI_MEAN_REV" && (
                <>
                  <div className="st-field">
                    <label>RSI 기간 <span>{cfg.rsiPeriod}일</span></label>
                    <input className="st-input" type="number" min={5} max={30} value={cfg.rsiPeriod}
                      onChange={e => setCfg(p => ({ ...p, rsiPeriod: Number(e.target.value) }))} />
                  </div>
                  <div className="st-field-grid">
                    <div className="st-field">
                      <label>과매도</label>
                      <input className="st-input" type="number" min={15} max={45} value={cfg.rsiOversold}
                        onChange={e => setCfg(p => ({ ...p, rsiOversold: Number(e.target.value) }))} />
                    </div>
                    <div className="st-field">
                      <label>과매수</label>
                      <input className="st-input" type="number" min={55} max={85} value={cfg.rsiOverbought}
                        onChange={e => setCfg(p => ({ ...p, rsiOverbought: Number(e.target.value) }))} />
                    </div>
                  </div>
                </>
              )}

              {cfg.strategyType === "VOL_BREAKOUT" && (
                <div className="st-field">
                  <label>돌파 계수 k <span>{cfg.breakoutK.toFixed(2)}</span></label>
                  <input type="range" min={0.2} max={1.2} step={0.05} value={cfg.breakoutK}
                    onChange={e => setCfg(p => ({ ...p, breakoutK: Number(e.target.value) }))} />
                </div>
              )}

              {cfg.strategyType === "DUAL_MOMENTUM" && (
                <div className="st-field">
                  <label>모멘텀 룩백 <span>{cfg.momentumLookback}일</span></label>
                  <input className="st-input" type="number" min={5} max={60} value={cfg.momentumLookback}
                    onChange={e => setCfg(p => ({ ...p, momentumLookback: Number(e.target.value) }))} />
                </div>
              )}
            </div>

            <div className="st-group">
              <h2>3. 리스크 및 비용 가정</h2>
              <div className="st-field-grid">
                <div className="st-field">
                  <label>손절 %</label>
                  <input className="st-input" type="number" min={0} max={30} step={0.5} value={cfg.stopLossPct}
                    onChange={e => setCfg(p => ({ ...p, stopLossPct: Number(e.target.value) }))} />
                </div>
                <div className="st-field">
                  <label>익절 %</label>
                  <input className="st-input" type="number" min={0} max={80} step={1} value={cfg.takeProfitPct}
                    onChange={e => setCfg(p => ({ ...p, takeProfitPct: Number(e.target.value) }))} />
                </div>
                <div className="st-field">
                  <label>비용 (bps)</label>
                  <input className="st-input" type="number" min={0} max={100} step={1} value={cfg.feeBps}
                    onChange={e => setCfg(p => ({ ...p, feeBps: Number(e.target.value) }))} />
                </div>
                <div className="st-field">
                  <label>투입 비중 %</label>
                  <input className="st-input" type="number" min={10} max={100} step={10} value={cfg.positionPct}
                    onChange={e => setCfg(p => ({ ...p, positionPct: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="st-field">
                <label>학습 구간 비율 <span>{cfg.trainRatioPct}%</span></label>
                <input type="range" min={50} max={80} step={5} value={cfg.trainRatioPct}
                  onChange={e => setCfg(p => ({ ...p, trainRatioPct: Number(e.target.value) }))} />
              </div>
            </div>

            <div className="st-group">
              <h2>4. 차트 예측 모델</h2>
              <div className="st-field">
                <select
                  className="st-select"
                  value={cfg.forecastModel}
                  onChange={e => setCfg(p => ({ ...p, forecastModel: e.target.value as ForecastModel }))}
                >
                  {FORECAST_OPTS.map(o => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="st-field">
                <label>예측 기간 <span>{cfg.horizonDays}영업일</span></label>
                <input type="range" min={5} max={30} step={1} value={cfg.horizonDays}
                  onChange={e => setCfg(p => ({ ...p, horizonDays: Number(e.target.value) }))} />
              </div>
              <button type="button" className="st-btn is-primary" disabled={loading || !cfg.symbol} onClick={() => runSim(cfg)}>
                {loading ? "계산 중" : "시뮬레이션 실행"}
              </button>
            </div>

            <div className="st-group">
              <h2>내 저장 전략 ({savedRuns.length}/30)</h2>
              {!user ? (
                <p className="st-field-note">
                  <Link to="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>로그인</Link>하면 전략을 저장하고
                  커뮤니티에 공유할 수 있습니다.
                </p>
              ) : savedRuns.length === 0 ? (
                <p className="st-field-note">아직 저장한 전략이 없습니다.</p>
              ) : (
                <div className="st-saved-list">
                  {savedRuns.map(r => (
                    <div key={r.id} className="st-saved-item">
                      <div className="st-saved-top">
                        <strong>{r.name}</strong>
                        <span className="st-tag">{r.strategyLabel}</span>
                      </div>
                      <div className="st-saved-meta">
                        {r.symbolName} / {r.forecastLabel}
                      </div>
                      <div className="st-saved-actions">
                        <button type="button" className="st-link-btn" onClick={() => handleLoadRun(r)}>불러오기</button>
                        <button type="button" className="st-link-btn" onClick={() => navigate(`/community?shareRun=${encodeURIComponent(r.id)}`)}>
                          공유
                        </button>
                        <button type="button" className="st-link-btn" style={{ color: "var(--danger-text)" }} onClick={() => handleDeleteRun(r.id)}>
                          삭제
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* 우측 결과 및 차트 */}
          <section className="st-main">
            {error && <div className="st-callout is-danger">{error}</div>}
            {info && <div className="st-callout">{info}</div>}

            {!result ? (
              <div className="st-empty">
                시뮬레이션 결과를 준비하고 있습니다.
              </div>
            ) : (
              <>
                <div className="st-metrics">
                  <div className="st-metric">
                    <span>전략 총수익률 (비용 차감)</span>
                    <strong className={result.metrics.totalReturnPct >= 0 ? "is-up" : "is-down"}>
                      {fmtSigned(result.metrics.totalReturnPct)}
                    </strong>
                  </div>
                  <div className="st-metric">
                    <span>Buy & Hold 대비</span>
                    <strong className={result.metrics.excessReturnPct >= 0 ? "is-up" : "is-down"}>
                      {fmtSigned(result.metrics.excessReturnPct)}
                    </strong>
                  </div>
                  <div className="st-metric">
                    <span>최대 낙폭 (MDD)</span>
                    <strong className="is-down">{result.metrics.mddPct.toFixed(2)}%</strong>
                  </div>
                  <div className="st-metric">
                    <span>연환산 샤프 비율</span>
                    <strong>{result.metrics.sharpe.toFixed(2)}</strong>
                  </div>
                  <div className="st-metric">
                    <span>승률 (거래 {result.metrics.tradeCount}회)</span>
                    <strong>{result.metrics.winRatePct.toFixed(1)}%</strong>
                  </div>
                  <div className="st-metric">
                    <span>OOS 적중률 (기준선 {result.forecastMetrics.alwaysUpBaselinePct.toFixed(1)}%)</span>
                    <strong>{result.forecastMetrics.hitRatePct.toFixed(1)}%</strong>
                  </div>
                </div>

                <div className={`st-callout${result.metrics.overfitWarning ? " is-warn" : ""}`}>
                  <p>
                    <strong>{result.metrics.overfitWarning ? "과적합 및 표본 주의" : "검증 요약"}</strong>
                  </p>
                  <p>{result.metrics.overfitReason}</p>
                  <p className="st-callout-meta">
                    학습 {fmtSigned(result.metrics.inSampleReturnPct)} / 검증 OOS {fmtSigned(result.metrics.oosReturnPct)}
                  </p>
                </div>

                <div className="st-panel">
                  <div className="st-panel-head">
                    <h2>1. 자산 곡선 (초기값 100 기준, 체결 지연 t+1)</h2>
                    <div className="st-legend">
                      <span><i className="st-dot" style={{ background: "var(--primary)" }} />전략 (편도 {result.config.feeBps}bps)</span>
                      <span><i className="st-dot" style={{ background: "var(--text-faint)" }} />Buy & Hold</span>
                      <span>분리 기준일 {result.splitDate}</span>
                    </div>
                  </div>
                  <div className="st-svg-wrap">{equitySvg}</div>
                </div>

                <div className="st-panel">
                  <div className="st-panel-head">
                    <h2>2. 가격 및 매매 타점 ({result.symbolName})</h2>
                    <div className="st-legend">
                      <span><i className="st-dot" style={{ background: "var(--text)" }} />종가</span>
                      <span><i className="st-dot" style={{ background: "var(--up-text)" }} />단기 MA / 매수 ▲</span>
                      <span><i className="st-dot" style={{ background: "var(--down-text)" }} />장기 MA / 청산 ▼</span>
                    </div>
                  </div>
                  <div className="st-svg-wrap">{priceSvg}</div>
                </div>

                <div className="st-panel">
                  <div className="st-panel-head">
                    <h2>3. {result.forecastMetrics.modelLabel} 향후 {result.forecastMetrics.horizonDays}영업일 불확실성 밴드</h2>
                    <div className="st-legend">
                      <span>RMSE {result.forecastMetrics.oosRmsePct.toFixed(2)}%</span>
                      <span>MAE {result.forecastMetrics.oosMaePct.toFixed(2)}%</span>
                      <span>잔차 표준편차 {result.forecastMetrics.residualSigmaPct.toFixed(2)}%</span>
                    </div>
                  </div>
                  <div className="st-svg-wrap">{forecastSvg}</div>
                  <p className="st-panel-note">{result.forecastMetrics.honestyNote}</p>
                </div>

                <div className="st-panel">
                  <div className="st-panel-head">
                    <h2>최근 체결 내역 ({result.trades.length}건)</h2>
                  </div>
                  {result.trades.length === 0 ? (
                    <p className="st-empty-inline">선택한 조건에서 체결된 거래가 없습니다.</p>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table className="st-trades">
                        <thead>
                          <tr>
                            <th>일자</th>
                            <th>구분</th>
                            <th>가격</th>
                            <th>사유</th>
                            <th>거래 수익률</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.trades.slice(-12).reverse().map((tr, i) => (
                            <tr key={`${tr.date}-${i}`}>
                              <td>{tr.date}</td>
                              <td style={{ color: tr.side === "BUY" ? "var(--up-text)" : "var(--down-text)", fontWeight: 700 }}>
                                {tr.side === "BUY" ? "매수" : "청산"}
                              </td>
                              <td>{Math.round(tr.price).toLocaleString()}</td>
                              <td>{tr.reason}</td>
                              <td>{tr.returnPct !== null ? fmtSigned(tr.returnPct) : "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <p className="st-disclaimer">{result.disclaimer}</p>
                </div>

                <div className="st-toolbar-foot">
                  {user && (
                    <input
                      className="st-input"
                      style={{ maxWidth: 210 }}
                      placeholder="저장할 전략 이름 (선택)"
                      value={runName}
                      onChange={e => setRunName(e.target.value)}
                      maxLength={100}
                    />
                  )}
                  <button type="button" className="st-btn is-primary" onClick={handleSaveRun} disabled={!user}>
                    전략 저장
                  </button>
                  <button type="button" className="st-btn" onClick={handleSaveAndShare}>
                    커뮤니티에 공유
                  </button>
                  <button type="button" className="st-btn" onClick={() => setExportTab(t => (t === "JSON" ? "NONE" : "JSON"))}>
                    JSON 스펙
                  </button>
                  <button type="button" className="st-btn" onClick={() => setExportTab(t => (t === "PYTHON" ? "NONE" : "PYTHON"))}>
                    Python 코드
                  </button>
                  <Link
                    to={`/chart-lab${studioSymbolQuery}`}
                    className="st-btn"
                    style={{ textDecoration: "none" }}
                  >
                    이 종목 차트 작도 검증 →
                  </Link>
                </div>

                {exportTab !== "NONE" && (
                  <>
                    <div className="st-export-actions">
                      <button type="button" className="st-btn" onClick={copyExport}>클립보드 복사</button>
                      {exportTab === "JSON" && (
                        <button type="button" className="st-btn" onClick={downloadJson}>.json 다운로드</button>
                      )}
                    </div>
                    <pre className="st-code">{exportText}</pre>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
