import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import SubPageHeader from "../components/SubPageHeader";
import { PageSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { api, type AssetClass } from "../api/client";
import type { PracticeAnalysis, PracticeComparison, PracticeProduct, PracticeScenario } from "../api/types";
import "../styles/lab.css";

type Holding = {
  rowId: string;
  productId: string;
  label: string;
  amount: number;
  annualFeePercent: number;
  duration: number;
  leverage: number;
  strike: number;
  premium: number;
  borrowingRatePercent: number;
};
type Shocks = PracticeScenario["shocks"];

const blank = (product: PracticeProduct, rowId: string): Holding => ({
  rowId,
  productId: product.id,
  label: product.name,
  amount: 1_000_000,
  annualFeePercent: product.annualFeePercent,
  duration: product.duration || 5,
  leverage: product.leverage,
  strike: 105,
  premium: 2.5,
  borrowingRatePercent: 5,
});

const initialShocks: Shocks = {
  equityPercent: -20,
  ratePoints: 0,
  creditSpreadPoints: 0,
  goldPercent: 0,
  realEstatePercent: 0,
  fxPercent: 0,
  days: 30,
};

function matchProductByAssetClass(ac: AssetClass, products: PracticeProduct[]): PracticeProduct | undefined {
  const hint = ac === "BOND" ? "BOND"
    : ac === "CASH" ? "CASH"
    : ac === "GOLD" ? "GOLD"
    : ac === "ALTERNATIVE" ? "REAL_ESTATE"
    : "EQUITY";
  return products.find(p => p.assetClass.toUpperCase().includes(hint) || p.mechanism.toUpperCase().includes(hint))
    ?? products[0];
}

export default function PracticePage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<PracticeProduct[]>([]);
  const [scenarios, setScenarios] = useState<PracticeScenario[]>([]);
  const [budget, setBudget] = useState(10_000_000);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [shocks, setShocks] = useState<Shocks>(initialShocks);
  const [result, setResult] = useState<PracticeAnalysis | null>(null);
  const [comparison, setComparison] = useState<PracticeComparison | null>(null);
  const [before, setBefore] = useState<{ budget: number; holdings: Holding[]; shocks: Shocks } | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncingWealth, setSyncingWealth] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getPracticeProducts(), api.getPracticeScenarios()])
      .then(([ps, ss]) => {
        setProducts(ps);
        setScenarios(ss);
        if (ps[0]) setHoldings([blank(ps[0], "h-1")]);
      })
      .catch(() => setError("연습 상품 정보를 불러오지 못했습니다."));
  }, []);

  const total = holdings.reduce((sum, h) => sum + Number(h.amount || 0), 0);
  const productById = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const setHolding = (rowId: string, patch: Partial<Holding>) =>
    setHoldings(prev => prev.map(h => (h.rowId === rowId ? { ...h, ...patch } : h)));

  const importFromWealth = async () => {
    if (!user || products.length === 0) return;
    setSyncingWealth(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.getWealthHoldings();
      if (!res.items.length) {
        setNotice("저장된 내 자산이 없습니다. 자산/RA 페이지에서 먼저 보유 자산을 등록해 주세요.");
        return;
      }
      const mapped = res.items.map((item, idx) => {
        const prod = matchProductByAssetClass(item.assetClass, products) ?? products[0];
        return {
          ...blank(prod, `w-${idx}-${Date.now()}`),
          label: `${item.assetName} (${item.ticker})`,
          amount: Math.max(1000, Math.round(item.amountKrw)),
          annualFeePercent: item.annualFeePct,
        };
      });
      const sumAmt = mapped.reduce((s, m) => s + m.amount, 0);
      setBudget(sumAmt);
      setHoldings(mapped);
      setNotice(`내 자산 ${mapped.length}건을 불러왔습니다. 충격 시나리오를 고른 뒤 '이 가정 계산'을 눌러 보세요.`);
    } catch {
      setError("내 자산을 불러오지 못했습니다.");
    } finally {
      setSyncingWealth(false);
    }
  };

  const run = async () => {
    setLoading(true);
    setError(null);
    setComparison(null);
    try {
      const next = { budget, holdings: holdings.map(h => ({ ...h })), shocks: { ...shocks } };
      const analysis = await api.analyzePractice({ portfolio: { budget, holdings }, shocks });
      setResult(analysis);
      setBefore(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "계산하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const compare = async () => {
    if (!before) {
      setError("먼저 한 번 계산한 뒤 상품이나 금액을 바꿔 보세요.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setComparison(await api.comparePractice({
        before: { budget: before.budget, holdings: before.holdings },
        after: { budget, holdings },
        shocks,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "비교하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const add = (p: PracticeProduct) => setHoldings(prev => [...prev, blank(p, `h-${Date.now()}`)]);
  const remove = (id: string) => setHoldings(prev => prev.filter(h => h.rowId !== id));

  return (
    <div className="app-page lab-shell">
      <Header />
      <SubPageHeader
        section="practice"
        current="/practice"
        title="모의투자 연습기"
        description="금리, 환율, 가격, 수수료, 레버리지가 포트폴리오 손익에 어떤 영향을 주는지 직접 숫자를 바꿔 실험합니다."
        actions={<Link className="lab-btn" to="/wealth">자산/RA 관리</Link>}
        help={{
          what: "실제 주가를 맞히는 게임이 아니라, 내가 담은 자산(주식/채권/현금/레버리지/옵션)이 시장 충격을 받았을 때 손익 구조가 어떻게 움직이는지 분리해 계산하는 시뮬레이터입니다.",
          steps: [
            "왼쪽에서 연습 상품을 추가하거나, 로그인 후 '내 자산 불러오기'로 실제 입력한 포트폴리오를 가져옵니다.",
            "시장 충격 프리셋을 누르거나 금리/환율/주식 수치를 직접 바꾼 뒤 '이 가정 계산'을 실행합니다.",
            "비중을 조정해 '현재 배분과 비교'로 변경 전/후 손익 차이를 확인합니다.",
          ],
          note: "교육용 가정 모델(portfolio-shock-v1)입니다. 실제 수익률 예측이나 상품 추천이 아닙니다.",
        }}
      />

      <main className="lab-body">
        <div className="lab-auth-bar">
          {user ? (
            <>
              <span><strong>{user.name} 님</strong> 자산 연결 가능: <code>/wealth</code>에 저장한 보유 자산을 그대로 불러와 충격 테스트할 수 있습니다.</span>
              <div className="lab-auth-actions">
                <button type="button" className="lab-btn is-primary" disabled={syncingWealth || products.length === 0} onClick={importFromWealth}>
                  {syncingWealth ? "불러오는 중..." : "내 자산 불러오기"}
                </button>
                <Link to="/wealth" className="lab-btn">자산 등록/수정</Link>
              </div>
            </>
          ) : (
            <>
              <span>비회원 체험 중입니다. 로그인하면 내 포트폴리오 자산을 연동해 그대로 스트레스 테스트할 수 있습니다.</span>
              <div className="lab-auth-actions">
                <Link to="/login" state={{ from: "/practice" }} className="lab-btn is-primary">로그인하고 자산 연동</Link>
              </div>
            </>
          )}
        </div>

        {notice && <div className="lab-msg is-good" role="status">{notice}</div>}
        {error && <div className="lab-msg is-err" role="alert">{error}</div>}
        {products.length === 0 && !error && <div className="lab-pad"><PageSkeleton rows={4} variant="list" label="연습 상품을 불러오는 중" /></div>}

        {products.length > 0 && (
          <section className="lab-practice-grid">
            <aside className="lab-practice-rail">
              <div className="lab-pane-head"><h2>1. 상품 추가</h2><span className="lab-meta">{products.length}종</span></div>
              <div className="lab-rail-pad">
                <label className="lab-field-lbl" htmlFor="pr-budget">총 예산 (원)</label>
                <input id="pr-budget" className="lab-input" type="number" min={1000} value={budget} onChange={e => setBudget(Number(e.target.value))} />
                <div className="lab-sum-line"><span>배분 합계</span><strong>{total.toLocaleString("ko-KR")}원</strong></div>
                <div className="lab-sum-line"><span>미배분</span><strong>{(budget - total).toLocaleString("ko-KR")}원</strong></div>
              </div>
              <div>
                {products.map(p => (
                  <button key={p.id} type="button" className="lab-prod-row" onClick={() => add(p)}>
                    <span>
                      <strong style={{ fontSize: "13px" }}>{p.name}</strong>
                      <small>{p.assetClass} / {p.mechanism}</small>
                    </span>
                    <span className="lab-prod-plus">+</span>
                  </button>
                ))}
              </div>
            </aside>

            <div className="lab-practice-main">
              <div className="lab-pane-head">
                <h2>2. 보유 상품 및 조건</h2>
                <span className="lab-meta">{holdings.length}개 항목</span>
              </div>
              <div className="lab-table-wrap">
                <table className="lab-table">
                  <thead>
                    <tr>
                      <th>상품명</th>
                      <th className="is-num">금액(원)</th>
                      <th className="is-num">연 보수(%)</th>
                      <th>추가 파라미터</th>
                      <th className="is-num">삭제</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.length === 0 ? (
                      <tr><td colSpan={5} className="lab-meta">왼쪽에서 상품을 추가하거나 '내 자산 불러오기'를 눌러 주세요.</td></tr>
                    ) : holdings.map(h => {
                      const p = productById.get(h.productId);
                      return (
                        <tr key={h.rowId}>
                          <td>
                            <strong>{h.label}</strong>
                            <div className="lab-meta" style={{ maxWidth: "280px", whiteSpace: "normal" }}>{p?.explanation}</div>
                          </td>
                          <td className="is-num">
                            <input className="lab-input" style={{ width: "120px", textAlign: "right" }} type="number" min={1000} value={h.amount} onChange={e => setHolding(h.rowId, { amount: Number(e.target.value) })} />
                          </td>
                          <td className="is-num">
                            <input className="lab-input" style={{ width: "74px", textAlign: "right" }} type="number" min={0} step="0.1" value={h.annualFeePercent} onChange={e => setHolding(h.rowId, { annualFeePercent: Number(e.target.value) })} />
                          </td>
                          <td>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                              {p && ["BOND", "CREDIT_BOND"].includes(p.mechanism) && (
                                <label className="lab-field-lbl" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                  듀레이션
                                  <input className="lab-input" style={{ width: "64px" }} type="number" min="0.1" step="0.1" value={h.duration} onChange={e => setHolding(h.rowId, { duration: Number(e.target.value) })} />
                                </label>
                              )}
                              {p && ["MARGIN", "FUTURES"].includes(p.mechanism) && (
                                <>
                                  <label className="lab-field-lbl" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    배수
                                    <input className="lab-input" style={{ width: "58px" }} type="number" min={1} step="0.5" value={h.leverage} onChange={e => setHolding(h.rowId, { leverage: Number(e.target.value) })} />
                                  </label>
                                  <label className="lab-field-lbl" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    금리%
                                    <input className="lab-input" style={{ width: "62px" }} type="number" min={0} step="0.1" value={h.borrowingRatePercent} onChange={e => setHolding(h.rowId, { borrowingRatePercent: Number(e.target.value) })} />
                                  </label>
                                </>
                              )}
                              {p && ["CALL", "PUT"].includes(p.mechanism) && (
                                <>
                                  <label className="lab-field-lbl" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    행사가
                                    <input className="lab-input" style={{ width: "64px" }} type="number" min={10} value={h.strike} onChange={e => setHolding(h.rowId, { strike: Number(e.target.value) })} />
                                  </label>
                                  <label className="lab-field-lbl" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    프리미엄
                                    <input className="lab-input" style={{ width: "64px" }} type="number" min="0.1" step="0.1" value={h.premium} onChange={e => setHolding(h.rowId, { premium: Number(e.target.value) })} />
                                  </label>
                                </>
                              )}
                              {(!p || !["BOND", "CREDIT_BOND", "MARGIN", "FUTURES", "CALL", "PUT"].includes(p.mechanism)) && (
                                <span className="lab-meta">기본</span>
                              )}
                            </div>
                          </td>
                          <td className="is-num">
                            <button type="button" className="lab-btn is-danger" onClick={() => remove(h.rowId)}>삭제</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lab-pane-head"><h2>3. 시장 충격 가정</h2><span className="lab-meta">프리셋 클릭 후 값 수정 가능</span></div>
              <div className="lab-shock-bar">
                {scenarios.map(s => (
                  <button key={s.id} type="button" className="lab-btn" onClick={() => setShocks({ ...s.shocks })}>{s.name}</button>
                ))}
              </div>
              <div className="lab-shock-grid">
                {([
                  ["equityPercent", "주식 %"],
                  ["ratePoints", "금리 %p"],
                  ["creditSpreadPoints", "신용 스프레드 %p"],
                  ["goldPercent", "금 %"],
                  ["realEstatePercent", "부동산 %"],
                  ["fxPercent", "환율 %"],
                  ["days", "기간 (일)"],
                ] as [keyof Shocks, string][]).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input className="lab-input" type="number" step="0.1" value={shocks[key]} onChange={e => setShocks({ ...shocks, [key]: Number(e.target.value) })} />
                  </label>
                ))}
              </div>
              <div className="lab-run-row">
                <button type="button" className="lab-btn is-primary" disabled={loading || holdings.length === 0} onClick={run}>
                  {loading ? "계산 중..." : "이 가정 계산"}
                </button>
                <button type="button" className="lab-btn" disabled={loading || !before} onClick={compare}>
                  현재 배분과 비교
                </button>
                <span className="lab-meta" style={{ marginLeft: "auto" }}>모델 {result?.modelVersion ?? "portfolio-shock-v1"}</span>
              </div>

              {result && <ResultPanel analysis={result} />}
              {comparison && <ComparisonPanel value={comparison} />}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function ResultPanel({ analysis }: { analysis: PracticeAnalysis }) {
  return (
    <section aria-label="시뮬레이션 계산 결과">
      <div className="lab-pane-head"><h2>계산 결과</h2><span className="lab-meta">가정 충격 반영</span></div>
      <div className="lab-metric-strip">
        <div className="lab-metric"><span>최종 평가액</span><strong>{Math.round(analysis.endingValue).toLocaleString("ko-KR")}원</strong></div>
        <div className="lab-metric">
          <span>손익</span>
          <strong style={{ color: analysis.profitLoss > 0 ? "var(--up-text)" : analysis.profitLoss < 0 ? "var(--down-text)" : "var(--text)" }}>
            {analysis.profitLoss >= 0 ? "+" : ""}{Math.round(analysis.profitLoss).toLocaleString("ko-KR")}원
          </strong>
        </div>
        <div className="lab-metric"><span>수익률</span><strong>{analysis.returnPercent.toFixed(1)}%</strong></div>
        <div className="lab-metric"><span>선형 노출 배수</span><strong>{analysis.linearExposureRatio.toFixed(2)}배</strong></div>
      </div>

      <div className="lab-result-split">
        <div className="lab-pad">
          <h3 style={{ margin: "0 0 8px", fontSize: "12.5px", color: "var(--text)" }}>자산군 배분</h3>
          {analysis.allocation.map(a => (
            <div key={a.assetClass} className="lab-alloc-row">
              <span style={{ color: "var(--text-muted)" }}>{a.assetClass}</span>
              <span className="lab-alloc-track"><i style={{ width: `${Math.min(a.weightPercent, 100)}%` }} /></span>
              <strong style={{ textAlign: "right" }}>{a.weightPercent.toFixed(1)}%</strong>
            </div>
          ))}
        </div>
        <div className="lab-pad">
          <h3 style={{ margin: "0 0 8px", fontSize: "12.5px", color: "var(--text)" }}>변화의 의미</h3>
          {analysis.lessons.map((line, i) => (
            <p key={i} style={{ margin: "0 0 6px", fontSize: "12.5px", lineHeight: 1.6, color: "var(--text-muted)" }}>- {line}</p>
          ))}
        </div>
      </div>

      {analysis.positions.map(pos => (
        <details className="lab-detail-row" key={pos.rowId}>
          <summary>
            {pos.label} ({pos.profitLoss >= 0 ? "+" : ""}{Math.round(pos.profitLoss).toLocaleString("ko-KR")}원 / 비중 {pos.weightPercent.toFixed(1)}%)
          </summary>
          <div style={{ marginTop: "8px" }}>
            {pos.effects.map(e => (
              <div className="lab-effect-line" key={e.label}>
                <strong style={{ color: "var(--text)" }}>{e.label}</strong>
                <span>{e.amount >= 0 ? "+" : ""}{Math.round(e.amount).toLocaleString("ko-KR")}원</span>
                <small>{e.formula} / {e.meaning}</small>
              </div>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
}

function ComparisonPanel({ value }: { value: PracticeComparison }) {
  return (
    <section aria-label="변경 전후 비교">
      <div className="lab-pane-head"><h2>변경 전/후 비교</h2><span className="lab-meta">동일 충격 기준</span></div>
      <div className="lab-metric-strip" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div className="lab-metric"><span>변경 전 손익</span><strong>{Math.round(value.before.profitLoss).toLocaleString("ko-KR")}원</strong></div>
        <div className="lab-metric"><span>변경 후 손익</span><strong>{Math.round(value.after.profitLoss).toLocaleString("ko-KR")}원</strong></div>
        <div className="lab-metric"><span>손익 차이</span><strong>{Math.round(value.profitLossDifference).toLocaleString("ko-KR")}원</strong></div>
      </div>
      <div className="lab-pad" style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{value.interpretation}</div>
    </section>
  );
}
