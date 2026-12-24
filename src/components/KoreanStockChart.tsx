import { useEffect } from "react";
import { api } from "../api/client";
import type { KoreanStockHistory } from "../api/types";
import { useLoad } from "../hooks/useLoad";
import { price } from "../lib/format";
import LoadError from "./LoadError";
import { PageSkeleton } from "./Skeleton";
import CandleChart from "./market/CandleChart";
import { dayText } from "./market/indicatorInfo";
import { useParam } from "../hooks/useParam";
import Notice from "./ui/Notice";
import Segmented from "./ui/Segmented";

const tradingView = (symbol: string) => `https://kr.tradingview.com/symbols/KRX-${symbol}/`;

// 서버는 아직 열지 않은 상태와 잠깐 실패한 상태를 같은 status로 준다. 둘은 문구로만 구분된다.
const notOpenYet = (data: KoreanStockHistory) => data.status === "UNAVAILABLE" && data.message.includes("연결을 준비하고");

/**
 * 국내 종목은 국내 공급자의 일별 자료를 그린다. 외부 차트에는 국내 종목을 넣지 않는다.
 * onClosed를 주면, 아직 열지 못한 상태일 때 자리를 차지하지 않고 그 사실만 알린다(부르는 쪽이 한 줄로 적는다).
 */
export default function KoreanStockChart({ onClosed }: { onClosed?: (closed: { sourceUrl: string } | null) => void }) {
  const catalog = useLoad("stocks", api.getKoreanStocks);
  const [picked, pick] = useParam("kr");
  const stocks = catalog.data?.stocks ?? [];
  const stock = stocks.find(item => item.symbol === picked) ?? stocks[0];
  const history = useLoad(stock?.symbol ?? null, () => api.getKoreanStockHistory(stock.symbol));
  const data = history.data;
  const closed = data !== null && notOpenYet(data);
  const drawable = data !== null && data.bars.length > 0;
  const broken = history.failed || (data !== null && !closed && !drawable);
  const loading = catalog.data ? stocks.length > 0 && !data && !broken : !catalog.failed;
  const closedSource = closed ? data.sourceUrl : null;
  useEffect(() => { onClosed?.(closedSource === null ? null : { sourceUrl: closedSource }); }, [closedSource, onClosed]);
  // 닫힌 상태가 기본이라, 한 줄로 접어 쓰는 화면에서는 읽는 동안에도 자리를 잡지 않는다.
  if (onClosed && (closed || loading)) return null;

  return (
    <section className="section" aria-labelledby="mk-kr-title">
      <div className="section-head"><h2 id="mk-kr-title">국내 주식 일별 시세</h2></div>
      {loading && <PageSkeleton rows={2} label="국내 시세를 불러오는 중이에요" />}
      {catalog.failed && !catalog.data && <LoadError message="국내 종목 목록을 불러오지 못했어요." onRetry={catalog.reload} />}
      {catalog.data && stocks.length === 0 && <div className="empty"><p>지금 보여 드릴 수 있는 국내 종목이 없어요. 해외 종목은 위의 차트에서 볼 수 있어요.</p></div>}
      {closed && <>
        <p className="mk-text"><a href={data.sourceUrl} target="_blank" rel="noopener noreferrer">공공데이터포털</a>의 시세를 여기에 옮겨 실어도 된다는 승인을 아직 받지 못해 보여 드릴 수 없어요. 그동안은 TradingView에서 볼 수 있어요.</p>
        <ul className="mk-names">{stocks.map(item => <li key={item.symbol}><a href={tradingView(item.symbol)} target="_blank" rel="noopener noreferrer">{item.name}</a></li>)}</ul>
      </>}
      {/* 처음 읽는 동안에는 종목 단추를 숨긴다. 닫힌 상태로 밝혀지면 단추가 나왔다가 사라진다. */}
      {stock && !closed && (data || broken || picked !== "") && (
        <div className="mk-bar">
          <Segmented label="국내 종목" options={stocks.map(item => ({ value: item.symbol, label: item.name }))} value={stock.symbol} onChange={pick} />
          <div className="mk-actions">
            {drawable && <button type="button" className="btn btn-secondary btn-small" onClick={history.reload}>다시 불러오기</button>}
            <a href={tradingView(stock.symbol)} target="_blank" rel="noopener noreferrer">TradingView에서 보기</a>
          </div>
        </div>
      )}
      {broken && <LoadError message={drawable ? "새 시세를 불러오지 못했어요. 아래는 앞서 받은 값이에요." : "국내 시세를 불러오지 못했어요."} onRetry={history.reload} />}
      {drawable && <History data={data} />}
    </section>
  );
}

function History({ data }: { data: KoreanStockHistory }) {
  const { stock, bars } = data;
  const last = bars[bars.length - 1];
  return (
    <div className="mk-history" data-testid="korean-stock-result">
      {data.status === "STALE" && <Notice tone="warn">새 시세가 아직 없어 마지막으로 받은 값을 보여 드려요.</Notice>}
      <div>
        <p className="mk-value"><strong>{price(last.close)}</strong>원</p>
        <p className="mk-small">{stock.name}({stock.symbol}, {stock.market}) <time dateTime={last.date}>{dayText(last.date)}</time> 종가</p>
      </div>
      <CandleChart bars={bars} name={stock.name} />
      <details className="fold">
        <summary>날마다의 값을 표로 보기</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label={`${stock.name} 일별 시세 표`}>
          <table className="table">
            <thead><tr><th scope="col">거래일</th><th scope="col">시가(원)</th><th scope="col">고가(원)</th><th scope="col">저가(원)</th><th scope="col">종가(원)</th><th scope="col">거래량(주)</th></tr></thead>
            <tbody>
              {bars.map(bar => (
                <tr key={bar.date}>
                  <th scope="row">{bar.date}</th>
                  <td>{price(bar.open)}</td><td>{price(bar.high)}</td><td>{price(bar.low)}</td><td>{price(bar.close)}</td><td>{price(bar.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <dl className="facts">
        {data.fetchedAt && <div><dt>받은 시각</dt><dd><time dateTime={data.fetchedAt}>{new Date(data.fetchedAt).toLocaleString("ko-KR")}</time></dd></div>}
        <div><dt>출처</dt><dd><a href={data.sourceUrl} target="_blank" rel="noopener noreferrer">{data.sourceName.split(" · ").join(", ")}</a></dd></div>
      </dl>
      <p className="mk-small">새 값은 거래일 다음 영업일 오후 1시가 지나야 들어와요. 액면분할이나 배당에 맞춰 고친 가격(수정주가)이 아니고, 장이 쉬거나 거래가 멈춘 날은 건너뛰어요.</p>
    </div>
  );
}
