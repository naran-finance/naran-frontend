import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import LabSubnav from "../components/LabSubnav";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import {
  api,
  ApiError,
  type LabInsightSummaryResponse,
  type StudioEquityPoint,
  type StudioSymbolDto,
} from "../api/client";
import "../styles/studio.css";
import "../styles/predict.css";

type Mode = "ARENA" | "QUIZ";
type Direction = "UP" | "FLAT" | "DOWN";
type ProductChoice = "SPOT_1X" | "LEV_2X" | "INV_1X" | "CALL_OPT" | "PUT_OPT";

const PRODUCTS: { key: ProductChoice; label: string; desc: string }[] = [
  { key: "SPOT_1X", label: "현물 ETF (1x)", desc: "기초자산 일별 등락 그대로 반영" },
  { key: "LEV_2X", label: "레버리지 ETF (2x)", desc: "매일 2배 재조정 (횡보 시 변동성 잠식 발생)" },
  { key: "INV_1X", label: "인버스 ETF (-1x)", desc: "매일 -1배 재조정 (하락장 대응 구조)" },
  { key: "CALL_OPT", label: "콜옵션 매수(ATM)", desc: "프리미엄 3.5% 지불 가정, 만기 원금 대비 손익(최대 -100%)" },
  { key: "PUT_OPT", label: "풋옵션 매수(ATM)", desc: "프리미엄 3.5% 지불 가정, 만기 원금 대비 손익(최대 -100%)" },
];

const SCORE_KEY = "naran.predict.stats.v1";

function loadStats(): { played: number; wins: number; streak: number } {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    if (!raw) return { played: 0, wins: 0, streak: 0 };
    const p = JSON.parse(raw) as { played?: unknown; wins?: unknown; streak?: unknown };
    const played = typeof p.played === "number" && Number.isFinite(p.played) && p.played >= 0 ? Math.floor(p.played) : 0;
    const rawWins = typeof p.wins === "number" && Number.isFinite(p.wins) && p.wins >= 0 ? Math.floor(p.wins) : 0;
    const wins = Math.min(rawWins, played);
    const rawStreak = typeof p.streak === "number" && Number.isFinite(p.streak) && p.streak >= 0 ? Math.floor(p.streak) : 0;
    const streak = Math.min(rawStreak, wins);
    return { played, wins, streak };
  } catch {
    return { played: 0, wins: 0, streak: 0 };
  }
}

function fmtSigned(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return "-";
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean);
}

const PATTERN_LABELS: Record<string, string> = {
  DIRECTION_UP: "상승 예측 (오른다)",
  DIRECTION_FLAT: "횡보 예측 (횡보)",
  DIRECTION_DOWN: "하락 예측 (내린다)",
  STRUCTURE_SPOT_1X: "현물 ETF (1x)",
  STRUCTURE_LEV_2X: "레버리지 ETF (2x)",
  STRUCTURE_INV_1X: "인버스 ETF (-1x)",
  STRUCTURE_CALL_OPT: "콜옵션 매수",
  STRUCTURE_PUT_OPT: "풋옵션 매수",
};

function formatPatternLabel(key: string): string {
  return PATTERN_LABELS[key] ?? key.replace(/_/g, " ");
}

function fmtInsightPct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "-";
  return `${v.toFixed(digits)}%`;
}

function formatSourceTag(source: string): string {
  if (!source) return "예시 시세";
  const upper = source.toUpperCase();
  if (upper.includes("SAMPLE") || upper.includes("SYNTHETIC") || upper.includes("FIXTURE")) {
    return `예시 시세 (${source})`;
  }
  return `시뮬레이션 기준 데이터 (${source})`;
}

function calcProductReturn(closes: number[], product: ProductChoice): number {
  if (closes.length < 2) return 0;
  let spot = 1;
  let lev2 = 1;
  let inv1 = 1;
  for (let i = 1; i < closes.length; i++) {
    const prev = closes[i - 1];
    const curr = closes[i];
    if (!Number.isFinite(prev) || !Number.isFinite(curr) || prev <= 0) continue;
    const r = (curr - prev) / Math.max(prev, 1e-6);
    spot *= Math.max(0.01, 1 + r);
    lev2 *= Math.max(0.01, 1 + 2 * r);
    inv1 *= Math.max(0.01, 1 - r);
  }
  const totalPct = (spot - 1) * 100;
  const premiumPct = 3.5;
  switch (product) {
    case "SPOT_1X": return totalPct;
    case "LEV_2X": return (lev2 - 1) * 100;
    case "INV_1X": return (inv1 - 1) * 100;
    case "CALL_OPT": {
      const intrinsicPct = Math.max(0, totalPct);
      return ((intrinsicPct - premiumPct) / premiumPct) * 100;
    }
    case "PUT_OPT": {
      const intrinsicPct = Math.max(0, -totalPct);
      return ((intrinsicPct - premiumPct) / premiumPct) * 100;
    }
  }
}

