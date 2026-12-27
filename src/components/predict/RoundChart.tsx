import type { PredictQuestion, PredictResult } from "../../api/predict";
import type { MarketEvent } from "../../content/marketEvents";
import { SERIES_COPY } from "../../content/marketSeries";
import { ticks } from "../../lib/chart";
import { dayFull } from "../../lib/marketSeries";
import { aheadText, baseOf, futureOf, heightRange, openedPoints, stepsOf, stepText, trailing, unscaled, weeksFrom } from "../../lib/predictRound";
import Plot from "../replay/Plot";
import { averageOf } from "./round";

const plain = (value: number, digits = 1) => value.toLocaleString("ko-KR", { maximumFractionDigits: digits });
/** 2008-09-12를 "2008.9"로. 좁은 화면에서도 눈금이 겹치지 않게 달까지만 적는다. 날은 그림을 짚으면 나온다. */
const short = (day: string) => day.split("-").slice(0, 2).map(Number).join(".");

/**
 * 뒤를 가린 차트. 답하기 전에는 지금을 100(금리는 0)으로 바꾼 값만 그린다. 답한 뒤에는 opened칸까지 이어 그리고,
 * 다 열리면 실제 날짜와 실제 값으로 눈금을 바꾼다. 선의 모양은 그대로다.
 */
export default function RoundChart({ question, result, opened, days, average, events = [] }: {
  question: PredictQuestion;
  /** 답을 고르기 전에는 없다. 뒤 구간은 답을 보낸 뒤에야 서버에서 온다. */
  result?: PredictResult;
  /** 뒤 구간이 몇 칸까지 열렸는지 */
  opened: number;
  days: number;
  average: boolean;
  /** 다 열린 뒤에 얹는 날 */
  events?: MarketEvent[];
}) {
  const { past, step, measure, reach } = question;
  const split = past.length - 1;
  const base = baseOf(measure);
  const judged = stepsOf(days, step);
  const future = result ? futureOf(result, measure) : [];
  const points = result ? openedPoints(future, opened) : [];
  const reveal = result?.reveal ?? null;
  const done = result !== undefined && opened >= future.length - 1;
  const tip = points[points.length - 1];
  const range = heightRange([...past, ...points.map(point => point.y)], measure);

  // 다 열린 실제 구간에서만 실제 값과 날짜로 읽는다.
  const real = done && reveal ? { now: reveal.points[reveal.now].value, digits: SERIES_COPY.find(copy => copy.id === result?.code)?.digits ?? 2 } : null;
  const number = (value: number) => (real ? plain(unscaled(value, real.now, measure), real.digits) : measure === "POINT" ? `${value > 0 ? "+" : ""}${plain(value, 2)}` : plain(value));
  const unit = real ? (reveal!.unit === "연 %" ? "%" : reveal!.unit) : measure === "POINT" ? "%p" : "";
  const marks = ticks(...(real ? [unscaled(range[0], real.now, measure), unscaled(range[1], real.now, measure)] as const : range));
  const height = (tick: number) => (real ? (measure === "POINT" ? tick - real.now : (tick / real.now) * 100) : tick);

  const line = past.map((y, index) => ({ x: index - split, y }));
  const byStep = new Map([...line, ...points].map(point => [point.x, point.y]));
  const when = (x: number) => (real && reveal && Number.isInteger(x) ? dayFull(reveal.points[reveal.now + x].date) : x < 0 ? `${stepText(-x, step)} 전` : x === 0 ? "지금" : `${stepText(Math.round(x * 10) / 10, step)} 뒤`);
  const start = `처음 ${number(past[0])}${unit}, 가장 높을 때 ${number(Math.max(...past))}${unit}, 가장 낮을 때 ${number(Math.min(...past))}${unit}`;
  const basis = measure === "POINT" ? "지금을 0으로 두고 몇 %p 높고 낮은지 그렸어요." : "지금을 100으로 바꿔 그렸어요.";
  const after = done ? `${aheadText(days, step)} ${number(future[judged])}${unit}. 끝은 ${number(future[future.length - 1])}${unit}.` : result ? "뒤를 여는 중이에요." : "그 뒤는 가려져 있어요.";

  return (
    <Plot
      label={`지난 ${stepText(split, step)}의 차트. ${real ? "" : `${basis} `}${start}. ${after}`}
      x={[-split, reach]}
      y={range}
      lines={[
        ...(average ? [{ kind: "soft" as const, points: trailing(past, averageOf(step)).map(point => ({ x: point.index - split, y: point.y })) }] : []),
        { kind: "main", points: line },
        ...(points.length > 1 ? [{ kind: tip.y >= base ? "up" as const : "down" as const, points }] : []),
      ]}
      xTicks={real && reveal
        ? [
          { at: -split, label: short(reveal.points[0].date), align: "start" },
          { at: 0, label: short(reveal.points[reveal.now].date), align: "end" },
          { at: reach, label: short(reveal.points[reveal.points.length - 1].date), align: "end" },
        ]
        : [
          { at: -split, label: `${stepText(split, step)} 전`, align: "start" },
          { at: 0, label: "지금", align: "end" },
          { at: judged, label: `${stepText(judged, step)} 뒤`, align: judged === reach ? "end" : step === "WEEK" ? "start" : undefined },
        ]}
      yTicks={marks.map(tick => ({ at: height(tick), label: real ? plain(tick, real.digits) : number(tick) }))}
      base={result ? base : undefined}
      hidden={done ? undefined : [Math.min(opened, reach), reach]}
      marks={[
        { at: 0 },
        { at: judged },
        ...(real && reveal ? events.map((event, index) => ({ at: weeksFrom(reveal.points[reveal.now].date, event.date), label: `${index + 1}` })) : []),
      ]}
      spots={[
        { kind: "main", x: 0, y: base },
        ...(tip && opened > 0 ? [{ kind: "main" as const, ...tip }] : []),
        ...(result && opened > judged ? [{ kind: "event" as const, x: judged, y: future[judged] }] : []),
      ]}
      rest={real && reveal ? `${dayFull(reveal.points[0].date, true)}부터 ${dayFull(reveal.points[reveal.points.length - 1].date, true)}까지의 실제 값` : basis}
      read={x => `${when(x)} ${number(byStep.get(x) ?? base)}${unit}`}
    />
  );
}
