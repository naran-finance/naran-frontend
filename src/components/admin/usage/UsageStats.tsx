import { useState } from "react";
import type { UsageOverview } from "../../../api/usage";
import { dayLabel, weekdayIndex } from "../../../lib/day";
import {
  DEFAULT_SPAN, MIN_SAMPLE, USAGE_SPANS, cohortRows, deviceShares, funnelSteps, percentLabel, summarize,
  type Returned, type Returning, type UsageSpan,
} from "../../../lib/usageStats";
import Segmented from "../../ui/Segmented";
import Loaded, { type Source } from "../Loaded";
import { count } from "../text";
import { useAddress } from "../useAddress";
import ShareBars from "./ShareBars";
import TrendChart from "./TrendChart";
import "../../../styles/admin-usage.css";

const SPANS = USAGE_SPANS.map(span => ({ value: String(span), label: `${span}일` }));
const FEW = "아직 표본이 적어요";
/** 재방문 표에서 처음에 보여 주는 줄 수 */
const COHORT_ROWS = 10;
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

const rateText = (rate: number | null) => (rate === null ? FEW : percentLabel(rate));

/** 방문, 가입, 오늘의 학습, 재방문을 기간별로 본다. 합계뿐이라 누가 무엇을 했는지는 나오지 않는다. */
export default function UsageStats({ source, span }: { source: Source<UsageOverview>; span: UsageSpan }) {
  const { change } = useAddress();
  // 기간을 바꿔 새로 읽는 동안에는 보던 숫자를 흐리게 남겨 둔다. 빈 틀로 바꾸면 화면이 출렁인다.
  const [kept, setKept] = useState(source.data);
  if (source.data && source.data !== kept) setKept(source.data);
  const held: Source<UsageOverview> = { ...source, data: source.data ?? (source.failed ? null : kept) };

  return (
    <section className="section">
      <div className="section-head">
        <h2>사용 통계</h2>
        <Segmented label="기간" options={SPANS} value={String(span)} onChange={value => change({ days: value === String(DEFAULT_SPAN) ? null : value })} />
        <p>
          방문자는 하루 안에서만 같은 사람으로 세요. 여러 날을 더한 수는 같은 사람을 날마다 다시 센 값이에요.
          추적 거부를 켠 브라우저와 운영 화면에서 한 일은 세지 않아요.
        </p>
      </div>
      <Loaded from={held} what="사용 통계를" rows={4}>
        {data => <Numbers key={data.from} data={data} stale={source.data === null} />}
      </Loaded>
    </section>
  );
}

