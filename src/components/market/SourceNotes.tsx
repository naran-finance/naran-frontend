import type { MarketSourceState } from "../../api/types";
import { SOURCE_NOTES, THINNED } from "../../content/marketSeries";
import { dayOf } from "../../lib/day";
import { dayText } from "./indicatorInfo";

/** 출처 표기. 기관이 요구한 문구를 그대로 붙이고, 마지막으로 받은 날을 적는다. */
export default function SourceNotes({ sources, only, thinned = false }: {
  sources: MarketSourceState[];
  /** 이 출처만 적는다. 없으면 모두 적는다. */
  only?: string;
  thinned?: boolean;
}) {
  const shown = sources.filter(source => !only || source.id === only);
  if (shown.length === 0) return null;
  return (
    <section className="section mk-sources" aria-labelledby="mk-sources-title">
      <div className="section-head"><h2 id="mk-sources-title">출처</h2></div>
      <ul>
        {shown.map(source => {
          const note = SOURCE_NOTES[source.id];
          return (
            <li key={source.id}>
              <p>
                <a href={source.url} target="_blank" rel="noopener noreferrer">{note?.credit ?? source.name}</a>
                {source.succeededAt && <> 마지막으로 받은 날 <time dateTime={source.succeededAt}>{dayText(dayOf(source.succeededAt))}</time>.</>}
                {source.state === "FAILED" && " 지금은 새 값을 받지 못하고 있어 앞서 받은 값을 보여 드려요."}
              </p>
              {note?.terms && <p lang="en">{note.terms}</p>}
            </li>
          );
        })}
      </ul>
      <p>기관이 발표한 값을 그대로 옮겼어요. 실시간 시세가 아니고, 은행에서 환전하거나 돈을 빌릴 때의 값과 달라요.{thinned && ` ${THINNED}`}</p>
    </section>
  );
}
