import type { AttachedStrategySummary } from "../../api/client";
import { signedPct, tone } from "../../lib/format";
import Tag from "../ui/Tag";

function readMetrics(json: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(json);
    return parsed !== null && typeof parsed === "object" ? { ...parsed } : {};
  } catch {
    return {};
  }
}

/** 글쓴이가 전략 백테스트에서 저장해 붙인 결과. 글을 쓸 때의 숫자이며 다시 계산하지 않는다. 숫자 이름은 그 화면과 같게 쓴다. */
export default function AttachedStrategy({ strategy }: { strategy: AttachedStrategySummary }) {
  const metrics = readMetrics(strategy.metricsJson);
  const number = (name: string) => (typeof metrics[name] === "number" ? metrics[name] : null);
  const total = number("totalReturnPct");
  const held = number("benchmarkReturnPct");
  const validation = number("oosReturnPct");
  const drop = number("mddPct");
  const trades = number("tradeCount");
  const hit = number("hitRatePct");

  return (
    <section className="section">
      <div className="section-head">
        <h2>붙인 전략</h2>
        <p>{strategy.name}: {strategy.symbolName}, {strategy.strategyLabel}</p>
      </div>
      <p className="cm-meta">
        {strategy.dataSource === "SAMPLE" ? <Tag>예시 데이터</Tag> : <span>실제 과거 시세</span>}
        {metrics.overfitWarning === true && <Tag tone="warn">우연일 수 있는 결과</Tag>}
      </p>
      <dl className="stats">
        {total !== null && <div><dt>전체 기간 수익</dt><dd className={`chg ${tone(total)}`}>{signedPct(total)}</dd>{held !== null && <dd>그냥 보유 {signedPct(held)}</dd>}</div>}
        {validation !== null && <div><dt>검증 구간 수익</dt><dd className={`chg ${tone(validation)}`}>{signedPct(validation)}</dd><dd>뒤쪽 기간만 따로 잰 값</dd></div>}
        {drop !== null && <div><dt>가장 크게 줄었을 때</dt><dd>{signedPct(drop)}</dd><dd>가장 높았던 때와 견준 값</dd></div>}
        {trades !== null && <div><dt>사고판 횟수</dt><dd>{trades}번</dd></div>}
        {hit !== null && <div><dt>다음 날 방향을 맞힌 비율</dt><dd>{hit.toFixed(1)}%</dd><dd>{strategy.forecastLabel} 예측. 찍어도 절반쯤은 맞아요.</dd></div>}
      </dl>
      <p className="page-note">규칙의 수익은 거래 비용을 뺀 값이고, 그냥 보유한 쪽은 비용을 넣지 않았어요. 과거 결과라 앞으로의 수익을 뜻하지 않아요.</p>
    </section>
  );
}
