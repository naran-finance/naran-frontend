import type { ReplayEvent } from "../../api/types";
import { plain } from "./words";

/** 지금까지 나온 공시. 최근 것이 위에 온다. */
export default function Disclosures({ events, finished = false }: { events: ReplayEvent[]; finished?: boolean }) {
  return (
    <section className="rp-events" aria-labelledby="rp-events-title">
      <div className="section-head">
        <h2 id="rp-events-title">{finished ? "그동안 나온 공시" : "지금까지 나온 공시"}</h2>
        {!finished && <p>이미 일어난 일이라도 아직 발표되지 않았으면 여기에 나오지 않아요.</p>}
      </div>
      {events.length === 0 ? <p className="empty">{finished ? "이 기간에는 공시가 없었어요." : "아직 나온 공시가 없어요. 가격만 보고 판단해 보세요."}</p> : (
        <ul className="rows">
          {[...events].reverse().map(event => (
            <li key={event.id}>
              <div>
                <h3>{plain(event.title)}</h3>
                <p>{plain(event.detail)}</p>
                <p>
                  {event.publishedDay}일째 장이 끝난 뒤 발표
                  {event.occurredDay !== event.publishedDay && `, 실제로 일어난 날은 ${event.occurredDay}일째`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
