import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import { api, type StudioEquityPoint, type StudioSymbolDto } from "../api/client";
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
    const p = JSON.parse(raw) as { played?: number; wins?: number; streak?: number };
    return { played: p.played ?? 0, wins: p.wins ?? 0, streak: p.streak ?? 0 };
  } catch {
    return { played: 0, wins: 0, streak: 0 };
  }
}

function fmtSigned(v: number, digits = 2): string {
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

function calcProductReturn(closes: number[], product: ProductChoice): number {
  if (closes.length < 2) return 0;
  let spot = 1;
  let lev2 = 1;
  let inv1 = 1;
  for (let i = 1; i < closes.length; i++) {
    const r = (closes[i] - closes[i - 1]) / Math.max(closes[i - 1], 1e-6);
    spot *= 1 + r;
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
  const [splitIdx, setSplitIdx] = useState(45);
  const [horizon, setHorizon] = useState(10);
  const [direction, setDirection] = useState<Direction>("UP");
  const [product, setProduct] = useState<ProductChoice>("SPOT_1X");
  const [showSma, setShowSma] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [stats, setStats] = useState(loadStats);
  const [loading, setLoading] = useState(false);

  // 파생 퀴즈 상태
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState<number | null>(null);
  const [simSwing, setSimSwing] = useState(10);
  const [simMovePt, setSimMovePt] = useState(-15);
  const [simExpiry, setSimExpiry] = useState(406);

  useEffect(() => {
    api.getStudioSymbols().then(res => setSymbols(res.items)).catch(() => setSymbols([]));
  }, []);

  const loadRound = useCallback(async (seedNum: number, list: StudioSymbolDto[]) => {
    if (list.length === 0) return;
    setLoading(true);
    setRevealed(false);
    try {
      const sym = list[seedNum % list.length];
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
      const maxStart = Math.max(0, res.series.length - 75);
      const start = (seedNum * 37) % Math.max(1, maxStart);
      const windowSlice = res.series.slice(start, start + 65);
      setSeries(windowSlice);
      setSplitIdx(Math.min(45, windowSlice.length - 16));
      setActualSymbolName(res.symbolName);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (symbols.length > 0) loadRound(roundSeed, symbols);
  }, [symbols, roundSeed, loadRound]);

  const outcome = useMemo(() => {
    if (series.length <= splitIdx + 2) return null;
    const endIdx = Math.min(series.length - 1, splitIdx + horizon);
    const slice = series.slice(splitIdx, endIdx + 1).map(p => p.close);
    const spotPct = ((slice[slice.length - 1] - slice[0]) / Math.max(slice[0], 1e-6)) * 100;
    const actualDir: Direction = spotPct > 1 ? "UP" : (spotPct < -1 ? "DOWN" : "FLAT");
    const won = actualDir === direction;
    const compare = PRODUCTS.map(p => ({ ...p, ret: calcProductReturn(slice, p.key) }));
    const pickedRet = compare.find(c => c.key === product)?.ret ?? 0;
    return { endIdx, spotPct, actualDir, won, compare, pickedRet };
  }, [series, splitIdx, horizon, direction, product]);

  const handleReveal = () => {
    if (!outcome || revealed) return;
    setRevealed(true);
    const next = {
      played: stats.played + 1,
      wins: stats.wins + (outcome.won ? 1 : 0),
      streak: outcome.won ? stats.streak + 1 : 0,
    };
    setStats(next);
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  // 미스터리 차트 SVG
  const arenaSvg = useMemo(() => {
    if (series.length < 10) return null;
    const endIdx = Math.min(series.length - 1, splitIdx + horizon);
    const fullVis = series.slice(0, endIdx + 1);
    const shownVis = revealed ? fullVis : series.slice(0, splitIdx + 1);
    const W = 720;
    const H = 290;
    const PAD = { l: 56, r: 20, t: 18, b: 28 };
    const vals = (revealed ? fullVis : shownVis).map(p => p.close);
    const minV = Math.min(...vals) * 0.985;
    const maxV = Math.max(...vals) * 1.015;
    const span = Math.max(maxV - minV, 1);
    const xOf = (i: number) => PAD.l + (i / Math.max(fullVis.length - 1, 1)) * (W - PAD.l - PAD.r);
    const yOf = (v: number) => PAD.t + (1 - (v - minV) / span) * (H - PAD.t - PAD.b);
    const splitX = xOf(splitIdx);

    const histPath = series.slice(0, splitIdx + 1).map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.close).toFixed(1)}`).join(" ");
    const revPath = revealed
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
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="미스터리 차트 예측 캔버스">
        <rect x={splitX} y={PAD.t} width={W - PAD.r - splitX} height={H - PAD.t - PAD.b} fill="var(--surface-soft)" opacity="0.7" />
        {[0, 0.5, 1].map(g => {
          const v = minV + span * g;
          const y = yOf(v);
          return (
            <g key={g}>
              <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="var(--border)" />
              <text x={PAD.l - 6} y={y + 3} textAnchor="end" fontSize="10" fill="var(--text-faint)">
                {revealed ? Math.round(v).toLocaleString() : `${((v / series[splitIdx].close) * 100).toFixed(0)}`}
              </text>
            </g>
          );
        })}
        <line x1={splitX} y1={PAD.t} x2={splitX} y2={H - PAD.b} stroke="var(--primary)" strokeDasharray="4 3" />
        {!revealed && (
          <text x={(splitX + W - PAD.r) / 2} y={H / 2} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text-faint)">
            ? 다음 {horizon}봉 숨김
          </text>
        )}
        {showSma && smaPts.length > 1 && (
          <path d={smaPath} fill="none" stroke="var(--warn-text)" strokeWidth="1.2" opacity="0.8" />
        )}
        <path d={histPath} fill="none" stroke="var(--text)" strokeWidth="2" />
        {revPath && (
          <path d={revPath} fill="none" stroke={outcome && outcome.spotPct >= 0 ? "var(--up-text)" : "var(--down-text)"} strokeWidth="2.4" />
        )}
        <text x={PAD.l} y={H - 8} fontSize="10" fill="var(--text-faint)">{revealed ? series[0].date : "T-45"}</text>
        <text x={splitX} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--text-muted)">{revealed ? series[splitIdx].date : "현재(T)"}</text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end" fontSize="10" fill="var(--text-faint)">{revealed ? series[endIdx].date : `T+${horizon}`}</text>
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

  return (
    <div className="app-page pd-shell">
      <Header />
      <main className="pd-body">
        <nav className="qt-subnav" aria-label="퀀트 랩 하위 이동">
          <Link to="/quant" className="qt-subnav-link">레짐 및 드리프트 모니터</Link>
          <Link to="/studio" className="qt-subnav-link">전략 스튜디오 및 예측 랩</Link>
          <Link to="/chart-lab" className="qt-subnav-link">차트 작도 랩</Link>
          <Link to="/predict" className="qt-subnav-link is-active">오를까요? 예측 챌린지</Link>
        </nav>

        <section className="pd-hero">
          <div className="pd-hero-copy">
            <div className="pd-hero-title">
              <h1>오를까요? 내릴까요? 예측 챌린지</h1>
              <span className="pd-tag is-warn">체험형 시뮬레이션</span>
              <span className="pd-tag">블라인드 No Look-Ahead</span>
            </div>
            <p className="pd-hero-desc">
              종목과 날짜를 가린 과거 차트를 보고 방향과 상품 구조(현물 1x, 레버리지 2x, 인버스 -1x, 옵션 체험)를 고른 뒤 결과를 공개합니다.
              단순 객관식이 아니라 직접 슬라이더를 움직여 파생상품 원리를 검증하는 사전교육 시뮬레이션 퀴즈도 함께 제공합니다.
            </p>
          </div>
          <Mascot pose="thinking" width={92} />
        </section>

        <div className="pd-modebar">
          <div className="pd-modes" role="tablist">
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
                <h2>{revealed ? `공개: ${actualSymbolName}` : `미스터리 종목 #${roundSeed}`}</h2>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className={`pd-btn${showSma ? " is-active" : ""}`} style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }} onClick={() => setShowSma(v => !v)}>
                    SMA 20
                  </button>
                  <button type="button" className="pd-btn" style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }} onClick={() => setRoundSeed(s => s + 1)}>
                    다음 차트
                  </button>
                </div>
              </div>
              <div className="pd-svg-box">
                {loading || !arenaSvg ? (
                  <div style={{ padding: 80, textAlign: "center", fontSize: 13, color: "var(--text-faint)" }}>차트를 불러오는 중입니다.</div>
                ) : arenaSvg}
              </div>

              {revealed && outcome && (
                <div className={`pd-result-box ${outcome.won ? "is-win" : "is-lose"}`}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <strong style={{ fontSize: 15 }}>
                      {outcome.won ? "예측 적중" : "예측 빗나감"} (실제 {fmtSigned(outcome.spotPct)}, {outcome.actualDir === "UP" ? "상승" : outcome.actualDir === "DOWN" ? "하락" : "횡보"})
                    </strong>
                    <span className="pd-tag">내 상품 수익률 {fmtSigned(outcome.pickedRet)}</span>
                  </div>
                  <div className="pd-bars">
                    {outcome.compare.map(c => {
                      const pctWidth = Math.min(100, Math.abs(c.ret) * 2.5);
                      return (
                        <div key={c.key} className="pd-bar-row">
                          <span style={{ fontWeight: c.key === product ? 800 : 500 }}>{c.label}</span>
                          <div className="pd-bar-track">
                            <div className={`pd-bar-fill ${c.ret >= 0 ? "is-up" : "is-down"}`} style={{ width: `${Math.max(4, pctWidth)}%` }} />
                          </div>
                          <strong style={{ textAlign: "right", color: c.ret >= 0 ? "var(--up-text)" : "var(--down-text)" }}>
                            {fmtSigned(c.ret)}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    일일 재조정 레버리지(2x)와 인버스(-1x)는 단순 배수와 다를 수 있으며, 옵션 매수 체험은 방향이 맞아도 프리미엄 비용을 넘어야 수익이 납니다.
                  </div>
                </div>
              )}
            </section>

            <aside className="pd-ctrl-pane">
              <div className="pd-block">
                <span className="pd-block-label">1. 방향 예측 (+1% / -1% 기준)</span>
                <div className="pd-dir-row">
                  <button type="button" className={`pd-btn is-up${direction === "UP" ? " is-active" : ""}`} disabled={revealed} onClick={() => setDirection("UP")}>오른다 ▲</button>
                  <button type="button" className={`pd-btn${direction === "FLAT" ? " is-active" : ""}`} disabled={revealed} onClick={() => setDirection("FLAT")}>횡보 →</button>
                  <button type="button" className={`pd-btn is-down${direction === "DOWN" ? " is-active" : ""}`} disabled={revealed} onClick={() => setDirection("DOWN")}>내린다 ▼</button>
                </div>
              </div>

              <div className="pd-block">
                <span className="pd-block-label">2. 보유 상품 구조 선택</span>
                <select className="pd-select" value={product} disabled={revealed} onChange={e => setProduct(e.target.value as ProductChoice)}>
                  {PRODUCTS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
                </select>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {PRODUCTS.find(p => p.key === product)?.desc}
                </span>
              </div>

              <div className="pd-block">
                <span className="pd-block-label">3. 확인 기간</span>
                <div className="pd-dir-row">
                  {[5, 10, 15].map(h => (
                    <button key={h} type="button" className={`pd-btn${horizon === h ? " is-active" : ""}`} disabled={revealed} onClick={() => setHorizon(h)}>
                      {h}봉 뒤
                    </button>
                  ))}
                </div>
              </div>

              <div className="pd-block">
                {!revealed ? (
                  <button type="button" className="pd-btn is-primary" disabled={!outcome} onClick={handleReveal}>
                    결과 공개 및 손익 비교
                  </button>
                ) : (
                  <button type="button" className="pd-btn is-primary" onClick={() => setRoundSeed(s => s + 1)}>
                    다음 미스터리 차트 도전
                  </button>
                )}
                <span style={{ fontSize: 11.5, color: "var(--text-faint)" }}>
                  과거 DB 예시 시세 기반 학습용 챌린지이며 실제 투자 권유나 수익 보장이 아닙니다.
                </span>
              </div>
            </aside>
          </div>
        ) : (
          <div className="pd-quiz-wrap">
            <aside className="pd-quiz-list">
              {QUIZ_MISSIONS.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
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
                <h2 style={{ marginTop: 8 }}>{curMission.title}</h2>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--text)", margin: "6px 0 0" }}>{curMission.question}</p>
              </div>

              {(curMission.id === "lev-drag" || curMission.id === "inv-sideways") && (
                <>
                  <label style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    실험: 하루 등락폭 <strong>+{simSwing}%</strong> 상승 후 다음 날 <strong>{dnPct.toFixed(2)}%</strong> 하락 (1x 원금 복귀)
                    <input type="range" min={3} max={25} value={simSwing} onChange={e => setSimSwing(Number(e.target.value))} style={{ width: "100%", marginTop: 6 }} />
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
                  <label style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    실험: KOSPI 200 지수 변동 <strong>{simMovePt > 0 ? "+" : ""}{simMovePt}pt</strong>
                    <input type="range" min={-30} max={30} value={simMovePt} onChange={e => setSimMovePt(Number(e.target.value))} style={{ width: "100%", marginTop: 6 }} />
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
                  <label style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    실험: 만기 지수 <strong>{simExpiry}pt</strong> (행사가 400pt, 프리미엄 10pt)
                    <input type="range" min={380} max={435} value={simExpiry} onChange={e => setSimExpiry(Number(e.target.value))} style={{ width: "100%", marginTop: 6 }} />
                  </label>
                  <div className="pd-sim-metrics">
                    <div><span>내재가치</span><strong>{Math.max(0, simExpiry - 400)} pt</strong></div>
                    <div><span>지불 프리미엄</span><strong>-10 pt</strong></div>
                    <div><span>최종 손익</span><strong style={{ color: callPayoff >= 0 ? "var(--up-text)" : "var(--down-text)" }}>{callPayoff > 0 ? "+" : ""}{callPayoff} pt</strong></div>
                  </div>
                </>
              )}

              <div className="pd-options">
                {curMission.options.map((opt, idx) => {
                  const picked = quizPick === idx;
                  const right = idx === curMission.answerIdx;
                  let extra = "";
                  if (quizPick !== null) {
                    if (right) extra = " is-active";
                  } else if (picked) {
                    extra = " is-active";
                  }
                  return (
                    <button key={opt} type="button" className={`pd-btn${extra}`} onClick={() => setQuizPick(idx)}>
                      {idx + 1}. {opt}
                    </button>
                  );
                })}
              </div>

              {quizPick !== null && (
                <div className={`pd-result-box ${quizPick === curMission.answerIdx ? "is-win" : "is-lose"}`}>
                  <strong>{quizPick === curMission.answerIdx ? "정답입니다" : "아쉽습니다. 다시 확인해 보세요"}</strong>
                  <span style={{ fontSize: 13, lineHeight: 1.55 }}>{curMission.explain}</span>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
