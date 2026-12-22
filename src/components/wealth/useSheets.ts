import { useMemo, useState } from "react";
import { api, type WealthHoldingInput } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import { diagnose, type Diagnosis } from "./diagnosis";
import { readLocalHoldings, removeLocalHoldings, writeLocalHoldings } from "./holdings";

/** 자산을 적는 표 하나. 이 브라우저 것과 내 계정 것이 서로 섞이거나 덮어쓰지 않게 따로 둔다. */
export interface Sheet {
  /** 지금 표에 적힌 것 */
  rows: WealthHoldingInput[];
  edit: (rows: WealthHoldingInput[]) => void;
  /** 마지막으로 저장한 것. 결과는 늘 이것으로 계산한 값이다. */
  saved: WealthHoldingInput[];
  result: Diagnosis | null;
  /** 저장하고 계산한다. 브라우저가 저장을 막아 계산만 했으면 false를 돌려준다. */
  save: (rows: WealthHoldingInput[]) => Promise<boolean>;
}

export function useBrowserSheet(): Sheet {
  const [rows, edit] = useState(readLocalHoldings);
  const [saved, setSaved] = useState(rows);
  const result = useMemo(() => (saved.length > 0 ? diagnose(saved) : null), [saved]);
  const save = async (next: WealthHoldingInput[]) => {
    edit(next);
    setSaved(next);
    return next.length > 0 ? writeLocalHoldings(next) : removeLocalHoldings();
  };
  return { rows, edit, saved, result, save };
}

const NONE: WealthHoldingInput[] = [];

async function openAccount(): Promise<WealthHoldingInput[]> {
  // 이용 범위 응답은 화면에 쓰지 않지만, 정해 둔 호출 순서라 함께 부른다.
  const [, holdings] = await Promise.all([api.getWealthEntitlement(), api.getWealthHoldings()]);
  return holdings.items.map(item => ({
    ticker: item.ticker,
    assetName: item.assetName,
    assetClass: item.assetClass,
    amountKrw: item.amountKrw,
    annualFeePct: item.annualFeePct,
    linkSource: item.linkSource === "CSV" ? "CSV" : "MANUAL",
  }));
}

/** 읽기는 로그인한 사람에게만 하고, 서버로 보내는 것은 save를 부를 때뿐이다. */
export function useAccountSheet() {
  const { user, checkingSession } = useAuth();
  const key = user && !checkingSession ? user.id : null;
  const stored = useLoad(key, openAccount);
  const opened = useLoad(stored.data && stored.data.length > 0 ? key : null, api.diagnoseWealthPortfolio);
  const [draft, setDraft] = useState<WealthHoldingInput[] | null>(null);
  const [kept, setKept] = useState<{ rows: WealthHoldingInput[]; result: Diagnosis } | null>(null);

  const saved = kept?.rows ?? stored.data ?? NONE;
  const save = async (next: WealthHoldingInput[]) => {
    await api.saveWealthHoldings(next);
    const result = await api.diagnoseWealthPortfolio();
    setKept({ rows: next, result });
    setDraft(null);
    return true;
  };
  const sheet: Sheet = { rows: draft ?? saved, edit: setDraft, saved, result: kept ? kept.result : opened.data, save };
  return { sheet, stored, opened };
}
