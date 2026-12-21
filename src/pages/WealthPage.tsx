import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import { useAuth } from "../context/AuthContext";
import {
  api,
  ApiError,
  type AssetClass,
  type WealthDiagnosisResponse,
  type WealthEntitlementResponse,
  type WealthHoldingInput,
} from "../api/client";

const ASSET_CLASSES: { value: AssetClass; label: string }[] = [
  { value: "KR_EQUITY", label: "국내주식" },
  { value: "US_EQUITY", label: "해외주식" },
  { value: "BOND", label: "채권" },
  { value: "CASH", label: "현금성" },
  { value: "GOLD", label: "금/원자재" },
  { value: "ALTERNATIVE", label: "대체자산" },
];

const SAMPLE_CSV = `069500,KODEX 200,KR_EQUITY,15000000,0.15
360750,TIGER 미국S&P500,US_EQUITY,12000000,0.07
305080,TIGER 미국채10년선물,BOND,8000000,0.09
CASH,CMA/예금 대기 자금,CASH,5000000,0.00`;

function krw(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "-";
  return `${Math.round(n).toLocaleString("ko-KR")}원`;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean);
}

/** 자산 관리 연동 + 포트폴리오 진단 + 교육/QA용 RA 샌드박스 (/wealth). */
export default function WealthPage() {
  const { user } = useAuth();
  const [entitlement, setEntitlement] = useState<WealthEntitlementResponse | null>(null);
  const [rows, setRows] = useState<WealthHoldingInput[]>([]);
  const [csvText, setCsvText] = useState("");
  const [diagnosis, setDiagnosis] = useState<WealthDiagnosisResponse | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    Promise.all([api.getWealthEntitlement(), api.getWealthHoldings()])
      .then(([ent, hld]) => {
        if (!alive) return;
        setEntitlement(ent);
        setRows(hld.items.map(i => ({
          ticker: i.ticker,
          assetName: i.assetName,
          assetClass: i.assetClass,
          amountKrw: i.amountKrw,
          annualFeePct: i.annualFeePct,
          linkSource: i.linkSource === "CSV" ? "CSV" : "MANUAL",
        })));
        if (hld.items.length > 0) {
          api.diagnoseWealthPortfolio().then(d => { if (alive) setDiagnosis(d); }).catch(() => {});
        }
      })
      .catch(reason => {
        if (alive) setErr(reason instanceof ApiError ? reason.message : "자산 정보를 불러오지 못했습니다.");
      });
    return () => { alive = false; };
  }, [user]);

  const addRow = () => {
    setRows(prev => [...prev, { ticker: "", assetName: "", assetClass: "KR_EQUITY", amountKrw: 1000000, annualFeePct: 0.1, linkSource: "MANUAL" }]);
  };

  const updateRow = (idx: number, patch: Partial<WealthHoldingInput>) => {
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const removeRow = (idx: number) => {
    setRows(prev => prev.filter((_, i) => i !== idx));
  };

  const applyCsv = () => {
    setErr(null);
    setMsg(null);
    const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed: WealthHoldingInput[] = [];
    const validClasses = new Set<string>(ASSET_CLASSES.map(c => c.value));
    for (const line of lines) {
      const cols = line.split(",").map(c => c.trim());
      if (cols.length < 4) continue;
      if (cols[0].toLowerCase() === "ticker") continue;
      const ac = validClasses.has(cols[2].toUpperCase()) ? (cols[2].toUpperCase() as AssetClass) : "KR_EQUITY";
      const amt = Number(cols[3]);
      const fee = cols[4] !== undefined ? Number(cols[4]) : 0;
      if (!Number.isFinite(amt) || amt < 0) continue;
      parsed.push({
        ticker: cols[0].slice(0, 32),
        assetName: cols[1].slice(0, 120),
        assetClass: ac,
        amountKrw: amt,
        annualFeePct: Number.isFinite(fee) ? fee : 0,
        linkSource: "CSV",
      });
    }
    if (parsed.length === 0) {
      setErr("유효한 CSV 행이 없습니다. 형식: 코드,자산명,자산군,평가금액,연보수%");
      return;
    }
    setRows(parsed);
    setMsg(`CSV ${parsed.length}건을 불러왔습니다. '저장 및 진단 실행'을 눌러 반영하세요.`);
  };

  const saveAndDiagnose = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const valid = rows.filter(r => r.ticker.trim() && r.assetName.trim());
      await api.saveWealthHoldings(valid);
      const diag = await api.diagnoseWealthPortfolio();
      setDiagnosis(diag);
      setMsg(`보유 자산 ${valid.length}건을 저장하고 RA 샌드박스 진단을 완료했습니다.`);
    } catch (reason) {
      setErr(reason instanceof ApiError ? reason.message : "저장 또는 진단 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-page wts-page">
      <Header />
      <main className="academy-wrap" style={{ display: "flex", flexDirection: "column", gap: "24px", wordBreak: "keep-all", overflowWrap: "break-word" }}>
        <section className="wts-panel" style={{ padding: "28px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "20px" }}>
          <div style={{ maxWidth: "66ch", display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              <span className="editorial-kicker" style={{ margin: 0 }}>자산 연동 / 포트폴리오 / RA 샌드박스</span>
              {entitlement && (
                <span className="academy-badge" style={{
                  background: entitlement.isPro ? "var(--good-bg)" : "var(--surface-soft)",
                  color: entitlement.isPro ? "var(--good-text)" : "var(--text-muted)",
                }}>
                  현재 티어: {entitlement.isPro ? "PRO QA" : "FREE"} (최대 {entitlement.maxHoldings}종목)
                </span>
              )}
            </div>
            <h1 style={{ margin: 0, fontSize: "clamp(24px, 2.8vw, 32px)", lineHeight: 1.32, color: "var(--text)", wordBreak: "keep-all" }}>
              내 자산 배분 진단 및 RA 모델 샌드박스
            </h1>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {(entitlement?.regulatoryNotice
                ? splitSentences(entitlement.regulatoryNotice)
                : [
                    "금융위 마이데이터 허가, 투자자문업/일임업 등록, 코스콤 로보어드바이저 테스트베드 통과 전 단계입니다.",
                    "현재는 교육 및 QA 목적의 배분 비교만 제공합니다.",
                  ]
              ).map(line => (
                <p key={line} style={{ margin: 0, fontSize: "14px", lineHeight: 1.7, color: "var(--text-muted)", wordBreak: "keep-all", overflowWrap: "break-word" }}>
                  {line}
                </p>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
            <Mascot pose="portfolio" width={92} />
            <Link to="/quant" className="btn btn-secondary">Quant Lab 레짐 보기</Link>
          </div>
        </section>

        {!user && (
          <section className="wts-panel" style={{ padding: "36px 28px", textAlign: "center", display: "flex", flexDirection: "column", gap: "14px", alignItems: "center" }}>
            <h2 style={{ margin: 0, lineHeight: 1.35, color: "var(--text)", wordBreak: "keep-all" }}>
              로그인 후 내 자산을 저장하고 진단할 수 있습니다
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxWidth: "52ch" }}>
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "14.5px", lineHeight: 1.7 }}>
                현재 무료(FREE) / PRO QA 티어별 권한 분리를 테스트할 수 있습니다.
              </p>
              <p style={{ margin: 0, color: "var(--text-faint)", fontSize: "13px", lineHeight: 1.65 }}>
                실결제는 진행되지 않습니다.
              </p>
            </div>
            <Link to="/login" className="btn btn-primary" style={{ marginTop: "4px" }}>로그인 / 회원가입</Link>
          </section>
        )}

        {user && (
          <>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
              {(entitlement?.assetLinkProviders ?? []).map(p => {
                const active = p.status === "ACTIVE";
                return (
                  <article key={p.code} className="wts-panel" style={{ padding: "18px 20px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                      <strong style={{ fontSize: "14px", lineHeight: 1.4, color: "var(--text)" }}>{p.label}</strong>
                      <span style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        whiteSpace: "nowrap",
                        background: active ? "var(--good-bg)" : "var(--surface-soft)",
                        color: active ? "var(--good-text)" : "var(--text-faint)",
                      }}>
                        {active ? "사용 가능" : p.status === "REGULATED_LOCKED" ? "인가 필요" : "로컬 전용"}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.65, wordBreak: "keep-all", overflowWrap: "break-word" }}>{p.description}</p>
                  </article>
                );
              })}
            </section>

            <section className="wts-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                <h2 style={{ margin: 0, fontSize: "16.5px", lineHeight: 1.4, color: "var(--text)" }}>1. 보유 자산 입력 / CSV 가져오기</h2>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setCsvText(SAMPLE_CSV)}>예시 CSV 채우기</button>
                  <button type="button" className="btn btn-secondary" onClick={addRow}>행 추가</button>
                </div>
              </div>

              <div style={{ display: "grid", gap: "10px" }}>
                <p style={{ margin: 0, maxWidth: "68ch", fontSize: "12.5px", lineHeight: 1.65, color: "var(--text-muted)", wordBreak: "keep-all" }}>
                  형식: <code>코드, 자산명, 자산군, 평가금액, 연보수%</code>
                  <br />
                  허용 자산군: KR_EQUITY / US_EQUITY / BOND / CASH / GOLD / ALTERNATIVE
                </p>
                <textarea
                  className="field-input"
                  rows={4}
                  value={csvText}
                  onChange={e => setCsvText(e.target.value)}
                  placeholder="예) 069500,KODEX 200,KR_EQUITY,15000000,0.15"
                  aria-label="보유 자산 CSV 입력"
                />
                <div>
                  <button type="button" className="btn btn-secondary" onClick={applyCsv}>CSV 붙여넣기 적용</button>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table className="sim-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left" }}>코드</th>
                      <th style={{ textAlign: "left" }}>자산명</th>
                      <th>자산군</th>
                      <th>평가금액(원)</th>
                      <th>연 보수(%)</th>
                      <th>입력 방식</th>
                      <th>삭제</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: "center", color: "var(--text-faint)", padding: "24px 14px", lineHeight: 1.65 }}>
                          등록된 자산이 없습니다.
                          <br />
                          &lsquo;예시 CSV 채우기&rsquo; 또는 &lsquo;행 추가&rsquo;를 눌러 시작해 주세요.
                        </td>
                      </tr>
                    ) : rows.map((r, idx) => (
                      <tr key={`${idx}-${r.ticker}`}>
                        <td style={{ textAlign: "left" }}>
                          <input className="field-input" style={{ width: "100px", padding: "6px 8px" }} value={r.ticker} onChange={e => updateRow(idx, { ticker: e.target.value })} placeholder="069500" />
                        </td>
                        <td style={{ textAlign: "left" }}>
                          <input className="field-input" style={{ width: "190px", padding: "6px 8px" }} value={r.assetName} onChange={e => updateRow(idx, { assetName: e.target.value })} placeholder="KODEX 200" />
                        </td>
                        <td>
                          <select className="field-input" style={{ width: "120px", padding: "6px 8px" }} value={r.assetClass} onChange={e => updateRow(idx, { assetClass: e.target.value as AssetClass })}>
                            {ASSET_CLASSES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                          </select>
                        </td>
                        <td>
                          <input className="field-input" style={{ width: "130px", padding: "6px 8px", textAlign: "right" }} type="number" min={0} value={r.amountKrw} onChange={e => updateRow(idx, { amountKrw: Number(e.target.value) })} />
                        </td>
                        <td>
                          <input className="field-input" style={{ width: "84px", padding: "6px 8px", textAlign: "right" }} type="number" min={0} max={10} step={0.01} value={r.annualFeePct} onChange={e => updateRow(idx, { annualFeePct: Number(e.target.value) })} />
                        </td>
                        <td style={{ fontSize: "12px", color: "var(--text-faint)" }}>{r.linkSource}</td>
                        <td>
                          <button type="button" className="remove-button" onClick={() => removeRow(idx)}>삭제</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {err && <p style={{ margin: 0, color: "var(--danger-text)", fontSize: "13.5px" }}>{err}</p>}
              {msg && <p style={{ margin: 0, color: "var(--good-text)", fontSize: "13.5px" }}>{msg}</p>}

              <div>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={saveAndDiagnose}>
                  {busy ? "저장 및 진단 중..." : "저장 및 RA 샌드박스 진단 실행"}
                </button>
              </div>
            </section>

            {diagnosis && (
              <>
                <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px" }}>
                  <article className="wts-panel" style={{ padding: "18px 20px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ fontSize: "12px", color: "var(--text-faint)", fontWeight: 600 }}>총 평가금액</div>
                    <strong style={{ fontSize: "20px", fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>{krw(diagnosis.totalAmountKrw)}</strong>
                    <div style={{ fontSize: "12px", lineHeight: 1.45, color: "var(--text-faint)" }}>{diagnosis.holdingCount}개 항목</div>
                  </article>
                  <article className="wts-panel" style={{ padding: "18px 20px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ fontSize: "12px", color: "var(--text-faint)", fontWeight: 600 }}>집중도 지수 (HHI)</div>
                    <strong style={{ fontSize: "20px", fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>{diagnosis.hhiConcentration.toLocaleString("ko-KR")}</strong>
                    <div style={{ fontSize: "12px", lineHeight: 1.45, color: "var(--text-muted)" }}>{diagnosis.hhiLabel} (1,500 미만 분산 양호)</div>
                  </article>
                  <article className="wts-panel" style={{ padding: "18px 20px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ fontSize: "12px", color: "var(--text-faint)", fontWeight: 600 }}>가중 평균 연 보수</div>
                    <strong style={{ fontSize: "20px", fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>{diagnosis.weightedAnnualFeePct.toFixed(2)}%</strong>
                    <div style={{ fontSize: "12px", lineHeight: 1.45, color: "var(--text-faint)" }}>연간 추정 비용 {krw(diagnosis.estimatedAnnualFeeKrw)}</div>
                  </article>
                  <article className="wts-panel" style={{ padding: "18px 20px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ fontSize: "12px", color: "var(--text-faint)", fontWeight: 600 }}>연계 시장 레짐</div>
                    <strong style={{ fontSize: "20px", color: "var(--text)" }}>{diagnosis.currentRegimeLevel}</strong>
                    <div style={{ fontSize: "12px", lineHeight: 1.45, color: "var(--text-faint)" }}>출처: {diagnosis.regimeSource}</div>
                  </article>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  {diagnosis.raModels.map(model => (
                    <article key={model.code} className="wts-panel" style={{ padding: "22px 24px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "14px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                        <div style={{ maxWidth: "64ch" }}>
                          <h3 style={{ margin: "0 0 6px", fontSize: "16px", lineHeight: 1.4, color: "var(--text)" }}>{model.name}</h3>
                          <p style={{ margin: 0, fontSize: "13.5px", lineHeight: 1.65, color: "var(--text-muted)", wordBreak: "keep-all" }}>{model.summary}</p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: "12px", color: "var(--text-faint)" }}>단순 추정 변동성</span>
                          <div style={{ fontSize: "17px", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>{model.estimatedVolPct.toFixed(2)}%</div>
                        </div>
                      </div>

                      {model.proLocked ? (
                        <div style={{ padding: "16px 18px", border: "1px solid var(--border)", borderRadius: "10px", background: "var(--surface-soft)", color: "var(--text-muted)", fontSize: "13px", lineHeight: 1.68, display: "flex", flexDirection: "column", gap: "4px" }}>
                          <p style={{ margin: 0 }}>
                            <strong>PRO 기능 잠금:</strong> 자산군별 목표 비중과 리밸런싱 조정액 편차표는 <code>PRO_QA_SANDBOX</code> 티어에서 열립니다.
                          </p>
                          <p style={{ margin: 0, fontSize: "12.5px" }}>
                            실결제는 없으며, 로컬 운영 콘솔 <code>127.0.0.1:5174</code> 가입자 관리 탭에서 즉시 전환해 QA할 수 있습니다.
                          </p>
                        </div>
                      ) : (
                        <div style={{ overflowX: "auto" }}>
                          <table className="sim-table">
                            <thead>
                              <tr>
                                <th style={{ textAlign: "left" }}>자산군</th>
                                <th>현재 금액</th>
                                <th>현재 비중</th>
                                <th>모델 비중</th>
                                <th>조정 필요액(편차)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {model.allocations.map(a => (
                                <tr key={a.assetClass}>
                                  <th style={{ textAlign: "left" }}>{a.label}</th>
                                  <td>{krw(a.currentAmountKrw)}</td>
                                  <td>{a.currentWeightPct.toFixed(2)}%</td>
                                  <td>{a.targetWeightPct !== null ? `${a.targetWeightPct.toFixed(2)}%` : "-"}</td>
                                  <td style={{ color: (a.deltaKrw ?? 0) > 0 ? "var(--up-text)" : (a.deltaKrw ?? 0) < 0 ? "var(--down-text)" : "var(--text)" }}>
                                    {a.deltaKrw !== null ? `${a.deltaKrw > 0 ? "+" : ""}${krw(a.deltaKrw)}` : "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </article>
                  ))}
                </section>
              </>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
