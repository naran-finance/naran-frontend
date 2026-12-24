import { Link } from "react-router-dom";
import { api, type QuantDriftDto, type QuantOverviewResponse, type QuantRegimeDto } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import DayReading from "../components/quant/DayReading";
import DriftCheck from "../components/quant/DriftCheck";
import StateChart from "../components/quant/StateChart";
import StockTable from "../components/quant/StockTable";
import { useParam } from "../hooks/useParam";
import { LEVELS, latestCheck, levelOf } from "../components/quant/words";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import { addDays, dayLabel, todayKst } from "../lib/day";
import { date } from "../lib/format";
import "../styles/quant.css";

/** 모델이 지금 시장을 평소와 다르다고 보는지, 무엇을 보고 그렇게 판단했는지 알려 주는 화면 */
export default function QuantLabPage() {
  const { data, failed, reload } = useLoad("quant-overview", api.getQuantOverview);
  // 예시 자료로 계산한 결과를 지금 시장의 이야기처럼 읽지 않도록 제목에서 먼저 밝힌다.
  const sample = !!data?.hasData && data.dataSource === "SYNTHETIC_FIXTURE";
  return (
    <main className="page">
      <PageHead
        title={sample ? "예시 자료로 본 시장 국면" : pageLabel("/quant")}
        lead={sample
          ? "모델이 시장을 평소와 얼마나 다르게 보는지, 무엇을 보고 그렇게 판단하는지 예시 자료로 보여 드려요."
          : "모델이 지금 시장을 평소와 얼마나 다르게 보는지, 무엇을 보고 그렇게 판단했는지 보여 드려요."}
      />
      {data ? (data.hasData ? <Overview data={data} /> : <Nothing />)
        : failed ? <LoadError message="시장 국면 자료를 불러오지 못했어요." onRetry={reload} />
        : <PageSkeleton rows={6} variant="article" label="시장 국면 자료를 불러오는 중이에요" />}
    </main>
  );
}

function Nothing() {
  return (
    <div className="empty">
      <p>아직 계산된 자료가 없어요. 실제 시세와 공시를 모으는 일이 끝나면 여기에서 결과를 볼 수 있어요.</p>
      <Link className="btn btn-secondary" to="/market">{pageLabel("/market")} 먼저 보기</Link>
    </div>
  );
}

function Overview({ data }: { data: QuantOverviewResponse }) {
  const days = data.regimeHistory;
  const [wanted, setDay] = useParam("day");
  const latest = days.at(-1);
  const picked = days.find(day => day.tradeDate === wanted) ?? latest;
  const check = latestCheck(data.driftReports);
  const sample = data.dataSource === "SYNTHETIC_FIXTURE";
  return (
    <>
      {sample && <Notice tone="warn">예시 자료로 계산한 결과예요. 실제 시장이나 실제 종목의 값이 아니고, 날짜도 예시예요.</Notice>}
      {latest && picked ? (
        <>
          <Now days={days} latest={latest} check={check} sample={sample} />
          {days.length > 1 && (
            <section className="section" aria-labelledby="qt-flow-title">
              <div className="section-head">
                <h2 id="qt-flow-title">최근 흐름</h2>
                <p>점이 위에 있을수록 평소와 더 달랐던 날이에요. 점을 누르면 아래에서 그날 무엇을 봤는지 알 수 있어요.</p>
              </div>
              <StateChart days={days} picked={picked} onPick={setDay} />
            </section>
          )}
          <section className="section" aria-labelledby="qt-reason-title">
            <div className="section-head qt-head">
              <h2 id="qt-reason-title">무엇을 보고 판단했나요</h2>
              {days.length > 1 && (
                <select className="field-input" aria-label="날짜 고르기" value={picked.tradeDate} onChange={event => setDay(event.target.value)}>
                  {[...days].reverse().map(day => <option key={day.tradeDate} value={day.tradeDate}>{dayLabel(day.tradeDate)}, {LEVELS[levelOf(day)].label}</option>)}
                </select>
              )}
            </div>
            <DayReading day={picked} />
          </section>
        </>
      ) : <Notice>시장 전체를 판단한 자료는 아직 없어서 종목별 지표만 보여 드려요.</Notice>}
      {check.length > 0 && <DriftCheck reports={check} />}
      {data.factorScores.length > 0 && <StockTable stocks={data.factorScores} />}
      <Limits />
    </>
  );
}

function Now({ days, latest, check, sample }: { days: QuantRegimeDto[]; latest: QuantRegimeDto; check: QuantDriftDto[]; sample: boolean }) {
  const { now, share } = LEVELS[levelOf(latest)];
  const outside = days.filter(day => levelOf(day) !== "NORMAL").length;
  // 견준 기간은 따로 오지 않는다. 같은 날까지 계산한 점검이 있을 때만 그 시작일을 쓴다.
  const start = check.find(report => report.curEndDate === latest.tradeDate)?.refStartDate;
  // 예시 자료의 날짜는 지어낸 것이라 오래됐는지를 따지지 않는다.
  const old = !sample && addDays(latest.tradeDate, 10) < todayKst();
  return (
    <section className="qt-now" aria-labelledby="qt-now-title">
      <h2 id="qt-now-title">{sample && "예시 자료에서 "}{dayLabel(latest.tradeDate)} 시장은 {now}</h2>
      <p>
        {start ? `${date(start)}부터 본` : "계산한"} 거래일 가운데 {share}
        {days.length > 1 && (outside > 0 ? ` 최근 ${days.length}거래일 가운데 ${outside}일이 평소 범위를 벗어났어요.` : ` 최근 ${days.length}거래일은 모두 평소 범위였어요.`)}
        {" "}평소와 다르다는 뜻일 뿐, 오를지 내릴지를 알려 주지는 않아요.
      </p>
      <p className="qt-base">기준일 {date(latest.tradeDate)}{old && ", 그 뒤 자료는 아직 들어오지 않았어요"}</p>
    </section>
  );
}

function Limits() {
  return (
    <section className="section" aria-labelledby="qt-limits-title">
      <div className="section-head"><h2 id="qt-limits-title">모델의 한계</h2></div>
      <ul className="qt-limits">
        <li>계산한 기간에서 평소와 가장 달랐던 15%를 벗어난 날로 정해요. 그래서 조용한 시기에도 벗어난 날이 나와요.</li>
        <li>계산한 기간 안의 모습만 평소로 알아요. 그 전에 있었던 큰 위기와는 견주지 못해요.</li>
        <li>지난 날의 표시는 그 뒤의 자료까지 넣어 다시 계산한 결과예요. 그날 바로 알 수 있었던 판단은 아니에요.</li>
        <li>벗어났다는 표시는 평소와 다른 날을 찾은 것일 뿐이에요. 그 뒤에 시장이 나빠진다는 뜻이 아니에요.</li>
        <li>하루 단위 자료로 계산해서 장중에 벌어진 일은 들어 있지 않아요.</li>
      </ul>
      <p className="qt-text">이어서 해 보기: <Link to="/practice">{pageLabel("/practice")}</Link>, <Link to="/studio">{pageLabel("/studio")}</Link></p>
    </section>
  );
}
