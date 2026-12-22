import { changeText, type TrendPoint, type TrendSeries } from "../../lib/biasReport";

const PLOT_LEFT = 38;
const PLOT_RIGHT = 344;
const PLOT_TOP = 14;
const PLOT_BOTTOM = 102;
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;
const NULL_LANE_Y = 118;
const Y_TICKS = [100, 40, 0];

function pointX(index: number, total: number): number {
  if (total <= 1) return PLOT_LEFT + PLOT_WIDTH / 2;
  return PLOT_LEFT + (index / (total - 1)) * PLOT_WIDTH;
}

function scoreY(score: number): number {
  const clamped = Math.max(0, Math.min(100, score));
  return PLOT_BOTTOM - (clamped / 100) * PLOT_HEIGHT;
}

function shortDate(date: string): string {
  const parts = date.split("-");
  if (parts.length === 3) return `${parts[1]}/${parts[2]}`;
  return date;
}

/** 현재 계산식이며 점수가 있는 연속 구간만 분리한다. null이나 outdated가 끼면 선을 끊는다. */
function buildLineSegments(points: TrendPoint[]): { x: number; y: number }[][] {
  const segments: { x: number; y: number }[][] = [];
  let current: { x: number; y: number }[] = [];

  points.forEach((point, idx) => {
    if (point.score !== null && !point.outdated) {
      current.push({ x: pointX(idx, points.length), y: scoreY(point.score) });
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  });

  if (current.length > 0) segments.push(current);
  return segments;
}

/** 날짜별 점수 추이. null은 0으로 그리지 않고, outdated 점은 같은 선으로 잇지 않는다. */
export default function BiasTrend({ series }: { series: TrendSeries[] }) {
  if (!series.some(item => item.points.length > 0)) {
    return (
      <div className="bias-trend-empty">
        아직 저장한 기록이 없습니다. 상단의 오늘 기록 저장 버튼을 누르면 날짜별 점수 변화를 차트로 비교할 수 있습니다.
      </div>
    );
  }

  return (
    <>
      <div className="bias-trend-legend-bar" aria-label="추이 차트 표기 안내">
        <span className="bias-legend-item">
          <span className="bias-trend-swatch-line" aria-hidden="true" />
          현재 계산식 점수 추이
        </span>
        <span className="bias-legend-item">
          <span className="bias-trend-swatch-null" aria-hidden="true" />
          표본 부족 (하단 별도 표시, 0점으로 잇지 않음)
        </span>
        <span className="bias-legend-item">
          <span className="bias-trend-swatch-outdated" aria-hidden="true" />
          이전 계산식 (현재 선과 분리 표시)
        </span>
      </div>

      <div className="bias-trend-grid">
        {series.map(item => {
          const points = item.points;
          const segments = buildLineSegments(points);
          const hasNull = points.some(point => point.score === null);
          const firstPoint = points[0];
          const midPoint = points.length >= 3 ? points[Math.floor(points.length / 2)] : null;
          const lastPoint = points.length > 1 ? points[points.length - 1] : null;
          const changeCls = item.change === null
            ? ""
            : item.change > 0
              ? "is-watch"
              : item.change < 0
                ? "is-low"
                : "";

          return (
            <article key={item.key} className="bias-trend-card" aria-labelledby={`trend-${item.key}`}>
              <div className="bias-trend-card-head">
                <h3 id={`trend-${item.key}`}>{item.name}</h3>
                <span className={`bias-badge ${changeCls}`}>{changeText(item.change)}</span>
              </div>

              <figure className="bias-trend-figure">
                <svg className="bias-trend-svg" viewBox="0 0 360 148" aria-hidden="true">
                  {/* 가로 눈금선 */}
                  {Y_TICKS.map(tick => {
                    const y = scoreY(tick);
                    return (
                      <g key={tick}>
                        <line
                          x1={PLOT_LEFT}
                          y1={y}
                          x2={PLOT_RIGHT}
                          y2={y}
                          stroke={tick === 0 ? "var(--border-strong)" : "var(--border)"}
                          strokeWidth="1"
                          strokeDasharray={tick === 40 ? "3 3" : undefined}
                        />
                        <text
                          x={PLOT_LEFT - 6}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10.5"
                          fill="var(--text-faint)"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {/* 표본 부족 전용 하단 레인 (0점 기준선 아래에 분리) */}
                  {hasNull && (
                    <g>
                      <line
                        x1={PLOT_LEFT}
                        y1={NULL_LANE_Y}
                        x2={PLOT_RIGHT}
                        y2={NULL_LANE_Y}
                        stroke="var(--border)"
                        strokeWidth="1"
                        strokeDasharray="2 3"
                      />
                      <text
                        x={PLOT_LEFT - 6}
                        y={NULL_LANE_Y + 3.5}
                        textAnchor="end"
                        fontSize="10"
                        fill="var(--text-faint)"
                      >
                        부족
                      </text>
                    </g>
                  )}

                  {/* 현재 계산식 연속 구간만 선으로 연결 */}
                  {segments.map((segment, segIdx) => {
                    if (segment.length < 2) return null;
                    const d = segment
                      .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
                      .join(" ");
                    return (
                      <path
                        key={segIdx}
                        d={d}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}

                  {/* 지점 마커: 현재 계산식(원형), 이전 계산식(비연결 빈 마름모), 표본 부족(하단 대시) */}
                  {points.map((point, idx) => {
                    const x = pointX(idx, points.length);
                    if (point.score === null) {
                      return (
                        <line
                          key={point.date}
                          x1={x - 4}
                          y1={NULL_LANE_Y}
                          x2={x + 4}
                          y2={NULL_LANE_Y}
                          stroke="var(--text-faint)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      );
                    }
                    const y = scoreY(point.score);
                    if (point.outdated) {
                      return (
                        <rect
                          key={point.date}
                          x={x - 3.5}
                          y={y - 3.5}
                          width="7"
                          height="7"
                          transform={`rotate(45 ${x} ${y})`}
                          fill="var(--surface)"
                          stroke="var(--text-faint)"
                          strokeWidth="1.5"
                          strokeDasharray="2 1"
                        />
                      );
                    }
                    return (
                      <circle
                        key={point.date}
                        cx={x}
                        cy={y}
                        r="3.8"
                        fill="var(--primary)"
                        stroke="var(--surface)"
                        strokeWidth="1.5"
                      />
                    );
                  })}

                  {/* X축 날짜 표기 */}
                  {firstPoint && (
                    <text
                      x={points.length === 1 ? PLOT_LEFT + PLOT_WIDTH / 2 : PLOT_LEFT}
                      y={140}
                      textAnchor={points.length === 1 ? "middle" : "start"}
                      fontSize="10.5"
                      fill="var(--text-faint)"
                    >
                      {shortDate(firstPoint.date)}
                    </text>
                  )}
                  {midPoint && (
                    <text
                      x={PLOT_LEFT + PLOT_WIDTH / 2}
                      y={140}
                      textAnchor="middle"
                      fontSize="10.5"
                      fill="var(--text-faint)"
                    >
                      {shortDate(midPoint.date)}
                    </text>
                  )}
                  {lastPoint && (
                    <text
                      x={PLOT_RIGHT}
                      y={140}
                      textAnchor="end"
                      fontSize="10.5"
                      fill="var(--text-faint)"
                    >
                      {shortDate(lastPoint.date)}
                    </text>
                  )}
                </svg>

                <table className="sr-only">
                  <caption>{item.name} 날짜별 점수 추이</caption>
                  <thead>
                    <tr>
                      <th scope="col">날짜</th>
                      <th scope="col">점수</th>
                      <th scope="col">표본 수</th>
                      <th scope="col">계산식 구분</th>
                    </tr>
                  </thead>
                  <tbody>
                    {points.map(point => (
                      <tr key={point.date}>
                        <th scope="row">{point.date}</th>
                        <td>{point.score === null ? "표본 부족" : `${point.score}점`}</td>
                        <td>{point.sampleCount}</td>
                        <td>{point.outdated ? "이전 계산식" : "현재 계산식"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </figure>

              <details className="bias-details">
                <summary>날짜별 기록 {points.length}건 표로 보기</summary>
                <div className="bias-details-body">
                  <div className="bias-trend-table-wrap">
                    <table className="bias-trend-table">
                      <thead>
                        <tr>
                          <th scope="col">날짜</th>
                          <th scope="col">점수</th>
                          <th scope="col">표본</th>
                          <th scope="col">비고</th>
                        </tr>
                      </thead>
                      <tbody>
                        {points.map(point => (
                          <tr key={point.date}>
                            <td>{point.date}</td>
                            <td>{point.score === null ? "표본 부족" : `${point.score}점`}</td>
                            <td>{point.sampleCount}</td>
                            <td>{point.outdated ? "이전 계산식" : "현재 기준"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>
            </article>
          );
        })}
      </div>
    </>
  );
}
