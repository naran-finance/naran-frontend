import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, type WealthHoldingInput } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import CsvImport from "../components/wealth/CsvImport";
import FeeResult from "../components/wealth/FeeResult";
import HoldingsTable from "../components/wealth/HoldingsTable";
import ModelCompare from "../components/wealth/ModelCompare";
import SpreadResult from "../components/wealth/SpreadResult";
import { SAMPLE_ROWS, isSample, problemIn } from "../components/wealth/holdings";
import { useAccountSheet, useBrowserSheet } from "../components/wealth/useSheets";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useToast } from "../hooks/useToast";
import { scrollBehavior } from "../lib/motion";
import "../styles/wealth.css";

type Place = "browser" | "account";
const PLACES: { value: Place; label: string }[] = [
  { value: "browser", label: "이 브라우저에만" },
  { value: "account", label: "내 계정" },
];

export default function WealthPage() {
  const { user } = useAuth();
  return (
    <main className="page">
      <PageHead title="보유 자산 점검" lead="가진 자산을 적으면 어디에 쏠려 있고, 해마다 보수로 얼마가 나가는지 계산해 드려요." />
      {/* 로그인한 사람이 바뀌면 앞사람의 자산이 남지 않게 처음부터 다시 연다. */}
      <Checkup key={user?.id ?? "guest"} />
    </main>
  );
}

