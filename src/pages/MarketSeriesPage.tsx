import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { MarketRange, MarketSeriesHistory } from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import SeriesCalc from "../components/market/SeriesCalc";
import SeriesChart from "../components/market/SeriesChart";
import SourceNotes from "../components/market/SourceNotes";
import BookmarkButton from "../components/notebook/BookmarkButton";
import NoteBox from "../components/notebook/NoteBox";
import EmptyState from "../components/ui/EmptyState";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import { MARKET_EVENTS } from "../content/marketEvents";
import { THINNED, copyOf, type SeriesCopy } from "../content/marketSeries";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import { useParam } from "../hooks/useParam";
import { against, dayFull, eventsWithin, formatValue, hasThinned, quietText, sinceText } from "../lib/marketSeries";
import NotFoundPage from "./NotFoundPage";
import "../styles/indicators.css";

const RANGES: { value: MarketRange; label: string }[] = [
  { value: "1y", label: "1년" },
  { value: "5y", label: "5년" },
  { value: "20y", label: "20년" },
  { value: "max", label: "전체" },
];

export default function MarketSeriesPage() {
  const { id = "" } = useParams();
  const copy = copyOf(id);
  return copy ? <SeriesView key={copy.id} copy={copy} /> : <NotFoundPage />;
}

function SeriesView({ copy }: { copy: SeriesCopy }) {
  const [asked, setRange] = useParam("range");
  const range = RANGES.find(item => item.value === asked)?.value ?? "1y";
  const { data, failed, reload } = useLoad(`${copy.id}:${range}`, () => api.getMarketSeriesHistory(copy.id, range));
  // 기간을 바꾸는 동안에는 보던 그림을 흐리게 둔다. 뼈대로 바꿨다가 다시 그리면 화면이 출렁인다.
  const [kept, setKept] = useState<MarketSeriesHistory | null>(null);
  if (data && data !== kept) setKept(data);
  const shown = data ?? kept;
  const list = useLoad("market-series", api.getMarketSeries);
  const parts = copy.calc.kind === "spread" ? { long: copy.calc.long, short: copy.calc.short } : null;
  const long = parts && list.data?.series.find(item => item.id === parts.long);
  const short = parts && list.data?.series.find(item => item.id === parts.short);

  return (
    <main className="page">
      <PageHead title={copy.name} lead={copy.short} back={{ to: "/market", label: pageLabel("/market") }} actions={<BookmarkButton type="MARKET_SERIES" itemKey={copy.id} label={copy.name} />} />
      {failed && <LoadError message={shown ? "새 값을 불러오지 못했어요. 아래는 앞서 받은 값이에요." : "값을 불러오지 못했어요."} onRetry={reload} />}
      {!shown && !failed && <PageSkeleton rows={5} label="값을 불러오는 중이에요" />}
      {shown && (shown.series.value === null ? <Waiting history={shown} /> : <>
        <Now history={shown} copy={copy} />
        <History history={shown} copy={copy} range={range} onRange={setRange} pending={data === null && !failed} />
      </>)}
      <section className="section ms-read-how" aria-labelledby="ms-how-title">
        <div className="section-head"><h2 id="ms-how-title">읽는 법</h2></div>
        <ol>{copy.read.map(line => <li key={line}>{line}</li>)}</ol>
      </section>
      {shown && <SeriesCalc series={shown.series} copy={copy} parts={long && short ? { long, short } : undefined} />}
      <section className="section" aria-labelledby="ms-more-title">
        <div className="section-head"><h2 id="ms-more-title">더 알아보기</h2></div>
        <ul className="ms-links">
          {copy.concepts.map(link => <li key={link.to}><Link to={link.to}>{link.label}<small>개념</small></Link></li>)}
          {copy.terms.map(link => <li key={link.to}><Link to={link.to}>{link.label}<small>용어</small></Link></li>)}
        </ul>
      </section>
      <NoteBox type="MARKET_SERIES" itemKey={copy.id} />
      {list.data && shown && <SourceNotes sources={list.data.sources} only={shown.series.sourceId} thinned={shown.dailyFrom !== null} />}
    </main>
  );
}

