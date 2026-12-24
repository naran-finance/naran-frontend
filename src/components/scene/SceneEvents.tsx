import type { SceneInfo } from "../../api/scenes";
import type { MarketEvent } from "../../content/marketEvents";
import { SOURCE_NOTES } from "../../content/marketSeries";
import { dayFull } from "../../lib/marketSeries";
import "../../styles/indicators.css";

/** 지금까지 있었던 일. 판단하는 날보다 뒤의 일은 넣지 않는다. */
export function SceneEvents({ events, finished }: { events: MarketEvent[]; finished: boolean }) {
  return (
    <section className="rp-events ms-events" aria-labelledby="sc-events-title">
      <div className="section-head"><h2 id="sc-events-title">{finished ? "그동안 있었던 일" : "지금까지 있었던 일"}</h2></div>
      {events.length > 0
        ? <>
          <ol>
            {events.map(event => (
              <li key={event.date}>
                <time dateTime={event.date}>{dayFull(event.date)}</time> {event.text}
                {" "}<a href={event.url} target="_blank" rel="noopener noreferrer">{event.source}</a>
              </li>
            ))}
          </ol>
          <p className="rp-hint">그날 있었던 일만 적었어요. 그 일로 값이 움직였다는 뜻은 아니에요.</p>
        </>
        : <p className="rp-hint">시장 지표 화면에 적어 둔 큰 사건은 아직 없어요.</p>}
    </section>
  );
}

/** 자료의 출처와 셈의 한계 */
export function SceneSources({ scene }: { scene: SceneInfo }) {
  const loan = scene.kind === "FIX_LOAN";
  return (
    <details className="fold rp-costs">
      <summary>자료의 출처와 계산 방법</summary>
      <p>
        실제로 있었던 값이고, 그 주의 마지막 값만 써요. 출처는 {scene.sources.map((source, index) => (
          <span key={source.id}>{index > 0 && ", "}<a href={source.url} target="_blank" rel="noopener noreferrer">{SOURCE_NOTES[source.id]?.credit ?? source.name}</a></span>
        ))}예요.
      </p>
      {loan
        ? <p>
          변동금리는 {scene.secondName}에, 고정금리는 고정하는 날의 {scene.seriesName}에 가산금리를 더한 값으로 계산해요. 실제 대출은 은행이 정한 다른 금리를 쓰고, 남은 기간이 2년보다 짧으면 고정금리도 달라져요.
          이자는 1년을 365일로 보고, 날수만큼 계산했어요. 세금은 넣지 않았어요.
        </p>
        : <p>
          뉴욕 외환시장의 정오 환율이라 그날 한국의 은행이 고시한 환율과 조금 달라요. 판단한 날까지 나온 마지막 값에 바꾼다고 보고, 끝나는 날까지 바꾸지 않은 몫은 그날 값으로 마저 바꾼 것으로 계산해요.
          기다리는 동안의 예금 이자와 세금은 넣지 않았어요.
        </p>}
      {scene.sources.map(source => SOURCE_NOTES[source.id]?.terms && <p key={source.id} lang="en">{SOURCE_NOTES[source.id].terms}</p>)}
    </details>
  );
}
