import type { Pt, Scene, Tone } from "../../lib/figures/types.ts";

const SIZE = 13;
/** 한글과 넓은 글자는 한 칸, 숫자와 기호는 반 칸 남짓으로 어림한다. */
const widthOf = (text: string) => [...text].reduce((sum, char) => sum + (char.charCodeAt(0) > 0x2e7f ? SIZE : SIZE * 0.6), 0);

const path = (points: Pt[], sx: (v: number) => number, sy: (v: number) => number) =>
  points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join(" ");

/** 좌표 위에 선, 띠, 막대, 점을 그린다. 좌표 한 칸이 화면 1px이라 글자가 좁은 화면에서도 13px로 남는다. */
export default function PlotFigure({ scene, width }: { scene: Scene; width: number }) {
  if (scene.kind !== "plot") return null;
  const { x, y, bands = [], lines = [], bars = [], dots = [], refs = [] } = scene;
  const height = Math.round(Math.min(280, Math.max(210, width * 0.46)));
  const left = Math.max(...y.ticks.map(tick => widthOf(tick.label)), 12) + 10;
  const right = 14;
  const top = y.title ? 26 : 12;
  const bottom = x.title ? 46 : 28;
  const innerW = Math.max(40, width - left - right);
  const innerH = height - top - bottom;
  const sx = (value: number) => left + ((value - x.min) / (x.max - x.min || 1)) * innerW;
  const sy = (value: number) => top + innerH - ((value - y.min) / (y.max - y.min || 1)) * innerH;

  // 가로 눈금 글자가 서로 닿으면 하나씩 건너뛴다.
  const widest = Math.max(...x.ticks.map(tick => widthOf(tick.label)), 1) + 10;
  const every = Math.max(1, Math.ceil((widest * x.ticks.length) / innerW));
  const keys: { name: string; tone: Tone; dash?: boolean; band?: boolean }[] = [
    ...lines.filter(line => line.name).map(line => ({ name: line.name, tone: line.tone, dash: line.dash })),
    ...bands.filter(band => band.name).map(band => ({ name: band.name, tone: band.tone, band: true })),
  ];

  return (
    <div className="fp">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
        {y.title && <text className="fp-title" x={0} y={12}>{y.title}</text>}
        {y.ticks.map(tick => (
          <g key={`y${tick.at}`}>
            <line className={tick.at === 0 ? "fp-zero" : "fp-grid"} x1={left} x2={left + innerW} y1={sy(tick.at)} y2={sy(tick.at)} />
            <text className="fp-tick" x={left - 8} y={sy(tick.at) + 4.5} textAnchor="end">{tick.label}</text>
          </g>
        ))}
        {x.ticks.map((tick, index) => (index % every === 0 || index === x.ticks.length - 1 && every === 1) && (
          <text key={`x${tick.at}`} className="fp-tick" x={Math.min(sx(tick.at), width - widthOf(tick.label) / 2)} y={top + innerH + 19} textAnchor="middle">{tick.label}</text>
        ))}
        {x.title && <text className="fp-title" x={left + innerW} y={height - 4} textAnchor="end">{x.title}</text>}

        {bands.map(band => (
          <path key={band.name + band.tone} className="fp-band fg-m" data-tone={band.tone}
            d={`${path(band.top, sx, sy)} ${path([...band.bottom].reverse(), sx, sy).replace("M", "L")} Z`} />
        ))}
        {bars.map((bar, index) => {
          const y0 = sy(Math.max(bar.from, bar.to));
          const y1 = sy(Math.min(bar.from, bar.to));
          const w = Math.max(3, Math.min(28, (bar.width / (x.max - x.min || 1)) * innerW));
          return <rect key={index} className="fp-bar fg-m" data-tone={bar.tone} x={sx(bar.at) - w / 2} y={y0} width={w} height={Math.max(1, y1 - y0)} rx={2}
            style={{ transformOrigin: `0 ${sy(Math.max(y.min, Math.min(0, y.max)))}px`, ["--i" as string]: index }} />;
        })}
        {refs.map((ref, index) => ref.y !== undefined ? (
          <g key={`r${index}`}>
            <line className="fp-ref" x1={left} x2={left + innerW} y1={sy(ref.y)} y2={sy(ref.y)} />
            {ref.label && <text className="fp-note" x={ref.start ? left + 4 : left + innerW} y={sy(ref.y) - 6} textAnchor={ref.start ? "start" : "end"}>{ref.label}</text>}
          </g>
        ) : ref.x !== undefined ? (
          <g key={`r${index}`}>
            <line className="fp-ref" x1={sx(ref.x)} x2={sx(ref.x)} y1={top} y2={top + innerH} />
            {ref.label && <text className="fp-note" x={sx(ref.x) + (sx(ref.x) > left + innerW * 0.6 ? -6 : 6)} y={top + 11} textAnchor={sx(ref.x) > left + innerW * 0.6 ? "end" : "start"}>{ref.label}</text>}
          </g>
        ) : null)}
        {lines.map(line => (
          <path key={line.name + line.tone + (line.dash ? "d" : "")} className={`fp-line fg-m${line.dash ? " is-dash" : ""}${line.thin ? " is-thin" : ""}`} data-tone={line.tone}
            d={path(line.pts, sx, sy)} pathLength={line.dash ? undefined : 1} />
        ))}
        {dots.map((dot, index) => {
          const cx = sx(dot.at[0]);
          const cy = sy(dot.at[1]);
          const w = dot.label ? widthOf(dot.label) : 0;
          const side = dot.side ?? "up";
          let tx = side === "left" ? cx - 10 : side === "right" ? cx + 10 : cx;
          let anchor: "start" | "middle" | "end" = side === "left" ? "end" : side === "right" ? "start" : "middle";
          // 이름표가 그림 밖으로 나가면 안쪽으로 붙인다.
          if (anchor === "middle" && tx + w / 2 > width - 2) { anchor = "end"; tx = Math.min(width - 2, cx + 8); }
          // 세로축의 숫자도 가리지 않는다.
          if (anchor === "middle" && tx - w / 2 < left - 6) { anchor = "start"; tx = Math.max(2, cx - 5); }
          if (anchor === "start" && tx + w > width - 2) { anchor = "end"; tx = cx - 10; }
          if (anchor === "end" && tx - w < 2) { anchor = "start"; tx = cx + 10; }
          const ty = side === "up" ? Math.max(12, cy - 11) : side === "down" ? Math.min(height - 4, cy + 22) : cy + 4.5;
          return (
            <g key={`d${index}`} className="fp-dot fg-m" data-tone={dot.tone}>
              <circle cx={cx} cy={cy} r={5} />
              {dot.label && <text className="fp-label" x={tx} y={ty} textAnchor={anchor}>{dot.label}</text>}
            </g>
          );
        })}
      </svg>
      {keys.length > 1 && (
        <ul className="fg-keys">
          {keys.map(key => (
            <li key={key.name}>
              <svg width="22" height="12" aria-hidden="true" focusable="false">
                {key.band
                  ? <rect className="fp-band" data-tone={key.tone} x="1" y="1" width="20" height="10" rx="2" />
                  : <line className={`fp-line${key.dash ? " is-dash" : ""}`} data-tone={key.tone} x1="1" x2="21" y1="6" y2="6" />}
              </svg>
              {key.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