interface QuizMission {
  id: string;
  title: string;
  subtitle: string;
  question: string;
  options: string[];
  answerIdx: number;
  explain: string;
}

const QUIZ_MISSIONS: QuizMission[] = [
  {
    id: "lev-drag",
    title: "Q1. 레버리지 2x 변동성 잠식",
    subtitle: "금투협 사전교육 핵심 원리",
    question: "기초지수가 첫날 +10% 상승 후 둘째 날 -9.09% 하락해 원금(0%)으로 돌아왔습니다. 2x 레버리지 ETF 누적 수익률은?",
    options: ["0.00% (똑같이 원금)", "+1.82% 이익", "약 -1.82% 손실", "약 -10.00% 손실"],
    answerIdx: 2,
    explain: "1x는 1.10 × 0.9091 = 1.00(0%)이지만, 2x는 첫날 1.20이 된 뒤 둘째 날 -18.18%를 맞아 1.20 × 0.8182 ≈ 0.9818(-1.82%)입니다. 변동폭을 키울수록 잠식이 커집니다.",
  },
  {
    id: "futures-mult",
    title: "Q2. KOSPI 200 선물 승수와 예탁금",
    subtitle: "선물 거래 기본 위험 체험",
    question: "일반 KOSPI 200 선물(1pt=25만 원)을 매수했다가 지수가 -15pt 하락하면 기본예탁금 1,000만 원 대비 손실은?",
    options: ["-75만 원 (-7.5%)", "-150만 원 (-15%)", "-375만 원 (-37.5%)", "-750만 원 (-75%)"],
    answerIdx: 2,
    explain: "-15pt × 25만 원 = -375만 원으로 기본예탁금 1,000만 원의 37.5%입니다. 미니 선물(1pt=5만 원)은 같은 움직임에서 -75만 원입니다.",
  },
  {
    id: "opt-breakeven",
    title: "Q3. 콜옵션 손익분기점 함정",
    subtitle: "방향이 맞아도 손실인 이유",
    question: "행사가 400인 콜옵션을 프리미엄 10pt에 매수했습니다. 만기 지수가 406pt로 올랐다면 결과는?",
    options: ["+6pt 수익", "+10pt 수익", "-4pt 손실", "-10pt 손실"],
    answerIdx: 2,
    explain: "방향은 맞았지만 내재가치 6pt(406-400)가 이미 낸 프리미엄 10pt보다 작아 순손익은 -4pt입니다. 손익분기점은 410pt입니다.",
  },
  {
    id: "inv-sideways",
    title: "Q4. 인버스 -1x 횡보장 손실",
    subtitle: "하락 베팅의 시간/변동성 비용",
    question: "시장이 +12% → -10.71%를 3회 반복해 제자리(0%)로 돌아왔을 때 -1x 인버스 ETF는?",
    options: ["0% 유지", "이익 전환", "원금보다 손실 누적", "원금 2배"],
    answerIdx: 2,
    explain: "일일 재조정 상품은 방향과 무관하게 크게 출렁일수록 복리 음의 드리프트가 누적됩니다. 단기 헤지 목적에 맞는지 확인하세요.",
  },
];

