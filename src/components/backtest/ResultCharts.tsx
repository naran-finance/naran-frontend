import type { StudioSimulateRequest, StudioSimulationResult } from "../../api/client";
import { dayLabel } from "../../lib/day";
import { price } from "../../lib/format";
import ChartKey, { type KeyItem } from "../chartlab/ChartKey";
import { between, line, type Spot } from "../../lib/chart";
import { reasonOf, STRATEGIES } from "./config";
import Plot, { type Scale } from "./Plot";

const RECENT_DAYS = 60;

/** 오른쪽 바탕을 칠한 자리가 검증 구간이다. */
function Validation({ scale, from }: { scale: Scale; from: number }) {
  const start = scale.x(from);
  return (
    <g>
      <rect x={start} y={scale.top} width={scale.right - start} height={scale.bottom - scale.top} fill="var(--surface-soft)" opacity="0.6" />
      <line x1={start} x2={start} y1={scale.top} y2={scale.bottom} stroke="var(--border-strong)" />
      <text className="cl-tick" x={scale.right - 6} y={scale.top + 16} textAnchor="end">검증 구간</text>
    </g>
  );
}

const edges = (result: StudioSimulationResult) => {
  const last = result.series.length - 1;
  return [0, result.splitIndex, last].map(index => ({ index, text: dayLabel(result.series[index].date) }));
};

/** 100으로 시작한 돈이 규칙대로 했을 때와 그냥 들고 있었을 때 어떻게 달라졌는지 */
export function MoneyChart({ result }: { result: StudioSimulationResult }) {
  const { series } = result;
  const values = series.flatMap(point => [point.strategyEquity, point.benchmarkEquity]);
  const last = series[series.length - 1];
  const along = (scale: Scale, key: "strategyEquity" | "benchmarkEquity"): Spot[] => series.map((point, index) => [scale.x(index), scale.y(point[key])]);
  return (
    <div className="bt-chart">
      <Plot
        label={`100으로 시작한 돈의 흐름. 마지막 날 이 규칙 ${last.strategyEquity.toFixed(1)}, 그냥 보유 ${last.benchmarkEquity.toFixed(1)}.`}
        count={series.length}
        low={Math.min(...values) * 0.98}
        high={Math.max(...values) * 1.02}
        height={280}
        format={value => String(Number(value.toFixed(1)))}
        dates={edges(result)}
        rest="처음 넣은 돈을 100으로 놓은 값이에요. 차트를 짚으면 그날 값이 나와요."
        read={index => `${dayLabel(series[index].date)}: 이 규칙 ${series[index].strategyEquity.toFixed(1)}, 그냥 보유 ${series[index].benchmarkEquity.toFixed(1)}`}
        spots={index => [series[index].strategyEquity, series[index].benchmarkEquity]}
      >
        {scale => (
          <>
            <Validation scale={scale} from={result.splitIndex} />
            <path d={line(along(scale, "benchmarkEquity"))} fill="none" stroke="var(--text-faint)" strokeWidth="1.6" strokeDasharray="5 4" />
            <path d={line(along(scale, "strategyEquity"))} fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinejoin="round" />
          </>
        )}
      </Plot>
      <ChartKey items={[{ label: "이 규칙(비용 뺌)", stroke: "var(--text)" }, { label: "그냥 보유", stroke: "var(--text-faint)", dash: "5 4" }]} />
    </div>
  );
}

