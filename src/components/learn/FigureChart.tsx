import { useId, useState, type CSSProperties, type PointerEvent } from "react";
import type { ChartFigure } from "../../api/courses";
import { useWidth } from "../../hooks/useWidth";
import { line, type Spot } from "../../lib/chart";
import { axis, barLayout, chartSummary, decimalsOf, endLabels, formatNumber, labelStep, textWidth } from "../../lib/figureScale";
import ChartKey from "../chartlab/ChartKey";
import Icon from "../Icon";
import "../../styles/chart-lab.css";
import "../../styles/concept.css";

/** 계열 색은 늘 이 차례로 쓴다. 다섯째부터는 눈에 덜 띄는 색 하나로 모은다. */
const COLORS = ["var(--cat-slate)", "var(--primary)", "var(--cat-plum)", "var(--cat-ochre)"];
const QUIET = "var(--chart-quiet)";
/** 색을 가리지 못해도 선을 구별할 수 있게 둘째 계열부터 선 모양을 달리한다. */
const DASHES = [undefined, "7 4", "2 4", "9 4 2 4"];
const colorOf = (index: number) => COLORS[index] ?? QUIET;

/** 눈금과 값 글자의 크기 */
const TEXT = 13;
/** 값을 읽어 주는 줄의 글자 크기 */
const READ = 14;
/** 한 칸의 가장 넓은 폭. 값이 몇 개 없을 때 그림이 옆으로 늘어지지 않게 한다. */
const BAND = { BARS: 132, LINE: 104 };
/** 그림 상자의 좌우 안쪽 여백과 테두리. concept.css의 .cf-panel과 같은 값이다. */
const FRAME = 38;
/** 그림이 칸의 이만큼을 넘게 차지하면 칸 끝까지 넓힌다. */
const FILL = 0.8;
/** 점 사이가 이보다 좁으면 표식이 서로 붙으므로 선만 긋는다. */
const DOT_ROOM = 24;

/** 값을 적는 방법. 눈금과 그림 안처럼 좁은 곳에는 short, 읽어 주는 줄과 표에는 full을 쓴다. */
export interface ValueFormat {
  short: (value: number) => string;
  full: (value: number) => string;
}

/** 밑은 각지고 값 쪽 끝만 둥근 막대. base는 0의 자리, tip은 값의 자리다. */
function barPath(x: number, width: number, base: number, tip: number): string {
  const radius = Math.min(4, width / 2, Math.abs(base - tip));
  const turn = tip <= base ? radius : -radius;
  const at = (value: number) => value.toFixed(1);
  return `M${at(x)},${at(base)}V${at(tip + turn)}Q${at(x)},${at(tip)} ${at(x + radius)},${at(tip)}`
    + `H${at(x + width - radius)}Q${at(x + width)},${at(tip)} ${at(x + width)},${at(tip + turn)}V${at(base)}Z`;
}

/**
 * 막대 그림과 선 그림. 세로축은 하나만 쓰고, 막대는 0에서 시작하며 선은 값 범위에 맞춘다.
 * 짚은 자리의 값을 그림 위 한 줄로 읽어 주고, 같은 값을 표로도 펼쳐 볼 수 있다.
 */
