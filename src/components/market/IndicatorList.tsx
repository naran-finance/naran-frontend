import { Link } from "react-router-dom";
import type { MarketIndicator } from "../../api/types";
import Tag from "../ui/Tag";
import TrendLine from "./TrendLine";
import { dayText, formatValue, infoOf } from "./indicatorInfo";

/** 값을 받은 지표를 먼저 보여 준다. 받지 못한 값은 숫자를 만들지 않고 출처로 안내한다. */
export default function IndicatorList({ indicators }: { indicators: MarketIndicator[] }) {
  const ordered = [...indicators].sort((a, b) => Number(a.value === null) - Number(b.value === null));
  return <ul className="rows mk-list">{ordered.map(item => <Indicator key={item.id} item={item} />)}</ul>;
}

function Indicator({ item }: { item: MarketIndicator }) {
  const info = infoOf(item);
  const source = <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{info.source}</a>;
  return (
    <li data-testid={`market-indicator-${item.id}`}>
      <h3>{item.name}</h3>
      <div className="mk-now">
        {item.value === null ? <p>아직 받은 값이 없어요. 지금 값은 {source}에서 볼 수 있어요.</p> : <>
          <p className="mk-value">{info.before}<strong>{formatValue(item.value, info.digits)}</strong>{info.unit}</p>
          {item.change !== null && <Change change={item.change} text={`${formatValue(Math.abs(item.change), info.digits)}${info.changeUnit}`} />}
          <p>{item.asOf && <><time dateTime={item.asOf}>{dayText(item.asOf)}</time> 관측, </>}출처 {source}</p>
          {item.status === "STALE" && <p><Tag tone="warn">이전 자료</Tag> 새 값이 아직 없어 마지막으로 받은 값을 보여 드려요.</p>}
        </>}
      </div>
      <div className="mk-mean">
        <p>{info.meaning}</p>
        {info.links.length > 0 && <p className="mk-links">더 알아보기 {info.links.map(link => <Link key={link.to} to={link.to}>{link.label}</Link>)}</p>}
      </div>
      {item.points.length > 1 && <TrendLine name={item.name} points={item.points} unit={info.unit} format={value => formatValue(value, info.digits)} />}
    </li>
  );
}

function Change({ change, text }: { change: number; text: string }) {
  if (Math.abs(change) < 0.0001) return <p>직전 관측과 같아요</p>;
  return change > 0
    ? <p>직전 관측보다 <span className="chg up">{text} 올랐어요</span></p>
    : <p>직전 관측보다 <span className="chg down">{text} 내렸어요</span></p>;
}
