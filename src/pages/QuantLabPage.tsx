import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import { Skeleton } from "../components/Skeleton";
import Mascot from "../components/platform/Mascot";
import {
  api,
  ApiError,
  type LabInsightSummaryResponse,
  type QuantFactorDto,
  type QuantOverviewResponse,
} from "../api/client";
import "../styles/quant.css";
import LabSubnav from "../components/LabSubnav";
import "../styles/studio.css";

type ViewMode = "ALL" | "REGIME" | "DRIFT" | "FACTORS";

const REGIME_LABEL: Record<string, string> = {
  NORMAL: "정상",
  CAUTION: "주의",
  HIGH_RISK: "위험",
};

const DRIFT_LABEL: Record<string, string> = {
  STABLE: "안정",
  WARN: "주의",
  DRIFT: "드리프트",
};

function regimeTagCls(lvl: string | undefined): string {
  if (lvl === "HIGH_RISK") return "is-danger";
  if (lvl === "CAUTION") return "is-warn";
  return "is-good";
}

function driftTagCls(st: string): string {
  if (st === "DRIFT") return "is-danger";
  if (st === "WARN") return "is-warn";
  return "is-good";
}

function fmtPct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "-";
  return `${(v * 100).toFixed(digits)}%`;
}

function fmtNum(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "-";
  return v.toFixed(digits);
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean);
}

const INSIGHT_KEY_LABELS: Record<string, string> = {
  DIRECTION_UP: "상승 예측",
  DIRECTION_FLAT: "횡보 예측",
  DIRECTION_DOWN: "하락 예측",
  STRUCTURE_SPOT_1X: "현물 1x",
  STRUCTURE_LEV_2X: "레버리지 2x",
  STRUCTURE_INV_1X: "인버스 -1x",
  STRUCTURE_CALL_OPT: "콜옵션",
  STRUCTURE_PUT_OPT: "풋옵션",
  STRATEGY_MA_CROSS: "이동평균 크로스",
  STRATEGY_RSI_MEAN_REV: "RSI 평균회귀",
  STRATEGY_VOL_BREAKOUT: "변동성 돌파",
  STRATEGY_DUAL_MOMENTUM: "듀얼 모멘텀",
  DRAWING_TRENDLINE: "빗각 / 추세선",
  DRAWING_HORIZONTAL: "수평 지지/저항",
  DRAWING_FIBONACCI: "피보나치 되돌림",
  DRAWING_ENTRY_LONG: "매수 타점",
  DRAWING_TAKE_PROFIT: "목표가",
  DRAWING_STOP_LOSS: "손절가",
};

function formatInsightKey(key: string): string {
  return INSIGHT_KEY_LABELS[key] ?? key.replace(/_/g, " ");
}

function fmtInsightPct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "-";
  return `${v.toFixed(digits)}%`;
}

