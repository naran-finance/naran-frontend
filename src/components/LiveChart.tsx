import { useEffect, useState, type CSSProperties } from "react";
import "../styles/live-chart.css";

const KINDS = ["candle", "line", "bar", "area", "donut"] as const;
type Kind = (typeof KINDS)[number];

const SWAP_MS = 3000;
const TICK_MS = 600;
const COUNT = 12;
const W = 168;
const H = 64;
const STEP = W / COUNT;

const clamp = (value: number) => Math.min(0.94, Math.max(0.08, value));

/** 한쪽 끝에 몰리지 않도록 가운데로 조금 당기면서 흔든다. */
const drift = (value: number, swing: number) =>
  clamp(value + (0.5 - value) * 0.2 + (Math.random() - 0.5) * swing);

/** 화면 장식용 난수 흐름. 실제 시세가 아니다. */
function randomWalk(): number[] {
  let value = 0.3 + Math.random() * 0.4;
  return Array.from({ length: COUNT + 1 }, () => (value = drift(value, 0.5)));
}

function nextKind(current: Kind): Kind {
  const others = KINDS.filter(kind => kind !== current);
  return others[Math.floor(Math.random() * others.length)];
}

const y = (value: number) => H - value * H;
const delay = (index: number) => ({ "--i": index }) as CSSProperties;

function Shape({ kind, values }: { kind: Kind; values: number[] }) {
  if (kind === "candle") {
    return values.slice(1).map((close, i) => {
      const open = values[i];
      const up = close >= open;
      const height = Math.max(3, Math.abs(close - open) * H);
      const x = i * STEP + STEP / 2;
      const middle = y((open + close) / 2);
      return (
        <g key={i} className={`llc-pop ${up ? "is-up" : "is-down"}`} style={delay(i)}>
          <rect className="llc-move" x={x - 0.75} y={0} width={1.5} height={1}
            style={{ transform: `translateY(${middle - height / 2 - 5}px) scaleY(${height + 10})` }} />
          <rect className="llc-move" x={x - 4} y={0} width={8} height={1}
            style={{ transform: `translateY(${middle - height / 2}px) scaleY(${height})` }} />
        </g>
      );
    });
  }
  if (kind === "bar") {
    return values.slice(1).map((value, i) => (
      <g key={i} className={`llc-pop ${value >= values[i] ? "is-up" : "is-down"}`} style={delay(i)}>
        <rect className="llc-move" x={i * STEP + 2.5} y={0} width={STEP - 5} height={1}
          style={{ transform: `translateY(${y(value)}px) scaleY(${value * H})` }} />
      </g>
    ));
  }
  if (kind === "donut") {
    const total = values.slice(0, 4).reduce((sum, value) => sum + value, 0);
    return values.slice(0, 4).map((value, i) => {
      const share = (value / total) * 100;
      const before = (values.slice(0, i).reduce((sum, item) => sum + item, 0) / total) * 100;
      return (
        <circle key={i} className={`llc-slice llc-slice-${i}`} cx={W / 2} cy={H / 2} r={23} pathLength={100}
          style={{ strokeDasharray: `${Math.max(0, share - 2)} 100`, strokeDashoffset: -before }} />
      );
    });
  }
  const points = values.map((value, i) => `${(i * STEP).toFixed(1)},${y(value).toFixed(1)}`);
  const line = `M${points.join("L")}`;
  const up = values[COUNT] >= values[0];
  return (
    <g className={up ? "is-up" : "is-down"}>
      {kind === "area" && <path className="llc-area" d={`${line}V${H}H0Z`} style={{ d: `path("${line}V${H}H0Z")` } as CSSProperties} />}
      <path className="llc-line" d={line} pathLength={1} style={{ d: `path("${line}")` } as CSSProperties} />
      <circle className="llc-dot" cx={W} cy={0} r={3.5} style={{ transform: `translateY(${y(values[COUNT])}px)` }} />
    </g>
  );
}

/** 장식용 움직이는 차트. 3초마다 종류가 바뀌고 그 사이에는 값이 계속 움직인다. 여러 개를 나란히 둘 때는 start로 첫 모양을 다르게 준다. */
export default function LiveChart({ className = "", start = "candle" }: { className?: string; start?: Kind }) {
  const [chart, setChart] = useState<{ id: number; kind: Kind; values: number[] }>(
    () => ({ id: 0, kind: start, values: randomWalk() }));

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timers: number[] = [];
    const sync = () => {
      timers.forEach(window.clearInterval);
      timers = motion.matches ? [] : [
        window.setInterval(() => setChart(prev =>
          ({ id: prev.id + 1, kind: nextKind(prev.kind), values: randomWalk() })), SWAP_MS),
        window.setInterval(() => setChart(prev =>
          ({ ...prev, values: prev.values.map(value => drift(value, 0.45)) })), TICK_MS),
      ];
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      timers.forEach(window.clearInterval);
      motion.removeEventListener("change", sync);
    };
  }, []);

  return (
    <svg className={`live-chart ${className}`.trim()} viewBox={`-4 -4 ${W + 8} ${H + 8}`} aria-hidden="true" focusable="false">
      <g key={chart.id}><Shape kind={chart.kind} values={chart.values} /></g>
    </svg>
  );
}
