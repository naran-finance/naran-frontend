import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { PracticeProduct } from "../../api/types";
import { pageLabel } from "../../content/nav";
import { useAuth } from "../../context/AuthContext";
import { mixFromWealth, type Mix } from "./model";

type State = "idle" | "loading" | "empty" | "failed" | "done" | "cut";

/** 로그인한 사람이 보유 자산 점검에서 계정에 저장한 자산으로 배분을 채운다. 브라우저에만 둔 자산은 서버로 보내지 않는다고 했으므로 읽지 않는다. */
export default function WealthImport({ products, onImport }: { products: Map<string, PracticeProduct>; onImport: (mix: Mix) => void }) {
  const { user, checkingSession } = useAuth();
  const [state, setState] = useState<State>("idle");

  async function load() {
    setState("loading");
    try {
      const { items } = await api.getWealthHoldings();
      const mix = mixFromWealth(items, [...products.values()]);
      if (mix.holdings.length > 0) onImport(mix);
      setState(mix.holdings.length === 0 ? "empty" : mix.holdings.length < items.length ? "cut" : "done");
    } catch {
      setState("failed");
    }
  }

  if (checkingSession) return null;
  const wealth = <Link to="/wealth">{pageLabel("/wealth")}</Link>;
  if (!user) {
    return <p className="px-import">가진 자산으로 해 보고 싶다면 <Link to="/login" state={{ from: "/practice" }}>로그인</Link>한 뒤 {wealth}에서 내 계정에 저장한 자산을 불러오세요.</p>;
  }
  return (
    <div className="px-import">
      <button type="button" className="btn btn-secondary btn-small" disabled={state === "loading"} onClick={() => void load()}>
        {state === "loading" ? "불러오는 중" : "내 보유 자산 불러오기"}
      </button>
      <p role="status">
        {(state === "idle" || state === "loading") && <>{wealth}에서 내 계정에 저장한 자산으로 아래 배분을 바꿔요.</>}
        {state === "empty" && <>내 계정에 저장한 자산이 없어요. {wealth}에서 저장할 곳을 ‘내 계정’으로 고르고 저장하면 불러올 수 있어요.</>}
        {state === "failed" && "자산을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요."}
        {state === "done" && "불러왔어요. 채권의 듀레이션처럼 상품마다 다른 조건은 직접 맞춰 주세요."}
        {state === "cut" && "금액이 큰 자산부터 담을 수 있는 만큼 불러왔어요. 채권의 듀레이션 같은 조건은 직접 맞춰 주세요."}
      </p>
    </div>
  );
}
