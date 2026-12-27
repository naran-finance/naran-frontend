import { Link } from "react-router-dom";
import type { MarketIndicator, MarketSeries } from "../../api/types";
import type { SeriesCopy } from "../../content/marketSeries";
import { against, formatValue, quietText, sinceText } from "../../lib/marketSeries";
import Tag from "../ui/Tag";
import TrendLine from "./TrendLine";
import { dayText } from "./indicatorInfo";

/** 한 묶음(환율, 금리, 물가)의 시리즈. 값이 없는 줄은 숫자를 만들지 않고 출처로 안내한다. */
export default function SeriesRows({ items, bank }: {
  items: { series: MarketSeries; copy: SeriesCopy }[];
  /** 값을 받았을 때만 함께 보여 주는 한국은행 기준금리 */
  bank?: MarketIndicator;
}) {
  return (
    <ul className="rows mk-list">
      {bank && bank.value !== null && <BankRow item={bank} />}
      {items.map(({ series, copy }) => <Row key={series.id} series={series} copy={copy} />)}
    </ul>
  );
}

function Row({ series, copy }: { series: MarketSeries; copy: SeriesCopy }) {
  const to = `/market/${series.id}`;
  const month = against(series, series.monthAgo, copy.digits);
  const year = against(series, series.yearAgo, copy.digits);
  return (
    <li data-testid={`market-series-${series.id}`}>
      <div className="mk-name">
        <h3><Link to={to}>{series.name}</Link>{series.computed && <small>계산한 값</small>}</h3>
        <p>{copy.short}</p>
        <Link className="mk-more" to={to}>긴 기록 보기</Link>
      </div>
      {series.value === null || !series.asOf ? (
        <p className="mk-none">아직 받은 값이 없어요. 지금 값은 <a href={series.sourceUrl} target="_blank" rel="noopener noreferrer">{series.sourceName}</a>에서 볼 수 있어요.</p>
      ) : <>
        <div className="mk-now">
          <p className="mk-value">{copy.before}<strong>{formatValue(series.value, copy.digits)}</strong>{copy.unit}</p>
          <p><time dateTime={series.asOf}>{series.frequency === "MONTHLY" ? `${Number(series.asOf.slice(0, 4))}년 ${Number(series.asOf.slice(5, 7))}월` : dayText(series.asOf)}</time> 값</p>
          {series.quietDays !== null && <p><Tag tone="warn">{quietText(series.quietDays)}</Tag></p>}
        </div>
        <ul className="mk-changes">
          {month && <li className={`chg ${month.direction}`}>{sinceText("한 달 전", month, copy)}</li>}
          {year && <li className={`chg ${year.direction}`}>{sinceText("1년 전", year, copy)}</li>}
          {!month && !year && <li>견줄 앞 값이 아직 없어요</li>}
        </ul>
        {series.trend.length > 1 && <TrendLine name={series.name} span="지난 1년" points={series.trend} unit={copy.unit} format={value => formatValue(value, copy.digits)} />}
      </>}
    </li>
  );
}

/** 한국은행 기준금리는 쌓아 두지 않고 그때그때 받는 값이라 긴 기록이 없다. */
function BankRow({ item }: { item: MarketIndicator }) {
  return (
    <li data-testid="market-series-BOK_BASE_RATE">
      <div className="mk-name">
        <h3>{item.name}</h3>
        <p>한국은행이 정하는 금리예요. 은행의 예금과 대출 금리가 이 값을 기준으로 움직여요.</p>
        <Link className="mk-more" to="/glossary/base-rate">기준금리 뜻 보기</Link>
      </div>
      <div className="mk-now">
        <p className="mk-value">연 <strong>{formatValue(item.value!, 2)}</strong>%</p>
        <p>{item.asOf && <><time dateTime={item.asOf}>{dayText(item.asOf)}</time> 값, </>}출처 <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">한국은행(ECOS)</a></p>
        {item.status === "STALE" && <p><Tag tone="warn">이전 자료</Tag></p>}
      </div>
    </li>
  );
}