/** Quant Lab (/quant) — 평면 1px 헤어라인 기반 터미널 워크벤치 (카드 박스 스택 배제). */
export default function QuantLabPage() {
  const [data, setData] = useState<QuantOverviewResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [insights, setInsights] = useState<LabInsightSummaryResponse | null>(null);
  const [insightsLoaded, setInsightsLoaded] = useState(false);
  const [view, setView] = useState<ViewMode>("ALL");
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let alive = true;
    api.getQuantOverview()
      .then(res => {
        if (!alive) return;
        setData(res);
        if (res.factorScores.length > 0) setSelectedTicker(res.factorScores[0].ticker);
        if (res.regimeHistory.length > 0) setSelectedDate(res.regimeHistory[res.regimeHistory.length - 1].tradeDate);
      })
      .catch(reason => {
        if (alive) setErr(reason instanceof ApiError ? reason.message : "Quant Lab 데이터를 불러오지 못했습니다.");
      });
    api.getInsightSummary()
      .then(res => {
        if (!alive) return;
        setInsights(res);
        setInsightsLoaded(true);
      })
      .catch(() => {
        if (!alive) return;
        setInsights(null);
        setInsightsLoaded(true);
      });
    return () => { alive = false; };
  }, []);

  const activeRegime = useMemo(() => {
    if (!data?.regimeHistory.length) return data?.latestRegime ?? null;
    return data.regimeHistory.find(r => r.tradeDate === selectedDate) ?? data.latestRegime;
  }, [data, selectedDate]);

  const filteredFactors = useMemo(() => {
    const list = data?.factorScores ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(f => f.ticker.toLowerCase().includes(q));
  }, [data, query]);

  const selectedFactor: QuantFactorDto | null = useMemo(() => {
    const list = data?.factorScores ?? [];
    if (!list.length) return null;
    return list.find(f => f.ticker === selectedTicker) ?? list[0];
  }, [data, selectedTicker]);

  const driftAlertCount = useMemo(
    () => (data?.driftReports ?? []).filter(d => d.status === "DRIFT").length,
    [data],
  );

  const showRegime = view === "ALL" || view === "REGIME";
  const showDrift = view === "ALL" || view === "DRIFT";
  const showFactors = view === "ALL" || view === "FACTORS";

  const studioInsight = useMemo(
    () => insights?.byType.find(t => t.experimentType === "STRATEGY_STUDIO") ?? null,
    [insights],
  );
  const predictInsight = useMemo(
    () => insights?.byType.find(t => t.experimentType === "PREDICT_CHALLENGE") ?? null,
    [insights],
  );
  const chartInsight = useMemo(
    () => insights?.byType.find(t => t.experimentType === "CHART_LAB") ?? null,
    [insights],
  );
  const insightThreshold = insights?.minSampleThreshold && insights.minSampleThreshold > 0 ? insights.minSampleThreshold : 30;
  const insightSufficient = Boolean(insights && insights.sampleSufficient && insights.totalExperiments >= insightThreshold);

  const flowSymbolQuery = selectedFactor ? `?symbol=${encodeURIComponent(selectedFactor.ticker)}` : "";
  const isRiskyEnv = activeRegime?.regimeLevel === "HIGH_RISK" || activeRegime?.regimeLevel === "CAUTION" || driftAlertCount > 0;
  const flowHint = isRiskyEnv
    ? `현재 레짐(${REGIME_LABEL[activeRegime?.regimeLevel ?? ""] ?? "주의"}) 또는 드리프트(${driftAlertCount}건)가 감지되었습니다. 전략 스튜디오에서 보수적 손절과 OOS 검증을 점검하세요.`
    : "1단계 시장 레짐과 피처 드리프트를 점검한 뒤 전략 스튜디오와 차트 작도 랩으로 규칙을 검증하세요.";

  return (
    <div className="app-page qt-shell">
      <Header />
      <main className="qt-body">
        <LabSubnav
          active="quant"
          symbol={selectedFactor?.ticker}
          flowHint={flowHint}
          nextCta={{
            label: isRiskyEnv ? "02 방어 규칙 백테스트 →" : "02 전략 스튜디오 백테스트 →",
            to: `/studio${flowSymbolQuery}`,
            tone: "primary",
          }}
          secondaryCta={{
            label: "03 차트 작도 검증",
            to: `/chart-lab${flowSymbolQuery}`,
            tone: "secondary",
          }}
        />
        <div className="qt-hero-strip">
          <div className="qt-hero-copy">
            <div className="qt-hero-title-row">
              <h1>Quant Lab</h1>
              {data && (
                <span className={`qt-tag ${data.dataSource === "SYNTHETIC_FIXTURE" ? "is-warn" : "is-good"}`}>
                  {data.dataSource === "SYNTHETIC_FIXTURE" ? "SYNTHETIC" : data.dataSource}
                </span>
              )}
              {data?.detectorEngine && data.detectorEngine !== "NONE" && (
                <span className="qt-tag">{data.detectorEngine}</span>
              )}
              <span className="qt-meta">기준일 {data?.latestTradeDate ?? "-"}</span>
            </div>
            <div className="qt-hero-desc-group">
              {(data?.notice
                ? splitSentences(data.notice)
                : [
                    "Python 배치(omf-quant-batch) Point-in-Time 산출물을 읽기 전용으로 조회합니다.",
                    "매수/매도 신호가 아닌 리스크 분포와 드리프트 점검 화면입니다.",
                  ]
              ).map(line => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
          <div className="qt-hero-mascot">
            <Mascot pose="quant" width={116} />
          </div>
        </div>

        <div className="qt-utilbar">
          <div className="qt-util-left">
            <span className="qt-meta">도란을 클릭하면 노트북으로 초고속 차트 분석을 시작합니다.</span>
          </div>

          <div className="qt-util-right">
            <div className="qt-tab-group" role="tablist" aria-label="Quant Lab 보기 전환">
              {([
                ["ALL", "전체"],
                ["REGIME", "레짐"],
                ["DRIFT", "드리프트"],
                ["FACTORS", "팩터"],
              ] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={view === k}
                  className={`qt-tab-btn${view === k ? " is-active" : ""}`}
                  onClick={() => setView(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {err && <div className="qt-err">{err}</div>}

        {!data && !err && (
          <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <Skeleton width="32%" height="20px" />
            <Skeleton width="100%" height="180px" radius={2} />
          </div>
        )}

        {data && !data.hasData && (
          <div className="qt-empty">
            <div className="qt-empty-group">
              <p>적재된 배치 데이터가 없습니다.</p>
              <p><code>omf-quant-batch</code> 실행 후 백엔드를 다시 기동하거나 로컬 운영 콘솔에서 재적재해 주세요.</p>
            </div>
          </div>
        )}

        {data && data.hasData && (
          <>
            {/* 단일 수평 5칸 지표 스트립 */}
            <section className="qt-metric-strip" aria-label="핵심 레짐 요약">
              <div className="qt-metric">
                <span>선택일 시장 레짐</span>
                <strong style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className={`qt-tag ${regimeTagCls(activeRegime?.regimeLevel)}`} style={{ fontSize: "12px", padding: "3px 8px" }}>
                    {activeRegime ? `${REGIME_LABEL[activeRegime.regimeLevel] ?? activeRegime.regimeLevel} (${activeRegime.regimeLevel})` : "-"}
                  </span>
                </strong>
                <small>{activeRegime?.tradeDate ?? "-"}</small>
              </div>
              <div className="qt-metric">
                <span>이상치 점수</span>
                <strong>{fmtNum(activeRegime?.anomalyScore, 4)}</strong>
                <small>높을수록 분포 이탈</small>
              </div>
              <div className="qt-metric">
                <span>신용스프레드 Z</span>
                <strong>{fmtNum(activeRegime?.creditSpreadZ, 2)}</strong>
                <small>회사채 AA- 대비 국고 3Y</small>
              </div>
              <div className="qt-metric">
                <span>시장 폭 (MA20)</span>
                <strong>{fmtPct(activeRegime?.kospiBreadth)}</strong>
                <small>변동성 백분위 {fmtPct(activeRegime?.marketVolPct, 0)}</small>
              </div>
              <div className="qt-metric">
                <span>드리프트 경보</span>
                <strong style={{ color: driftAlertCount > 0 ? "var(--danger-text)" : "var(--good-text)" }}>
                  {driftAlertCount} / {data.driftReports.length}
                </strong>
                <small>PSI 0.25 이상 이탈</small>
              </div>
            </section>

            {/* 상단 2분할: 레짐 추이 차트 | 피처 드리프트 테이블 */}
            {(showRegime || showDrift) && (
              <section className={showRegime && showDrift ? "qt-split-2" : ""}>
                {showRegime && (
                  <div className="qt-pane">
                    <div className="qt-pane-head">
                      <h2>시장 레짐 이상치 추이 ({data.regimeHistory.length}일)</h2>
                      <span className="qt-meta">막대 클릭 시 상단 지표 전환</span>
                    </div>
                    <div className="qt-chart-pad">
                      <RegimeBarChart
                        rows={data.regimeHistory}
                        selectedDate={activeRegime?.tradeDate ?? null}
                        onSelect={setSelectedDate}
                      />
                    </div>
                    <div className="qt-chart-legend">
                      <span><i className="qt-swatch" style={{ background: "var(--border-strong)" }} />NORMAL</span>
                      <span><i className="qt-swatch" style={{ background: "var(--primary)" }} />CAUTION</span>
                      <span><i className="qt-swatch" style={{ background: "var(--danger)" }} />HIGH_RISK</span>
                    </div>
                    {activeRegime?.reasonSummary && (
                      <div className="qt-chart-note">{activeRegime.reasonSummary}</div>
                    )}
                  </div>
                )}

                {showDrift && (
                  <div className="qt-pane">
                    <div className="qt-pane-head">
                      <h2>피처 분포 드리프트 (PSI / KS-test)</h2>
                      <span className="qt-meta">0.10 주의 / 0.25 드리프트</span>
                    </div>
                    <div className="qt-table-wrap">
                      <table className="qt-table">
                        <thead>
                          <tr>
                            <th className="is-left">피처</th>
                            <th>PSI</th>
                            <th>KS</th>
                            <th>p-value</th>
                            <th className="is-left">판정</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.driftReports.map(d => {
                            const barPct = Math.min(100, (d.psi / 2.5) * 100);
                            const barColor = d.status === "DRIFT" ? "var(--danger)" : d.status === "WARN" ? "var(--primary)" : "var(--good)";
                            return (
                              <tr key={`${d.runId}-${d.featureName}`}>
                                <td className="is-left">
                                  <code>{d.featureName}</code>
                                </td>
                                <td>
                                  <span className="qt-psi-cell">
                                    <span className="qt-psi-track">
                                      <i style={{ width: `${Math.max(4, barPct)}%`, background: barColor }} />
                                    </span>
                                    {fmtNum(d.psi, 3)}
                                  </span>
                                </td>
                                <td>{fmtNum(d.ksStat, 3)}</td>
                                <td>{fmtNum(d.ksPvalue, 4)}</td>
                                <td className="is-left">
                                  <span className={`qt-tag ${driftTagCls(d.status)}`}>
                                    {DRIFT_LABEL[d.status] ?? d.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* 하단 마스터-디테일: 횡단면 팩터 스냅샷 | 선택 종목 상세 인스펙터 */}
            {showFactors && (
              <section className="qt-factor-split">
                <div className="qt-pane">
                  <div className="qt-pane-head">
                    <h2>횡단면 팩터 스냅샷 ({data.latestTradeDate})</h2>
                    <input
                      type="search"
                      className="qt-search"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="종목코드 필터"
                      aria-label="종목코드 검색"
                    />
                  </div>
                  <div className="qt-table-wrap">
                    <table className="qt-table">
                      <thead>
                        <tr>
                          <th className="is-left">종목</th>
                          <th>20일 수익</th>
                          <th>YZ 변동성</th>
                          <th>외인 수급</th>
                          <th>기관 수급</th>
                          <th>E/P Rank</th>
                          <th>B/P Rank</th>
                          <th>GP/AT Rank</th>
                          <th>뉴스 Z</th>
                          <th>DART</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFactors.map(f => {
                          const isSel = selectedFactor?.ticker === f.ticker;
                          return (
                            <tr
                              key={f.ticker}
                              className={`is-selectable${isSel ? " is-selected" : ""}`}
                              onClick={() => setSelectedTicker(f.ticker)}
                            >
                              <th className="is-left"><code>{f.ticker}</code></th>
                              <td style={{ color: (f.logRet20d ?? 0) > 0 ? "var(--up-text)" : (f.logRet20d ?? 0) < 0 ? "var(--down-text)" : "var(--text)" }}>
                                {fmtPct(f.logRet20d, 2)}
                              </td>
                              <td>{fmtPct(f.yzVol20d, 1)}</td>
                              <td>{fmtPct(f.frgnNetMcap20d, 2)}</td>
                              <td>{fmtPct(f.instNetMcap20d, 2)}</td>
                              <td>{fmtNum(f.epTtmRank, 2)}</td>
                              <td>{fmtNum(f.bpRatioRank, 2)}</td>
                              <td>{fmtNum(f.gpAtRank, 2)}</td>
                              <td>{fmtNum(f.newsCntZ1d, 2)}</td>
                              <td>
                                {f.dartDilutive30d ? <span className="qt-tag is-danger">희석</span>
                                  : f.dartBuyback30d ? <span className="qt-tag is-good">자사주</span>
                                  : <span className="qt-meta">-</span>}
                              </td>
                            </tr>
                          );
                        })}
                        {filteredFactors.length === 0 && (
                          <tr><td colSpan={10} className="is-left qt-meta">조건에 맞는 종목이 없습니다.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <aside className="qt-pane" aria-label="종목 팩터 상세">
                  <div className="qt-pane-head">
                    <h2>종목 팩터 인스펙터</h2>
                    <span className="qt-meta">As-Of</span>
                  </div>
                  {selectedFactor ? (
                    <div className="qt-inspector">
                      <div className="qt-inspector-title">
                        <strong>{selectedFactor.ticker}</strong>
                        <span className="qt-tag">{selectedFactor.tradeDate}</span>
                      </div>

                      <div className="qt-rank-list">
                        <RankRow label="E/P Rank" value={selectedFactor.epTtmRank} />
                        <RankRow label="B/P Rank" value={selectedFactor.bpRatioRank} />
                        <RankRow label="GP/AT Rank" value={selectedFactor.gpAtRank} />
                        <RankRow label="Accruals" value={selectedFactor.accrualsRank} />
                      </div>

                      <table className="qt-kv">
                        <tbody>
                          <tr><th>20일 로그수익</th><td>{fmtPct(selectedFactor.logRet20d, 2)}</td></tr>
                          <tr><th>Yang-Zhang 변동성</th><td>{fmtPct(selectedFactor.yzVol20d, 1)}</td></tr>
                          <tr><th>Amihud 비유동성</th><td>{fmtNum(selectedFactor.amihudIlliq20d, 5)}</td></tr>
                          <tr><th>외국인 수급/시총</th><td>{fmtPct(selectedFactor.frgnNetMcap20d, 2)}</td></tr>
                          <tr><th>기관 수급/시총</th><td>{fmtPct(selectedFactor.instNetMcap20d, 2)}</td></tr>
                          <tr><th>뉴스 언급량 Z</th><td>{fmtNum(selectedFactor.newsCntZ1d, 2)}</td></tr>
                          <tr><th>감성 EMA (3일)</th><td>{fmtNum(selectedFactor.polarityEma3d, 3)}</td></tr>
                          <tr><th>30일 희석 공시</th><td>{selectedFactor.dartDilutive30d ? "해당 (유증/CB)" : "없음"}</td></tr>
                          <tr><th>30일 자사주 공시</th><td>{selectedFactor.dartBuyback30d ? "해당 (매입/소각)" : "없음"}</td></tr>
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="qt-empty">좌측 테이블에서 종목을 선택하세요.</div>
                  )}
                </aside>
              </section>
            )}
          </>
        )}

        <section className="qt-pane qt-insights-pane" aria-label="나란 실험실 누적 검증 현황">
          <div className="qt-pane-head">
            <div className="qt-insights-head-left">
              <h2>나란 실험실 누적 검증 현황</h2>
              {insights ? (
                <span className={`qt-tag ${insightSufficient ? "is-good" : "is-warn"}`}>
                  {insightSufficient ? `표본 충족 (${insights.totalExperiments.toLocaleString("ko-KR")}건)` : "참고용 초기 표본"}
                </span>
              ) : insightsLoaded ? (
                <span className="qt-tag">집계 대기</span>
              ) : (
                <span className="qt-tag">불러오는 중</span>
              )}
              <span className="qt-meta">암묵지 → 형식지 익명 실험 집계 (기준 {insightThreshold}건)</span>
            </div>
            <Link to="/predict" className="qt-meta-link">예측 편향 실험하기 →</Link>
          </div>

          {insights ? (
            <>
              <div className="qt-insights-strip">
                <div className="qt-insights-cell">
                  <span>전체 실험 수</span>
                  <strong>{insights.totalExperiments.toLocaleString("ko-KR")}건</strong>
                  <small>4개 실험실 누적 익명 이벤트</small>
                </div>
                <div className="qt-insights-cell">
                  <span>전략 과적합 경보율</span>
                  <strong style={{ color: (studioInsight?.warningRatePct ?? 0) >= 40 ? "var(--warn-text)" : "var(--text)" }}>
                    {fmtInsightPct(studioInsight?.warningRatePct)}
                  </strong>
                  <small>전략 스튜디오 {(studioInsight?.totalCount ?? 0).toLocaleString("ko-KR")}회 기준</small>
                </div>
                <div className="qt-insights-cell">
                  <span>예측 적중률</span>
                  <strong>{fmtInsightPct(predictInsight?.successRatePct)}</strong>
                  <small>예측 챌린지 {(predictInsight?.totalCount ?? 0).toLocaleString("ko-KR")}회 기준</small>
                </div>
                <div className="qt-insights-cell">
                  <span>차트 작도 경향 요약</span>
                  <strong>
                    {chartInsight && chartInsight.topPatterns.length > 0
                      ? formatInsightKey(chartInsight.topPatterns[0].key)
                      : "집계 대기"}
                  </strong>
                  <small>
                    {chartInsight
                      ? `작도 ${(chartInsight.totalCount ?? 0).toLocaleString("ko-KR")}회 / 괴리 주의 ${fmtInsightPct(chartInsight.warningRatePct)}`
                      : "차트 작도 랩 누적 기록 없음"}
                  </small>
                </div>
              </div>

              {insights.byType.length > 0 && (
                <div className="qt-insights-breakdown">
                  {insights.byType.map(item => (
                    <div key={item.experimentType} className="qt-insights-row">
                      <div className="qt-insights-row-head">
                        <strong>{item.label}</strong>
                        <span className="qt-tag">{item.totalCount.toLocaleString("ko-KR")}건</span>
                        {item.successRatePct !== null && (
                          <span className="qt-meta">성공/적중 {fmtInsightPct(item.successRatePct)}</span>
                        )}
                        {item.warningRatePct !== null && (
                          <span className="qt-meta">경보/주의 {fmtInsightPct(item.warningRatePct)}</span>
                        )}
                      </div>
                      <div className="qt-insights-patterns">
                        {item.topPatterns.slice(0, 3).map(pat => (
                          <span key={pat.key} className="qt-insights-pill">
                            {formatInsightKey(pat.key)} {pat.count.toLocaleString("ko-KR")}건
                            {pat.successRatePct !== null ? ` (${fmtInsightPct(pat.successRatePct, 0)})` : ""}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="qt-insights-foot">
                <p>
                  {insights.notice || "개인 식별 정보 없이 실험 패턴만 익명 집계하며, 표본이 충분할수록 학습 참고 정확도가 높아집니다."}
                </p>
                <div className="qt-insights-patterns">
                  <Link to="/studio" className="qt-meta-link">전략 백테스트</Link>
                  <Link to="/chart-lab" className="qt-meta-link">차트 작도</Link>
                  <Link to="/replay" className="qt-meta-link">블라인드 복기</Link>
                </div>
              </div>
            </>
          ) : !insightsLoaded ? (
            <div className="qt-empty">실험실 누적 검증 현황을 불러오는 중입니다.</div>
          ) : (
            <div className="qt-insights-foot">
              <p>
                현재 누적 실험 인사이트 집계를 불러올 수 없습니다. 전략 스튜디오, 차트 작도 랩, 예측 챌린지에서 실험을 실행하면 익명 검증 통계가 누적됩니다.
              </p>
              <div className="qt-insights-patterns">
                <Link to="/studio" className="qt-meta-link">전략 스튜디오 →</Link>
                <Link to="/predict" className="qt-meta-link">예측 챌린지 →</Link>
              </div>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function RankRow({ label, value }: { label: string; value: number | null }) {
  const pct = value !== null && Number.isFinite(value) ? Math.max(0, Math.min(100, value * 100)) : 0;
  return (
    <div className="qt-rank-bar">
      <span style={{ color: "var(--text-muted)" }}>{label}</span>
      <span className="qt-rank-track"><i style={{ width: `${pct}%` }} /></span>
      <strong style={{ textAlign: "right", color: "var(--text)" }}>{fmtNum(value, 2)}</strong>
    </div>
  );
}

function RegimeBarChart({
  rows,
  selectedDate,
  onSelect,
}: {
  rows: QuantOverviewResponse["regimeHistory"];
  selectedDate: string | null;
  onSelect: (dt: string) => void;
}) {
  if (rows.length === 0) return <p className="qt-meta" style={{ margin: 0 }}>이력 없음</p>;
  const vals = rows.map(r => r.anomalyScore);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(0.001, maxV - minV);
  const w = 640;
  const h = 196;
  const padL = 42;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const step = innerW / rows.length;
  const barW = Math.max(6, Math.min(28, step * 0.62));

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="qt-chart-svg" role="img" aria-label="레짐 이상치 점수 추이">
      {[0, 0.5, 1].map(ratio => {
        const y = padT + innerH - ratio * innerH;
        const lbl = (minV + ratio * span).toFixed(2);
        return (
          <g key={ratio}>
            <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--border)" strokeWidth="1" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="var(--text-faint)">{lbl}</text>
          </g>
        );
      })}
      {rows.map((r, i) => {
        const norm = (r.anomalyScore - minV) / span;
        const bh = Math.max(6, norm * innerH);
        const x = padL + i * step + (step - barW) / 2;
        const y = padT + innerH - bh;
        const fill = r.regimeLevel === "HIGH_RISK" ? "var(--danger)" : r.regimeLevel === "CAUTION" ? "var(--primary)" : "var(--border-strong)";
        const isSel = selectedDate === r.tradeDate;
        return (
          <g key={r.tradeDate} style={{ cursor: "pointer" }} onClick={() => onSelect(r.tradeDate)}>
            <rect x={x} y={y} width={barW} height={bh} rx="1" fill={fill} opacity={isSel ? 1 : 0.82} stroke={isSel ? "var(--text)" : "none"} strokeWidth={isSel ? 1 : 0}>
              <title>{`${r.tradeDate} / ${r.regimeLevel} / score=${r.anomalyScore}`}</title>
            </rect>
            {(i === 0 || i === rows.length - 1 || i % Math.max(1, Math.floor(rows.length / 4)) === 0) && (
              <text x={x + barW / 2} y={h - 8} textAnchor="middle" fontSize="9.5" fill="var(--text-faint)">
                {r.tradeDate.slice(5)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
