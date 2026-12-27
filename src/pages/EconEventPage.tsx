import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import { econCalendarApi, type EconEvent } from "../api/econCalendar";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import RemindButton from "../components/calendar/RemindButton";
import { saveIcs } from "../components/calendar/saveIcs";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Tag from "../components/ui/Tag";
import { categoryLabel, countryLabel, kindCopy, type KindCopy } from "../content/econCalendar";
import { copyOf } from "../content/marketSeries";
import { useAuth } from "../context/AuthContext";
import { useEconReminders } from "../hooks/useEconReminders";
import { useLoad } from "../hooks/useLoad";
import { clock, dayDistance, dayText, eventName, fullDay } from "../lib/econCalendar";
import { addDays } from "../lib/day";
import { dayFull, formatValue } from "../lib/marketSeries";
import { pageTitle } from "../lib/pageMeta";
import NotFoundPage from "./NotFoundPage";
import "../styles/econ-calendar.css";
import "../styles/indicators.css";

const CALENDAR = { to: "/market/calendar", label: "경제 일정" };

export default function EconEventPage() {
  const { id = "" } = useParams();
  const { data, failed, reload } = useLoad("econ-calendar", econCalendarApi.calendar);
  const event = data?.events.find(item => item.id === id);
  if (data && !event) return <NotFoundPage />;
  if (!data || !event) {
    return (
      <main className="page">
        <PageHead title="경제 일정" back={CALENDAR} />
        {failed ? <LoadError message="일정을 불러오지 못했어요." onRetry={reload} /> : <PageSkeleton rows={5} label="일정을 불러오는 중이에요" />}
      </main>
    );
  }
  return <EventView event={event} today={data.today} stale={failed} onRetry={reload} />;
}

function EventView({ event, today, stale, onRetry }: { event: EconEvent; today: string; stale: boolean; onRetry: () => void }) {
  const copy = kindCopy(event.kind);
  const { user, checkingSession } = useAuth();
  const { pathname } = useLocation();
  const reminders = useEconReminders();
  const past = event.kstDate < today;
  const name = eventName(event);
  // 일정을 받아야 이름을 알 수 있어 탭 제목을 여기서 바꾼다.
  useEffect(() => { document.title = pageTitle(name); }, [name]);
  return (
    <main className="page">
      <PageHead title={name} lead={`${countryLabel(event.country)}, ${categoryLabel(event.category)}, ${event.agency}`} back={CALENDAR} />
      {stale && <LoadError message="새 일정을 불러오지 못했어요. 아래는 앞서 받은 일정이에요." onRetry={onRetry} />}
      <section className="ec-when" aria-label="발표하는 때">
        <div>
          <p className="ec-when-zone">{event.localDateOnly ? `현지(${event.zoneName}) 날짜` : "한국 시각"}</p>
          <p className="ec-when-big">
            <time dateTime={event.startsAt ?? event.kstDate}>{fullDay(event.kstDate)}{event.kstTime !== null && <strong>{clock(event.kstTime)}</strong>}</time>
          </p>
          <p className="ec-when-sub">
            {past ? <Tag>지난 일정</Tag> : <Tag tone={event.kstDate === today ? "good" : undefined}>{dayDistance(event.kstDate, today)}</Tag>}
            {event.time !== null && event.zone !== "Asia/Seoul" && <span>발표하는 곳의 시각으로는 {event.zoneName} {dayText(event.date)} {clock(event.time)}이에요.</span>}
            {event.time === null && <span>시각은 아직 알 수 없어요.</span>}
          </p>
        </div>
        <div className="ec-when-acts">
          <RemindButton event={event} reminders={reminders} />
          <button type="button" className="btn btn-secondary" onClick={() => saveIcs([event])}>달력 파일 받기</button>
        </div>
      </section>
      {reminders.error && <Notice tone="danger">{reminders.error}</Notice>}
      {reminders.isOn(event) && <p className="ec-remind-note" role="status">{dayText(addDays(event.kstDate, -1))} 오전 9시에 앱 안 알림으로 알려 드려요. 메일은 보내지 않아요.</p>}
      {!user && !checkingSession && !past && <p className="ec-remind-note"><Link to="/login" state={{ from: pathname }}>로그인</Link>하면 전날에 앱 안 알림을 받을 수 있어요.</p>}
      <Basis event={event} />

      {copy && <>
        <section className="section ec-read" aria-labelledby="ec-what-title">
          <div className="section-head"><h2 id="ec-what-title">무엇을 발표하나요</h2></div>
          <p>{copy.what[0]} {copy.what[1]}</p>
        </section>
        <section className="section ec-read" aria-labelledby="ec-why-title">
          <div className="section-head"><h2 id="ec-why-title">왜 기다리나요</h2></div>
          <p>{copy.why}</p>
        </section>
        <section className="section ec-read" aria-labelledby="ec-look-title">
          <div className="section-head"><h2 id="ec-look-title">숫자가 나오면 어디를 먼저 보나요</h2></div>
          <ol>{copy.look.map(line => <li key={line}>{line}</li>)}</ol>
        </section>
        <Last copy={copy} event={event} />
        <section className="section" aria-labelledby="ec-more-title">
          <div className="section-head"><h2 id="ec-more-title">관련 개념과 용어</h2></div>
          <ul className="ms-links">
            {copy.concepts.map(link => <li key={link.to}><Link to={link.to}>{link.label}<small>개념</small></Link></li>)}
            {copy.terms.map(link => <li key={link.to}><Link to={link.to}>{link.label}<small>용어</small></Link></li>)}
          </ul>
        </section>
      </>}

      <section className="section" aria-labelledby="ec-official-title">
        <div className="section-head">
          <h2 id="ec-official-title">발표를 볼 공식 주소</h2>
          <p>나란은 결과를 옮겨 싣지 않아요. 발표된 숫자와 글은 기관의 화면에서 직접 확인해 주세요.</p>
        </div>
        <ul className="ec-official">
          <li><a href={event.releaseUrl} target="_blank" rel="noopener noreferrer">{event.agency} 발표 화면</a><span>발표가 나오면 이곳에 올라와요.</span></li>
          <li>
            <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer">{event.agency} 일정 화면</a>
            <span>이 날짜를 <time dateTime={event.verifiedOn}>{dayFull(event.verifiedOn)}</time>에 여기에서 확인했어요.</span>
          </li>
        </ul>
      </section>
      <p className="page-note">예상치와 전망은 싣지 않아요. 기관이 일정을 바꾸면 날짜와 시각이 달라질 수 있어요.</p>
    </main>
  );
}

