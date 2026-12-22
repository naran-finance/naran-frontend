import type { StudioSimulateRequest, StudioSimulationResult } from "../../api/client";
import { date, signedPct, tone } from "../../lib/format";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import { heldReturns } from "./config";

/** 검증 구간에서 그냥 보유했을 때보다 나았는지를 먼저 한 문장으로 말한다. */
export default function Verdict({ result, setup }: { result: StudioSimulationResult; setup: StudioSimulateRequest }) {
  const { metrics, series } = result;
  const held = heldReturns(result);
  const gap = metrics.oosReturnPct - held.validation;
  const verdict = Math.abs(gap) < 0.5 ? "거의 같았어요" : `규칙이 ${Math.abs(gap).toFixed(1)}%p ${gap > 0 ? "높았어요" : "낮았어요"}`;
  return (
    <section>
      <h2>계산 결과</h2>
      <div role="status">
        <p className="bt-answer">
          검증 구간에서 이 규칙은 <span className={`chg ${tone(metrics.oosReturnPct)}`}>{signedPct(metrics.oosReturnPct, 1)}</span>, 그냥 들고 있었다면 <span className={`chg ${tone(held.validation)}`}>{signedPct(held.validation, 1)}</span>로 {verdict}.
        </p>
      </div>
      {result.dataSource === "SAMPLE" && <p className="bt-text"><Tag>예시 데이터</Tag> 연습하려고 만든 시세예요. 실제 상품의 가격이 아니에요.</p>}
      <p className="bt-text">
        검증 구간은 {date(result.splitDate)}부터 {date(series[series.length - 1].date)}까지예요. 앞쪽 {setup.trainRatioPct}%에서 살펴본 규칙이 그 뒤에도 통했는지 따로 확인해요.
      </p>
      {metrics.overfitWarning && <Notice tone="warn">{doubt(metrics)}</Notice>}
      <dl className="stats">
        <Return name="검증 구간 수익" value={metrics.oosReturnPct} held={held.validation} />
        <Return name="학습 구간 수익" value={metrics.inSampleReturnPct} held={held.training} />
        <Return name="전체 기간 수익" value={metrics.totalReturnPct} held={metrics.benchmarkReturnPct} />
        <div><dt>가장 크게 줄었을 때</dt><dd>{signedPct(metrics.mddPct)}</dd><dd>가장 높았던 때와 견준 값</dd></div>
        <div><dt>사고판 횟수</dt><dd>{metrics.tradeCount}번</dd><dd>{metrics.tradeCount > 0 ? `이익을 보고 판 비율 ${metrics.winRatePct.toFixed(1)}%(비용 빼기 전)` : "판 거래가 없어요"}</dd></div>
        <div><dt>샤프 비율</dt><dd>{metrics.sharpe.toFixed(2).replace("-", "−")}</dd><dd>흔들림에 견준 수익이에요. 클수록 덜 흔들리며 번 거예요.</dd></div>
      </dl>
      <p className="bt-text">규칙의 수익은 사고팔 때마다 거래 비용 {(setup.feeBps / 100).toFixed(2)}%를 뺀 값이에요. 그냥 보유한 쪽은 비용을 넣지 않았어요.</p>
    </section>
  );
}

function Return({ name, value, held }: { name: string; value: number; held: number }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd className={`chg ${tone(value)}`}>{signedPct(value)}</dd>
      <dd>그냥 보유 {signedPct(held)}</dd>
    </div>
  );
}

/** 결과를 믿기 어려운 까닭. 서버가 표시를 켠 조건과 같은 순서로 고른다. */
function doubt({ tradeCount, inSampleReturnPct, oosReturnPct }: StudioSimulationResult["metrics"]): string {
  if (tradeCount < 2) return `사고판 횟수가 ${tradeCount}번뿐이라 규칙이 통한 것인지 우연인지 가릴 수 없어요.`;
  const drop = inSampleReturnPct - oosReturnPct;
  const why = drop > 10 ? `검증 구간 수익이 학습 구간보다 ${drop.toFixed(1)}%p 낮아요.` : "학습 구간에서는 벌었지만 검증 구간에서는 잃었어요.";
  return `${why} 지난 시세에만 맞는 규칙일 수 있어요.`;
}
