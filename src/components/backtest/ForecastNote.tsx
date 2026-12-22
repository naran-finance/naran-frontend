import type { StudioSimulationResult } from "../../api/client";

/** 예측이 검증 구간에서 얼마나 맞았는지. 늘 오른다고 찍은 것과 견주어야 뜻이 있다. */
export default function ForecastNote({ score }: { score: StudioSimulationResult["forecastMetrics"] }) {
  const { hitRatePct: hit, alwaysUpBaselinePct: guess } = score;
  return (
    <>
      <p className="bt-text">
        검증 구간에서 다음 날 방향을 {hit.toFixed(1)}% 맞혔어요. 늘 오른다고 찍으면 {guess.toFixed(1)}%예요.{" "}
        {hit <= guess + 2 ? "찍은 것보다 나을 게 없으니 띠는 방향이 아니라 흔들림의 크기로만 봐 주세요." : "조금 높지만 기간이 짧아서 우연일 수 있어요."}
      </p>
      <details className="fold">
        <summary>예측이 빗나간 크기</summary>
        <dl className="facts">
          <div><dt>하루 수익을 평균 얼마나 빗나갔는지(MAE)</dt><dd>{score.oosMaePct.toFixed(2)}%p</dd></div>
          <div><dt>크게 빗나간 날에 무게를 둔 값(RMSE)</dt><dd>{score.oosRmsePct.toFixed(2)}%p</dd></div>
          <div><dt>띠의 폭을 정한 하루 흔들림(잔차 표준편차)</dt><dd>{score.residualSigmaPct.toFixed(2)}%</dd></div>
        </dl>
      </details>
    </>
  );
}
