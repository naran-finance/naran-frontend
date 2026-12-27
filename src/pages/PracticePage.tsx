import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { PracticeComparison, PracticeProduct, PracticeScenario } from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import MixComparison from "../components/practice/MixComparison";
import MixEditor from "../components/practice/MixEditor";
import ShockPicker from "../components/practice/ShockPicker";
import ShockResult from "../components/practice/ShockResult";
import { exampleMix, findProblem, shockName, spokenDifference, spokenResult, type Mix, type Outcome, type Shocks } from "../components/practice/model";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { scrollBehavior } from "../lib/motion";
import "../styles/practice.css";

const FIRST_SHOCK = "equity-down";

/** 배분을 만들고, 시장이 한 번 크게 움직였다고 치고, 손익이 어디에서 왜 생기는지 보는 화면. */
export default function PracticePage() {
  const catalog = useLoad("practice", () => Promise.all([api.getPracticeProducts(), api.getPracticeScenarios()]));
  return (
    <main className="page">
      <PageHead title={pageLabel("/practice")} lead="금리나 주가가 크게 변하면 내 배분이 얼마나 흔들리는지 미리 계산해 볼 수 있어요." />
      {catalog.data ? <Lab products={catalog.data[0]} scenarios={catalog.data[1]} />
        : catalog.failed ? <LoadError message="실험에 쓸 상품을 불러오지 못했어요." onRetry={catalog.reload} />
        : <PageSkeleton rows={5} label="실험을 준비하는 중이에요" />}
    </main>
  );
}

interface Work { owner: string | null; mix: Mix; own: Shocks | null; outcome: Outcome | null }

/** 개념을 읽으러 다른 화면에 다녀와도 만들던 배분이 남도록, 이 창이 열려 있는 동안만 기억한다. */
let kept: Work | null = null;

