import type { ChartFigure } from "../api/courses";
import type { SimulationSeries } from "../api/types";
import { formatNumber, shortAmount } from "../lib/figureScale";
import FigureChart, { type ValueFormat } from "./learn/FigureChart";

/** 서버가 줄여 보낸 단위를 화면에 적는 말 */
const UNITS: Record<string, string> = { p: "포인트" };
/** 돈은 눈금과 그림 안에서는 억과 만으로 줄여 적고, 읽어 주는 줄과 표에서는 원 단위까지 적는다. */
const MONEY: ValueFormat = { short: shortAmount, full: value => formatNumber(value, 0) };

const rounded = (value: number, decimals: number) => Number(value.toFixed(decimals));

/**
 * 실험 결과의 그림. 개념의 그림과 같은 부품으로 그린다(같은 색 차례, 짚어 읽기, 표로 보기).
 * 단위가 같은 선끼리만 묶여서 넘어온다(부르는 쪽 책임). 막대는 계열 하나만 온다.
 */
export default function SimulationChart({ series }: { series: SimulationSeries[] }) {
  const [first] = series;
  if (!first) return null;
  const bars = first.kind === "bar" || first.kind === "waterfall";
  const shown = bars ? [first] : series;
  const longest = shown.reduce((best, item) => (item.points.length > best.points.length ? item : best), first);
  if (longest.points.length === 0) return null;
  const money = first.unit === "원";
  const figure: ChartFigure = {
    type: bars ? "BARS" : "LINE",
    title: shown.map(item => item.name).join(", "),
    caption: null,
    synthetic: false,
    unit: UNITS[first.unit] ?? first.unit,
    labels: longest.points.map(point => point.label),
    // 계산값에는 소수 찌꺼기가 붙어 온다. 돈은 원 단위로, 그 밖은 둘째 자리까지 적는다.
    series: shown.map(item => ({ name: item.name, values: item.points.map(point => rounded(point.value, money ? 0 : 2)) })),
  };
  return <FigureChart figure={figure} format={money ? MONEY : undefined} />;
}
