import { Link } from "react-router-dom";
import { econCalendarApi, type EconCalendar, type EconEvent, type EconGap } from "../api/econCalendar";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import EventLine from "../components/calendar/EventLine";
import RemindButton from "../components/calendar/RemindButton";
import { saveIcs } from "../components/calendar/saveIcs";
import EmptyState from "../components/ui/EmptyState";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import { CALENDAR_NOTE, CATEGORIES, COUNTRIES, kindCopy } from "../content/econCalendar";
import { useEconReminders, type EconReminderControl } from "../hooks/useEconReminders";
import { useLoad } from "../hooks/useLoad";
import { useParam } from "../hooks/useParam";
import {
  dayDistance, dayIn, dayText, eventName, filterEvents, filterGaps, groupByWeek, monthGrid, monthLabel, monthOf, monthSpan, parseList,
  toggled, upcoming, type Filter, type TimeMode,
} from "../lib/econCalendar";
import { dayFull } from "../lib/marketSeries";
import "../styles/econ-calendar.css";

type View = "weeks" | "month";
const VIEWS: { value: View; label: string }[] = [{ value: "weeks", label: "주별로" }, { value: "month", label: "달력으로" }];
const TIMES: { value: TimeMode; label: string }[] = [{ value: "kst", label: "한국 시각" }, { value: "local", label: "현지 시각" }];
const COUNTRY_VALUES = COUNTRIES.map(item => item.value);
const CATEGORY_VALUES = CATEGORIES.map(item => item.value);
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

export default function EconCalendarPage() {
  const { data, failed, reload } = useLoad("econ-calendar", econCalendarApi.calendar);
  return (
    <main className="page">
      <PageHead title="경제 일정" lead="금리 결정과 물가, 성장 발표가 언제인지 한국 시각으로 보여 드려요. 무엇을 발표하고 왜 기다리는지 뉴스보다 먼저 읽어 두세요." />
      {failed && <LoadError message={data ? "새 일정을 불러오지 못했어요. 아래는 앞서 받은 일정이에요." : "경제 일정을 불러오지 못했어요."} onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={6} label="경제 일정을 불러오는 중이에요" />}
      {data && <Calendar data={data} />}
      <p className="page-note">{CALENDAR_NOTE}</p>
    </main>
  );
}

function Calendar({ data }: { data: EconCalendar }) {
  const [askedView, setView] = useParam("view");
  const [askedTime, setTime] = useParam("time");
  const [askedCountry, setCountry] = useParam("country");
  const [askedType, setType] = useParam("type");
  const reminders = useEconReminders();
  const ahead = upcoming(data.events, data.today);
  if (ahead.length === 0) return <Ended gaps={data.gaps} />;

  const view: View = askedView === "month" ? "month" : "weeks";
  const mode: TimeMode = askedTime === "local" ? "local" : "kst";
  const filter: Filter = { countries: parseList(askedCountry, COUNTRY_VALUES), categories: parseList(askedType, CATEGORY_VALUES) };
  const shown = filterEvents(ahead, filter);
  const gaps = filterGaps(data.gaps, filter);
  return <>
    <div className="ec-bar">
      <div className="ec-picks">
        <Picks label="나라" options={COUNTRIES} chosen={filter.countries} onPick={value => setCountry(toggled(filter.countries, value, COUNTRY_VALUES))} onAll={() => setCountry("")} />
        <Picks label="종류" options={CATEGORIES} chosen={filter.categories} onPick={value => setType(toggled(filter.categories, value, CATEGORY_VALUES))} onAll={() => setType("")} />
      </div>
      <div className="ec-modes">
        <Segmented label="보는 모양" options={VIEWS} value={view} onChange={value => setView(value === "weeks" ? "" : value)} />
        <Segmented label="시각 기준" options={TIMES} value={mode} onChange={value => setTime(value === "kst" ? "" : value)} />
      </div>
    </div>
    {shown.length === 0 ? (
      <EmptyState pose={null} title="고른 조건에 맞는 일정이 없어요" action={<button type="button" className="btn btn-secondary" onClick={() => { setCountry(""); setType(""); }}>모두 보기</button>}>
        아직 싣지 못한 일정은 아래에 적어 뒀어요. 날짜를 짐작해서 넣지 않아요.
      </EmptyState>
    ) : <>
      <div className="ec-count">
        <p aria-live="polite">앞으로의 일정 <strong>{shown.length.toLocaleString("ko-KR")}건</strong>{mode === "local" && ", 발표하는 곳의 날짜와 시각으로 보는 중이에요"}{reminders.count > 0 && <>, 전날 알림 <strong>{reminders.count.toLocaleString("ko-KR")}건</strong></>}</p>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => saveIcs(shown)}>보이는 일정 모두 달력 파일로 받기</button>
      </div>
      {reminders.error && <Notice tone="danger">{reminders.error}</Notice>}
      {view === "weeks" ? <Weeks events={shown} today={data.today} mode={mode} reminders={reminders} /> : <Month events={shown} today={data.today} mode={mode} reminders={reminders} />}
    </>}
    <Gaps gaps={gaps} />
  </>;
}

