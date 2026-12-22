import { useWidth } from "../../hooks/useWidth";

const LOW = 350;
const HIGH = 450;
const HEIGHT = 240;
const LEFT = 40;
const RIGHT = 10;
const TOP = 28;
const BOTTOM = 28;
const MIDDLE = (TOP + HEIGHT - BOTTOM) / 2;

/** 만기 지수마다의 옵션 손익. 이익과 손실을 같은 눈금으로 견주도록 0을 늘 가운데에 둔다. */
export default function PayoffChart({ label, strike, breakEven, index, payoffAt }: {
  /** 그림을 보지 못해도 알 수 있는 문장 */
  label: string;
  strike: number;
  breakEven: number;
  index: number;
  payoffAt: (index: number) => number;
}) {
  const [box, width] = useWidth();
  // 손익은 행사가에서만 꺾이므로 양 끝과 행사가면 선이 다 그려진다. 손익분기점은 색을 나누는 자리다.
  const turns = [LOW, strike, breakEven, HIGH].filter(at => at >= LOW && at <= HIGH).sort((a, b) => a - b);
  const reach = Math.max(2_500_000, ...turns.map(at => Math.abs(payoffAt(at))));
  const x = (at: number) => LEFT + ((at - LOW) / (HIGH - LOW)) * (width - LEFT - RIGHT);
  const y = (amount: number) => MIDDLE - (amount / reach) * (MIDDLE - TOP);
  const trace = (amount: (at: number) => number) => turns.map(at => `${x(at).toFixed(1)},${y(amount(at)).toFixed(1)}`).join(" ");
  const fill = (amount: (at: number) => number) => `${x(LOW)},${MIDDLE} ${trace(amount)} ${x(HIGH)},${MIDDLE}`;

  return (
    <div ref={box} className="ac-payoff">
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={label}>
        <polygon className="is-gain" points={fill(at => Math.max(0, payoffAt(at)))} />
        <polygon className="is-loss" points={fill(at => Math.min(0, payoffAt(at)))} />
        <line x1={LEFT} x2={width - RIGHT} y1={MIDDLE} y2={MIDDLE} />
        <line className="is-strike" x1={x(strike)} x2={x(strike)} y1={TOP} y2={HEIGHT - BOTTOM} />
        <polyline points={trace(payoffAt)} />
        <circle cx={x(index)} cy={y(payoffAt(index))} r="5.5" />
        <text x={x(strike)} y={TOP - 10} textAnchor="middle">행사가 {strike}</text>
        <text x="0" y={TOP + 5}>이익</text>
        <text x="0" y={MIDDLE + 5}>0원</text>
        <text x="0" y={HEIGHT - BOTTOM + 5}>손실</text>
        <text x={LEFT} y={HEIGHT - 4}>{LOW}</text>
        <text x={(LEFT + width - RIGHT) / 2} y={HEIGHT - 4} textAnchor="middle">만기 지수</text>
        <text x={width - RIGHT} y={HEIGHT - 4} textAnchor="end">{HIGH}</text>
      </svg>
    </div>
  );
}
