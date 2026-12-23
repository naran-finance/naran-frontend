import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, type StudioSavedRunDto, type StudioSimulateRequest, type StudioSimulationResult, type StudioSymbolDto } from "../api/client";
import { DEFAULT_RULE, parseRun, sameSetup, STRATEGIES, type Rule } from "../components/backtest/config";
import ExportBox from "../components/backtest/ExportBox";
import ForecastNote from "../components/backtest/ForecastNote";
import { MoneyChart, RangeChart, TradeChart } from "../components/backtest/ResultCharts";
import RuleForm from "../components/backtest/RuleForm";
import SavedRuns from "../components/backtest/SavedRuns";
import TradeTable from "../components/backtest/TradeTable";
import Verdict from "../components/backtest/Verdict";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { useToast } from "../hooks/useToast";
import { scrollBehavior } from "../lib/motion";
import "../styles/backtest.css";

/** 매매 규칙을 정해 지난 시세로 계산해 보는 화면. 로그인은 저장하고 올릴 때만 필요하다. */
export default function StrategyStudioPage() {
  const [params] = useSearchParams();
  const { data, failed, reload } = useLoad("backtest-symbols", api.getStudioSymbols);
  const asked = params.get("symbol")?.trim().toUpperCase();
  const found = data?.items.find(item => item.code.toUpperCase() === asked);
  const symbol = found ?? data?.items[0];
  return (
    <main className="page">
      <PageHead title={pageLabel("/studio")} lead="정한 규칙대로 사고팔았다면 어땠을지, 지난 시세로 비용까지 빼고 계산해요." />
      {failed ? <LoadError message="종목 목록을 불러오지 못했어요." onRetry={reload} />
        : !data ? <PageSkeleton rows={8} variant="split" label="종목을 불러오는 중이에요" />
        : !symbol ? <div className="empty"><p>지금은 계산할 수 있는 종목이 없어요. 시세가 40거래일 넘게 쌓이면 여기에 나와요.</p></div>
        : (
          <>
            {asked && !found && <Notice>찾던 종목({asked})은 시세가 짧거나 없어서 다른 종목을 보여 드려요.</Notice>}
            <Bench symbols={data.items} symbol={symbol} />
          </>
        )}
    </main>
  );
}

