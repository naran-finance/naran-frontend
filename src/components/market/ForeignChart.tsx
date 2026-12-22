import { useState } from "react";
import TradingViewChart from "../TradingViewChart";
import Segmented from "../ui/Segmented";
import { useParam } from "../../hooks/useParam";

// 외부 차트 문서(public/tradingview-chart.js)가 허용하는 종목과 같아야 한다.
const STOCKS = [
  { value: "AAPL", label: "애플", symbol: "NASDAQ:AAPL" },
  { value: "MSFT", label: "마이크로소프트", symbol: "NASDAQ:MSFT" },
  { value: "KO", label: "코카콜라", symbol: "NYSE:KO" },
  { value: "SPY", label: "S&P 500 ETF", symbol: "AMEX:SPY" },
];

/** 외부 회사의 차트는 단추를 눌렀을 때만 불러온다. 열어 둔 상태는 주소에 남기지 않아 공유 링크로도 저절로 열리지 않는다. */
export default function ForeignChart() {
  const [picked, pick] = useParam("us");
  const stock = STOCKS.find(item => item.value === picked) ?? STOCKS[0];
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  return (
    <section className="section" aria-labelledby="mk-us-title">
      <div className="section-head">
        <h2 id="mk-us-title">해외 주식 차트</h2>
        <p>차트는 미국 회사 TradingView에서 바로 불러와요. 차트를 열면 접속 주소(IP)와 브라우저 정보가 그 회사에 전달될 수 있어요.</p>
      </div>
      <div className="mk-bar">
        <Segmented label="해외 종목" options={STOCKS} value={stock.value} onChange={pick} />
        <div className="mk-actions">
          {open ? <>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setRound(value => value + 1)}>다시 불러오기</button>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setOpen(false)}>차트 닫기</button>
          </> : <button type="button" className="btn btn-secondary btn-small" onClick={() => setOpen(true)}>외부 차트 열기</button>}
          <a href={`https://www.tradingview.com/symbols/${stock.symbol.replace(":", "-")}/`} target="_blank" rel="noopener noreferrer">TradingView에서 보기</a>
        </div>
      </div>
      {open && <TradingViewChart key={`${stock.symbol}-${round}`} symbol={stock.symbol} name={stock.label} />}
    </section>
  );
}