/** 오를까요? 내릴까요? 미스터리 차트 예측 아레나 + 파생 사전교육 시뮬레이션 퀴즈 (/predict). */
export default function PredictArenaPage() {
  const [mode, setMode] = useState<Mode>("ARENA");
  const [symbols, setSymbols] = useState<StudioSymbolDto[]>([]);
  const [roundSeed, setRoundSeed] = useState(1);
  const [series, setSeries] = useState<StudioEquityPoint[]>([]);
  const [actualSymbolName, setActualSymbolName] = useState("");
  const [dataSource, setDataSource] = useState("SAMPLE");
  const [splitIdx, setSplitIdx] = useState(45);
  const [horizon, setHorizon] = useState(10);
  const [direction, setDirection] = useState<Direction>("UP");
  const [product, setProduct] = useState<ProductChoice>("SPOT_1X");
  const [showSma, setShowSma] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState(loadStats);
  const [insightSummary, setInsightSummary] = useState<LabInsightSummaryResponse | null>(null);
  const [insightLoaded, setInsightLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reqSeqRef = useRef(0);
  const mountedRef = useRef(true);

  // 파생 퀴즈 상태
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState<number | null>(null);
  const [simSwing, setSimSwing] = useState(10);
  const [simMovePt, setSimMovePt] = useState(-15);
  const [simExpiry, setSimExpiry] = useState(406);

  useEffect(() => {
    mountedRef.current = true;
    api.getInsightSummary()
      .then(res => {
        if (!mountedRef.current) return;
        setInsightSummary(res);
        setInsightLoaded(true);
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setInsightSummary(null);
        setInsightLoaded(true);
      });
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadSymbols = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.getStudioSymbols();
      if (!mountedRef.current) return;
      const items = Array.isArray(res.items) ? res.items : [];
      setSymbols(items);
      if (items.length === 0) {
        setLoading(false);
        setLoadError("불러올 예시 종목 목록이 없습니다.");
      }
    } catch (e) {
      if (!mountedRef.current) return;
      setSymbols([]);
      setLoading(false);
      setLoadError(e instanceof ApiError ? e.message : "예시 종목 목록을 불러오지 못했습니다.");
    }
  }, []);

  useEffect(() => {
    loadSymbols();
  }, [loadSymbols]);

  const loadRound = useCallback(async (seedNum: number, list: StudioSymbolDto[]) => {
    if (list.length === 0) return;
    const reqId = ++reqSeqRef.current;
    setLoading(true);
    setLoadError(null);
    setRevealed(false);
    setSeries([]);
    setActualSymbolName("");
    try {
      const idx = Math.abs(seedNum) % list.length;
      const sym = list[idx];
      const res = await api.simulateStrategy({
        symbol: sym.code,
        strategyType: "MA_CROSS",
        forecastModel: "NAIVE_DRIFT",
        fastWindow: 5,
        slowWindow: 20,
        rsiPeriod: 14,
        rsiOversold: 30,
        rsiOverbought: 70,
        breakoutK: 0.5,
        momentumLookback: 20,
        stopLossPct: 0,
        takeProfitPct: 0,
        feeBps: 0,
        positionPct: 100,
        trainRatioPct: 70,
        horizonDays: 10,
      });
      if (!mountedRef.current || reqId !== reqSeqRef.current) return;
      const fullSeries = Array.isArray(res.series) ? res.series : [];
      if (fullSeries.length < 20) {
        setLoadError("이 예시 차트는 구간 길이가 부족합니다. 다음 차트를 눌러 주세요.");
        setDataSource(res.dataSource || sym.dataSource || "SAMPLE");
        return;
      }
      const maxStart = Math.max(0, fullSeries.length - 75);
      const start = (Math.abs(seedNum) * 37) % Math.max(1, maxStart);
      const windowSlice = fullSeries.slice(start, start + 65);
      if (windowSlice.length < 20) {
        setLoadError("이 예시 차트는 표시할 구간이 부족합니다. 다음 차트를 눌러 주세요.");
        setDataSource(res.dataSource || sym.dataSource || "SAMPLE");
        return;
      }
      const safeSplit = windowSlice.length >= 26
        ? Math.max(10, Math.min(45, windowSlice.length - 16))
        : Math.max(1, windowSlice.length - 6);
      setSeries(windowSlice);
      setSplitIdx(safeSplit);
      setActualSymbolName(res.symbolName || sym.name);
      setDataSource(res.dataSource || sym.dataSource || "SAMPLE");
    } catch (e) {
      if (!mountedRef.current || reqId !== reqSeqRef.current) return;
      setSeries([]);
      setActualSymbolName("");
      setLoadError(e instanceof ApiError ? e.message : "차트 시뮬레이션 데이터를 불러오지 못했습니다.");
    } finally {
      if (mountedRef.current && reqId === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (symbols.length > 0) loadRound(roundSeed, symbols);
  }, [symbols, roundSeed, loadRound]);

  const outcome = useMemo(() => {
    if (splitIdx < 0 || splitIdx >= series.length || series.length <= splitIdx + 2) return null;
    const endIdx = Math.min(series.length - 1, splitIdx + horizon);
    const slice = series.slice(splitIdx, endIdx + 1).map(p => p.close);
    if (slice.length < 2 || !Number.isFinite(slice[0]) || !Number.isFinite(slice[slice.length - 1])) return null;
    const baseClose = Math.max(slice[0], 1e-6);
    const spotPct = ((slice[slice.length - 1] - slice[0]) / baseClose) * 100;
    const actualDir: Direction = spotPct > 1 ? "UP" : (spotPct < -1 ? "DOWN" : "FLAT");
    const won = actualDir === direction;
    const compare = PRODUCTS.map(p => ({ ...p, ret: calcProductReturn(slice, p.key) }));
    const pickedRet = compare.find(c => c.key === product)?.ret ?? 0;
    return { endIdx, actualHorizon: Math.max(0, endIdx - splitIdx), spotPct, actualDir, won, compare, pickedRet };
  }, [series, splitIdx, horizon, direction, product]);

  const handleReveal = () => {
    if (!outcome || revealed) return;
    setRevealed(true);
    setStats(prev => {
      const next = {
        played: prev.played + 1,
        wins: prev.wins + (outcome.won ? 1 : 0),
        streak: outcome.won ? prev.streak + 1 : 0,
      };
      try { localStorage.setItem(SCORE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    void api.postInsightEvent({
      experimentType: "PREDICT_CHALLENGE",
      categoryKey: `DIRECTION_${direction}`,
      subKey: `STRUCTURE_${product}`,
      success: outcome.won,
    }).then(() => {
      api.getInsightSummary()
        .then(res => {
          if (mountedRef.current) {
            setInsightSummary(res);
            setInsightLoaded(true);
          }
        })
        .catch(() => { /* 백엔드 미응답 시 조용히 폴백 */ });
    });
  };

  // 미스터리 차트 SVG
  const arenaSvg = useMemo(() => {
    if (series.length < 10 || splitIdx < 1 || splitIdx >= series.length) return null;
    const endIdx = Math.min(series.length - 1, splitIdx + horizon);
    const actualHorizon = Math.max(0, endIdx - splitIdx);
    const fullVis = series.slice(0, endIdx + 1);
    const shownVis = revealed ? fullVis : series.slice(0, splitIdx + 1);
    const W = 720;
    const H = 290;
    const PAD = { l: 56, r: 20, t: 18, b: 28 };
    const vals = (revealed ? fullVis : shownVis).map(p => p.close).filter(Number.isFinite);
    if (vals.length === 0) return null;
    const minV = Math.min(...vals) * 0.985;
    const maxV = Math.max(...vals) * 1.015;
    const span = Math.max(maxV - minV, 1);
    const splitClose = Math.max(series[splitIdx].close, 1e-6);
    const xOf = (i: number) => PAD.l + (i / Math.max(fullVis.length - 1, 1)) * (W - PAD.l - PAD.r);
    const yOf = (v: number) => PAD.t + (1 - (v - minV) / span) * (H - PAD.t - PAD.b);
    const splitX = xOf(splitIdx);

    const histPath = series.slice(0, splitIdx + 1).map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.close).toFixed(1)}`).join(" ");
    const revPath = revealed && endIdx > splitIdx
      ? series.slice(splitIdx, endIdx + 1).map((p, i) => `${i === 0 ? "M" : "L"}${xOf(splitIdx + i).toFixed(1)},${yOf(p.close).toFixed(1)}`).join(" ")
      : null;

    const smaPts: { x: number; y: number }[] = [];
    for (let i = 19; i <= splitIdx; i++) {
      let s = 0;
      for (let k = i - 19; k <= i; k++) s += series[k].close;
      smaPts.push({ x: xOf(i), y: yOf(s / 20) });
    }
    const smaPath = smaPts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

    return (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="예시 시세 블라인드 예측 차트">
        <rect x={splitX} y={PAD.t} width={Math.max(0, W - PAD.r - splitX)} height={H - PAD.t - PAD.b} fill="var(--surface-soft)" opacity="0.7" />
        {[0, 0.5, 1].map(g => {
          const v = minV + span * g;
          const y = yOf(v);
          return (
            <g key={g}>
              <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="var(--border)" />
              <text x={PAD.l - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-faint)">
                {revealed ? Math.round(v).toLocaleString() : `${((v / splitClose) * 100).toFixed(0)}`}
              </text>
            </g>
          );
        })}
        <line x1={splitX} y1={PAD.t} x2={splitX} y2={H - PAD.b} stroke="var(--primary)" strokeDasharray="4 3" />
        {!revealed && (
          <text x={(splitX + W - PAD.r) / 2} y={H / 2} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text-faint)">
            ? 다음 {actualHorizon}봉 숨김
          </text>
        )}
        {showSma && smaPts.length > 1 && (
          <path d={smaPath} fill="none" stroke="var(--warn-text)" strokeWidth="1.2" opacity="0.8" />
        )}
        <path d={histPath} fill="none" stroke="var(--text)" strokeWidth="2" />
        {revPath && (
          <path d={revPath} fill="none" stroke={outcome && outcome.spotPct >= 0 ? "var(--up-text)" : "var(--down-text)"} strokeWidth="2.4" />
        )}
        <text x={PAD.l} y={H - 8} fontSize="10" fill="var(--text-faint)">{revealed ? series[0].date : `T-${splitIdx}`}</text>
        <text x={splitX} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--text-muted)">{revealed ? series[splitIdx].date : "현재(T)"}</text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end" fontSize="10" fill="var(--text-faint)">{revealed ? series[endIdx].date : `T+${actualHorizon}`}</text>
      </svg>
    );
  }, [series, splitIdx, horizon, revealed, showSma, outcome]);

  // Q1/Q4 실시간 변동성 잠식 계산
  const upF = 1 + simSwing / 100;
  const dnF = 1 / upF; // 정확히 원금 복귀하는 하락률
  const dnPct = (dnF - 1) * 100;
  const lev2RoundTrip = ((1 + 2 * (simSwing / 100)) * (1 + 2 * (dnPct / 100)) - 1) * 100;
  const inv1RoundTrip = ((1 - simSwing / 100) * (1 - dnPct / 100) - 1) * 100;
  const callPayoff = Math.max(0, simExpiry - 400) - 10;
  const curMission = QUIZ_MISSIONS[quizIdx];

  const isDerivativePick = product !== "SPOT_1X";
  const predictFlowHint = revealed && outcome
    ? !outcome.won && isDerivativePick
      ? "선택한 파생 및 레버리지 구조와 방향 예측이 어긋났습니다. 아카데미 파생 실험으로 구조를 점검하거나 전략 스튜디오로 검증하세요."
      : !outcome.won
        ? "직관적 방향 예측이 빗나갔습니다. 전략 스튜디오에서 정량 규칙과 거래비용 기준 백테스트로 검증해 보세요."
        : "방향 예측을 적중했습니다. 일관된 규칙으로 재현할 수 있는지 전략 스튜디오 또는 블라인드 차트 복기에서 검증하세요."
    : "4단계 예측 편향 실험으로 직관적 방향 베팅과 상품 구조(현물, 레버리지, 인버스, 옵션)별 손익 차이를 확인하세요.";

  const predictNextCta = revealed && outcome
    ? !outcome.won && isDerivativePick
      ? { label: "아카데미 파생 실험으로 확인 →", to: "/academy", tone: "primary" as const }
      : { label: "02 전략 스튜디오 규칙 검증 →", to: "/studio", tone: "primary" as const }
    : { label: "05 블라인드 차트 복기 →", to: "/replay", tone: "primary" as const };

  const predictSecondaryCta = revealed && outcome
    ? !outcome.won && isDerivativePick
      ? { label: "02 전략 스튜디오 검증", to: "/studio", tone: "secondary" as const }
      : { label: "아카데미 파생 실험", to: "/academy", tone: "secondary" as const }
    : { label: "아카데미 파생 실험", to: "/academy", tone: "secondary" as const };

  const predictTypeSummary = useMemo(
    () => insightSummary?.byType.find(item => item.experimentType === "PREDICT_CHALLENGE") ?? null,
    [insightSummary],
  );
  const insightThreshold = insightSummary?.minSampleThreshold && insightSummary.minSampleThreshold > 0
    ? insightSummary.minSampleThreshold
    : 30;
  const sampleSufficient = Boolean(
    insightSummary && insightSummary.sampleSufficient && insightSummary.totalExperiments >= insightThreshold,
  );
  const topPatterns = predictTypeSummary?.topPatterns ?? [];
  const maxPatternCount = topPatterns.reduce((acc, item) => Math.max(acc, item.count), 1);
  const localWinRateText = stats.played > 0 ? `${Math.round((stats.wins / stats.played) * 100)}%` : "-";

  return (
    <div className="app-page pd-shell">
      <Header />
      <main className="pd-body">
        <LabSubnav
          active="predict"
          flowHint={predictFlowHint}
          nextCta={predictNextCta}
          secondaryCta={predictSecondaryCta}
        />

        <section className="pd-hero">
          <div className="pd-hero-copy">
            <div className="pd-hero-title">
              <h1>오를까요? 내릴까요? 예측 챌린지</h1>
              <span className="pd-tag is-warn">{formatSourceTag(dataSource)}</span>
              <span className="pd-tag">블라인드 시뮬레이션</span>
            </div>
            <div className="pd-hero-desc-group">
              <p>
                종목과 날짜를 가린 예시 시세(시뮬레이션용 샘플) 차트를 보고 방향과 상품 구조(현물 1x, 레버리지 2x, 인버스 -1x, 옵션 체험)를 고른 뒤 결과를 공개합니다.
              </p>
              <p>
                단순 객관식이 아니라 직접 슬라이더를 움직여 파생상품 원리를 검증하는 사전교육 시뮬레이션 퀴즈도 함께 제공합니다.
              </p>
            </div>
          </div>
          <Mascot pose="thinking" width={92} />
        </section>

        <div className="pd-modebar">
          <div className="pd-modes" role="tablist" aria-label="예측 챌린지 모드 선택">
            <button type="button" role="tab" aria-selected={mode === "ARENA"} className={`pd-mode-btn${mode === "ARENA" ? " is-active" : ""}`} onClick={() => setMode("ARENA")}>
              오를까요? 내릴까요?
            </button>
            <button type="button" role="tab" aria-selected={mode === "QUIZ"} className={`pd-mode-btn${mode === "QUIZ" ? " is-active" : ""}`} onClick={() => setMode("QUIZ")}>
              파생 사전교육 시뮬레이션 퀴즈
            </button>
          </div>
          <div className="pd-stats">
            <span>누적 <strong>{stats.played}회</strong></span>
            <span>적중률 <strong>{stats.played > 0 ? ((stats.wins / stats.played) * 100).toFixed(0) : 0}%</strong></span>
            <span>연속 <strong>{stats.streak}회</strong></span>
          </div>
        </div>

        {mode === "ARENA" ? (
          <div className="pd-grid">
            <section className="pd-chart-pane">
              <div className="pd-chart-head">
                <h2>{revealed ? `공개: ${actualSymbolName} (${dataSource})` : `미스터리 예시 차트 #${roundSeed}`}</h2>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    aria-pressed={showSma}
                    className={`pd-btn${showSma ? " is-active" : ""}`}
                    style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}
                    onClick={() => setShowSma(v => !v)}
                  >
                    SMA 20
                  </button>
                  <button type="button" className="pd-btn" style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }} onClick={() => setRoundSeed(s => s + 1)}>
                    다음 차트
                  </button>
                </div>
              </div>
              <div className="pd-svg-box">
                {loading ? (
                  <div className="pd-empty">예시 차트를 불러오는 중입니다.</div>
                ) : loadError ? (
                  <div className="pd-result-box is-lose" role="alert" style={{ margin: "24px 8px", textAlign: "center", alignItems: "center" }}>
                    <strong style={{ fontSize: 13.5 }}>{loadError}</strong>
                    <button type="button" className="pd-btn" onClick={() => {
                      if (symbols.length > 0) loadRound(roundSeed, symbols);
                      else loadSymbols();
                    }}>
                      다시 불러오기
                    </button>
                  </div>
                ) : !arenaSvg ? (
                  <div className="pd-empty">표시할 예시 차트 데이터가 없습니다.</div>
                ) : arenaSvg}
              </div>

              {revealed && outcome && (
                <div className={`pd-result-box ${outcome.won ? "is-win" : "is-lose"}`} role="status" aria-live="polite">
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <strong style={{ fontSize: 15 }}>
                      {outcome.won ? "예측 적중" : "예측 빗나감"} (구간 등락률 {fmtSigned(outcome.spotPct)}, {outcome.actualDir === "UP" ? "상승" : outcome.actualDir === "DOWN" ? "하락" : "횡보"})
                    </strong>
                    <span className="pd-tag">내 상품 수익률 {fmtSigned(outcome.pickedRet)}</span>
                  </div>
                  <div className="pd-bars">
                    {outcome.compare.map(c => {
                      const pctWidth = Math.min(100, Math.abs(c.ret) * 2.5);
                      const barTone = c.ret > 0 ? "is-up" : (c.ret < 0 ? "is-down" : "");
                      return (
                        <div key={c.key} className="pd-bar-row">
                          <span style={{ fontWeight: c.key === product ? 800 : 500 }}>{c.label}</span>
                          <div className="pd-bar-track">
                            <div className={`pd-bar-fill ${barTone}`} style={{ width: `${pctWidth === 0 ? 0 : Math.max(4, pctWidth)}%` }} />
                          </div>
                          <strong style={{ textAlign: "right", color: c.ret > 0 ? "var(--up-text)" : (c.ret < 0 ? "var(--down-text)" : "var(--text-muted)") }}>
                            {fmtSigned(c.ret)}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                  <div className="pd-result-note">
                    <p>일일 재조정 레버리지(2x)와 인버스(-1x)는 단순 배수와 다를 수 있습니다.</p>
                    <p>옵션 매수 체험은 방향이 맞아도 프리미엄 비용을 넘어야 수익이 납니다.</p>
                  </div>
                  <div className="pd-next-actions">
                    {(isDerivativePick || !outcome.won) && (
                      <button type="button" className="pd-btn" onClick={() => setMode("QUIZ")}>
                        파생 사전교육 퀴즈로 원리 점검
                      </button>
                    )}
                    <Link to="/academy" className={`pd-btn${!outcome.won && isDerivativePick ? " is-primary" : ""}`}>
                      아카데미 파생 실험 →
                    </Link>
                    <Link to="/studio" className={`pd-btn${outcome.won || !isDerivativePick ? " is-primary" : ""}`}>
                      전략 스튜디오에서 규칙 검증 →
                    </Link>
                    <Link to="/replay" className="pd-btn">
                      블라인드 차트 복기 →
                    </Link>
                  </div>
                </div>
              )}
            </section>

            <aside className="pd-ctrl-pane">
              <div className="pd-block">
                <span className="pd-block-label">1. 방향 예측 (+1% / -1% 기준)</span>
                <div className="pd-dir-row" role="group" aria-label="방향 예측 선택">
                  <button type="button" aria-pressed={direction === "UP"} className={`pd-btn is-up${direction === "UP" ? " is-active" : ""}`} disabled={revealed} onClick={() => setDirection("UP")}>오른다 ▲</button>
                  <button type="button" aria-pressed={direction === "FLAT"} className={`pd-btn${direction === "FLAT" ? " is-active" : ""}`} disabled={revealed} onClick={() => setDirection("FLAT")}>횡보 →</button>
                  <button type="button" aria-pressed={direction === "DOWN"} className={`pd-btn is-down${direction === "DOWN" ? " is-active" : ""}`} disabled={revealed} onClick={() => setDirection("DOWN")}>내린다 ▼</button>
                </div>
              </div>

              <div className="pd-block">
                <span className="pd-block-label">2. 보유 상품 구조 선택</span>
                <select className="pd-select" aria-label="보유 상품 구조 선택" value={product} disabled={revealed} onChange={e => setProduct(e.target.value as ProductChoice)}>
                  {PRODUCTS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
                </select>
                <p className="pd-note">
                  {PRODUCTS.find(p => p.key === product)?.desc}
                </p>
              </div>

              <div className="pd-block">
                <span className="pd-block-label">3. 확인 기간</span>
                <div className="pd-dir-row" role="group" aria-label="확인 기간 선택">
                  {[5, 10, 15].map(h => (
                    <button key={h} type="button" aria-pressed={horizon === h} className={`pd-btn${horizon === h ? " is-active" : ""}`} disabled={revealed} onClick={() => setHorizon(h)}>
                      {h}봉 뒤
                    </button>
                  ))}
                </div>
              </div>

              <div className="pd-block">
                {!revealed ? (
                  <button type="button" className="pd-btn is-primary" disabled={!outcome || loading} onClick={handleReveal}>
                    결과 공개 및 손익 비교
                  </button>
                ) : (
                  <button type="button" className="pd-btn is-primary" onClick={() => setRoundSeed(s => s + 1)}>
                    다음 미스터리 차트 도전
                  </button>
                )}
                <div className="pd-disclaimer-group">
                  <p>예시 시세(시뮬레이션 샘플) 기반 학습용 챌린지입니다.</p>
                  <p>실제 시장 성과와 다를 수 있으며 투자 권유나 수익 보장이 아닙니다.</p>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="pd-quiz-wrap">
            <aside className="pd-quiz-list" aria-label="퀴즈 문항 목록">
              {QUIZ_MISSIONS.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  aria-current={quizIdx === idx ? "true" : undefined}
                  className={`pd-quiz-item${quizIdx === idx ? " is-active" : ""}`}
                  onClick={() => { setQuizIdx(idx); setQuizPick(null); }}
                >
                  <strong>{m.title}</strong>
                  <span>{m.subtitle}</span>
                </button>
              ))}
            </aside>

            <section className="pd-quiz-stage">
              <div>
                <span className="pd-tag is-warn">{curMission.subtitle}</span>
                <h2 style={{ marginTop: 10 }}>{curMission.title}</h2>
                <p className="pd-quiz-question">{curMission.question}</p>
              </div>

              {(curMission.id === "lev-drag" || curMission.id === "inv-sideways") && (
                <>
                  <label className="pd-sim-control">
                    실험: 하루 등락폭 <strong>+{simSwing}%</strong> 상승 후 다음 날 <strong>{dnPct.toFixed(2)}%</strong> 하락 (1x 원금 복귀)
                    <input type="range" aria-label="하루 등락폭 조절" min={3} max={25} value={simSwing} onChange={e => setSimSwing(Number(e.target.value))} style={{ width: "100%", marginTop: 8 }} />
                  </label>
                  <div className="pd-sim-metrics">
                    <div><span>현물 1x 누적</span><strong>0.00%</strong></div>
                    <div><span>레버리지 2x 누적</span><strong style={{ color: "var(--down-text)" }}>{fmtSigned(lev2RoundTrip)}</strong></div>
                    <div><span>인버스 -1x 누적</span><strong style={{ color: "var(--down-text)" }}>{fmtSigned(inv1RoundTrip)}</strong></div>
                  </div>
                </>
              )}

              {curMission.id === "futures-mult" && (
                <>
                  <label className="pd-sim-control">
                    실험: KOSPI 200 지수 변동 <strong>{simMovePt > 0 ? "+" : ""}{simMovePt}pt</strong>
                    <input type="range" aria-label="KOSPI 200 지수 변동 조절" min={-30} max={30} value={simMovePt} onChange={e => setSimMovePt(Number(e.target.value))} style={{ width: "100%", marginTop: 8 }} />
                  </label>
                  <div className="pd-sim-metrics">
                    <div><span>일반 선물 (25만/pt)</span><strong style={{ color: simMovePt >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{(simMovePt * 25).toLocaleString()}만 원</strong></div>
                    <div><span>미니 선물 (5만/pt)</span><strong style={{ color: simMovePt >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{(simMovePt * 5).toLocaleString()}만 원</strong></div>
                    <div><span>예탁금 1,000만 대비(일반)</span><strong>{fmtSigned((simMovePt * 25) / 10, 1)}</strong></div>
                  </div>
                </>
              )}

              {curMission.id === "opt-breakeven" && (
                <>
                  <label className="pd-sim-control">
                    실험: 만기 지수 <strong>{simExpiry}pt</strong> (행사가 400pt, 프리미엄 10pt)
                    <input type="range" aria-label="만기 지수 조절" min={380} max={435} value={simExpiry} onChange={e => setSimExpiry(Number(e.target.value))} style={{ width: "100%", marginTop: 8 }} />
                  </label>
                  <div className="pd-sim-metrics">
                    <div><span>내재가치</span><strong>{Math.max(0, simExpiry - 400)} pt</strong></div>
                    <div><span>지불 프리미엄</span><strong>-10 pt</strong></div>
                    <div><span>최종 손익</span><strong style={{ color: callPayoff >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{callPayoff > 0 ? "+" : ""}{callPayoff} pt</strong></div>
                  </div>
                </>
              )}

              <div className="pd-options" role="group" aria-label="퀴즈 보기 선택">
                {curMission.options.map((opt, idx) => {
                  const picked = quizPick === idx;
                  const right = idx === curMission.answerIdx;
                  let extra = "";
                  if (quizPick !== null) {
                    if (right) extra = " is-right";
                    else if (picked) extra = " is-wrong";
                  }
                  return (
                    <button key={opt} type="button" aria-pressed={picked} className={`pd-btn${extra}`} onClick={() => setQuizPick(idx)}>
                      {idx + 1}. {opt}
                    </button>
                  );
                })}
              </div>

              {quizPick !== null && (
                <div className={`pd-result-box ${quizPick === curMission.answerIdx ? "is-win" : "is-lose"}`} role="status" aria-live="polite">
                  <strong>{quizPick === curMission.answerIdx ? "정답입니다" : "아쉽습니다. 다시 확인해 보세요"}</strong>
                  <div className="pd-result-note">
                    {splitSentences(curMission.explain).map(line => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        <section className="pd-insight-panel" aria-label="실험실 누적 편향 리포트">
          <div className="pd-insight-head">
            <div className="pd-insight-head-title">
              <h2>실험실 누적 편향 리포트 (암묵지→형식지)</h2>
              {insightSummary ? (
                <span className={`pd-tag ${sampleSufficient ? "is-good" : "is-warn"}`}>
                  {sampleSufficient ? `표본 충족 (${insightSummary.totalExperiments.toLocaleString("ko-KR")}건)` : "참고용 초기 표본"}
                </span>
              ) : (
                <span className="pd-tag is-warn">참고용 초기 표본</span>
              )}
              <span className="pd-tag">표본 기준 {insightThreshold}건</span>
            </div>
            <Link to="/quant" className="pd-btn" style={{ minHeight: 30, fontSize: 12 }}>
              전체 실험실 현황 (Quant Lab) →
            </Link>
          </div>

          {insightSummary ? (
            <>
              <div className="pd-insight-metrics">
                <div className="pd-insight-metric">
                  <span>전체 실험실 누적</span>
                  <strong>{insightSummary.totalExperiments.toLocaleString("ko-KR")}건</strong>
                  <small>4개 실험실 익명 합산</small>
                </div>
                <div className="pd-insight-metric">
                  <span>예측 챌린지 표본</span>
                  <strong>{(predictTypeSummary?.totalCount ?? 0).toLocaleString("ko-KR")}건</strong>
                  <small>{predictTypeSummary?.label ?? "예측 편향 실험"}</small>
                </div>
                <div className="pd-insight-metric">
                  <span>누적 예측 적중률</span>
                  <strong>{fmtInsightPct(predictTypeSummary?.successRatePct)}</strong>
                  <small>무작위 기대치 대비 편향 점검</small>
                </div>
                <div className="pd-insight-metric">
                  <span>내 브라우저 적중률</span>
                  <strong>{localWinRateText}</strong>
                  <small>도전 {stats.played.toLocaleString("ko-KR")}회 / 연속 {stats.streak}회</small>
                </div>
              </div>

              {topPatterns.length > 0 ? (
                <div className="pd-insight-list">
                  {topPatterns.map(pat => {
                    const widthPct = Math.max(6, Math.min(100, (pat.count / maxPatternCount) * 100));
                    return (
                      <div key={pat.key} className="pd-insight-row">
                        <span className="pd-insight-label" title={pat.key}>{formatPatternLabel(pat.key)}</span>
                        <div className="pd-insight-track">
                          <div className="pd-insight-fill" style={{ width: `${widthPct}%` }} />
                        </div>
                        <span className="pd-insight-stat">
                          {pat.count.toLocaleString("ko-KR")}건 / 적중 {fmtInsightPct(pat.successRatePct, 0)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="pd-insight-list">
                  <p className="pd-note">
                    아직 서버에 집계된 예측 선택 패턴이 없습니다. 위 차트에서 결과 공개 및 손익 비교를 누르면 익명 패턴이 이곳에 누적됩니다.
                  </p>
                </div>
              )}

              <div className="pd-insight-foot">
                <p>
                  {insightSummary.notice || "개인 식별 정보 없이 실험 선택과 결과만 익명으로 집계합니다. 초기 표본 구간에서는 경향 참고용으로만 활용하세요."}
                </p>
                <span>암묵적 직관을 데이터로 검증하는 학습 리포트</span>
              </div>
            </>
          ) : (
            <div className="pd-insight-foot">
              <p>
                {insightLoaded
                  ? `공용 인사이트 서버 응답이 없어 현재 기기 기록 기준으로 표시합니다. (도전 ${stats.played.toLocaleString("ko-KR")}회, 적중률 ${localWinRateText}, 연속 ${stats.streak}회)`
                  : "실험실 누적 편향 리포트를 불러오는 중입니다."}
              </p>
              <span>백엔드 연결 시 자동 동기화</span>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
