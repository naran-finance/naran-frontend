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
  type WealthAllocationRow,
  type WealthDiagnosisResponse,
  type WealthEntitlementResponse,
  type WealthHoldingInput,
} from "../api/client";

type StorageMode = "LOCAL" | "SERVER";

const LOCAL_HOLDINGS_KEY = "naran.wealth.localHoldings.v1";

const ASSET_CLASSES: { value: AssetClass; label: string; assumedVolPct: number }[] = [
  { value: "KR_EQUITY", label: "국내주식", assumedVolPct: 20.0 },
  { value: "US_EQUITY", label: "해외주식", assumedVolPct: 17.0 },
  { value: "BOND", label: "채권", assumedVolPct: 6.0 },
  { value: "CASH", label: "현금성", assumedVolPct: 1.5 },
  { value: "GOLD", label: "금/원자재", assumedVolPct: 14.0 },
  { value: "ALTERNATIVE", label: "대체자산", assumedVolPct: 12.0 },
];

const VALID_ASSET_CLASSES = new Set<string>(ASSET_CLASSES.map(c => c.value));

const DEFAULT_REGULATORY_NOTICE =
  "이론 모델 비교 계산기(교육/QA용 샌드박스) 결과입니다. "
  + "금융위 마이데이터 허가, 투자자문업/일임업 등록, 코스콤 로보어드바이저 테스트베드 미통과 단계로 "
  + "개별 매수/매도 지시, 투자자문 또는 매매 권유가 아닙니다. "
  + "금융상품은 원금 손실이 발생할 수 있으며 모든 투자 판단과 책임은 본인에게 귀속됩니다.";

const SAMPLE_CSV = `069500,KODEX 200,KR_EQUITY,15000000,0.15
360750,TIGER 미국S&P500,US_EQUITY,12000000,0.07
305080,TIGER 미국채10년선물,BOND,8000000,0.09
CASH,CMA/예금 대기 자금,CASH,5000000,0.00`;

const DEFAULT_LINK_PROVIDERS: WealthEntitlementResponse["assetLinkProviders"] = [
  {
    code: "LOCAL_BROWSER",
    label: "이 브라우저 전용 저장 (기본)",
    status: "ACTIVE",
    description: "보유 자산 내역을 서버에 전송하지 않고 현재 브라우저에서만 비중, 집중도(HHI), 보수 잠식, 균등 배분 비교를 계산합니다.",
  },
  {
    code: "MANUAL_CSV",
    label: "직접 입력 및 CSV 가져오기",
    status: "ACTIVE",
    description: "보유 자산군과 평가금액을 직접 입력하거나 CSV로 붙여넣어 비교합니다. 서버 저장 모드 선택 시에만 계정 DB에 기록됩니다.",
  },
  {
    code: "MYDATA",
    label: "마이데이터 계좌 연동",
    status: "REGULATED_LOCKED",
    description: "금융위 본인신용정보관리업(마이데이터) 허가 및 보안 심사 완료 전 미제공 기능입니다.",
  },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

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

function normalizeHolding(raw: unknown): WealthHoldingInput | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const ticker = typeof item.ticker === "string" ? item.ticker.slice(0, 32) : "";
  const assetName = typeof item.assetName === "string" ? item.assetName.slice(0, 120) : "";
  const acRaw = typeof item.assetClass === "string" ? item.assetClass.toUpperCase() : "KR_EQUITY";
  const assetClass = VALID_ASSET_CLASSES.has(acRaw) ? (acRaw as AssetClass) : "KR_EQUITY";
  const amountKrw = Number(item.amountKrw);
  const annualFeePct = Number(item.annualFeePct);
  if (!Number.isFinite(amountKrw) || amountKrw < 0) return null;
  if (!Number.isFinite(annualFeePct) || annualFeePct < 0 || annualFeePct > 10) return null;
  const linkSource = item.linkSource === "CSV" ? "CSV" : "MANUAL";
  return { ticker, assetName, assetClass, amountKrw, annualFeePct, linkSource };
}

function readLocalHoldings(): WealthHoldingInput[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_HOLDINGS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeHolding).filter((x): x is WealthHoldingInput => x !== null);
  } catch {
    return [];
  }
}

