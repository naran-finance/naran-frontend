import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import { useMembership } from "../context/MembershipContext";
import { useCountUp, useRevealOnScroll } from "../hooks/useMotion";
import { ACADEMY_WORLDS, PRO_UNLOCK_XP, REGULATION_CARDS, type AcademyWorld } from "../content/securitiesAcademy";

type Mode = "WORLDS" | "SIM" | "REG";

function krw(value: number) {
  const rounded = Math.round(value);
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  return `${sign}${Math.abs(rounded).toLocaleString("ko-KR")}원`;
}

function FuturesSim() {
  const [mini, setMini] = useState(false);
  const [side, setSide] = useState<"LONG" | "SHORT">("LONG");
  const [entry, setEntry] = useState(400);
  const [current, setCurrent] = useState(404);
  const [contracts, setContracts] = useState(1);

  const multiplier = mini ? 50_000 : 250_000;
  const dir = side === "LONG" ? 1 : -1;
  const diff = current - entry;
  const pnl = diff * dir * multiplier * contracts;
  const notional = current * multiplier * contracts;
  const baseDeposit = 10_000_000;
  const pnlPctOnDeposit = (pnl / baseDeposit) * 100;

  return (
    <article className="academy-panel">
      <div className="academy-panel-head">
        <div>
          <h2>KOSPI 200 선물 손익 미니게임</h2>
          <p>일반 승수(25만 원) vs 미니 승수(5만 원)에서 1pt 움직임이 내 계좌에 미치는 크기를 직접 체험하세요.</p>
        </div>
        <span className="academy-badge is-free">FREE</span>
      </div>
      <div className="academy-sim-grid">
        <div className="academy-controls">
          <div className="academy-seg">
            <button type="button" className={`academy-mode-btn${!mini ? " is-active" : ""}`} onClick={() => setMini(false)}>일반 선물 (25만 원/pt)</button>
            <button type="button" className={`academy-mode-btn${mini ? " is-active" : ""}`} onClick={() => setMini(true)}>미니 선물 (5만 원/pt)</button>
          </div>
          <div className="academy-seg">
            <button type="button" className={`academy-mode-btn${side === "LONG" ? " is-active" : ""}`} onClick={() => setSide("LONG")}>매수 (상승 베팅)</button>
            <button type="button" className={`academy-mode-btn${side === "SHORT" ? " is-active" : ""}`} onClick={() => setSide("SHORT")}>매도 (하락 베팅)</button>
          </div>
          <div className="academy-control">
            <label htmlFor="fut-entry"><span>진입 지수</span><strong>{entry.toFixed(1)} pt</strong></label>
            <input id="fut-entry" type="range" min={300} max={500} step={0.5} value={entry} onChange={e => setEntry(Number(e.target.value))} />
          </div>
          <div className="academy-control">
            <label htmlFor="fut-cur"><span>현재/만기 지수</span><strong>{current.toFixed(1)} pt ({diff >= 0 ? "+" : ""}{diff.toFixed(1)})</strong></label>
            <input id="fut-cur" type="range" min={300} max={500} step={0.5} value={current} onChange={e => setCurrent(Number(e.target.value))} />
          </div>
          <div className="academy-control">
            <label htmlFor="fut-qty"><span>계약 수</span><strong>{contracts}계약</strong></label>
            <input id="fut-qty" type="range" min={1} max={10} step={1} value={contracts} onChange={e => setContracts(Number(e.target.value))} />
          </div>
        </div>

        <div className="academy-result-box">
          <span className="admin-kpi-label">평가 손익 (수수료 제외, 교육용 계산)</span>
          <div className={`academy-result-main ${pnl >= 0 ? "is-pos" : "is-neg"}`}>{krw(pnl)}</div>
          <p>
            1pt당 변동: <strong>{(multiplier * contracts).toLocaleString("ko-KR")}원</strong>, 명목 금액: <strong>{Math.round(notional).toLocaleString("ko-KR")}원</strong>
          </p>
          <p>
            개인 기본예탁금(1,000만 원) 대비 손익률: <strong>{pnlPctOnDeposit >= 0 ? "+" : ""}{pnlPctOnDeposit.toFixed(2)}%</strong>
          </p>
          {pnlPctOnDeposit <= -30 && (
            <div className="academy-warn">
              <p><strong>⚠️ 기본예탁금 1,000만 원 대비 손실 폭이 큽니다.</strong></p>
              <p>실제 선물에서는 유지증거금 미달 시 마진콜(추가증거금) 및 반대매매가 발생할 수 있습니다.</p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function OptionPayoffSim() {
  const { hasProAccess } = useMembership();
  const [optType, setOptType] = useState<"CALL" | "PUT">("CALL");
  const [position, setPosition] = useState<"BUY" | "SELL">("BUY");
  const [strike, setStrike] = useState(400);
  const [premium, setPremium] = useState(5);
  const [spot, setSpot] = useState(408);
  const multiplier = 250_000;

  const payoffAt = (s: number) => {
    const intrinsic = optType === "CALL" ? Math.max(0, s - strike) : Math.max(0, strike - s);
    return (position === "BUY" ? intrinsic - premium : premium - intrinsic) * multiplier;
  };

  const currentPnl = payoffAt(spot);
  const bep = optType === "CALL" ? strike + premium : strike - premium;
  const maxLossText =
    position === "BUY"
      ? `${(-premium * multiplier).toLocaleString("ko-KR")}원 (프리미엄 한정)`
      : optType === "CALL"
        ? "이론상 무제한 (상승 시 무한 손실)"
        : `${(-(strike - premium) * multiplier).toLocaleString("ko-KR")}원 (지수 0pt 가정)`;

  // SVG 그래프 좌표 계산 (360~440pt 범위)
  const xs = useMemo(() => Array.from({ length: 41 }, (_, i) => strike - 40 + i * 2), [strike]);
  const ys = xs.map(payoffAt);
  const maxAbs = Math.max(2_500_000, ...ys.map(v => Math.abs(v)));
  const w = 520;
  const h = 210;
  const pad = 28;
  const toX = (s: number) => pad + ((s - xs[0]) / (xs[xs.length - 1] - xs[0])) * (w - pad * 2);
  const toY = (v: number) => h / 2 - (v / maxAbs) * (h / 2 - pad);
  const line = xs.map((s, i) => `${i === 0 ? "M" : "L"}${toX(s).toFixed(1)},${toY(ys[i]).toFixed(1)}`).join(" ");
  const spotClamped = Math.max(xs[0], Math.min(xs[xs.length - 1], spot));

  return (
    <article className="academy-panel">
      <div className="academy-panel-head">
        <div>
          <h2>콜, 풋 옵션 만기 Payoff 그래프</h2>
          <p>행사가, 프리미엄을 움직이며 권리 매수(손실 제한)와 매도(기본예탁금 2,000만 원)의 손익 구조를 비교하세요.</p>
        </div>
        <span className={`academy-badge ${position === "SELL" ? "is-pro" : "is-free"}`}>
          {position === "SELL" ? "매도, PRO" : "매수, FREE"}
        </span>
      </div>

      <div className="academy-sim-grid">
        <div className="academy-controls">
          <div className="academy-seg">
            <button type="button" className={`academy-mode-btn${optType === "CALL" ? " is-active" : ""}`} onClick={() => setOptType("CALL")}>콜옵션 (살 권리)</button>
            <button type="button" className={`academy-mode-btn${optType === "PUT" ? " is-active" : ""}`} onClick={() => setOptType("PUT")}>풋옵션 (팔 권리)</button>
          </div>
          <div className="academy-seg">
            <button type="button" className={`academy-mode-btn${position === "BUY" ? " is-active" : ""}`} onClick={() => setPosition("BUY")}>매수 (손실 제한)</button>
            <button type="button" className={`academy-mode-btn${position === "SELL" ? " is-active" : ""}`} onClick={() => setPosition("SELL")}>매도 (위험 높음)</button>
          </div>
          <div className="academy-control">
            <label htmlFor="opt-strike"><span>행사가</span><strong>{strike} pt</strong></label>
            <input id="opt-strike" type="range" min={360} max={440} step={2.5} value={strike} onChange={e => setStrike(Number(e.target.value))} />
          </div>
          <div className="academy-control">
            <label htmlFor="opt-prem"><span>프리미엄</span><strong>{premium.toFixed(1)} pt ({(premium * multiplier).toLocaleString("ko-KR")}원)</strong></label>
            <input id="opt-prem" type="range" min={1} max={15} step={0.5} value={premium} onChange={e => setPremium(Number(e.target.value))} />
          </div>
          <div className="academy-control">
            <label htmlFor="opt-spot"><span>만기 지수 시뮬레이션</span><strong>{spot.toFixed(1)} pt</strong></label>
            <input id="opt-spot" type="range" min={360} max={440} step={1} value={spot} onChange={e => setSpot(Number(e.target.value))} />
          </div>
        </div>

        <div className="academy-result-box">
          {position === "SELL" && !hasProAccess ? (
            <div className="academy-lock-box">
              <h3>옵션 매도 리스크 심화 시뮬레이션 (PRO)</h3>
              <p>XP {PRO_UNLOCK_XP}점 달성 또는 멤버십 페이지의 무료 Pro 체험으로 바로 열 수 있습니다.</p>
              <Link to="/pricing" className="btn btn-primary">멤버십 안내 / 무료 체험</Link>
            </div>
          ) : (
            <>
              <svg className="payoff-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="옵션 만기 손익 그래프">
                <line x1={pad} y1={h / 2} x2={w - pad} y2={h / 2} stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
                <line x1={toX(strike)} y1={pad} x2={toX(strike)} y2={h - pad} stroke="var(--text-faint)" strokeWidth="1" strokeDasharray="3 3" />
                <path d={line} fill="none" stroke={currentPnl >= 0 ? "var(--up-text)" : "var(--down-text)"} strokeWidth="3" />
                <circle cx={toX(spotClamped)} cy={toY(currentPnl)} r="6" fill="var(--primary)" stroke="var(--surface)" strokeWidth="2" />
                <text x={toX(strike)} y={18} textAnchor="middle" fontSize="11" fill="var(--text-muted)">행사가 {strike}</text>
                <text x={pad} y={h - 8} fontSize="11" fill="var(--text-faint)">{xs[0]}</text>
                <text x={w - pad} y={h - 8} textAnchor="end" fontSize="11" fill="var(--text-faint)">{xs[xs.length - 1]}</text>
              </svg>
              <div className={`academy-result-main ${currentPnl >= 0 ? "is-pos" : "is-neg"}`}>{krw(currentPnl)}</div>
              <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>
                손익분기점(BEP): <strong>{bep.toFixed(1)} pt</strong>, 최대 손실: <strong>{maxLossText}</strong>
              </p>
              {position === "SELL" && (
                <div className="academy-warn">
                  ⚠️ 옵션 매도 포함 계좌는 기본예탁금 <strong>2,000만 원</strong>이 필요하며, 급변 장세에서 원금 초과 손실이 발생할 수 있습니다.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function LeverageDragGame() {
  const [history, setHistory] = useState<{ day: number; move: number; base: number; lev2: number }[]>([
    { day: 0, move: 0, base: 100, lev2: 100 },
  ]);
  const latest = history[history.length - 1];

  const applyMove = (movePct: number) => {
    if (history.length > 10) return;
    const r = movePct / 100;
    const nextBase = latest.base * (1 + r);
    const nextLev = Math.max(0, latest.lev2 * (1 + 2 * r));
    setHistory(prev => [...prev, { day: prev.length, move: movePct, base: nextBase, lev2: nextLev }]);
  };

  const reset = () => setHistory([{ day: 0, move: 0, base: 100, lev2: 100 }]);
  const gap = latest.lev2 - 100 - (latest.base - 100) * 2;

  return (
    <article className="academy-panel">
      <div className="academy-panel-head">
        <div>
          <h2>레버리지 2배 복리 녹음(Volatility Drag) 10일 게임</h2>
          <p>+5%와 -5%를 번갈아 10번 눌러 보세요.</p>
          <p>지수는 제자리 근처인데 2배 ETF는 왜 깎이는지 바로 보입니다.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-small" onClick={reset}>초기화</button>
      </div>
      <div className="academy-sim-grid">
        <div className="academy-controls">
          <div className="academy-seg">
            {[-10, -5, +5, +10].map(m => (
              <button
                key={m}
                type="button"
                className="btn btn-secondary btn-small"
                disabled={history.length > 10}
                onClick={() => applyMove(m)}
              >
                {m > 0 ? `하루 +${m}%` : `하루 ${m}%`}
              </button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--text-faint)" }}>
            진행: {history.length - 1} / 10거래일 (교육용 단순 일간 2배 가정, 보수, 괴리율 제외)
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {history.slice(1).map(item => (
              <span key={item.day} className={`academy-badge ${item.move >= 0 ? "is-pro" : ""}`}>
                D{item.day} {item.move > 0 ? `+${item.move}%` : `${item.move}%`}
              </span>
            ))}
          </div>
        </div>
        <div className="academy-result-box">
          <p style={{ margin: 0, fontSize: "14px", color: "var(--text-muted)" }}>
            원본 지수: <strong>{latest.base.toFixed(2)}</strong> ({(latest.base - 100 >= 0 ? "+" : "")}{(latest.base - 100).toFixed(2)}%)
          </p>
          <div className={`academy-result-main ${latest.lev2 >= 100 ? "is-pos" : "is-neg"}`}>
            2배 ETF: {latest.lev2.toFixed(2)} ({(latest.lev2 - 100 >= 0 ? "+" : "")}{(latest.lev2 - 100).toFixed(2)}%)
          </div>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--text-faint)" }}>
            단순 누적 2배 대비 차이(변동성 드래그): <strong>{gap >= 0 ? "+" : ""}{gap.toFixed(2)}%p</strong>
          </p>
        </div>
      </div>
    </article>
  );
}

function RegulationGame() {
  const { isRegAnswered, isRegCorrect, recordRegAnswer } = useMembership();

  return (
    <article className="academy-panel">
      <div className="academy-panel-head">
        <div>
          <h2>금감원, 자본시장법 판정 게임</h2>
          <p>실제 개발 아이디어 6가지를 보고 ‘합법적 공개 가능’인지 ‘인가, 주의 필요’인지 맞혀 보세요. (정답 시 +20 XP)</p>
        </div>
      </div>
      <div className="academy-reg-grid">
        {REGULATION_CARDS.map(card => {
          const answered = isRegAnswered(card.id);
          const correct = isRegCorrect(card.id);
          return (
            <div key={card.id} className="academy-reg-card">
              <div className="academy-world-top">
                <span className="academy-world-code">{card.category}</span>
                {answered && (
                  <span className={`academy-badge ${correct ? "is-free" : ""}`}>
                    {correct ? "정답!" : "복습 필요"}
                  </span>
                )}
              </div>
              <p>{card.scenario}</p>
              <div className="academy-reg-actions">
                <button
                  type="button"
                  className={`btn btn-small ${answered && card.isAllowed ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => recordRegAnswer(card.id, card.isAllowed === true, 20)}
                >
                  공개 가능
                </button>
                <button
                  type="button"
                  className={`btn btn-small ${answered && !card.isAllowed ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => recordRegAnswer(card.id, card.isAllowed === false, 20)}
                >
                  인가, 주의
                </button>
              </div>
              {answered && (
                <div className="academy-feedback">
                  <strong>{card.verdict}</strong>
                  <p>{card.reason}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}

function WorldPanel({ world }: { world: AcademyWorld }) {
  const { hasProAccess, isQuizCorrect, recordQuizAnswer, xp } = useMembership();
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const locked = world.tier === "PRO" && !hasProAccess;

  if (locked) {
    return (
      <article className="academy-panel">
        <div className="academy-lock-box">
          <h3>{world.code}. {world.title} (PRO 심화 트랙)</h3>
          <p>
            현재 XP: <strong>{xp} / {PRO_UNLOCK_XP} XP</strong>
          </p>
          <p>
            무료 퀴즈, 규제 판정 게임으로 {Math.max(0, PRO_UNLOCK_XP - xp)} XP만 더 모으거나 멤버십 페이지의 무료 Pro 체험 토글로 바로 열 수 있습니다.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/pricing" className="btn btn-primary">멤버십 안내 / 무료 Pro 체험</Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="academy-panel">
      <div className="academy-panel-head">
        <div>
          <h2>{world.code}. {world.title}</h2>
          <p>{world.subtitle}, 약 {world.estimatedMinutes}분</p>
        </div>
        <span className={`academy-badge ${world.tier === "PRO" ? "is-pro" : "is-free"}`}>
          {world.tier}
        </span>
      </div>

      <div className="academy-facts">
        {world.keyFacts.map(f => (
          <div key={f.label} className="academy-fact">
            <span>{f.label}</span>
            <strong>{f.value}</strong>
          </div>
        ))}
      </div>

      <div className="academy-editorial-concepts">
        {world.concepts.map((c, idx) => (
          <div key={c.heading} className="academy-editorial-col">
            <span className="academy-editorial-col-num">0{idx + 1}</span>
            <h4>{c.heading}</h4>
            <p>{c.body}</p>
          </div>
        ))}
      </div>

      <div className="academy-dev-note">
        <strong>개발자 관점 핵심:</strong> {world.developerNote}
      </div>

      <div className="academy-quiz-list">
        {world.quizzes.map((q, idx) => {
          const chosen = selectedChoices[q.id];
          const savedCorrect = isQuizCorrect(q.id);
          const revealed = chosen !== undefined || savedCorrect !== null;
          return (
            <div key={q.id} className="academy-quiz-card">
              <div className="academy-quiz-head">
                <span>Q{idx + 1}. {q.question}</span>
                <span className="academy-badge">+{q.xp} XP</span>
              </div>
              <div className="academy-options">
                {q.options.map((opt, optIdx) => {
                  let cls = "academy-opt";
                  if (revealed) {
                    if (optIdx === q.correctIndex) cls += " is-correct quiz-pop";
                    else if (optIdx === chosen) cls += " is-wrong quiz-shake";
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={cls}
                      onClick={() => {
                        setSelectedChoices(prev => ({ ...prev, [q.id]: optIdx }));
                        recordQuizAnswer(q.id, optIdx === q.correctIndex, q.xp);
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {revealed && (
                <div className="academy-feedback">
                  <strong>{chosen === q.correctIndex || savedCorrect ? "정답입니다!" : "해설을 확인하세요."}</strong>
                  <p>{q.explanation}</p>
                  <small>참고: {q.sourceLabel}</small>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}

/** 게임형 증권 아카데미(/academy): 금투협, 금융감독원, KRX 기초 제도 + 파생 손익 미니게임 + 개발자 로드맵. */
export default function AcademyPage() {
  const { xp, level, levelProgressPct, streak, badges, hasProAccess, xpUnlockedPro, resetProgress, isQuizCorrect } = useMembership();
  const [mode, setMode] = useState<Mode>("WORLDS");
  const [selectedWorldId, setSelectedWorldId] = useState(ACADEMY_WORLDS[0].id);
  const animatedXp = useCountUp(xp);
  useRevealOnScroll(`${mode}-${selectedWorldId}`);

  const selectedWorld = ACADEMY_WORLDS.find(w => w.id === selectedWorldId) ?? ACADEMY_WORLDS[0];

  return (
    <div className="app-page">
      <Header />
      <main className="academy-wrap">
        <section className="academy-hero">
          <div>
            <p className="editorial-kicker">금융투자협회, 금감원, KRX 기준 정리</p>
            <h1>증권 아카데미 — 게임으로 배우는 증권, ETF, 파생</h1>
            <p>
              ETF, 레버리지, KOSPI 200, 선물, 콜/풋 옵션, 거래소, 결제, 금감원 승인 경계까지 퀴즈와 미니게임으로 익힙니다.
            </p>
            <p>
              종목 추천, 매매 자문이 아닌 <strong>교육용 시뮬레이션</strong>이며, 무료 퀴즈로 <strong>{PRO_UNLOCK_XP} XP</strong>를 모으면 Pro 심화 탭도 자동 해금됩니다.
            </p>
            <div style={{ marginTop: "14px", display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
              <Link to="/academy/cert-lab" className="btn btn-primary">
                투자자산운용사 스터디 랩 바로가기 →
              </Link>
              <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                3과목 60문항 창작 OX, 응용 4지선다 및 오답 복습
              </span>
            </div>
          </div>
          <div className="academy-hero-mascot">
            <Mascot pose="reading" width={132} />
          </div>
        </section>

        <section className="academy-hud" aria-label="학습 진행 현황">
          <div className="academy-stat">
            <span>레벨 / 누적 XP</span>
            <strong>Lv.{level}, {animatedXp} XP</strong>
            <div className="academy-progress" aria-label={`레벨 진행률 ${levelProgressPct}%`}>
              <i style={{ width: `${levelProgressPct}%` }} />
            </div>
          </div>
          <div className="academy-stat">
            <span>연속 정답 콤보</span>
            <strong>{streak}연속</strong>
            <span className="admin-kpi-sub">콤보당 추가 +3~15 XP</span>
          </div>
          <div className="academy-stat">
            <span>현재 등급</span>
            <strong>{hasProAccess ? (xpUnlockedPro ? "PRO (XP 해금)" : "PRO (베타)") : "FREE"}</strong>
            <Link to="/pricing" style={{ fontSize: "13px", fontWeight: 700 }}>멤버십, 해금 보기 →</Link>
          </div>
          <div className="academy-stat">
            <span>획득 배지 ({badges.length})</span>
            <div className="academy-badges">
              {badges.length === 0 ? <span>퀴즈를 풀어 첫 배지를 받아 보세요</span> : badges.map(b => <span key={b} className="academy-badge">{b}</span>)}
            </div>
          </div>
        </section>

        <div className="academy-mode-tabs">
          <div role="tablist" aria-label="학습 모드" style={{ display: "contents" }}>
            <button type="button" role="tab" aria-selected={mode === "WORLDS"} className={`academy-mode-btn${mode === "WORLDS" ? " is-active" : ""}`} onClick={() => setMode("WORLDS")}>교과서 퀴즈 (5단계)</button>
            <button type="button" role="tab" aria-selected={mode === "SIM"} className={`academy-mode-btn${mode === "SIM" ? " is-active" : ""}`} onClick={() => setMode("SIM")}>선물, 옵션, 레버리지 미니게임</button>
            <button type="button" role="tab" aria-selected={mode === "REG"} className={`academy-mode-btn${mode === "REG" ? " is-active" : ""}`} onClick={() => setMode("REG")}>금감원 규제 판정 게임</button>
          </div>
          <Link to="/academy/cert-lab" className="academy-mode-btn" style={{ textDecoration: "none" }}>투자자산운용사 스터디 랩 →</Link>
          <Link to="/predict" className="academy-mode-btn" style={{ textDecoration: "none" }}>오를까요? 차트 예측 챌린지 →</Link>
          <button type="button" className="btn btn-secondary btn-small academy-reset-btn" onClick={resetProgress}>진행 초기화</button>
        </div>

        {mode === "WORLDS" && (
          <div className="panel-enter" key="worlds">
            <section className="academy-index" aria-label="학습 월드 목차" style={{ marginBottom: "20px" }}>
              {ACADEMY_WORLDS.map(world => {
                const cleared = world.quizzes.filter(q => isQuizCorrect(q.id) === true).length;
                const progressPct = Math.round((cleared / world.quizzes.length) * 100);
                const locked = world.tier === "PRO" && !hasProAccess;
                return (
                  <button
                    key={world.id}
                    type="button"
                    className={`academy-world-row${selectedWorldId === world.id ? " is-selected" : ""}`}
                    onClick={() => setSelectedWorldId(world.id)}
                  >
                    <span className="academy-world-num">{world.code}</span>
                    <span className="academy-world-main">
                      <strong>{world.title}</strong>
                      <span>{world.subtitle}</span>
                    </span>
                    <span className="academy-world-progress">
                      <span>{cleared} / {world.quizzes.length} 문항</span>
                      <span className="academy-progress"><i style={{ width: `${progressPct}%` }} /></span>
                    </span>
                    <span className={`academy-badge ${world.tier === "PRO" ? "is-pro" : "is-free"}`}>
                      {locked ? "PRO 잠금" : world.tier}
                    </span>
                  </button>
                );
              })}
            </section>
            <div key={selectedWorld.id} className="panel-enter">
              <WorldPanel world={selectedWorld} />
            </div>
          </div>
        )}

        {mode === "SIM" && (
          <div className="panel-enter" key="sim" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <FuturesSim />
            <OptionPayoffSim />
            <LeverageDragGame />
          </div>
        )}

        {mode === "REG" && (
          <div className="panel-enter" key="reg">
            <RegulationGame />
          </div>
        )}

        <AcademyNextBridge mode={mode} />
      </main>
      <SiteFooter />
    </div>
  );
}

function AcademyNextBridge({ mode }: { mode: Mode }) {
  const headline = mode === "SIM"
    ? "파생과 레버리지 구조를 익혔다면, 다음 실험으로 검증해 보세요"
    : "아카데미에서 배운 구조를 실전 실험실에 바로 적용해 보세요";
  return (
    <section className="academy-bridge" aria-labelledby="academy-bridge-title">
      <div className="academy-bridge-head">
        <span className="eyebrow">NEXT EXPERIMENT</span>
        <h2 id="academy-bridge-title">{headline}</h2>
      </div>
      <div className="academy-bridge-grid">
        <Link to="/predict" className="academy-bridge-card">
          <div className="academy-world-top">
            <span className="academy-badge is-free">방향 편향 점검</span>
            <span className="academy-world-code">PREDICT ARENA</span>
          </div>
          <strong>배운 구조로 방향 편향 테스트 →</strong>
          <p>현물 1x, 레버리지 2x, 인버스, 콜/풋 옵션을 선택해 실제 차트 구간의 손익과 판단 편향을 비교합니다.</p>
        </Link>
        <Link to="/chart-lab" className="academy-bridge-card">
          <div className="academy-world-top">
            <span className="academy-badge is-pro">작도 백테스트</span>
            <span className="academy-world-code">CHART LAB</span>
          </div>
          <strong>차트 작도 검증 →</strong>
          <p>추세선, 수평 지지와 저항, 목표가와 손절가를 직접 그려 과거 구간 승률과 손익비를 검증합니다.</p>
        </Link>
      </div>
    </section>
  );
}
