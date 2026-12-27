import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { MarketIndicator, MarketSeriesList } from "../api/types";
import KoreanStockChart from "../components/KoreanStockChart";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import ThisWeek from "../components/calendar/ThisWeek";
import ForeignChart from "../components/market/ForeignChart";
import SeriesRows from "../components/market/SeriesRows";
import SourceNotes from "../components/market/SourceNotes";
import { dayText } from "../components/market/indicatorInfo";
import EmptyState from "../components/ui/EmptyState";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import StatTile, { StatTiles } from "../components/ui/StatTile";
import { GROUPS, SERIES_COPY, copyOf } from "../content/marketSeries";
import { pageLabel } from "../content/nav";
import { useLoad } from "../hooks/useLoad";
import { against, dayFull, formatValue, headlines, sinceText } from "../lib/marketSeries";
import "../styles/indicators.css";

/** 맨 위에 크게 적는 넷. 환율, 짧은 금리, 긴 금리, 물가에서 하나씩 */
const LEAD = ["USD_KRW", "US_EFFR", "US_T10Y", "US_CPI_YOY"];

export default function MarketPage() {
  const { data, failed, reload } = useLoad("market-series", api.getMarketSeries);
  const [stocksClosed, setStocksClosed] = useState<{ sourceUrl: string } | null>(null);
  const bank = data?.extras.find(item => item.id === "BOK_BASE_RATE");
  return (
    <main className="page">
      <PageHead title="시장 지표" lead="환율, 금리, 물가가 지금 얼마이고 한 달 전, 1년 전과 얼마나 다른지 보여 드려요. 기관이 발표한 값이라 실시간 시세와는 달라요." />
      {failed && <LoadError message={data ? "새 값을 불러오지 못했어요. 아래는 앞서 받은 값이에요." : "시장 지표를 불러오지 못했어요."} onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={6} label="시장 지표를 불러오는 중이에요" />}
      {data && <Series data={data} bank={bank} />}
      <ThisWeek />
      <ForeignChart />
      <KoreanStockChart onClosed={setStocksClosed} />
      {data && <SourceNotes sources={data.sources} thinned />}
      <Blanks bank={bank && bank.value === null ? bank : undefined} stocks={stocksClosed} />
    </main>
  );
}

function Series({ data, bank }: { data: MarketSeriesList; bank?: MarketIndicator }) {
  const known = data.series.flatMap(series => {
    const copy = copyOf(series.id);
    return copy ? [{ series, copy }] : [];
  });
  const received = known.filter(item => item.series.value !== null);
  if (received.length === 0) return <Waiting data={data} />;
  const lead = LEAD.flatMap(id => received.filter(item => item.series.id === id));
  const broken = data.sources.filter(source => source.state === "FAILED");
  return <>
    {broken.length > 0 && (
      <Notice tone="warn">{broken.map(source => source.name).join(", ")}에서 새 값을 받지 못하고 있어요. 아래는 마지막으로 받은 값이에요.</Notice>
    )}
    <section className="mk-top" aria-labelledby="mk-top-title">
      <div className="section-head"><h2 id="mk-top-title">지금 숫자로 보면</h2></div>
      <StatTiles className="mk-tiles">
        {lead.map(({ series, copy }) => {
          const year = against(series, series.yearAgo, copy.digits);
          return (
            <StatTile
              key={series.id}
              label={series.name}
              value={formatValue(series.value!, copy.digits)}
              unit={copy.unit}
              note={<>
                {year && <span className={`chg ${year.direction}`}>{sinceText("1년 전", year, copy)}</span>}
                <time dateTime={series.asOf!}>{series.frequency === "MONTHLY" ? dayFull(series.asOf!, true) : dayText(series.asOf!)}</time>
              </>}
            />
          );
        })}
      </StatTiles>
      <ul className="mk-lines">{headlines(data.series, SERIES_COPY).map(line => <li key={line}>{line}</li>)}</ul>
    </section>
    {GROUPS.map(group => {
      const items = known.filter(item => item.copy.group === group.id);
      if (items.length === 0) return null;
      return (
        <section key={group.id} className="section" aria-labelledby={`mk-${group.id}-title`}>
          <div className="section-head">
            <h2 id={`mk-${group.id}-title`}>{group.title}</h2>
            <p>{group.lead}</p>
          </div>
          <SeriesRows items={items} bank={group.id === "rate" ? bank : undefined} />
        </section>
      );
    })}
    <p className="mk-next">금리나 환율이 크게 움직이면 내 배분의 손익이 얼마나 달라지는지 <Link to="/practice">{pageLabel("/practice")}</Link>에서 계산해 볼 수 있어요.</p>
  </>;
}

/** 받은 값이 하나도 없을 때. 빈 줄을 늘어놓지 않고, 왜 비었는지와 그동안 볼 곳을 알린다. */
function Waiting({ data }: { data: MarketSeriesList }) {
  const failed = data.sources.some(source => source.state === "FAILED");
  return (
    <div className="mk-waiting">
      <EmptyState
        pose={null}
        title={failed ? "지금은 자료를 받지 못하고 있어요" : "자료를 받고 있어요"}
        action={<>
          <Link className="btn btn-primary" to="/learn/exchange-rates">환율부터 배우기</Link>
          <Link className="btn btn-secondary" to="/learn/interest-rates">금리 배우기</Link>
        </>}
      >
        {failed
          ? "기관 누리집에서 값을 받아 오지 못했어요. 한 시간쯤 뒤에 다시 받아요. 값을 지어내서 채우지 않아요."
          : "서버가 처음 켜지면 환율, 금리, 물가를 받아 오는 데 몇 분이 걸려요. 잠시 뒤에 다시 열어 보세요."}
      </EmptyState>
      <p>그동안 지금 값은 발표한 곳에서 바로 볼 수 있어요.</p>
      <ul className="mk-names">
        {data.sources.map(source => <li key={source.id}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a></li>)}
      </ul>
    </div>
  );
}

/** 아직 보여 드리지 못하는 것은 자리를 잡지 않고 맨 아래 한 줄로 적는다. */
function Blanks({ bank, stocks }: { bank?: MarketIndicator; stocks: { sourceUrl: string } | null }) {
  if (!bank && !stocks) return null;
  const bankLink = bank && <a href={bank.sourceUrl} target="_blank" rel="noopener noreferrer">한국은행 경제통계시스템</a>;
  const stockLink = stocks && <a href={stocks.sourceUrl} target="_blank" rel="noopener noreferrer">공공데이터포털</a>;
  return (
    <p className="mk-blank" data-testid="market-blanks">
      {bank && stocks ? <>한국은행 기준금리는 인증키를 연결하기 전이고, 국내 주식 시세는 옮겨 실어도 된다는 승인을 받기 전이라 아직 보여 드리지 못해요. 지금 값은 {bankLink}과 {stockLink}에서 볼 수 있어요.</>
        : bank ? <>한국은행 기준금리는 인증키를 연결하기 전이라 아직 보여 드리지 못해요. 지금 값은 {bankLink}에서 볼 수 있어요.</>
        : <>국내 주식 시세는 옮겨 실어도 된다는 승인을 받기 전이라 아직 보여 드리지 못해요. 지금 값은 {stockLink}에서 볼 수 있어요.</>}
    </p>
  );
}