function Bench({ symbols, symbol }: { symbols: StudioSymbolDto[]; symbol: StudioSymbolDto }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  const [rule, setRule] = useState<Rule>(DEFAULT_RULE);
  const [answer, setAnswer] = useState<{ setup: StudioSimulateRequest; result: StudioSimulationResult } | null>(null);
  const [name, setName] = useState("");
  const calculation = useAction();
  const keeping = useAction();
  const saved = useLoad(user ? `backtest-runs:${user.id}` : null, api.getStudioRuns);
  const toast = useToast();
  const resultBox = useRef<HTMLDivElement>(null);
  // 화면에서 직접 고른 종목은 단추를 눌러야 계산하고, 다른 화면에서 종목을 들고 온 때만 저절로 계산한다.
  const settled = useRef("");
  const turn = useRef(0);

  const setup: StudioSimulateRequest = { ...rule, symbol: symbol.code };
  const stale = answer !== null && !sameSetup(answer.setup, setup);
  const here = `/studio?symbol=${encodeURIComponent(symbol.code)}`;

  async function calculate(next: StudioSimulateRequest) {
    const mine = ++turn.current;
    return calculation.run(async () => {
      const result = await api.simulateStrategy(next);
      if (mine === turn.current) setAnswer({ setup: next, result });
    });
  }

  const calculateNow = useRef(calculate);
  const setupNow = useRef(setup);
  useEffect(() => {
    calculateNow.current = calculate;
    setupNow.current = setup;
  });
  useEffect(() => {
    if (settled.current === symbol.code) return;
    settled.current = symbol.code;
    void calculateNow.current(setupNow.current);
  }, [symbol.code]);

  function choose(code: string) {
    settled.current = code;
    setParams(before => {
      const query = new URLSearchParams(before);
      query.set("symbol", code);
      return query;
    }, { replace: true });
  }

  function showResult() {
    const box = resultBox.current;
    if (box && box.getBoundingClientRect().top > window.innerHeight * 0.6) box.scrollIntoView({ behavior: scrollBehavior() });
  }

  async function submit() {
    if (await calculate(setup)) showResult();
  }

  function open(run: StudioSavedRunDto) {
    const next = parseRun(run);
    if (!next) return toast.show("저장한 설정을 읽지 못했어요.");
    if (!symbols.some(item => item.code === next.symbol)) return toast.show(`${run.symbolName} 종목은 지금 계산할 수 없어요.`);
    const { symbol: code, ...values } = next;
    setRule(values);
    choose(code);
    void calculate(next);
    resultBox.current?.scrollIntoView({ behavior: scrollBehavior() });
    toast.show(`저장한 전략을 열었어요: ${run.name}`);
  }

  const share = (id: string) => navigate(`/community?shareRun=${encodeURIComponent(id)}`);
  const usualName = answer ? `${answer.result.symbolName} ${STRATEGIES[answer.setup.strategyType].label}` : "";
  // 화면의 설정이 아니라 보고 있는 결과를 낸 설정을 저장한다.
  const store = () => api.saveStudioRun(name.trim() || usualName, answer?.setup ?? setup);

  async function save() {
    if (!(await keeping.run(store))) return;
    setName("");
    saved.reload();
    toast.show("전략을 저장했어요.");
  }

  const saveAndShare = () => keeping.run(async () => share((await store()).id));

  async function remove(id: string) {
    if (!(await keeping.run(() => api.deleteStudioRun(id)))) return;
    saved.reload();
    toast.show("저장한 전략을 지웠어요.");
  }

  return (
    <>
      <div className="bt-bench">
        <RuleForm
          symbols={symbols}
          symbol={symbol.code}
          rule={rule}
          busy={calculation.busy}
          error={calculation.error}
          onSymbol={choose}
          onRule={change => setRule(before => ({ ...before, ...change }))}
          onSubmit={() => void submit()}
        />
        <div ref={resultBox} className="bt-result">
          {!answer ? (
            calculation.error
              ? <LoadError message="계산 결과를 받지 못했어요." onRetry={() => void calculate(setup)} />
              : <PageSkeleton rows={4} variant="article" label="계산하는 중이에요" />
          ) : (
            <>
              {stale && <Notice tone="warn">설정을 바꿨어요. 아래는 바꾸기 전 결과예요.</Notice>}
              <Verdict result={answer.result} setup={answer.setup} />
              <section><h2>돈의 흐름</h2><MoneyChart result={answer.result} /></section>
              <section><h2>사고판 자리</h2><TradeChart result={answer.result} setup={answer.setup} /></section>
              <section><h2>사고판 내역</h2><TradeTable trades={answer.result.trades} /></section>
              {answer.result.forecast.length > 0 && (
                <section>
                  <h2>앞으로 {answer.result.forecastMetrics.horizonDays}거래일의 어림 범위</h2>
                  <RangeChart result={answer.result} />
                  <ForecastNote score={answer.result.forecastMetrics} />
                </section>
              )}
              <section>
                <h2>저장하고 내보내기</h2>
                {user ? (
                  <form className="toolbar" onSubmit={event => { event.preventDefault(); void save(); }}>
                    <input className="field-input" aria-label="저장할 이름" maxLength={100} placeholder={usualName} value={name} onChange={event => setName(event.target.value)} />
                    <button type="submit" className="btn btn-secondary btn-small" disabled={keeping.busy}>저장하기</button>
                    <button type="button" className="btn btn-secondary btn-small" disabled={keeping.busy} onClick={() => void saveAndShare()}>저장하고 커뮤니티에 올리기</button>
                  </form>
                ) : (
                  <p className="bt-text"><Link to="/login" state={{ from: here }}>로그인</Link>하면 이 전략을 저장하고 커뮤니티에 올릴 수 있어요. 내보내기는 로그인 없이도 돼요.</p>
                )}
                {keeping.error && <p className="error-text" role="alert">{keeping.error}</p>}
                <ExportBox setup={answer.setup} onDone={toast.show} />
              </section>
              <details className="fold">
                <summary>어떻게 계산했나요</summary>
                <ul>
                  <li>그날 종가까지만 보고 사고팔지 정하고, 다음 날 움직임부터 수익에 넣어요. 미래의 가격은 쓰지 않아요.</li>
                  <li>예측은 학습 구간의 시세로만 배우고 검증 구간에서 점수를 매겨요.</li>
                  <li>검증 구간 결과를 보면서 설정을 거듭 고치면 그 구간에만 맞는 규칙이 돼요. 다른 종목에서도 확인해 보세요.</li>
                  <li>세금과, 원하는 가격에 사고팔지 못하는 경우는 넣지 않았어요.</li>
                </ul>
              </details>
              <p className="bt-text">
                이어서 해 보기: <Link to={`/chart-lab?symbol=${encodeURIComponent(symbol.code)}`}>{pageLabel("/chart-lab")}</Link>, <Link to="/replay">{pageLabel("/replay")}</Link>, <Link to="/predict">{pageLabel("/predict")}</Link>
              </p>
            </>
          )}
        </div>
      </div>
      {user && (
        <section className="section">
          <div className="section-head"><h2>저장한 전략</h2><p>30개까지 저장돼요.</p></div>
          <SavedRuns runs={saved.data?.items ?? null} failed={saved.failed} busy={keeping.busy} onRetry={saved.reload} onOpen={open} onShare={share} onRemove={id => void remove(id)} />
        </section>
      )}
      {toast.node}
    </>
  );
}