function Numbers({ data, stale }: { data: UsageOverview; stale: boolean }) {
  const sum = summarize(data);
  const dates = data.days.map(day => day.date);
  const pick = (name: "visitors" | "members" | "signups" | "dailyStarts" | "dailyDones") => data.days.map(day => day[name]);
  const hidden = [sum.signupRate, sum.doneRate, sum.nextDay.rate].includes(null);

  if (data.days.every(day => day.visitors === 0 && day.pageViews === 0)) {
    return <div className="empty"><p>이 기간에는 모인 사용 기록이 없어요. 방문자가 화면을 열면 여기에 쌓여요.</p></div>;
  }

  return (
    <div className={stale ? "us is-stale" : "us"} aria-busy={stale}>
      <dl className="stats us-tiles">
        <div>
          <dt>방문자</dt>
          <dd>{count(sum.visitors, "명")}</dd>
          <dd>하루 평균 {count(sum.perDay, "명")}, 화면을 연 횟수 {count(sum.pageViews, "번")}</dd>
        </div>
        <div>
          <dt>가입</dt>
          <dd>{count(sum.signups, "명")}</dd>
          <dd>{sum.signupRate === null ? `방문자 가운데 비율은 ${FEW}` : `방문자 가운데 ${percentLabel(sum.signupRate)}`}</dd>
        </div>
        <RateTile name="5문제 완료율" rate={sum.doneRate} note={`시작한 ${count(sum.starts, "명")} 가운데 ${count(sum.dones, "명")}이 마쳤어요`} />
        <RateTile
          name="다음 날 재방문율"
          rate={sum.nextDay.rate}
          note={sum.nextDay.joined > 0
            ? `가입한 ${count(sum.nextDay.joined, "명")} 가운데 ${count(sum.nextDay.back, "명")}이 다음 날 다시 왔어요`
            : "가입한 다음 날이 지난 회원이 아직 없어요"}
        />
      </dl>
      <p className="ad-note us-range">
        {dayLabel(data.from)}부터 {dayLabel(data.to)}까지 {count(data.days.length, "일")} 동안의 숫자예요.
        {hidden && ` 비율은 바탕이 되는 사람이 ${MIN_SAMPLE}명을 넘을 때만 보여 드려요. 그보다 적으면 한두 명에 크게 흔들려요.`}
      </p>

      <div className="us-charts">
        <TrendChart title="방문" unit="명" form="line" dates={dates} series={[{ name: "방문자", values: pick("visitors") }, { name: "로그인한 회원", values: pick("members") }]} />
        <TrendChart title="가입" unit="명" form="bar" dates={dates} series={[{ name: "가입", values: pick("signups") }]} />
        <TrendChart title="오늘의 학습" unit="명" form="line" dates={dates} series={[{ name: "첫 문제에 답함", values: pick("dailyStarts") }, { name: "5문제를 마침", values: pick("dailyDones") }]} />
      </div>
      <details className="fold">
        <summary>날짜별 숫자 보기</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="날짜별 숫자">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">날짜</th><th scope="col">방문자</th><th scope="col">로그인한 회원</th><th scope="col">화면을 연 횟수</th>
                <th scope="col">가입</th><th scope="col">첫 문제에 답함</th><th scope="col">5문제를 마침</th>
              </tr>
            </thead>
            <tbody>
              {data.days.toReversed().map(day => (
                <tr key={day.date}>
                  <th scope="row">{dayLabel(day.date, true)}</th>
                  <td>{count(day.visitors)}</td>
                  <td>{count(day.members)}</td>
                  <td>{count(day.pageViews)}</td>
                  <td>{count(day.signups)}</td>
                  <td>{count(day.dailyStarts)}</td>
                  <td>{count(day.dailyDones)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <section className="section">
        <div className="section-head">
          <h3>방문에서 가입까지</h3>
          <p>
            기간 안의 날마다 센 사람 수를 더했어요. 오른쪽 비율은 방문자 가운데 얼마인지예요.
            문제를 풀지 않고 가입 화면으로 간 사람도 있어서 아래 줄이 윗줄보다 클 수 있어요.
          </p>
        </div>
        <ShareBars
          label="방문에서 가입까지"
          unit="명"
          rows={funnelSteps(data.funnel).map(step => ({ id: step.id, label: step.label, value: step.people, share: step.id === "visit" ? null : step.ofVisitors }))}
        />
        <dl className="facts us-facts">
          <div><dt>문제를 시작한 사람 가운데 5문제를 마친 비율</dt><dd>{rateText(sum.doneRate)}</dd></div>
          <div><dt>가입 화면을 본 사람 가운데 가입한 비율</dt><dd>{rateText(sum.signupFromViewRate)}</dd></div>
        </dl>
      </section>

      <div className="us-two">
        <section className="section">
          <div className="section-head">
            <h3>많이 본 화면</h3>
            <p>주소의 물음표 뒤는 모으지 않아요. 기록마다 다른 번호는 :id로 묶어 세요.</p>
          </div>
          {data.topPaths.length === 0 ? <div className="empty"><p>아직 화면을 연 기록이 없어요.</p></div> : (
            <div className="table-wrap" tabIndex={0} role="region" aria-label="많이 본 화면">
              <table className="table">
                <thead><tr><th scope="col">화면 주소</th><th scope="col">연 횟수</th><th scope="col">방문자</th></tr></thead>
                <tbody>
                  {data.topPaths.map(row => (
                    <tr key={row.path}>
                      <th scope="row" className="us-path"><code>{row.path}</code></th>
                      <td>{count(row.views)}</td>
                      <td>{count(row.visitors)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <div>
          <section className="section">
            <div className="section-head">
              <h3>기기</h3>
              <p>데스크톱처럼 보이게 한 태블릿은 데스크톱으로 세요.</p>
            </div>
            <ShareBars label="기기 종류별 방문자" unit="명" rows={deviceShares(data.devices).map(row => ({ id: row.device, label: row.label, value: row.visitors, share: row.share }))} />
          </section>
          <section className="section">
            <div className="section-head">
              <h3>들어온 곳</h3>
              <p>다른 사이트의 링크로 들어온 첫 화면만 세요. 주소를 직접 열었으면 여기에 없어요.</p>
            </div>
            {data.sources.length === 0 ? <div className="empty"><p>다른 사이트에서 들어온 기록이 아직 없어요.</p></div> : (
              <div className="table-wrap" tabIndex={0} role="region" aria-label="들어온 곳">
                <table className="table">
                  <thead><tr><th scope="col">사이트</th><th scope="col">방문자</th></tr></thead>
                  <tbody>
                    {data.sources.map(row => <tr key={row.ref}><th scope="row" className="us-path">{row.ref}</th><td>{count(row.visitors)}</td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>

      <Cohorts data={data} nextDay={sum.nextDay} week={sum.week} />
    </div>
  );
}

function RateTile({ name, rate, note }: { name: string; rate: number | null; note: string }) {
  return (
    <div>
      <dt>{name}</dt>
      {rate === null ? <dd className="us-few">{FEW}</dd> : <dd>{percentLabel(rate)}</dd>}
      <dd>{note}</dd>
    </div>
  );
}

const backText = (back: Returning) =>
  back.joined === 0 ? "그날이 지난 회원이 아직 없어요" : `${count(back.joined, "명")} 가운데 ${count(back.back, "명")}, ${rateText(back.rate)}`;

function Cohorts({ data, nextDay, week }: { data: UsageOverview; nextDay: Returning; week: Returning }) {
  const [all, setAll] = useState(false);
  const rows = cohortRows(data);
  const shown = all ? rows : rows.slice(0, COHORT_ROWS);

  return (
    <section className="section us-cohorts">
      <div className="section-head">
        <h3>가입한 뒤 다시 온 회원</h3>
        <p>
          가입한 날로 묶어 다음 날과 7일 뒤 그날에 로그인한 채로 다시 왔는지 세요. 탈퇴한 회원은 빠져요.
          오늘 치는 하루가 끝날 때까지 늘 수 있어 아래 비율에는 넣지 않았어요.
        </p>
      </div>
      {rows.length === 0 ? <div className="empty"><p>이 기간에 가입한 회원이 없어요.</p></div> : (
        <>
          <dl className="facts us-facts">
            <div><dt>가입 다음 날 다시 온 회원</dt><dd>{backText(nextDay)}</dd></div>
            <div><dt>가입 7일 뒤 다시 온 회원</dt><dd>{backText(week)}</dd></div>
          </dl>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="가입한 날별 재방문">
            <table className="table">
              <thead><tr><th scope="col">가입한 날</th><th scope="col">가입</th><th scope="col">다음 날</th><th scope="col">7일 뒤</th></tr></thead>
              <tbody>
                {shown.map(row => (
                  <tr key={row.cohort}>
                    <th scope="row">{dayLabel(row.cohort)}<span className="us-weekday"> {WEEKDAYS[weekdayIndex(row.cohort)]}요일</span></th>
                    <td>{count(row.size, "명")}</td>
                    <td><Back cell={row.day1} /></td>
                    <td><Back cell={row.day7} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > COHORT_ROWS && !all && (
            <button type="button" className="btn btn-secondary btn-small btn-block ad-more" onClick={() => setAll(true)}>나머지 {count(rows.length - COHORT_ROWS, "일")} 보기</button>
          )}
        </>
      )}
    </section>
  );
}

function Back({ cell }: { cell: Returned }) {
  if (cell.state === "waiting") return <span className="us-wait">아직 안 됨</span>;
  return (
    <>
      {count(cell.back, "명")}
      {cell.rate !== null && ` (${percentLabel(cell.rate)})`}
      {cell.state === "counting" && <span className="us-wait"> 세는 중</span>}
    </>
  );
}