/** 날짜와 시각을 어디에서 가져왔는지. 시각이 없으면 없다고 적고 지어내지 않는다. */
function Basis({ event }: { event: EconEvent }) {
  const lines = [
    event.timeBasis === "STANDING" && <>
      일정표에는 날짜만 있어요. 시각은 기관이 정례 발표 시각으로 정해 둔 것을 따랐어요.
      {event.timeSourceUrl && <> <a href={event.timeSourceUrl} target="_blank" rel="noopener noreferrer">정례 발표 시각이 적힌 화면</a></>}
    </>,
    event.timeBasis === "NONE" && "기관이 일정표에 발표 시각을 적지 않았어요. 시각을 짐작해서 넣지 않아요.",
    event.localDateOnly && "시각이 없어 한국 날짜로 바꾸지 못했어요. 시차 때문에 한국에서는 다음 날일 수 있어요.",
    event.note,
  ].filter(Boolean);
  if (lines.length === 0) return null;
  return <ul className="ec-basis">{lines.map((line, index) => <li key={index}>{line}</li>)}</ul>;
}

/**
 * 지난번 값. 시장 지표 화면이 쌓아 둔 실제 값이 있을 때만 숫자를 적는다.
 * 쌓아 둔 값이 없는 발표는 숫자 자리를 비워 두고 공식 화면으로 안내한다.
 */
function Last({ copy, event }: { copy: KindCopy; event: EconEvent }) {
  const last = copy.last;
  const { data, failed } = useLoad(last ? "market-series" : null, api.getMarketSeries);
  const series = last ? data?.series.find(item => item.id === last.seriesId) : undefined;
  const extra = last ? data?.extras.find(item => item.id === last.seriesId) : undefined;
  const shape = last ? copyOf(last.seriesId) : undefined;
  const official = <a href={event.releaseUrl} target="_blank" rel="noopener noreferrer">{event.agency} 발표 화면</a>;
  let body;
  if (last && !data && !failed) {
    body = <p className="ec-last-none">쌓아 둔 값을 불러오는 중이에요.</p>;
  } else if (last && series && series.value !== null && series.asOf) {
    body = <>
      <p className="ec-last-value">{series.name} {shape?.before}<strong>{formatValue(series.value, shape?.digits ?? 2)}</strong>{shape?.unit ?? series.unit}</p>
      <p className="ec-last-note"><time dateTime={series.asOf}>{dayFull(series.asOf, series.frequency === "MONTHLY")}</time> 값이에요. {last.note}</p>
      <p className="ec-last-note"><Link to={`/market/${series.id}`}>긴 기록 보기</Link>, 출처 <a href={series.sourceUrl} target="_blank" rel="noopener noreferrer">{series.sourceName}</a></p>
    </>;
  } else if (last && extra && extra.value !== null && extra.asOf) {
    body = <>
      <p className="ec-last-value">{extra.name} <strong>{formatValue(extra.value, 2)}</strong>{extra.unit}</p>
      <p className="ec-last-note"><time dateTime={extra.asOf}>{dayFull(extra.asOf)}</time> 값이에요. {last.note}</p>
      <p className="ec-last-note">출처 <a href={extra.sourceUrl} target="_blank" rel="noopener noreferrer">{extra.sourceName}</a></p>
    </>;
  } else {
    body = <p className="ec-last-none">이 발표의 지난 값은 나란이 쌓아 둔 자료가 없어 적지 않아요. 지난번 숫자는 {official}에서 볼 수 있어요.</p>;
  }
  return (
    <section className="section ec-last" aria-labelledby="ec-last-title">
      <div className="section-head"><h2 id="ec-last-title">지난번 값</h2></div>
      {body}
    </section>
  );
}
