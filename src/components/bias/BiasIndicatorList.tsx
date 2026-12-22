import { Link } from "react-router-dom";
import type { BiasDataKind, BiasLevel } from "../../api/bias";
import type { IndicatorView } from "../../lib/biasReport";

const CHART_LEFT = 90;
const CHART_RIGHT = 294;
const CHART_WIDTH = CHART_RIGHT - CHART_LEFT;
const ROW_TOP = 32;
const ROW_STEP = 40;
const BAR_HEIGHT = 18;
const GRID_TICKS = [0, 20, 40, 60, 80, 100];

function levelClass(level: BiasLevel | null): string {
  if (level === "LOW") return "is-low";
  if (level === "WATCH") return "is-watch";
  if (level === "HIGH") return "is-high";
  return "is-insufficient";
}

function levelFill(level: BiasLevel | null): string {
  if (level === "LOW") return "var(--good)";
  if (level === "WATCH") return "var(--primary)";
  if (level === "HIGH") return "var(--danger)";
  return "var(--border-strong)";
}

function dataKindClass(kind: BiasDataKind): string {
  if (kind === "SYNTHETIC") return "is-synthetic";
  if (kind === "MARKET" || kind === "MIXED") return "is-market";
  return "";
}

/** 5지표 요약 막대 시각화 및 세부 카드 목록. score가 null이면 0점으로 그리지 않고 표본 부족 상태로 구분한다. */
export default function BiasIndicatorList({ items }: { items: IndicatorView[] }) {
  const chartHeight = ROW_TOP + Math.max(items.length, 1) * ROW_STEP + 24;

  return (
    <div className="bias-indicators-wrap">
      <div className="bias-overview-card">
        <div className="bias-overview-head">
          <h3>5지표 점수 분포 (0 ~ 100점)</h3>
          <div className="bias-legend" aria-label="지표 색상 안내">
            <span className="bias-legend-item">
              <span className="bias-swatch is-low" aria-hidden="true" />
              뚜렷하지 않음 (0~19)
            </span>
            <span className="bias-legend-item">
              <span className="bias-swatch is-watch" aria-hidden="true" />
              일부 보임 (20~39)
            </span>
            <span className="bias-legend-item">
              <span className="bias-swatch is-high" aria-hidden="true" />
              뚜렷한 편 (40~100)
            </span>
            <span className="bias-legend-item">
              <span className="bias-swatch is-insufficient" aria-hidden="true" />
              표본 부족 (미산출, 0점 아님)
            </span>
          </div>
        </div>

        <div className="bias-overview-grid">
          <figure className="bias-chart-figure">
            <svg
              className="bias-bar-svg"
              viewBox={`0 0 360 ${chartHeight}`}
              aria-hidden="true"
            >
              {/* 기준선 (0, 20, 40, 60, 80, 100) */}
              {GRID_TICKS.map(tick => {
                const x = CHART_LEFT + (tick / 100) * CHART_WIDTH;
                const isThreshold = tick === 20 || tick === 40;
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      y1={12}
                      x2={x}
                      y2={ROW_TOP + items.length * ROW_STEP - 12}
                      stroke={isThreshold ? "var(--border-strong)" : "var(--border)"}
                      strokeWidth="1"
                      strokeDasharray={isThreshold ? "3 3" : undefined}
                    />
                    <text
                      x={x}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fill="var(--text-faint)"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* 5지표 수평 막대 */}
              {items.map((item, idx) => {
                const cy = ROW_TOP + idx * ROW_STEP;
                const y = cy - BAR_HEIGHT / 2;
                const isReady = item.score !== null;
                const clampedScore = isReady ? Math.max(0, Math.min(100, item.score!)) : 0;
                const fillWidth = clampedScore > 0 ? Math.max(6, (clampedScore / 100) * CHART_WIDTH) : 0;
                const sampleRatio = `${item.source.sample.count}/${item.source.sample.minimum}${item.source.sample.unit}`;

                return (
                  <g key={item.key}>
                    <text
                      x={CHART_LEFT - 10}
                      y={cy + 4}
                      textAnchor="end"
                      fontSize="12.5"
                      fontWeight="700"
                      fill="var(--text)"
                    >
                      {item.name}
                    </text>

                    {isReady ? (
                      <>
                        <rect
                          x={CHART_LEFT}
                          y={y}
                          width={CHART_WIDTH}
                          height={BAR_HEIGHT}
                          rx="6"
                          fill="var(--surface-soft)"
                          stroke="var(--border)"
                          strokeWidth="1"
                        />
                        {clampedScore > 0 ? (
                          <rect
                            x={CHART_LEFT}
                            y={y}
                            width={fillWidth}
                            height={BAR_HEIGHT}
                            rx="6"
                            fill={levelFill(item.source.level)}
                          />
                        ) : (
                          /* 0점은 표본 부족과 구분되도록 기준선 위에 0점 표식을 뚜렷하게 둔다. */
                          <rect
                            x={CHART_LEFT}
                            y={y}
                            width="6"
                            height={BAR_HEIGHT}
                            rx="3"
                            fill="var(--good)"
                          />
                        )}
                      </>
                    ) : (
                      /* 표본 부족은 막대를 채우지 않고 점선 빈 트랙으로만 표시한다. */
                      <>
                        <rect
                          x={CHART_LEFT}
                          y={y}
                          width={CHART_WIDTH}
                          height={BAR_HEIGHT}
                          rx="6"
                          fill="var(--surface-paper)"
                          stroke="var(--border-strong)"
                          strokeWidth="1"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={CHART_LEFT + CHART_WIDTH / 2}
                          y={cy + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fill="var(--text-faint)"
                        >
                          표본 부족 ({sampleRatio})
                        </text>
                      </>
                    )}

                    <text
                      x={356}
                      y={cy + 4}
                      textAnchor="end"
                      fontSize={isReady ? "12.5" : "11.5"}
                      fontWeight={isReady ? "800" : "600"}
                      fill={isReady ? "var(--text)" : "var(--text-faint)"}
                    >
                      {isReady ? item.scoreText : "미산출"}
                    </text>
                  </g>
                );
              })}
            </svg>

            <table className="sr-only">
              <caption>5가지 투자 편향 지표 점수 및 표본 요약</caption>
              <thead>
                <tr>
                  <th scope="col">지표</th>
                  <th scope="col">상태</th>
                  <th scope="col">점수</th>
                  <th scope="col">표본</th>
                  <th scope="col">데이터 구분</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.key}>
                    <th scope="row">{item.name}</th>
                    <td>{item.statusLabel}</td>
                    <td>{item.score === null ? "미산출 (표본 부족)" : item.scoreText}</td>
                    <td>{item.sampleText}</td>
                    <td>{item.dataLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>

          <div className="bias-overview-summary" aria-label="지표별 빠른 이동">
            <p className="bias-overview-summary-title">지표별 상태 요약</p>
            {items.map(item => (
              <a key={item.key} href={`#bias-${item.key}`} className="bias-summary-row">
                <span className="bias-summary-row-left">
                  <strong>{item.name}</strong>
                  <span className={`bias-badge ${dataKindClass(item.source.dataKind)}`}>{item.dataLabel}</span>
                </span>
                <span className="bias-summary-row-right">
                  <span className={`bias-summary-score${item.score === null ? " is-insufficient" : ""}`}>
                    {item.score === null ? "미산출" : item.scoreText}
                  </span>
                </span>
              </a>
            ))}
            <p className="bias-overview-note">
              20점 미만, 40점 이상 구간은 읽기 편하게 둔 서비스 참고 기준이며 통계적 진단 경계가 아닙니다.
            </p>
          </div>
        </div>
      </div>

      <div className="bias-indicator-list">
        {items.map(item => {
          const isReady = item.score !== null;
          const levelCls = levelClass(item.source.level);
          const sample = item.source.sample;
          const samplePct = sample.minimum > 0
            ? Math.min(100, Math.round((sample.count / sample.minimum) * 100))
            : 0;
          const clampedScore = isReady ? Math.max(0, Math.min(100, item.score!)) : 0;

          return (
            <article
              key={item.key}
              id={`bias-${item.key}`}
              className={`bias-indicator-card${isReady ? "" : " is-insufficient"}`}
              aria-labelledby={`bias-title-${item.key}`}
            >
              <div className="bias-indicator-top">
                <div className="bias-indicator-info">
                  <div className="bias-indicator-badges">
                    <span className={`bias-badge ${levelCls}`}>{item.statusLabel}</span>
                    <span className={`bias-badge ${dataKindClass(item.source.dataKind)}`}>{item.dataLabel}</span>
                  </div>
                  <h3 id={`bias-title-${item.key}`}>{item.name}</h3>
                  <p className="bias-indicator-desc">{item.description}</p>
                  <p className="bias-indicator-interp">{item.source.interpretation}</p>

                  <div className="bias-sample-box">
                    <div className="bias-sample-head">
                      <strong>표본 {sample.count}{sample.unit} / 최소 {sample.minimum}{sample.unit}</strong>
                      <span>기준: {sample.requirement}</span>
                    </div>
                    <div className="bias-sample-track" aria-hidden="true">
                      <span
                        className={`bias-sample-fill${isReady ? " is-ready" : ""}`}
                        style={{ width: `${samplePct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="bias-indicator-metrics">
                  {isReady ? (
                    <div className="bias-score-box">
                      <div className="bias-score-row">
                        <span className="bias-score-label">지표 점수</span>
                        <span className={`bias-score-value ${levelCls}`}>
                          {item.score}
                          <span className="bias-score-unit">/ 100점</span>
                        </span>
                      </div>
                      <div className="bias-meter-wrap" aria-hidden="true">
                        <div className="bias-meter-track">
                          {clampedScore > 0 ? (
                            <span
                              className={`bias-meter-fill ${levelCls}`}
                              style={{ width: `${clampedScore}%` }}
                            />
                          ) : (
                            <span className="bias-meter-zero-pin" />
                          )}
                        </div>
                        <div className="bias-meter-scale">
                          <span>0</span>
                          <span>20</span>
                          <span>40</span>
                          <span>100</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bias-score-box is-insufficient">
                      <div className="bias-score-row">
                        <span className="bias-score-label">지표 점수</span>
                        <span className="bias-score-missing">미산출</span>
                      </div>
                      <p className="bias-score-missing-note">
                        표본이 부족해 점수를 내지 않았습니다. 0점이 아니며, 최소 표본 조건이 채워지면 계산됩니다.
                      </p>
                    </div>
                  )}

                  <div className="bias-evidence-box">
                    <p className="bias-evidence-title">근거 수치</p>
                    <dl className="bias-evidence-list">
                      {item.evidence.map(e => {
                        const isEmpty = e.text === "계산할 기록 없음";
                        return (
                          <div key={e.key} className="bias-evidence-item">
                            <dt>{e.label}</dt>
                            <dd className={isEmpty ? "is-empty" : undefined}>{e.text}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                </div>
              </div>

              <div className="bias-indicator-foot">
                <div className="bias-data-notice-row">
                  <p className="bias-data-notice">
                    <strong>데이터 기준</strong>
                    {item.source.dataNotice}
                  </p>
                  {item.source.learnLink && (
                    <Link className="btn btn-secondary btn-small" to={item.source.learnLink.path}>
                      {item.source.learnLink.label} 보기
                    </Link>
                  )}
                </div>

                <details className="bias-details">
                  <summary>계산식과 해석 한계 보기</summary>
                  <div className="bias-details-body">
                    <p>
                      <strong>계산식</strong>
                      {item.source.formula}
                    </p>
                    <p>
                      <strong>해석 한계</strong>
                      {item.source.limitation}
                    </p>
                  </div>
                </details>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