function Checkup() {
  const { user } = useAuth();
  const [place, setPlace] = useState<Place>("browser");
  const browser = useBrowserSheet();
  const account = useAccountSheet();
  const sheet = place === "browser" ? browser : account.sheet;
  const { rows, saved, result } = sheet;
  const { busy, error, setError, run } = useAction();
  const toast = useToast();
  // 빈 칸은 계산을 한 번 눌러 본 뒤에만 알린다. 고치면 저절로 사라진다.
  const [tried, setTried] = useState(false);
  const problem = tried ? problemIn(rows) : null;
  const [blocked, setBlocked] = useState(false);
  const results = useRef<HTMLDivElement>(null);
  const [counted, setCounted] = useState(0);
  const changed = JSON.stringify(rows) !== JSON.stringify(saved);

  useEffect(() => {
    if (counted === 0) return;
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ behavior: scrollBehavior() });
  }, [counted]);

  const choose = (next: Place) => {
    setPlace(next);
    setTried(false);
    setError(null);
  };

  const save = (next: WealthHoldingInput[]) => run(async () => {
    try {
      setBlocked(!await sheet.save(next));
    } catch (reason) {
      throw reason instanceof ApiError ? reason : new Error("저장하거나 계산하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
    }
  });

  const calculate = async () => {
    setTried(true);
    if (problemIn(rows) || !await save(rows)) return;
    setTried(false);
    setCounted(value => value + 1);
    toast.show("계산했어요. 결과를 아래에 보여 드려요.");
  };

  const clear = async () => {
    const where = place === "browser" ? "이 브라우저" : "내 계정";
    setTried(false);
    setError(null);
    if (saved.length === 0) return sheet.edit([]);
    if (!window.confirm(`${where}에 저장한 자산 ${saved.length}개를 모두 지울까요? 되돌릴 수 없어요.`)) return;
    if (await save([])) toast.show(`${where}에 저장한 자산을 지웠어요.`);
  };

  const stored = account.stored;
  const empty = saved.length > 0 ? "표를 비웠어요. 저장한 자산은 아직 그대로 남아 있어요."
    : `${place === "browser" ? "아직 적은 자산이 없어요." : "내 계정에 저장한 자산이 아직 없어요."} 한 줄씩 적거나, 예시로 먼저 계산해 볼 수 있어요.`;
  return (
    <>
      <section className="we-place" aria-label="저장할 곳 고르기">
        <strong>저장할 곳</strong>
        <Segmented label="저장할 곳" options={PLACES} value={place} onChange={choose} disabled={busy} />
        <p>
          {place === "account" ? <>표에 적은 코드, 이름, 자산군, 금액, 보수는 저장 단추를 누를 때만 서버의 내 계정에 저장되고, <Link to="/practice">{pageLabel("/practice")}</Link>에서 불러와 쓸 수 있어요.</>
            : user ? "적은 자산은 이 브라우저에만 저장하고 서버로 보내지 않아요. 로그아웃하면 지워져요."
            : "적은 자산은 이 브라우저에만 저장하고, 로그인할 때 옮기기를 고르지 않으면 서버로 보내지 않아요."}
        </p>
      </section>

      {place === "browser" && account.sheet.saved.length > 0 && (
        <Notice action={<button type="button" className="btn btn-secondary btn-small" aria-label="내 계정 자산 보기" onClick={() => choose("account")}>보기</button>}>
          내 계정에는 따로 저장한 자산이 {account.sheet.saved.length}개 있어요.
        </Notice>
      )}
      {place === "account" && !user && (
        <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: "/wealth" }}>로그인</Link>}>
          로그인하면 자산을 내 계정에 저장하고 다른 기기에서도 볼 수 있어요.
        </Notice>
      )}
      {place === "account" && user && !stored.data && (stored.failed
        ? <LoadError message="계정에 저장한 자산을 불러오지 못했어요." onRetry={stored.reload} />
        : <PageSkeleton rows={3} label="계정에 저장한 자산을 불러오는 중입니다" />)}

      {(place === "browser" || stored.data) && <>
        <section className="section we-input" aria-labelledby="we-input-title">
          <div className="section-head we-head">
            <h2 id="we-input-title">보유 자산</h2>
            {isSample(rows) && <Tag>예시 데이터</Tag>}
            <p>증권사나 은행 계좌를 자동으로 불러오는 기능은 없어서 직접 적어야 해요. 연 보수에는 상품 설명서의 <Link to="/glossary/total-expense-ratio">총보수</Link>를 적으면 돼요.</p>
          </div>
          <fieldset className="we-form" disabled={busy}>
            <HoldingsTable key={place} rows={rows} empty={empty} onChange={sheet.edit} onSample={() => sheet.edit(SAMPLE_ROWS)} showWrong={problem !== null} />
            <CsvImport key={`paste-${place}`} replaces={rows.length > 0} onImport={sheet.edit} />
            {(problem || error) && <Notice tone="danger">{problem ?? error}</Notice>}
            {blocked && place === "browser" && saved.length > 0 && <Notice tone="warn">이 브라우저가 저장을 막고 있어 계산만 했어요. 화면을 닫으면 적은 내용이 사라져요.</Notice>}
            {(rows.length > 0 || saved.length > 0) && (
              <div className="we-actions">
                {rows.length > 0 && (
                  <button type="button" className="btn btn-primary" onClick={() => void calculate()}>
                    {busy ? "저장하는 중…" : `${place === "browser" ? "이 브라우저에" : "내 계정에"} 저장하고 계산하기`}
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={() => void clear()}>{rows.length > 0 ? "모두 지우기" : "저장한 자산도 지우기"}</button>
              </div>
            )}
          </fieldset>
        </section>

        {place === "account" && account.opened.failed && !result && <LoadError message="저장한 자산의 점검 결과를 불러오지 못했어요." onRetry={account.opened.reload} />}
        {result && saved.length > 0 && (
          <div ref={results} className="we-results" tabIndex={-1} aria-label="점검 결과" role="group">
            {changed && <Notice tone="warn">표를 고친 뒤 아직 계산하지 않았어요. 아래는 마지막으로 계산한 결과예요.</Notice>}
            <SpreadResult diagnosis={result} rows={saved} />
            <FeeResult diagnosis={result} rows={saved} />
            <ModelCompare diagnosis={result} />
          </div>
        )}
      </>}
      {toast.node}
    </>
  );
}