function Now({ history, copy }: { history: MarketSeriesHistory; copy: SeriesCopy }) {
  const series = history.series;
  const monthly = series.frequency === "MONTHLY";
  const rows = [
    { when: monthly ? "그 앞 달" : "바로 앞 값", past: series.previous },
    { when: "한 달 전", past: monthly ? null : series.monthAgo },
    { when: "1년 전", past: series.yearAgo },
  ].flatMap(row => {
    const change = against(series, row.past, copy.digits);
    return change && row.past ? [{ ...row, past: row.past, change }] : [];
  });
  return (
    <section className="ms-now" aria-label="지금 값">
      <div>
        <p className="ms-big">{copy.before}<strong>{formatValue(series.value!, copy.digits)}</strong>{copy.unit}</p>
        <p className="ms-when">
          <time dateTime={series.asOf!}>{dayFull(series.asOf!, monthly)}</time> 값{series.computed && ", 계산한 값"}
          {series.quietDays !== null && <> <Tag tone="warn">{quietText(series.quietDays)}</Tag></>}
        </p>
      </div>
      {rows.length > 0 && (
        <dl className="ms-since">
          {rows.map(row => (
            <div key={row.when}>
              <dt>{row.when} <time dateTime={row.past.date}>({dayFull(row.past.date, monthly)})</time></dt>
              <dd>{copy.before}{formatValue(row.past.value, copy.digits)}{copy.unit}</dd>
              <dd className={`chg ${row.change.direction}`}>{sinceText(row.when, row.change, copy)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function History({ history, copy, range, onRange, pending }: {
  history: MarketSeriesHistory;
  copy: SeriesCopy;
  range: MarketRange;
  onRange: (range: string) => void;
  pending: boolean;
}) {
  const { series, points, high, low } = history;
  const monthly = series.frequency === "MONTHLY";
  const events = history.from && history.to ? eventsWithin(MARKET_EVENTS, history.from, history.to) : [];
  const value = (amount: number) => `${copy.before}${formatValue(amount, copy.digits)}${copy.unit}`;
  const oneValue = monthly && history.tableUnit === "MONTH";
  return (
    <section className="section ms-history" aria-labelledby="ms-history-title">
      <div className="section-head">
        <h2 id="ms-history-title">지나온 값</h2>
        <Segmented label="기간" options={RANGES} value={range} onChange={onRange} />
      </div>
      <div className={pending ? "ms-frame is-pending" : "ms-frame"} aria-busy={pending}>
        {points.length > 1 ? (
          <SeriesChart
            key={`${series.id}:${history.range}`}
            name={series.name}
            points={points}
            high={high}
            low={low}
            events={events}
            monthly={monthly}
            digits={copy.digits}
            before={copy.before}
            unit={copy.unit}
          />
        ) : <p className="mk-text">이 기간에는 그림으로 그릴 만큼 값이 쌓이지 않았어요.</p>}
        {high && low && (
          <dl className="ms-edges">
            <div><dt>가장 높았던 날</dt><dd><strong>{value(high.value)}</strong> <time dateTime={high.date}>{dayFull(high.date, monthly)}</time></dd></div>
            <div><dt>가장 낮았던 날</dt><dd><strong>{value(low.value)}</strong> <time dateTime={low.date}>{dayFull(low.date, monthly)}</time></dd></div>
          </dl>
        )}
        <p className="mk-small">
          {history.from && history.to && <>{dayFull(history.from, monthly)}부터 {dayFull(history.to, monthly)}까지 쌓인 값 {history.observed.toLocaleString("ko-KR")}개예요. </>}
          {hasThinned(history.from, history.dailyFrom) && THINNED}
        </p>
        {events.length > 0 && (
          <div className="ms-events">
            <h3>그 무렵 있었던 일</h3>
            <p className="mk-small">그림의 번호가 아래 차례예요. 그날 있었던 일을 적었을 뿐이고, 그 일로 값이 움직였다는 뜻은 아니에요.</p>
            <ol>
              {events.map(event => (
                <li key={event.date}>
                  <time dateTime={event.date}>{dayFull(event.date)}</time> {event.text}
                  {" "}<a href={event.url} target="_blank" rel="noopener noreferrer">{event.source}</a>
                </li>
              ))}
            </ol>
          </div>
        )}
        {history.table.length > 0 && (
          <details className="fold">
            <summary>{history.tableUnit === "MONTH" ? "달마다의 값을 표로 보기" : "해마다의 값을 표로 보기"}</summary>
            <div className="table-wrap ms-table" tabIndex={0} role="region" aria-label={`${series.name} 표`}>
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">{history.tableUnit === "MONTH" ? "달" : "해"}</th>
                    <th scope="col">{oneValue ? "값" : "마지막 값"}</th>
                    {!oneValue && <><th scope="col">가장 높은 값</th><th scope="col">가장 낮은 값</th></>}
                  </tr>
                </thead>
                <tbody>
                  {history.table.map(row => (
                    <tr key={row.period}>
                      <th scope="row">{row.period.replace("-", ".")}</th>
                      <td>{formatValue(row.last.value, copy.digits)}</td>
                      {!oneValue && <><td>{formatValue(row.high, copy.digits)}</td><td>{formatValue(row.low, copy.digits)}</td></>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

/** 값이 아직 없을 때. 읽는 법과 이어 볼 곳은 그대로 보여 준다. */
function Waiting({ history }: { history: MarketSeriesHistory }) {
  const series = history.series;
  return (
    <EmptyState
      pose={null}
      title="아직 받은 값이 없어요"
      action={<a className="btn btn-secondary" href={series.sourceUrl} target="_blank" rel="noopener noreferrer">{series.sourceName}에서 지금 값 보기</a>}
    >
      값을 받아 오면 여기에 지금 값과 지나온 값을 보여 드려요. 값을 지어내서 채우지 않아요. 아래 읽는 법은 지금도 볼 수 있어요.
    </EmptyState>
  );
}
