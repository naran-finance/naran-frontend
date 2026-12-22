import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, type ChartDrawingItem, type ChartDrawingType, type ChartLabAnalysisResult, type ChartLabSavedDto, type ChartTimeframe } from "../../api/client";
import { pageLabel } from "../../content/nav";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { useToast } from "../../hooks/useToast";
import { signedPct } from "../../lib/format";
import { scrollBehavior } from "../../lib/motion";
import LoadError from "../LoadError";
import { PageSkeleton, Skeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import Spinner from "../ui/Spinner";
import Tag from "../ui/Tag";
import ChartKey, { type KeyItem } from "./ChartKey";
import ChartResult, { type Asked } from "./ChartResult";
import ChartTools, { type Shown } from "./ChartTools";
import { bandsOf, levelsOf, readNow } from "./chartView";
import DrawChart from "./DrawChart";
import { barLabel, draw, frameLabel, isAuto, isExample, nameOf, parseDrawings, TIMEFRAMES, TOOLS, winsOf, type Point } from "./drawings";
import LineList from "./LineList";
import NumberField from "./NumberField";
import SavedDrawings from "./SavedDrawings";
import "../../styles/chart-lab.css";

interface Product {
  code: string;
  name: string;
}

const NO_LINES: ChartDrawingItem[] = [];

/** 볼 종목이 정해진 뒤에 차트를 연다. 주소의 종목이 목록에 없으면 첫 종목을 보여 주고 알린다. */
export default function DrawBoard({ userId }: { userId: string }) {
  const [params] = useSearchParams();
  const { data, failed, reload } = useLoad(`chart-symbols:${userId}`, api.getChartLabSymbols);
  if (failed) return <LoadError message="종목 목록을 불러오지 못했어요." onRetry={reload} />;
  if (!data) return <PageSkeleton rows={1} variant="article" label="차트를 불러오는 중이에요" />;
  if (data.items.length === 0) return <div className="empty"><p>지금은 차트로 볼 수 있는 종목이 없어요. 시세가 준비되면 여기에 나와요.</p></div>;

  const asked = params.get("symbol")?.trim().toUpperCase();
  const found = data.items.find(item => item.code.toUpperCase() === asked);
  return (
    <>
      {asked && !found && <Notice>찾던 종목({asked})은 아직 차트로 볼 수 없어서 다른 종목을 보여 드려요.</Notice>}
      <Board userId={userId} symbols={data.items} symbol={found ?? data.items[0]} />
    </>
  );
}

function Board({ userId, symbols, symbol }: { userId: string; symbols: Product[]; symbol: Product }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const timeframe = TIMEFRAMES.find(item => item.value === params.get("tf"))?.value ?? "1D";
  const key = `${symbol.code}:${timeframe}`;
  const chart = useLoad(key, () => api.getChartLabBars(symbol.code, timeframe));
  const daily = useLoad(timeframe === "1D" ? null : `${symbol.code}:1D`, () => api.getChartLabBars(symbol.code, "1D"));

  const [tool, setTool] = useState<ChartDrawingType>("TRENDLINE");
  const [shown, setShown] = useState<Shown>({ average: true, band: false, levels: true });
  // 선은 봉 번호로 자리를 기억하므로 종목과 봉 간격마다 따로 둔다. 돌아오면 그대로 다시 보인다.
  const [linesByChart, setLinesByChart] = useState<Record<string, ChartDrawingItem[]>>({});
  const [held, setHeld] = useState<{ key: string; point: Point; clash: boolean } | null>(null);
  const [feeBps, setFeeBps] = useState(15);
  const [horizonBars, setHorizonBars] = useState(15);
  const [answer, setAnswer] = useState<{ key: string; analysis: ChartLabAnalysisResult; asked: Asked } | null>(null);
  const { busy, error, setError, run } = useAction();
  const toast = useToast();
  const top = useRef<HTMLDivElement>(null);
  const resultBox = useRef<HTMLElement>(null);

  const drawings = linesByChart[key] ?? NO_LINES;
  const start = held?.key === key ? held : null;
  const result = answer?.key === key ? answer : null;
  const stale = result !== null && (result.asked.drawings !== drawings || result.asked.feeBps !== feeBps || result.asked.horizonBars !== horizonBars);
  const bars = chart.data?.bars ?? null;
  const bands = useMemo(() => (bars ? bandsOf(bars) : []), [bars]);
  const levels = useMemo(() => (daily.data ? levelsOf(daily.data.bars) : null), [daily.data]);
  const forecast = useMemo(() => result?.analysis.forecast.filter(step => step.step <= horizonBars) ?? [], [result, horizonBars]);
  const usualName = `${symbol.name} ${frameLabel(timeframe)} 작도`;

  const change = (update: (lines: ChartDrawingItem[]) => ChartDrawingItem[]) => setLinesByChart(all => ({ ...all, [key]: update(all[key] ?? NO_LINES) }));

  function go(code: string, next: ChartTimeframe) {
    setParams(before => {
      const query = new URLSearchParams(before);
      query.set("symbol", code);
      if (next === "1D") query.delete("tf");
      else query.set("tf", next);
      return query;
    }, { replace: true });
    setError(null);
  }

  function press(point: Point) {
    if (TOOLS[tool].points === 2 && !start) {
      setHeld({ key, point, clash: false });
      return;
    }
    if (start && start.point.index === point.index) {
      setHeld({ ...start, clash: true });
      return;
    }
    const item = draw(tool, start ? [start.point, point] : [point], drawings);
    change(lines => [...lines.slice(-19), item]);
    setHeld(null);
  }

  function addAutoLines() {
    if (!chart.data) return;
    const { autoLines } = chart.data;
    if (autoLines.length === 0) return toast.show("이 차트에서는 자동 추세선을 찾지 못했어요.");
    change(lines => [...lines.filter(item => !isAuto(item)).slice(-18), ...autoLines]);
    toast.show("자동 저항선과 지지선을 넣었어요. 내가 그은 선과 견주어 보세요.");
  }

  function undo() {
    if (start) setHeld(null);
    else change(lines => lines.slice(0, -1));
  }

  function clear() {
    change(() => NO_LINES);
    setHeld(null);
    setAnswer(null);
  }

  async function analyze() {
    const asked: Asked = { drawings, feeBps, horizonBars };
    const done = await run(async () => {
      const { analysis } = await api.analyzeChartDrawings({ symbol: symbol.code, timeframe, ...asked });
      setAnswer({ key, analysis, asked });
    });
    // 좁은 화면에서는 결과가 단추 아래 멀리 생기므로 그 자리로 옮겨 준다.
    const box = resultBox.current;
    if (done && box && box.getBoundingClientRect().top > window.innerHeight * 0.6) box.scrollIntoView({ behavior: scrollBehavior() });
  }

  function open(item: ChartLabSavedDto) {
    const lines = parseDrawings(item.drawingsJson);
    if (!lines) return toast.show("저장한 내용을 읽지 못했어요.");
    if (!symbols.some(one => one.code === item.symbol)) return toast.show(`${item.symbolName} 종목은 지금 볼 수 없어요.`);
    setLinesByChart(all => ({ ...all, [`${item.symbol}:${item.timeframe}`]: lines }));
    setHeld(null);
    go(item.symbol, item.timeframe);
    top.current?.scrollIntoView({ behavior: scrollBehavior() });
    toast.show(`저장한 작도를 열었어요: ${item.name}`);
  }

  function share() {
    const title = `${symbol.name} ${frameLabel(timeframe)} 차트 작도`;
    const lines = [
      `종목: ${symbol.name} (${symbol.code})`,
      `봉 간격: ${frameLabel(timeframe)}${chart.data && isExample(chart.data.barSource) ? " (예시 데이터)" : ""}`,
      `그은 선: ${drawings.map(item => nameOf(item, drawings)).join(", ")}`,
      result && !stale
        ? `과거에 같은 신호 ${result.analysis.backtest.tradeCount}번, 비용을 빼고 이익 ${winsOf(result.analysis.backtest)}번, 모두 합쳐 ${signedPct(result.analysis.backtest.totalReturnPct)}`
        : "과거에 맞았는지는 아직 확인하지 않았어요.",
    ];
    navigate(`/community?prefillTitle=${encodeURIComponent(title.slice(0, 160))}&prefillBody=${encodeURIComponent(lines.join("\n").slice(0, 2000))}`);
  }

  const hint = !start ? `${TOOLS[tool].name}: ${TOOLS[tool].hint}`
    : start.clash ? "두 점은 서로 다른 봉에 찍어야 해요. 끝점을 다시 눌러 주세요."
    : `첫 점을 찍었어요(${barLabel(bars?.find(bar => bar.index === start.point.index)?.label ?? "")}). 이제 끝점을 눌러 주세요.`;
  const legend: KeyItem[] = [
    ...(shown.average ? [{ label: timeframe === "1D" ? "20일 평균선" : "20봉 평균선", stroke: "var(--text-faint)" }] : []),
    ...(shown.band ? [{ label: "볼린저 밴드", fill: "var(--text-faint)", opacity: 0.2 }] : []),
    ...(forecast.length > 0 ? [
      { label: "어림 범위(진한 띠 68%, 옅은 띠 95%)", fill: "var(--text-faint)", opacity: 0.35 },
      { label: "어림 범위의 가운데", stroke: "var(--text-muted)", dash: "4 3" },
      { label: "과거 비슷한 모양의 평균", stroke: "var(--good-text)", dash: "2 3" },
    ] : []),
  ];

  return (
    <div ref={top} className="cl-top">
      <ChartTools
        symbols={symbols}
        symbol={symbol.code}
        timeframe={timeframe}
        tool={tool}
        shown={shown}
        onSymbol={code => go(code, timeframe)}
        onTimeframe={next => go(symbol.code, next)}
        onTool={next => { setTool(next); setHeld(null); }}
        onShown={setShown}
      />

      {chart.failed ? (
        <LoadError message="이 종목의 차트를 불러오지 못했어요. 상장한 지 얼마 안 되어 시세가 40거래일보다 짧으면 그릴 수 없어요." onRetry={chart.reload} />
      ) : !chart.data || !bars ? (
        <div className="cl-wait" role="status" aria-label="차트를 불러오는 중이에요"><Skeleton height="100%" radius={12} /></div>
      ) : (
        <div className="cl-chart">
          <DrawChart
            name={`${symbol.name} ${frameLabel(timeframe)}`}
            bars={bars}
            bands={bands}
            average={shown.average}
            band={shown.band}
            levels={shown.levels ? levels : null}
            drawings={drawings}
            pending={start?.point ?? null}
            forecast={forecast}
            horizon={horizonBars}
            hint={hint}
            problem={start?.clash ?? false}
            onPress={press}
            actions={<>
              <button type="button" className="btn btn-secondary btn-small" onClick={addAutoLines}>자동 추세선</button>
              <button type="button" className="btn btn-secondary btn-small" disabled={!start && drawings.length === 0} onClick={undo}>실행 취소</button>
              <button type="button" className="btn btn-secondary btn-small" disabled={!start && drawings.length === 0} onClick={clear}>모두 지우기</button>
            </>}
          />
          <div className="cl-chart-foot">
            {legend.length > 0 && <ChartKey items={legend} />}
            <p>지금 종가: {readNow(bars, bands, levels, timeframe).join(", ")}</p>
            <p>
              {isExample(chart.data.barSource) && <Tag>예시 데이터</Tag>}{" "}
              {timeframe !== "1D" ? "60분, 15분, 5분 봉은 일봉으로 만든 값이에요. 실제 장중 가격이 아니에요."
                : isExample(chart.data.barSource) ? "연습하려고 만든 시세예요. 실제 상품의 가격이 아니에요."
                : "종가는 실제 값이고, 시가와 고가, 저가는 종가로 어림한 값이에요."}
            </p>
          </div>
        </div>
      )}

      {bars && (
        <div className="cl-work">
          <form onSubmit={event => { event.preventDefault(); void analyze(); }}>
            <h2>그은 선</h2>
            <LineList drawings={drawings} bars={bars} onRemove={id => change(lines => lines.filter(item => item.id !== id))} />
            <div className="cl-fields">
              <NumberField label="거래 비용" unit="%" help="살 때와 팔 때 각각 빼요." value={feeBps / 100} min={0} max={1} step={0.01} onChange={value => setFeeBps(Math.round(value * 100))} />
              <NumberField label="앞으로 볼 봉" unit="개" help="오른쪽 빈자리에 그려요." value={horizonBars} min={5} max={25} onChange={setHorizonBars} />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy || drawings.length === 0}>
              {busy ? <><Spinner />확인하는 중</> : "과거에 맞았는지 확인"}
            </button>
            {error && <p className="error-text" role="alert">{error}</p>}
          </form>

          <section ref={resultBox}>
            <h2>확인 결과</h2>
            {result ? (
              <>
                <ChartResult analysis={result.analysis} asked={result.asked} stale={stale} />
                <p className="cl-more">
                  이어서 해 보기: <Link to={`/studio?symbol=${encodeURIComponent(symbol.code)}`}>{pageLabel("/studio")}</Link>, <Link to="/predict">{pageLabel("/predict")}</Link>, <Link to="/replay">{pageLabel("/replay")}</Link>
                </p>
              </>
            ) : (
              <div className="empty">
                <p>선을 긋고 확인을 누르면 과거에 같은 신호가 몇 번 있었는지, 얼마나 맞았는지, 비용을 빼면 얼마였는지 알려 드려요.</p>
              </div>
            )}
          </section>
        </div>
      )}

      <SavedDrawings
        userId={userId}
        usualName={usualName}
        ready={drawings.length > 0}
        onSave={name => api.saveChartLabDrawing({ name, symbol: symbol.code, timeframe, drawings, feeBps, horizonBars })}
        onShare={share}
        onOpen={open}
        onDone={toast.show}
      />
      {toast.node}
    </div>
  );
}