/** 가격 위에 산 날과 판 날을 찍는다. 평균선은 규칙이 실제로 쓰는 것만 그린다. */
export function TradeChart({ result, setup }: { result: StudioSimulationResult; setup: StudioSimulateRequest }) {
  const { series, trades } = result;
  const closes = series.map(point => point.close);
  const { averages } = STRATEGIES[setup.strategyType];
  const place = new Map(series.map((point, index) => [point.date, index]));
  const byDate = new Map(trades.map(trade => [trade.date, trade]));
  const average = (scale: Scale, key: "fastMa" | "slowMa"): Spot[] =>
    series.flatMap((point, index): Spot[] => { const value = point[key]; return value === null ? [] : [[scale.x(index), scale.y(value)]]; });
  const legend: KeyItem[] = [
    { label: "종가", stroke: "var(--text)" },
    ...(averages.includes("fast") ? [{ label: `${setup.fastWindow}일 평균선`, stroke: "var(--text-faint)" }] : []),
    ...(averages.includes("slow") ? [{ label: `${setup.slowWindow}일 평균선`, stroke: "var(--text-faint)", dash: "5 4" }] : []),
    { label: "산 날", shape: "buy" as const, fill: "var(--up-text)" },
    { label: "판 날", shape: "sell" as const, fill: "var(--down-text)" },
  ];
  return (
    <div className="bt-chart">
      <Plot
        label={`${result.symbolName} 종가와 사고판 날. 산 날 ${trades.filter(trade => trade.side === "BUY").length}번, 판 날 ${trades.filter(trade => trade.side === "SELL").length}번이에요.`}
        count={series.length}
        low={Math.min(...closes) * 0.98}
        high={Math.max(...closes) * 1.02}
        height={280}
        format={price}
        dates={edges(result)}
        rest="위로 향한 세모가 산 날, 아래로 향한 세모가 판 날이에요."
        read={index => {
          const point = series[index];
          const trade = byDate.get(point.date);
          return `${dayLabel(point.date)}: 종가 ${price(point.close)}${trade ? `, ${reasonOf(trade)} ${trade.side === "BUY" ? "샀어요" : "팔았어요"}` : ""}`;
        }}
        spots={index => [series[index].close]}
      >
        {scale => (
          <>
            <Validation scale={scale} from={result.splitIndex} />
            {averages.includes("fast") && <path d={line(average(scale, "fastMa"))} fill="none" stroke="var(--text-faint)" strokeWidth="1.3" />}
            {averages.includes("slow") && <path d={line(average(scale, "slowMa"))} fill="none" stroke="var(--text-faint)" strokeWidth="1.3" strokeDasharray="5 4" />}
            <path d={line(series.map((point, index): Spot => [scale.x(index), scale.y(point.close)]))} fill="none" stroke="var(--text)" strokeWidth="1.8" strokeLinejoin="round" />
            {trades.map((trade, index) => {
              const at = place.get(trade.date);
              if (at === undefined) return null;
              const x = scale.x(at);
              const y = scale.y(trade.price);
              // 산 날은 가격 아래, 판 날은 가격 위에 두어 선을 가리지 않는다.
              return trade.side === "BUY"
                ? <polygon key={index} points={`${x},${y + 5} ${x - 6},${y + 16} ${x + 6},${y + 16}`} fill="var(--up-text)" stroke="var(--surface)" />
                : <polygon key={index} points={`${x},${y - 5} ${x - 6},${y - 16} ${x + 6},${y - 16}`} fill="var(--down-text)" stroke="var(--surface)" />;
            })}
          </>
        )}
      </Plot>
      <ChartKey items={legend} />
    </div>
  );
}

/** 최근 60일 종가와 그 뒤의 어림 범위 */
export function RangeChart({ result }: { result: StudioSimulationResult }) {
  const past = result.series.slice(-RECENT_DAYS);
  const ahead = result.forecast;
  const today = past.length - 1;
  const values = [...past.map(point => point.close), ...ahead.flatMap(step => [step.low95, step.high95])];
  const end = ahead[ahead.length - 1];
  const fan = (scale: Scale, key: "median" | "low68" | "high68" | "low95" | "high95"): Spot[] => [
    [scale.x(today), scale.y(past[today].close)],
    ...ahead.map((step, index): Spot => [scale.x(past.length + index), scale.y(step[key])]),
  ];
  return (
    <div className="bt-chart">
      <Plot
        label={`최근 ${past.length}일 종가와 앞으로 ${ahead.length}거래일의 어림 범위. 마지막 날 범위는 ${price(end.low95)}에서 ${price(end.high95)}까지예요.`}
        count={past.length + ahead.length}
        low={Math.min(...values) * 0.985}
        high={Math.max(...values) * 1.015}
        height={280}
        format={price}
        dates={[
          { index: 0, text: dayLabel(past[0].date) },
          { index: today, text: dayLabel(past[today].date) },
          { index: past.length + ahead.length - 1, text: dayLabel(end.approxDate) },
        ]}
        rest={`${dayLabel(end.approxDate)}에는 ${price(end.low95)} ~ ${price(end.high95)} 사이로 어림돼요.`}
        read={index => {
          const step = ahead[index - past.length];
          return step
            ? `${dayLabel(step.approxDate)}: 가운데 ${price(step.median)}, 95% 범위 ${price(step.low95)} ~ ${price(step.high95)}`
            : `${dayLabel(past[index].date)}: 종가 ${price(past[index].close)}`;
        }}
        spots={index => [index < past.length ? past[index].close : ahead[index - past.length].median]}
      >
        {scale => (
          <>
            <polygon points={between(fan(scale, "high95"), fan(scale, "low95"))} fill="var(--text-faint)" opacity="0.14" />
            <polygon points={between(fan(scale, "high68"), fan(scale, "low68"))} fill="var(--text-faint)" opacity="0.2" />
            <path d={line(fan(scale, "median"))} fill="none" stroke="var(--text-muted)" strokeWidth="1.8" strokeDasharray="4 3" />
            <path d={line(past.map((point, index): Spot => [scale.x(index), scale.y(point.close)]))} fill="none" stroke="var(--text)" strokeWidth="2" strokeLinejoin="round" />
          </>
        )}
      </Plot>
      <ChartKey items={[
        { label: "종가", stroke: "var(--text)" },
        { label: "예측의 가운데", stroke: "var(--text-muted)", dash: "4 3" },
        { label: "68% 범위", fill: "var(--text-faint)", opacity: 0.35 },
        { label: "95% 범위", fill: "var(--text-faint)", opacity: 0.16 },
      ]} />
    </div>
  );
}
