import { Link } from "react-router-dom";
import type { PredictResult, PredictReveal } from "../../api/predict";
import type { MarketEvent } from "../../content/marketEvents";
import { SERIES_COPY, SOURCE_NOTES } from "../../content/marketSeries";
import { won } from "../../lib/format";
import { withJosa } from "../../lib/josa";
import { dayFull, formatValue } from "../../lib/marketSeries";
import { movedText } from "../../lib/predictRound";
import "../../styles/indicators.css";

/** 그 구간이 언제 무엇이었고, 그때 무슨 일이 있었는지. 사건은 시장 화면의 차트와 같은 목록을 쓴다. */
export default function RoundStory({ result, reveal, events }: { result: PredictResult; reveal: PredictReveal; events: MarketEvent[] }) {
  const copy = SERIES_COPY.find(item => item.id === result.code);
  const digits = copy?.digits ?? 2;
  const end = reveal.points[reveal.points.length - 1];
  const now = reveal.points[reveal.now];
  const judged = reveal.points[reveal.judged];
  const value = (amount: number) => `${copy?.before ?? ""}${formatValue(amount, digits)}${copy?.unit ?? reveal.unit}`;
  const rate = copy?.group === "rate";
  const whole = rate ? end.value - now.value : (end.value / now.value - 1) * 100;
  const foreign = copy?.calc.kind === "exchange" && copy.unit === "원" ? copy.calc.foreign : null;
  return (
    <section className="section ms-events" aria-labelledby="pr-story-title">
      <div className="section-head"><h2 id="pr-story-title">그때 있었던 일</h2></div>
      <p className="pr-text">
        {dayFull(now.date)}에 {value(now.value)}이던 {withJosa(result.name, "은/는")} 구간이 끝난 {dayFull(end.date)}까지 {movedText(whole, rate ? "POINT" : "PERCENT")}.
        {foreign && ` 1,000${withJosa(foreign, "을/를")} 바꾼다면 ${won(now.value * 1000)}이 들던 것이 맞힌 날에는 ${won(judged.value * 1000)}이 들었어요(수수료 빼고).`}
      </p>
      {events.length > 0
        ? <>
          <p className="pr-fine">차트의 번호가 아래 차례예요. 그날 있었던 일을 적었을 뿐이고, 그 일로 값이 움직였다는 뜻은 아니에요.</p>
          <ol>
            {events.map(event => (
              <li key={event.date}>
                <time dateTime={event.date}>{dayFull(event.date)}</time> {event.text}
                {" "}<a href={event.url} target="_blank" rel="noopener noreferrer">{event.source}</a>
              </li>
            ))}
          </ol>
        </>
        : <p className="pr-fine">이 구간에는 시장 지표 화면에 적어 둔 큰 사건이 없어요. 이름난 사건이 없는 때에도 값은 이만큼 움직여요.</p>}
      <p className="pr-fine">
        {copy && <><Link to={`/market/${result.code}?range=max`}>{result.name} 전체 기록 보기</Link> </>}
        출처 <a href={reveal.sourceUrl} target="_blank" rel="noopener noreferrer">{SOURCE_NOTES[reveal.sourceId]?.credit ?? reveal.sourceName}</a>
      </p>
    </section>
  );
}
