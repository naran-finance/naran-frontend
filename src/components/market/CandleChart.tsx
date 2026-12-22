import type { KoreanStockBar } from "../../api/types";
import { ticks } from "../../lib/chart";
import { dayLabel } from "../../lib/day";
import { price, won } from "../../lib/format";
import { usePointed } from "./usePointed";

/** 일별 캔들. 폭에 맞춰 늘어나고, 축 글자는 SVG 밖에 두어 좁은 화면에서도 작아지지 않는다. */
export default function CandleChart({ bars, name }: { bars: KoreanStockBar[]; name: string }) {
  const { ratio, handlers } = usePointed();
  const low = Math.min(...bars.map(bar => bar.low));
  const high = Math.max(...bars.map(bar => bar.high));
  const gap = Math.max((high - low) * 0.08, high * 0.005, 1);
  const min = low - gap;
  const max = high + gap;
  const y = (value: number) => (max - value) / (max - min) * 100;
  const marks = ticks(min, max);
  const first = bars[0];
  const last = bars[bars.length - 1];
  const at = ratio === null ? null : Math.min(bars.length - 1, Math.floor(ratio * bars.length));
  const picked = at === null ? null : bars[at];

  return (
    <figure className="mk-candles">
      <div className="mk-plot">
        <svg
          viewBox={`0 0 ${bars.length} 100`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${name} 일별 가격, ${dayLabel(first.date)}부터 ${dayLabel(last.date)}까지. 가장 낮은 값 ${won(low)}, 가장 높은 값 ${won(high)}. 날마다의 값은 아래 표에 있어요.`}
          {...handlers}
        >
          {at !== null && <rect className="mk-here" x={at} y="0" width="1" height="100" />}
          {marks.map(mark => <line key={mark} className="mk-grid" x1="0" x2={bars.length} y1={y(mark)} y2={y(mark)} />)}
          {bars.map((bar, index) => (
            <g key={bar.date} className={bar.close >= bar.open ? "mk-up" : "mk-down"}>
              <line x1={index + 0.5} x2={index + 0.5} y1={y(bar.high)} y2={y(bar.low)} />
              <rect x={index + 0.2} width="0.6" y={y(Math.max(bar.open, bar.close))} height={Math.max(0.5, Math.abs(y(bar.open) - y(bar.close)))} />
            </g>
          ))}
        </svg>
        <div className="mk-prices" aria-hidden="true">{marks.map(mark => <span key={mark} style={{ top: `${y(mark)}%` }}>{price(mark)}</span>)}</div>
        <div className="mk-days" aria-hidden="true"><span>{dayLabel(first.date)}</span><span>{dayLabel(last.date)}</span></div>
      </div>
      <figcaption>
        {picked
          ? <><strong>{dayLabel(picked.date)}</strong> 시가 {won(picked.open)}, 고가 {won(picked.high)}, 저가 {won(picked.low)}, 종가 {won(picked.close)}, 거래량 {price(picked.volume)}주</>
          : "빨강은 시작한 값보다 올라서 끝난 날, 파랑은 내려서 끝난 날이에요. 차트를 짚으면 그날 값이 나와요."}
      </figcaption>
    </figure>
  );
}