function Lab({ products, scenarios }: { products: PracticeProduct[]; scenarios: PracticeScenario[] }) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  // 앞사람이 로그인해서 만든 배분은 다른 사람에게 보여 주지 않는다.
  const [start] = useState(() => (kept && (kept.owner === null || kept.owner === user?.id) ? kept : null));
  const owner = useRef(start?.owner ?? null);
  const [mix, setMix] = useState<Mix>(() => start?.mix ?? exampleMix(products));
  const [own, setOwn] = useState<Shocks | null>(() => (params.has("shock") ? null : start?.own ?? null));
  const [outcome, setOutcome] = useState<Outcome | null>(start?.outcome ?? null);
  const [compared, setCompared] = useState<{ comparison: PracticeComparison; mix: Mix; shocks: Shocks } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const setup = useRef<HTMLFormElement>(null);
  const resultSection = useRef<HTMLElement>(null);
  const compareSection = useRef<HTMLElement>(null);
  const jump = useRef<"result" | "compare" | null>(null);

  useEffect(() => {
    if (user) owner.current = user.id;
    kept = { owner: owner.current, mix, own, outcome };
  });

  // 계산이 끝나면 방금 나온 결과가 보이는 자리로 옮긴다.
  useEffect(() => {
    const target = jump.current === "result" ? resultSection.current : jump.current === "compare" ? compareSection.current : null;
    jump.current = null;
    target?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }, [outcome, compared]);

  const byId = useMemo(() => new Map(products.map(product => [product.id, product])), [products]);
  const picked = scenarios.find(item => item.id === params.get("shock")) ?? scenarios.find(item => item.id === FIRST_SHOCK) ?? scenarios[0];
  if (products.length === 0 || !picked) return <div className="empty"><p>지금은 실험에 쓸 상품이 없어요. 잠시 뒤에 다시 와 주세요.</p></div>;

  const shocks = own ?? picked.shocks;
  const pick = (id: string | null) => setParams(id ? { shock: id } : {}, { replace: true, preventScrollReset: true });
  const problem = findProblem(mix, shocks, byId);
  const mixChanged = outcome !== null && !same(mix, outcome.mix);

  async function send(job: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await job();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "계산하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  }

  const run = (event: FormEvent) => {
    event.preventDefault();
    if (busy || problem) return;
    void send(async () => {
      const analysis = await api.analyzePractice({ portfolio: mix, shocks });
      jump.current = "result";
      setOutcome({ mix, shocks, analysis });
      setCompared(null);
    });
  };

  const compare = (before: Mix) => send(async () => {
    const comparison = await api.comparePractice({ before, after: mix, shocks });
    jump.current = "compare";
    setCompared({ comparison, mix, shocks });
  });

  return (
    <>
      <form ref={setup} className="split" onSubmit={run} noValidate aria-busy={busy}>
        <MixEditor mix={mix} products={byId} onChange={setMix} />
        <section aria-labelledby="px-shock">
          <div className="section-head">
            <h2 id="px-shock">2. 충격 고르기</h2>
            <p>시장이 한 번에 이만큼 움직였다고 가정해요. 예측이 아니에요.</p>
          </div>
          <ShockPicker
            scenarios={scenarios}
            shocks={shocks}
            onPick={id => { setOwn(null); pick(id); }}
            onEdit={next => { setOwn(next); if (params.has("shock")) pick(null); }}
          />
          <div className="px-run">
            <p role="status">{problem}</p>
            <button type="submit" className="btn btn-primary" disabled={busy || problem !== null}>{busy ? "계산하는 중" : outcome ? "다시 계산하기" : "계산하기"}</button>
            {outcome && mixChanged && (
              <button type="button" className="btn btn-secondary" disabled={busy || problem !== null} onClick={() => void compare(outcome.mix)}>바꾸기 전과 비교하기</button>
            )}
            {error && <p className="error-text" role="alert">{error}</p>}
          </div>
        </section>
      </form>

      {/* 결과가 길어서 화면 낭독기에는 손익만 짧게 알린다. */}
      <p className="sr-only" role="status">{compared ? spokenDifference(compared.comparison.profitLossDifference) : outcome && spokenResult(outcome.analysis.profitLoss)}</p>
      <section ref={resultSection} className="section px-result" aria-labelledby="px-result">
        <div className="section-head"><h2 id="px-result">3. 결과</h2></div>
        {outcome ? (
          <>
            {(mixChanged || !same(shocks, outcome.shocks)) && <Notice>배분이나 충격을 바꾸기 전에 계산한 결과예요. 바꾼 값으로 보려면 다시 계산해 주세요.</Notice>}
            <ShockResult outcome={outcome} products={byId} scenarios={scenarios} />
          </>
        ) : <div className="empty"><p>계산하기를 누르면 손익이 얼마인지, 어디에서 왜 생겼는지 보여 드려요.</p></div>}
      </section>

      {outcome && (
        <section ref={compareSection} className="section px-result" aria-labelledby="px-compare">
          <div className="section-head"><h2 id="px-compare">4. 배분을 바꿔 비교하기</h2></div>
          {compared ? (
            <>
              {(!same(mix, compared.mix) || !same(shocks, compared.shocks)) && <Notice>배분이나 충격을 바꾸기 전에 비교한 결과예요.</Notice>}
              <MixComparison comparison={compared.comparison} shock={shockName(compared.shocks, scenarios)} />
            </>
          ) : (
            <p>
              {mixChanged
                ? "배분이 달라졌어요. 위에서 ‘바꾸기 전과 비교하기’를 누르면 같은 충격에서 손익이 얼마나 달라지는지 보여 드려요."
                : "금액이나 상품을 바꿔 보세요. 같은 충격에서 손익이 얼마나 달라지는지 나란히 볼 수 있어요."}
            </p>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => setup.current?.scrollIntoView({ block: "start", behavior: scrollBehavior() })}>배분 바꾸러 가기</button>
        </section>
      )}
    </>
  );
}

const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);