export default function FigureChart({ figure, format }: {
  figure: ChartFigure;
  /** 큰 돈처럼 그대로 적으면 자리를 많이 차지하는 값을 적는 방법. 주지 않으면 값을 그대로 적는다. */
  format?: ValueFormat;
}) {
  const [box, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const [tabled, setTabled] = useState(false);
  const tableId = useId();

  const bars = figure.type === "BARS";
  const { labels, series } = figure;
  const count = labels.length;
  const unit = figure.unit ?? "";
  const values = series.flatMap(item => item.values.slice(0, count)).filter(Number.isFinite);
  const scale = axis(values, bars);
  // 한 그림 안의 값은 같은 자릿수로 적는다(8과 13.4가 아니라 8.0과 13.4).
  const decimals = Math.max(0, ...values.map(decimalsOf));
  const say = format?.full ?? ((value: number) => formatNumber(value, decimals));
  const brief = format?.short ?? say;

  const tickTexts = scale.ticks.map(value => (format ? format.short(value) : formatNumber(value, scale.decimals)));
  const lastTexts = series.map(item => brief(item.values[count - 1]));
  const widest = (texts: string[]) => Math.ceil(Math.max(0, ...texts.map(text => textWidth(text, TEXT))));
  const left = widest(tickTexts) + 12;
  const right = bars ? 6 : widest(lastTexts) + 14;
  const room = width - FRAME;
  const natural = left + right + count * BAND[figure.type];
  // 거의 다 차는 그림은 상자 끝까지 채운다. 조금 모자란 채로 두면 위아래 구역과 오른쪽 끝이 어긋나 보인다.
  const plot = natural >= room * FILL ? room : natural;
  const band = (plot - left - right) / count;
  const height = width < 520 ? 220 : 248;
  const top = 26;
  const bottom = height - 8;
  const x = (index: number) => left + band * (index + 0.5);
  const y = (value: number) => top + (1 - (value - scale.min) / (scale.max - scale.min)) * (bottom - top);

  const layout = barLayout(band, series.length, widest(values.map(brief)));
  const group = series.length * layout.thickness + (series.length - 1) * layout.gap;
  const ends = series.map(item => ({ y: y(item.values[count - 1]), value: item.values[count - 1] }));
  // 선 끝이 가까우면 값을 위아래로 조금 벌려 적는다. 글자가 그림 밖으로 잘리지 않을 범위만 쓴다.
  const ended = endLabels(ends, { top: 10, bottom: height - 6 });
  const step = bars ? 1 : labelStep(widest(labels), band);

  const read = (index: number) => (series.length === 1
    ? `${labels[index]}: ${say(series[0].values[index])}${unit}`
    : `${labels[index]}: ${series.map(item => `${item.name} ${say(item.values[index])}${unit}`).join(", ")}`);
  const about = series.length === 1 ? `${series[0].name}${unit && ` (${unit})`}` : unit && `단위: ${unit}`;
  // 값을 다 적지 못한 그림에서만 짚어 보라고 알린다.
  const rest = [about, bars && layout.labeled ? "" : "그림을 짚으면 값이 나와요"].filter(Boolean).join(". ");
  // 읽어 주는 줄이 여러 줄로 넘어가도 그림이 아래로 밀리지 않게 가장 긴 줄만큼 자리를 미리 잡는다.
  const longest = Math.max(textWidth(rest, READ), ...labels.map((_, index) => textWidth(read(index), READ)));
  const rows = Math.max(1, Math.min(5, Math.ceil(longest / Math.max(1, plot))));

  function follow(event: PointerEvent<SVGSVGElement>) {
    const frame = event.currentTarget.getBoundingClientRect();
    const place = ((event.clientX - frame.left) / frame.width) * plot;
    setAt(Math.max(0, Math.min(count - 1, Math.floor((place - left) / band))));
  }

  return (
    <div ref={box} className="cf-chart">
      <div className="cf-panel">
        <p className="cl-cursor cf-read" style={{ "--cf-rows": rows } as CSSProperties}>{at === null ? rest : read(at)}</p>
        <svg
          width={plot}
          height={height}
          viewBox={`0 0 ${plot} ${height}`}
          role="img"
          aria-label={chartSummary(figure, say)}
          onPointerDown={follow}
          onPointerMove={follow}
          // 손가락은 짚은 자리를 가리므로 뗀 뒤에도 값을 남겨 둔다.
          onPointerLeave={event => { if (event.pointerType === "mouse") setAt(null); }}
        >
          {at !== null && (bars
            ? <rect className="cf-at" x={left + band * at} y={top - 20} width={band} height={bottom - top + 20} rx="4" />
            : <line className="cf-at-line" x1={x(at)} x2={x(at)} y1={top - 12} y2={bottom} />)}
          {scale.ticks.map((value, index) => (
            <g key={value}>
              <line className="cl-grid" x1={left} x2={plot - right} y1={y(value)} y2={y(value)} />
              <text className="cl-tick" x={left - 8} y={y(value) + 4.5} textAnchor="end">{tickTexts[index]}</text>
            </g>
          ))}
          {bars && series.map((item, order) => labels.map((_, index) => {
            const value = item.values[index];
            if (!Number.isFinite(value)) return null;
            const start = x(index) - group / 2 + order * (layout.thickness + layout.gap);
            const base = y(0);
            // 0이 아닌 값은 아무리 작아도 막대가 보이게 한다.
            const tip = value !== 0 && Math.abs(y(value) - base) < 2 ? base + (value > 0 ? -2 : 2) : y(value);
            return (
              <g key={`${order}-${index}`}>
                <path d={barPath(start, layout.thickness, base, tip)} fill={colorOf(order)} />
                {layout.labeled && <text className="cl-label" x={start + layout.thickness / 2} y={value < 0 ? tip + 16 : tip - 6} textAnchor="middle">{brief(value)}</text>}
              </g>
            );
          }))}
          {/* 막대의 바닥, 그리고 이익과 손실처럼 0을 넘나드는 선의 0 자리는 다른 눈금보다 또렷하게 긋는다. */}
          {(bars || (scale.min < 0 && scale.max > 0)) && <line className="cf-base" x1={left} x2={plot - right} y1={y(0)} y2={y(0)} />}
          {!bars && series.map((item, order) => {
            const spots = labels.flatMap((_, index): Spot[] => (Number.isFinite(item.values[index]) ? [[x(index), y(item.values[index])]] : []));
            const labelAt = ended[order];
            return (
              <g key={order}>
                <path d={line(spots)} fill="none" stroke={colorOf(order)} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={DASHES[order]} />
                {band >= DOT_ROOM && spots.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="4" fill={colorOf(order)} stroke="var(--surface)" strokeWidth="2" />)}
                {labelAt !== null && <text className="cl-label" x={x(count - 1) + 10} y={labelAt + 4.5}>{lastTexts[order]}</text>}
              </g>
            );
          })}
          {at !== null && !bars && series.map((item, order) => Number.isFinite(item.values[at]) && (
            <circle key={order} cx={x(at)} cy={y(item.values[at])} r="5.5" fill={colorOf(order)} stroke="var(--surface)" strokeWidth="2" />
          ))}
        </svg>
        {/* 가로축 이름은 줄을 바꿀 수 있게 그림 밖에 적는다. 값은 그림의 이름과 표가 읽어 준다. */}
        <ol
          className={bars ? "cf-x" : "cf-x is-line"}
          aria-hidden="true"
          style={{ width: plot, paddingLeft: left, paddingRight: right, gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {labels.map((label, index) => index % step === 0 && (
            <li key={index} className={index === at ? "is-at" : undefined} style={{ gridColumn: index + 1 }}>{label}</li>
          ))}
        </ol>
        {series.length > 1 && (
          <ChartKey items={series.map((item, order) => (bars ? { label: item.name, fill: colorOf(order) } : { label: item.name, stroke: colorOf(order), dash: DASHES[order] }))} />
        )}
      </div>
      <button type="button" className="cf-toggle" aria-expanded={tabled} aria-controls={tableId} onClick={() => setTabled(open => !open)}>
        표로 보기<Icon name="down" size={16} />
      </button>
      <div className="table-wrap cf-values" id={tableId} hidden={!tabled}>
        <table className="table">
          <caption className="sr-only">{figure.title}</caption>
          <thead>
            <tr>
              <th scope="col">구분</th>
              {series.map((item, order) => <th key={order} scope="col">{item.name}{unit && ` (${unit})`}</th>)}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, index) => (
              <tr key={index}>
                <th scope="row">{label}</th>
                {series.map((item, order) => <td key={order}>{say(item.values[index])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