function writeLocalHoldings(items: WealthHoldingInput[]): boolean {
  try {
    window.localStorage.setItem(LOCAL_HOLDINGS_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

function removeLocalHoldings(): boolean {
  try {
    window.localStorage.removeItem(LOCAL_HOLDINGS_KEY);
    return true;
  } catch {
    return false;
  }
}

function estimatedEqualVolPct(): number {
  const w = 1 / ASSET_CLASSES.length;
  let variance = 0;
  for (const ac of ASSET_CLASSES) {
    const contrib = w * ac.assumedVolPct;
    variance += contrib * contrib;
  }
  return round2(Math.sqrt(variance));
}

function estimatedInverseVolPct(): number {
  const minVol = 4.5;
  const cashCap = 15.0;
  const invs = ASSET_CLASSES.map(ac => ({
    value: ac.value,
    vol: ac.assumedVolPct,
    inv: 1 / Math.max(minVol, ac.assumedVolPct),
  }));
  const sumInv = invs.reduce((s, i) => s + i.inv, 0);
  const raw = invs.map(i => ({ ...i, w: (i.inv / sumInv) * 100 }));
  const cashRaw = raw.find(i => i.value === "CASH")?.w ?? 0;
  const othersSum = raw.filter(i => i.value !== "CASH").reduce((s, i) => s + i.w, 0);
  const scale = cashRaw > cashCap && othersSum > 0 ? (othersSum + cashRaw - cashCap) / othersSum : 1;
  let variance = 0;
  for (const item of raw) {
    const wPct = item.value === "CASH" && cashRaw > cashCap ? cashCap : item.w * scale;
    const contrib = (wPct / 100) * item.vol;
    variance += contrib * contrib;
  }
  return round2(Math.sqrt(variance));
}

function buildLocalDiagnosis(
  items: WealthHoldingInput[],
  planTier: "FREE" | "PRO_QA_SANDBOX",
  isPro: boolean,
  regulatoryNotice: string,
): WealthDiagnosisResponse {
  const validItems = items.filter(r => r.amountKrw >= 0 && Number.isFinite(r.amountKrw));
  const total = validItems.reduce((sum, r) => sum + r.amountKrw, 0);
  const byClass = new Map<AssetClass, number>(ASSET_CLASSES.map(c => [c.value, 0]));
  let hhi = 0;
  let feeSum = 0;

  for (const item of validItems) {
    byClass.set(item.assetClass, (byClass.get(item.assetClass) ?? 0) + item.amountKrw);
    const feePct = Number.isFinite(item.annualFeePct) ? Math.max(0, Math.min(10, item.annualFeePct)) : 0;
    feeSum += item.amountKrw * (feePct / 100);
    if (total > 0) {
      const wPct = (item.amountKrw / total) * 100;
      hhi += wPct * wPct;
    }
  }

  const weightedFeePct = total > 0 ? (feeSum / total) * 100 : 0;
  const hhiLabel = hhi >= 2500 ? "집중 높음" : hhi >= 1500 ? "보통" : total > 0 ? "분산 양호" : "자산 없음";
  const equalTargetPct = 100 / ASSET_CLASSES.length;
  const equalTargetRatio = equalTargetPct / 100;

  const currentBreakdown: WealthAllocationRow[] = ASSET_CLASSES.map(ac => {
    const amt = byClass.get(ac.value) ?? 0;
    return {
      assetClass: ac.value,
      label: ac.label,
      currentAmountKrw: Math.round(amt),
      currentWeightPct: total > 0 ? round2((amt / total) * 100) : 0,
      targetWeightPct: null,
      deltaKrw: null,
    };
  });

  const equalRows: WealthAllocationRow[] = ASSET_CLASSES.map(ac => {
    const amt = byClass.get(ac.value) ?? 0;
    return {
      assetClass: ac.value,
      label: ac.label,
      currentAmountKrw: Math.round(amt),
      currentWeightPct: total > 0 ? round2((amt / total) * 100) : 0,
      targetWeightPct: round2(equalTargetPct),
      deltaKrw: total > 0 ? Math.round(total * equalTargetRatio - amt) : null,
    };
  });

  const lockedRows = (code: string, name: string, summary: string, volPct: number) => ({
    code,
    name,
    summary,
    estimatedVolPct: volPct,
    proLocked: true,
    allocations: currentBreakdown,
  });

  const equalVol = estimatedEqualVolPct();
  const rpVol = estimatedInverseVolPct();

  return {
    planTier,
    isPro,
    totalAmountKrw: Math.round(total),
    holdingCount: validItems.length,
    hhiConcentration: Math.round(hhi),
    hhiLabel,
    weightedAnnualFeePct: round2(weightedFeePct),
    estimatedAnnualFeeKrw: Math.round(feeSum),
    currentRegimeLevel: "LOCAL_ONLY",
    regimeSource: "BROWSER_ONLY",
    regulatoryNotice,
    currentBreakdown,
    raModels: [
      {
        code: "EQUAL_WEIGHT",
        name: "균등 배분 (이론 기준선)",
        summary: `${ASSET_CLASSES.length}개 자산군에 같은 비중을 두는 이론 모델 비교 계산기(교육/QA용) 기준선입니다. 가정 변동성과 시장 레짐은 반영하지 않으며 개별 매수/매도 지시가 아닙니다.`,
        estimatedVolPct: equalVol,
        proLocked: false,
        allocations: equalRows,
      },
      lockedRows(
        "RISK_PARITY_INV_VOL",
        "위험 균형 (역변동성)",
        "자산군별 가정 변동성(교육용 고정값)의 역수에 비례해 비중을 나누고 현금성 상한을 적용하는 이론 모델 비교 예시입니다.",
        rpVol,
      ),
      lockedRows(
        "REGIME_AWARE_SANDBOX",
        "레짐 연동 방어형 (Quant Lab 연계)",
        "서버의 시장 레짐 상태와 결합해 가정 규칙에 따른 비중 변화를 교육용으로 비교하는 모델입니다. 브라우저 전용 모드에서는 보유 자산이 서버로 전송되지 않으므로 상세 비교를 조회하지 않습니다.",
        rpVol,
      ),
    ],
  };
}

/** 자산 배분 이론 모델 비교 계산기 (/wealth) — 기본 브라우저 로컬 저장(Zero-Upload). */
export default function WealthPage() {
  const { user } = useAuth();
  const [storageMode, setStorageMode] = useState<StorageMode>("LOCAL");
  const [entitlement, setEntitlement] = useState<WealthEntitlementResponse | null>(null);
  const [localRows, setLocalRows] = useState<WealthHoldingInput[]>(() => readLocalHoldings());
  const [serverRows, setServerRows] = useState<WealthHoldingInput[]>([]);
  const [serverLoaded, setServerLoaded] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [localDiagnosis, setLocalDiagnosis] = useState<WealthDiagnosisResponse | null>(() => {
    const initial = readLocalHoldings();
    return initial.length > 0 ? buildLocalDiagnosis(initial, "FREE", false, DEFAULT_REGULATORY_NOTICE) : null;
  });
  const [serverDiagnosis, setServerDiagnosis] = useState<WealthDiagnosisResponse | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = storageMode === "LOCAL" ? localRows : serverRows;
  const diagnosis = storageMode === "LOCAL" ? localDiagnosis : serverDiagnosis;
  const noticeText = entitlement?.regulatoryNotice || DEFAULT_REGULATORY_NOTICE;

  const lowFeeBenchmarkPct = 0.05;
  const tenYearCurrentFeeKrw = diagnosis ? diagnosis.estimatedAnnualFeeKrw * 10 : 0;
  const benchmarkAnnualFeeKrw = diagnosis ? Math.round(diagnosis.totalAmountKrw * (lowFeeBenchmarkPct / 100)) : 0;
  const tenYearBenchmarkFeeKrw = benchmarkAnnualFeeKrw * 10;
  const tenYearFeeDiffKrw = Math.max(0, tenYearCurrentFeeKrw - tenYearBenchmarkFeeKrw);
  const feeChartMaxKrw = Math.max(tenYearCurrentFeeKrw, tenYearBenchmarkFeeKrw, 1);

  const topFeeHoldings = rows
    .map((r, idx) => {
      const amt = Number.isFinite(r.amountKrw) ? Math.max(0, r.amountKrw) : 0;
      const feePct = Number.isFinite(r.annualFeePct) ? Math.max(0, Math.min(10, r.annualFeePct)) : 0;
      const annualCost = Math.round(amt * (feePct / 100));
      return {
        key: `${idx}-${r.ticker}-${r.assetName}`,
        label: r.assetName.trim() || r.ticker.trim() || "미입력 자산",
        ticker: r.ticker.trim(),
        annualFeePct: feePct,
        tenYearCost: annualCost * 10,
      };
    })
    .filter(item => item.tenYearCost > 0)
    .sort((a, b) => b.tenYearCost - a.tenYearCost)
    .slice(0, 4);

  useEffect(() => {
    if (!user) {
      setEntitlement(null);
      setServerRows([]);
      setServerLoaded(false);
      setServerDiagnosis(null);
      setStorageMode("LOCAL");
      return;
    }
    let alive = true;
    Promise.all([api.getWealthEntitlement(), api.getWealthHoldings()])
      .then(([ent, hld]) => {
        if (!alive) return;
        setEntitlement(ent);
        const mapped: WealthHoldingInput[] = hld.items.map(i => ({
          ticker: i.ticker,
          assetName: i.assetName,
          assetClass: i.assetClass,
          amountKrw: i.amountKrw,
          annualFeePct: i.annualFeePct,
          linkSource: i.linkSource === "CSV" ? "CSV" : "MANUAL",
        }));
        setServerRows(mapped);
        setServerLoaded(true);
        if (mapped.length > 0) {
          api.diagnoseWealthPortfolio()
            .then(d => { if (alive) setServerDiagnosis(d); })
            .catch(() => {});
        }
      })
      .catch(reason => {
        if (alive) setErr(reason instanceof ApiError ? reason.message : "계정 정보를 불러오지 못했습니다.");
      });
    return () => { alive = false; };
  }, [user]);

  const setActiveRows = (updater: (prev: WealthHoldingInput[]) => WealthHoldingInput[]) => {
    if (storageMode === "LOCAL") {
      setLocalRows(updater);
    } else {
      setServerRows(updater);
    }
  };

  const switchMode = (next: StorageMode) => {
    setErr(null);
    setMsg(null);
    setStorageMode(next);
    if (next === "LOCAL") {
      if (localRows.length > 0) {
        setLocalDiagnosis(buildLocalDiagnosis(
          localRows,
          entitlement?.planTier ?? "FREE",
          entitlement?.isPro ?? false,
          noticeText,
        ));
      }
      setMsg("이 브라우저 전용(서버 미전송) 모드로 전환했습니다.");
    } else if (user) {
      setMsg(
        serverRows.length > 0
          ? `서버 계정에 저장된 자산 ${serverRows.length}건을 불러왔습니다.`
          : "서버 계정 저장 모드입니다. 저장 버튼을 누르거나 로그인할 때 옮기기를 고른 경우에만 계정 DB로 전송됩니다.",
      );
    }
  };

  const addRow = () => {
    setActiveRows(prev => [
      ...prev,
      { ticker: "", assetName: "", assetClass: "KR_EQUITY", amountKrw: 1000000, annualFeePct: 0.1, linkSource: "MANUAL" },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<WealthHoldingInput>) => {
    setActiveRows(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const removeRow = (idx: number) => {
    setActiveRows(prev => prev.filter((_, i) => i !== idx));
  };

  const applyCsv = () => {
    setErr(null);
    setMsg(null);
    const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed: WealthHoldingInput[] = [];
    for (const line of lines) {
      const cols = line.split(",").map(c => c.trim());
      if (cols.length < 4) continue;
      if (cols[0].toLowerCase() === "ticker") continue;
      const ac = VALID_ASSET_CLASSES.has(cols[2].toUpperCase()) ? (cols[2].toUpperCase() as AssetClass) : "KR_EQUITY";
      const amt = Number(cols[3]);
      const fee = cols[4] !== undefined ? Number(cols[4]) : 0;
      if (!Number.isFinite(amt) || amt < 0) continue;
      parsed.push({
        ticker: cols[0].slice(0, 32),
        assetName: cols[1].slice(0, 120),
        assetClass: ac,
        amountKrw: amt,
        annualFeePct: Number.isFinite(fee) ? Math.max(0, Math.min(10, fee)) : 0,
        linkSource: "CSV",
      });
    }
    if (parsed.length === 0) {
      setErr("유효한 CSV 행이 없습니다. 형식: 코드,자산명,자산군,평가금액,연보수%");
      return;
    }
    setActiveRows(() => parsed);
    setMsg(
      storageMode === "LOCAL"
        ? `CSV ${parsed.length}건을 불러왔습니다. '이 브라우저에 저장 및 비교 계산'을 눌러 반영하세요. (서버 미전송)`
        : `CSV ${parsed.length}건을 불러왔습니다. '서버에 저장 및 비교 계산'을 눌러 반영하세요.`,
    );
  };

  const clearLocalData = () => {
    setErr(null);
    const ok = removeLocalHoldings();
    setLocalRows([]);
    setLocalDiagnosis(null);
    setMsg(
      ok
        ? "이 브라우저에 저장된 자산 내역을 삭제했습니다."
        : "현재 화면의 입력 내역을 비웠습니다. (브라우저 저장소 접근이 제한된 환경입니다.)",
    );
  };

  const saveAndCalculate = async () => {
    setErr(null);
    setMsg(null);

    if (storageMode === "LOCAL") {
      const valid = localRows.filter(r => r.ticker.trim() && r.assetName.trim());
      if (valid.length !== localRows.length) {
        setErr("코드와 자산명이 비어 있는 행을 채우거나 삭제한 뒤 다시 계산해 주세요.");
        return;
      }
      const persisted = writeLocalHoldings(valid);
      const calc = buildLocalDiagnosis(
        valid,
        entitlement?.planTier ?? "FREE",
        entitlement?.isPro ?? false,
        noticeText,
      );
      setLocalDiagnosis(calc);
      setMsg(
        persisted
          ? `보유 자산 ${valid.length}건을 이 브라우저에만 저장하고 이론 모델 비교 계산을 완료했습니다. (서버 미전송)`
          : `브라우저 저장소 접근이 제한되어 현재 탭 메모리에서만 ${valid.length}건의 비교 계산을 완료했습니다. (서버 미전송)`,
      );
      return;
    }

    if (!user) {
      setErr("서버 계정 저장 모드는 로그인 후 이용할 수 있습니다.");
      return;
    }

    setBusy(true);
    try {
      const valid = serverRows.filter(r => r.ticker.trim() && r.assetName.trim());
      await api.saveWealthHoldings(valid);
      const diag = await api.diagnoseWealthPortfolio();
      setServerDiagnosis(diag);
      setServerRows(valid);
      setMsg(`보유 자산 ${valid.length}건을 서버 계정에 저장하고 이론 모델 비교 계산을 완료했습니다.`);
    } catch (reason) {
      setErr(reason instanceof ApiError ? reason.message : "저장 또는 비교 계산 중 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const providers = entitlement?.assetLinkProviders ?? DEFAULT_LINK_PROVIDERS;

  return (
    <div className="app-page wts-page">
      <Header />
      <main className="academy-wrap" style={{ display: "flex", flexDirection: "column", gap: "24px", wordBreak: "keep-all", overflowWrap: "break-word" }}>
        <section className="wts-panel" style={{ padding: "28px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "20px" }}>
          <div style={{ maxWidth: "66ch", display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              <span className="editorial-kicker" style={{ margin: 0 }}>이론 모델 비교 / 자산 배분 계산기 / 교육용 샌드박스</span>
              <span className="academy-badge" style={{
                background: storageMode === "LOCAL" ? "var(--good-bg)" : "var(--surface-soft)",
                color: storageMode === "LOCAL" ? "var(--good-text)" : "var(--text-muted)",
              }}>
                {storageMode === "LOCAL" ? "이 브라우저 전용 (서버 미전송)" : "서버 계정 저장 모드"}
              </span>
              {entitlement && (
                <span className="academy-badge" style={{
                  background: entitlement.isPro ? "var(--good-bg)" : "var(--surface-soft)",
                  color: entitlement.isPro ? "var(--good-text)" : "var(--text-muted)",
                }}>
                  현재 티어: {entitlement.isPro ? "PRO QA" : "FREE"} (서버 최대 {entitlement.maxHoldings}종목)
                </span>
              )}
            </div>
            <h1 style={{ margin: 0, fontSize: "clamp(24px, 2.8vw, 32px)", lineHeight: 1.32, color: "var(--text)", wordBreak: "keep-all" }}>
              자산 배분 이론 모델 비교 계산기
            </h1>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {splitSentences(noticeText).map(line => (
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

        <section className="wts-panel" style={{ padding: "20px 24px", border: "1px solid var(--border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: "14px" }} aria-label="데이터 저장 위치 선택">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <strong style={{ fontSize: "15px", color: "var(--text)" }}>저장 방식 선택 (개인정보 최소 저장 기본)</strong>
              <span style={{ fontSize: "13px", lineHeight: 1.6, color: "var(--text-muted)" }}>
                기본값은 서버로 전송하지 않는 브라우저 로컬 전용 모드입니다. 로그인 없이도 비중, 집중도(HHI), 보수 잠식, 균등 배분 비교를 바로 계산할 수 있습니다.
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }} role="group" aria-label="저장 모드 토글">
              <button
                type="button"
                className={storageMode === "LOCAL" ? "btn btn-primary" : "btn btn-secondary"}
                aria-pressed={storageMode === "LOCAL"}
                onClick={() => switchMode("LOCAL")}
              >
                이 브라우저에만 저장 (서버 미전송)
              </button>
              <button
                type="button"
                className={storageMode === "SERVER" ? "btn btn-primary" : "btn btn-secondary"}
                aria-pressed={storageMode === "SERVER"}
                onClick={() => switchMode("SERVER")}
              >
                서버 계정 저장 (선택)
              </button>
            </div>
          </div>

          {storageMode === "LOCAL" && user && serverLoaded && serverRows.length > 0 && (
            <div style={{
              padding: "12px 14px",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              background: "var(--surface-soft)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              fontSize: "13px",
              color: "var(--text-muted)",
              lineHeight: 1.6,
            }}>
              <span>
                서버 계정에 기존 저장 자산 <strong style={{ color: "var(--text)" }}>{serverRows.length}건</strong>이 있습니다. 현재는 이 브라우저 전용(서버 미전송) 모드여서 서로 덮어쓰지 않습니다.
              </span>
              <button type="button" className="btn btn-secondary" onClick={() => switchMode("SERVER")}>
                서버 저장 데이터 불러오기
              </button>
            </div>
          )}

          {storageMode === "SERVER" && (
            <div style={{
              padding: "12px 14px",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              background: "var(--surface-soft)",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12.5px",
              color: "var(--text-muted)",
              lineHeight: 1.65,
            }}>
              {user ? (
                <>
                  <p style={{ margin: 0 }}>
                    <strong style={{ color: "var(--text)" }}>서버 저장 처리방침 고지:</strong> 저장 버튼을 누르거나 로그인 화면에서 보유 자산 옮기기를 고르면 입력한 코드, 자산명, 자산군, 평가금액, 연 보수율이 본인 계정의 DB(<code>user_asset_holdings</code>)에 저장됩니다.
                  </p>
                  <p style={{ margin: 0 }}>
                    저장 데이터는 로그인한 본인의 이론 모델 비교 계산에만 사용되며, 실계좌 마이데이터 연동이나 외부 제3자 제공은 하지 않습니다. 언제든 항목을 삭제하거나 &lsquo;이 브라우저에만 저장&rsquo; 모드로 전환할 수 있습니다.
                  </p>
                </>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                  <span>
                    서버 계정 저장 모드와 PRO QA 티어 전환은 로그인 후 이용할 수 있습니다. 실결제는 진행되지 않습니다.
                  </span>
                  <Link to="/login" className="btn btn-primary">로그인 / 회원가입</Link>
                </div>
              )}
            </div>
          )}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          {providers.map(p => {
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

        {(storageMode === "LOCAL" || user) && (
          <section className="wts-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "16.5px", lineHeight: 1.4, color: "var(--text)" }}>
                1. 보유 자산 입력 / CSV 가져오기 ({storageMode === "LOCAL" ? "이 브라우저 전용" : "서버 계정 저장"})
              </h2>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCsvText(SAMPLE_CSV)}>예시 CSV 채우기</button>
                <button type="button" className="btn btn-secondary" onClick={addRow}>행 추가</button>
                {storageMode === "LOCAL" && localRows.length > 0 && (
                  <button type="button" className="btn btn-secondary" onClick={clearLocalData}>브라우저 저장 삭제</button>
                )}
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
                        <input className="field-input" style={{ width: "130px", padding: "6px 8px", textAlign: "right", fontVariantNumeric: "tabular-nums" }} type="number" min={0} value={r.amountKrw} onChange={e => updateRow(idx, { amountKrw: Number(e.target.value) })} />
                      </td>
                      <td>
                        <input className="field-input" style={{ width: "84px", padding: "6px 8px", textAlign: "right", fontVariantNumeric: "tabular-nums" }} type="number" min={0} max={10} step={0.01} value={r.annualFeePct} onChange={e => updateRow(idx, { annualFeePct: Number(e.target.value) })} />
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

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={saveAndCalculate}>
                {busy
                  ? "저장 및 계산 중..."
                  : storageMode === "LOCAL"
                    ? "이 브라우저에 저장 및 이론 비교 계산"
                    : "서버에 저장 및 이론 모델 비교 계산"}
              </button>
              <span style={{ fontSize: "12px", color: "var(--text-faint)" }}>
                {storageMode === "LOCAL"
                  ? "입력한 자산 내역은 외부 서버로 전송되지 않습니다."
                  : "저장 클릭 시 본인 계정의 DB에 반영됩니다."}
              </span>
            </div>
          </section>
        )}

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
                <div style={{ fontSize: "12px", color: "var(--text-faint)", fontWeight: 600 }}>
                  {storageMode === "LOCAL" ? "계산 및 저장 위치" : "연계 시장 레짐"}
                </div>
                <strong style={{ fontSize: "20px", color: "var(--text)" }}>
                  {storageMode === "LOCAL" ? "브라우저 전용" : diagnosis.currentRegimeLevel}
                </strong>
                <div style={{ fontSize: "12px", lineHeight: 1.45, color: "var(--text-faint)" }}>
                  {storageMode === "LOCAL" ? "서버 미전송 (로컬 계산)" : `출처: ${diagnosis.regimeSource}`}
                </div>
              </article>
            </section>

            <section
              className="wts-panel"
              aria-label="연 보수 잠식 시각화 및 10년 단순 누적 비교"
              style={{
                padding: "22px 24px",
                border: "1px solid var(--border)",
                borderRadius: "14px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxWidth: "66ch" }}>
                  <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "var(--text)" }}>
                    연 보수 잠식 시각화 및 10년 단순 누적 비교
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.65, color: "var(--text-muted)" }}>
                    현재 가중 평균 연 보수({diagnosis.weightedAnnualFeePct.toFixed(2)}%)와 저보수 기준 예시(연 {lowFeeBenchmarkPct.toFixed(2)}%)를 같은 평가금액 기준으로 나란히 비교합니다.
                  </p>
                </div>
                <Link to="/compare" className="btn btn-primary">
                  더 낮은 보수 ETF 찾기 →
                </Link>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "14px" }}>
                <article
                  style={{
                    padding: "16px 18px",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                    background: "var(--surface-paper)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <span style={{ fontSize: "12px", color: "var(--text-faint)", fontWeight: 600 }}>
                    현재 구성 10년 단순 누적 추정 비용
                  </span>
                  <strong style={{ fontSize: "22px", fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>
                    {diagnosis.totalAmountKrw > 0 ? krw(tenYearCurrentFeeKrw) : "-"}
                  </strong>
                  <span style={{ fontSize: "12.5px", color: "var(--text-muted)", fontVariantNumeric: "tabular-nums", lineHeight: 1.55 }}>
                    연 추정 비용 {krw(diagnosis.estimatedAnnualFeeKrw)} (가중 연 보수 {diagnosis.weightedAnnualFeePct.toFixed(2)}%)
                  </span>
                </article>

                <article
                  style={{
                    padding: "16px 18px",
                    border: "1px solid var(--soft-accent-border)",
                    borderRadius: "12px",
                    background: "var(--primary-tint)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <span style={{ fontSize: "12px", color: "var(--primary)", fontWeight: 700 }}>
                    10년 단순 누적 추정 비용 차이(수익률 미가정 산술 계산)
                  </span>
                  <strong style={{ fontSize: "22px", fontVariantNumeric: "tabular-nums", color: "var(--text)" }}>
                    {diagnosis.totalAmountKrw > 0 ? krw(tenYearFeeDiffKrw) : "-"}
                  </strong>
                  <span style={{ fontSize: "12.5px", color: "var(--text-muted)", fontVariantNumeric: "tabular-nums", lineHeight: 1.55 }}>
                    {diagnosis.totalAmountKrw <= 0
                      ? "평가금액 입력 시 산술 차이가 자동 계산됩니다."
                      : diagnosis.weightedAnnualFeePct > lowFeeBenchmarkPct
                        ? `저보수 기준(연 ${lowFeeBenchmarkPct.toFixed(2)}%, 10년 ${krw(tenYearBenchmarkFeeKrw)}) 대비 추가 부담`
                        : `현재 가중 평균 보수가 저보수 기준(연 ${lowFeeBenchmarkPct.toFixed(2)}%) 이하입니다.`}
                  </span>
                </article>
              </div>

              {diagnosis.totalAmountKrw > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px", alignItems: "start" }}>
                  <div
                    style={{
                      padding: "16px 18px",
                      border: "1px solid var(--border)",
                      borderRadius: "12px",
                      background: "var(--surface-paper)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <strong style={{ fontSize: "13px", color: "var(--text)" }}>10년 단순 누적 보수 비교 막대</strong>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "12.5px", fontVariantNumeric: "tabular-nums" }}>
                        <span style={{ color: "var(--text)" }}>현재 포트폴리오 (연 {diagnosis.weightedAnnualFeePct.toFixed(2)}%)</span>
                        <strong style={{ color: "var(--text)" }}>{krw(tenYearCurrentFeeKrw)}</strong>
                      </div>
                      <div style={{ width: "100%", height: "10px", borderRadius: "999px", background: "var(--surface-soft)", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${tenYearCurrentFeeKrw > 0 ? Math.max(4, Math.round((tenYearCurrentFeeKrw / feeChartMaxKrw) * 100)) : 0}%`,
                            height: "100%",
                            borderRadius: "999px",
                            background: "var(--primary)",
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "12.5px", fontVariantNumeric: "tabular-nums" }}>
                        <span style={{ color: "var(--text-muted)" }}>저보수 기준 예시 (연 {lowFeeBenchmarkPct.toFixed(2)}%)</span>
                        <strong style={{ color: "var(--good-text)" }}>{krw(tenYearBenchmarkFeeKrw)}</strong>
                      </div>
                      <div style={{ width: "100%", height: "10px", borderRadius: "999px", background: "var(--surface-soft)", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${tenYearBenchmarkFeeKrw > 0 ? Math.max(4, Math.round((tenYearBenchmarkFeeKrw / feeChartMaxKrw) * 100)) : 0}%`,
                            height: "100%",
                            borderRadius: "999px",
                            background: "var(--good)",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: "16px 18px",
                      border: "1px solid var(--border)",
                      borderRadius: "12px",
                      background: "var(--surface-paper)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <strong style={{ fontSize: "13px", color: "var(--text)" }}>항목별 10년 단순 보수 부담 상위</strong>
                    {topFeeHoldings.length === 0 ? (
                      <p style={{ margin: 0, fontSize: "12.5px", color: "var(--text-muted)", lineHeight: 1.6 }}>
                        보수가 입력된 항목이 없습니다. 연 보수(%)를 입력하면 항목별 10년 누적 부담 비중이 표시됩니다.
                      </p>
                    ) : (
                      topFeeHoldings.map(item => {
                        const pctWidth = tenYearCurrentFeeKrw > 0
                          ? Math.max(4, Math.min(100, Math.round((item.tenYearCost / tenYearCurrentFeeKrw) * 100)))
                          : 0;
                        return (
                          <div key={item.key} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", fontSize: "12.5px", fontVariantNumeric: "tabular-nums" }}>
                              <span style={{ color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {item.label}{item.ticker ? ` (${item.ticker})` : ""}
                              </span>
                              <span style={{ color: "var(--text-muted)", flexShrink: 0 }}>
                                연 {item.annualFeePct.toFixed(2)}% / {krw(item.tenYearCost)}
                              </span>
                            </div>
                            <div style={{ width: "100%", height: "7px", borderRadius: "999px", background: "var(--surface-soft)", overflow: "hidden" }}>
                              <div
                                style={{
                                  width: `${pctWidth}%`,
                                  height: "100%",
                                  borderRadius: "999px",
                                  background: "var(--accent)",
                                }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", paddingTop: "8px", borderTop: "1px solid var(--border)" }}>
                <p style={{ margin: 0, fontSize: "12px", lineHeight: 1.6, color: "var(--text-faint)", maxWidth: "68ch" }}>
                  산술 계산 안내: 현재 평가금액이 10년간 변하지 않는다고 가정한 단순 누적 계산(평가금액 × 연 보수율 × 10년)이며, 미래 수익률, 복리 효과, 매매 수수료, 세금은 가정하지 않았습니다.
                </p>
                <Link to="/compare" className="btn btn-secondary btn-small">
                  더 낮은 보수 ETF 찾기 →
                </Link>
              </div>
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
                    <div style={{ padding: "16px 18px", border: "1px solid var(--border)", borderRadius: "10px", background: "var(--surface-soft)", color: "var(--text-muted)", fontSize: "13px", lineHeight: 1.68, display: "flex", flexDirection: "column", gap: "6px" }}>
                      <p style={{ margin: 0 }}>
                        <strong style={{ color: "var(--text)" }}>PRO 교육 도구 안내:</strong> 자산군별 모델 참고 비중과 모델 목표 비중 대비 참고 차이(교육용) 비교표는 서버 저장 모드의 <code>PRO_QA_SANDBOX</code> 티어에서 열립니다.
                      </p>
                      <p style={{ margin: 0, fontSize: "12.5px" }}>
                        이 기능은 개인 맞춤 투자자문이나 유료 종목 추천이 아닌 이론 모델 비교 교육 도구입니다.
                      </p>
                      <p style={{ margin: 0, fontSize: "12.5px" }}>
                        {storageMode === "LOCAL"
                          ? "현재는 개인정보 최소 저장(이 브라우저 전용) 모드여서 보유 자산을 서버로 전송하지 않습니다. 기본 지표와 균등 배분 기준선은 위에서 바로 확인할 수 있습니다."
                          : "실결제는 없으며, 로컬 운영 콘솔 127.0.0.1:5174 가입자 관리 탭에서 즉시 전환해 QA할 수 있습니다."}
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
                            <th>모델 참고 비중</th>
                            <th>모델 목표 비중 대비 참고 차이(교육용)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {model.allocations.map(a => (
                            <tr key={a.assetClass}>
                              <th style={{ textAlign: "left" }}>{a.label}</th>
                              <td style={{ fontVariantNumeric: "tabular-nums" }}>{krw(a.currentAmountKrw)}</td>
                              <td style={{ fontVariantNumeric: "tabular-nums" }}>{a.currentWeightPct.toFixed(2)}%</td>
                              <td style={{ fontVariantNumeric: "tabular-nums" }}>{a.targetWeightPct !== null ? `${a.targetWeightPct.toFixed(2)}%` : "-"}</td>
                              <td style={{ fontVariantNumeric: "tabular-nums", color: (a.deltaKrw ?? 0) > 0 ? "var(--up-text)" : (a.deltaKrw ?? 0) < 0 ? "var(--down-text)" : "var(--text)" }}>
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
      </main>
      <SiteFooter />
    </div>
  );
}
