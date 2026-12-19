import { useEffect, useMemo, useRef, useState } from "react";
import { date as fmtDate } from "../../lib/format";

export interface Series {
  key: string;
  label: string;
  color: string;
  points: { date: string; value: number }[];
}

interface Props {
  series: Series[];
  height?: number;
  /** 값 표시 형식 */
  format: (v: number) => string;
  /** 기준선(예: 비교 차트의 100) */
  baseline?: number;
  ariaLabel: string;
}

const PAD = { l: 8, r: 64, t: 16, b: 26 };

/** 의존성 없는 SVG 선 차트. 마우스, 터치를 올리면 그 날짜의 값을 보여 준다. */
export default function PriceChart({ series, height = 260, format, baseline, ariaLabel }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  // 화면 폭에 맞춰 좌표계를 바꿔야 작은 화면에서도 글자 크기가 유지된다.
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setW(Math.max(280, Math.round(width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 모든 시리즈 날짜의 합집합을 축으로 쓰고, 값은 날짜로 찾는다(관측일이 서로 달라도 어긋나지 않게).
  const dates = useMemo(() => Array.from(new Set(series.flatMap((s) => s.points.map((p) => p.date)))).sort(), [series]);
  const byDate = useMemo(
    () => series.map((s) => new Map(s.points.map((p) => [p.date, p.value] as const))),
    [series],
  );
  const indexOf = useMemo(() => new Map(dates.map((d, i) => [d, i] as const)), [dates]);

  const { lo, hi } = useMemo(() => {
    const all = series.flatMap((s) => s.points.map((p) => p.value));
    if (baseline !== undefined) all.push(baseline);
    if (all.length === 0) return { lo: 0, hi: 1 };
    let mn = Math.min(...all);
    let mx = Math.max(...all);
    const pad = (mx - mn) * 0.08 || Math.abs(mx) * 0.02 || 1;
    mn -= pad;
    mx += pad;
    return { lo: mn, hi: mx };
  }, [series, baseline]);

  const H = height;
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const n = Math.max(1, dates.length - 1);
  const x = (i: number) => PAD.l + (innerW * i) / n;
  const y = (v: number) => PAD.t + (innerH * (hi - v)) / (hi - lo);

  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i <= 3; i++) out.push(lo + ((hi - lo) * i) / 3);
    return out;
  }, [lo, hi]);

  if (dates.length < 2) {
    return <div className="chart-empty">표시할 가격 이력이 부족합니다.</div>;
  }

  const onMove = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - PAD.l) / innerW) * n);
    setHover(Math.max(0, Math.min(dates.length - 1, i)));
  };

  const hoverDate = hover !== null ? dates[hover] : null;

  return (
    <div className="pchart" ref={wrapRef}>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={ariaLabel}
        onMouseMove={(e) => onMove(e.clientX)}
        onMouseLeave={() => setHover(null)}
        onTouchMove={(e) => onMove(e.touches[0].clientX)}
        onTouchEnd={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={W - PAD.r + 8} y={y(t) + 4} className="axis">
              {format(t)}
            </text>
          </g>
        ))}
        {baseline !== undefined && (
          <line x1={PAD.l} x2={W - PAD.r} y1={y(baseline)} y2={y(baseline)} className="baseline" />
        )}
        <text x={PAD.l} y={H - 6} className="axis">
          {fmtDate(dates[0])}
        </text>
        <text x={W - PAD.r} y={H - 6} className="axis" textAnchor="end">
          {fmtDate(dates[dates.length - 1])}
        </text>
        {series.map((s) => {
          const d = s.points
            .map((p, i) => `${i === 0 ? "M" : "L"}${x(indexOf.get(p.date) ?? 0).toFixed(1)},${y(p.value).toFixed(1)}`)
            .join(" ");
          return <path key={s.key} d={d} fill="none" stroke={s.color} strokeWidth={2.2} strokeLinejoin="round" />;
        })}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="cursor" />
            {series.map((s, si) => {
              const v = byDate[si].get(dates[hover]);
              return v !== undefined ? <circle key={s.key} cx={x(hover)} cy={y(v)} r={4} fill={s.color} /> : null;
            })}
          </g>
        )}
      </svg>
      {hoverDate && (
        <div className="chart-tip" style={{ left: `${(x(hover!) / W) * 100}%` }}>
          <b>{fmtDate(hoverDate)}</b>
          {series.map((s, si) => {
            const v = byDate[si].get(hoverDate);
            return v !== undefined ? (
              <span key={s.key}>
                <i style={{ background: s.color }} />
                {series.length > 1 ? `${s.label} ` : ""}
                {format(v)}
              </span>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