/** 여러 개를 켜고 끄는 단추 묶음. 아무것도 켜지 않으면 모두 보여 준다. */
function Picks<T extends string>({ label, options, chosen, onPick, onAll }: {
  label: string;
  options: { value: T; label: string }[];
  chosen: T[];
  onPick: (value: T) => void;
  onAll: () => void;
}) {
  return (
    <div className="ec-pick" role="group" aria-label={`${label}로 거르기`}>
      <span>{label}</span>
      <button type="button" aria-pressed={chosen.length === 0} onClick={onAll}>모두</button>
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={chosen.includes(option.value)} onClick={() => onPick(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}

interface Shown {
  events: EconEvent[];
  today: string;
  mode: TimeMode;
  reminders: EconReminderControl;
}

function Weeks({ events, today, mode, reminders }: Shown) {
  return (
    <div className="ec-weeks">
      {groupByWeek(events, today, mode).map(week => (
        <section key={week.start} className="ec-week" aria-labelledby={`ec-week-${week.start}`}>
          <h2 id={`ec-week-${week.start}`}>{week.title && <span>{week.title}</span>}{week.range}</h2>
          <ul className="ec-days">
            {week.days.map(day => (
              <li key={day.day}>
                <h3>
                  <time dateTime={day.day}>{dayText(day.day)}</time>
                  {mode === "kst" && <Tag tone={day.day === today ? "good" : undefined}>{dayDistance(day.day, today)}</Tag>}
                </h3>
                <ul className="ec-events">{day.events.map(event => <EventLine key={event.id} event={event} mode={mode} extra={<RemindButton event={event} reminders={reminders} small />} />)}</ul>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Month({ events, today, mode, reminders }: Shown) {
  const [asked, setMonth] = useParam("month");
  const months = monthSpan(events, today, mode);
  // 처음에는 일정이 있는 가장 가까운 달을 보여 준다.
  const first = months.find(item => events.some(event => monthOf(dayIn(event, mode)) === item)) ?? months[0];
  const month = months.includes(asked) ? asked : first;
  const index = months.indexOf(month);
  const inMonth = events.filter(event => monthOf(dayIn(event, mode)) === month);
  const on = (day: string) => inMonth.filter(event => dayIn(event, mode) === day);
  return (
    <section className="ec-month" aria-labelledby="ec-month-title">
      <div className="ec-month-head">
        <button type="button" className="btn btn-secondary btn-small" disabled={index <= 0} aria-label="앞 달 보기" onClick={() => setMonth(months[index - 1])}><Icon name="prev" size={18} /></button>
        <h2 id="ec-month-title" aria-live="polite">{monthLabel(month)}</h2>
        <button type="button" className="btn btn-secondary btn-small" disabled={index >= months.length - 1} aria-label="다음 달 보기" onClick={() => setMonth(months[index + 1])}><Icon name="next" size={18} /></button>
      </div>
      <table className="ec-grid">
        <caption className="sr-only">{monthLabel(month)}의 경제 일정</caption>
        <thead><tr>{WEEKDAYS.map(day => <th key={day} scope="col"><abbr title={`${day}요일`}>{day}</abbr></th>)}</tr></thead>
        <tbody>
          {monthGrid(month).map(week => (
            <tr key={week[0].day}>
              {week.map(cell => {
                const list = cell.inMonth ? on(cell.day) : [];
                return (
                  <td key={cell.day} className={cell.inMonth ? undefined : "is-out"} aria-current={cell.day === today ? "date" : undefined}>
                    <time dateTime={cell.day}>{Number(cell.day.slice(8, 10))}</time>
                    {list.length > 0 && <>
                      <ul>{list.map(event => <li key={event.id}><Link to={`/market/calendar/${event.id}`} title={eventName(event)}>{kindCopy(event.kind)?.short ?? event.title}</Link></li>)}</ul>
                      <span className="ec-dot">{list.length}건</span>
                    </>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {inMonth.length === 0
        ? <p className="ec-none">이 달에는 실어 둔 일정이 없어요.</p>
        : <ul className="ec-events is-list">{inMonth.map(event => <EventLine key={event.id} event={event} mode={mode} withDay extra={<RemindButton event={event} reminders={reminders} small />} />)}</ul>}
    </section>
  );
}

/** 앞으로의 일정이 하나도 없을 때. 지난 일정을 다가올 일정처럼 보여 주지 않는다. */
function Ended({ gaps }: { gaps: EconGap[] }) {
  return <>
    <EmptyState pose={null} title="새 일정을 준비하고 있어요" action={<Link className="btn btn-secondary" to="/learn/indicator-calendar">경제지표 일정 읽는 법 배우기</Link>}>
      실어 둔 일정이 모두 지났어요. 기관이 새 일정을 발표하면 공식 화면에서 확인한 뒤에 실어요. 그동안은 발표하는 곳에서 바로 볼 수 있어요.
    </EmptyState>
    <Gaps gaps={gaps} ended />
  </>;
}

/** 싣지 못한 종류. 날짜를 지어내지 않고, 왜 비었는지와 직접 볼 곳을 적는다. */
function Gaps({ gaps, ended = false }: { gaps: EconGap[]; ended?: boolean }) {
  if (gaps.length === 0) return null;
  return (
    <section className="section" aria-labelledby="ec-gaps-title">
      <div className="section-head">
        <h2 id="ec-gaps-title">{ended ? "일정을 발표하는 곳" : "아직 싣지 못한 일정"}</h2>
        {!ended && <p>공식 화면에서 날짜를 확인하지 못한 발표예요. 짐작한 날짜는 넣지 않아요.</p>}
      </div>
      <ul className="rows ec-gaps">
        {gaps.map(gap => (
          <li key={gap.kind}>
            <div>
              <h3>{gap.title}</h3>
              <p>{gap.message}{gap.checkedOn && <> <time dateTime={gap.checkedOn}>({dayFull(gap.checkedOn)}에 확인)</time></>}</p>
            </div>
            <a href={gap.officialUrl} target="_blank" rel="noopener noreferrer">{gap.agency} 일정 화면 열기</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
