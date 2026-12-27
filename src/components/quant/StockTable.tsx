import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { QuantFactorDto } from "../../api/client";
import { pageLabel } from "../../content/nav";
import { date, signedPct, tone } from "../../lib/format";
import { stockLabel } from "../../lib/labRecord";
import { scrollBehavior } from "../../lib/motion";
import { useParam } from "../../hooks/useParam";
import { factsOf, filingsOf, foreignOf, institutionOf, returnOf, shakeOf } from "./words";

const STEP = 20;

/**
 * 종목별 지표를 코드로 찾고, 줄을 누르면 그 종목의 값을 모두 보여 준다. 서버가 종목 이름은 주지 않는다.
 * 예시 자료의 종목은 SYN-01 같은 코드 대신 "예시 종목 1"로 보여 주고, 그 이름으로 찾게 한다.
 */
export default function StockTable({ stocks }: { stocks: QuantFactorDto[] }) {
  const [code, setCode] = useParam("code");
  const [asked, setAsked] = useParam("q");
  // 입력칸은 주소보다 먼저 바뀌어야 빠르게 쳐도 글자가 빠지지 않는다.
  const [text, setText] = useState(asked);
  const [count, setCount] = useState(STEP);
  const detail = useRef<HTMLElement>(null);
  const wanted = text.trim().toLowerCase();
  const sample = stocks[0].dataSource === "SYNTHETIC_FIXTURE";
  const found = wanted ? stocks.filter(stock => [stock.ticker, stockLabel(stock.ticker)].some(name => name.toLowerCase().includes(wanted))) : stocks;
  const picked = stocks.find(stock => stock.ticker === code) ?? stocks[0];

  function search(value: string) {
    setText(value);
    setAsked(value.trim());
    setCount(STEP);
  }

  function pick(ticker: string) {
    setCode(ticker);
    detail.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }

  return (
    <section className="section" aria-labelledby="qt-stocks-title">
      <div className="section-head">
        <h2 id="qt-stocks-title">종목별 지표</h2>
        <p>{date(stocks[0].tradeDate)}까지의 값이에요. 흔들림은 1년으로 환산했고, 순매수는 20거래일 동안 산 금액에서 판 금액을 빼 시가총액으로 나눴어요.</p>
      </div>
      <div className="split">
        <div>
          <div className="toolbar">
            <input type="search" className="field-input" aria-label={sample ? "종목 이름으로 찾기" : "종목 코드로 찾기"} placeholder={sample ? "종목 이름으로 찾기" : "종목 코드로 찾기"} value={text} onChange={event => search(event.target.value)} />
          </div>
          {found.length === 0 ? (
            <div className="empty">
              <p>
                {sample
                  ? `찾는 이름이 든 종목이 없어요. ${stockLabel(stocks[0].ticker)}처럼 적어 주세요.`
                  : `찾는 코드가 든 종목이 없어요. 이름이 아니라 ${stocks[0].ticker} 같은 종목 코드로 찾아 주세요.`}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table qt-table">
                <thead>
                  <tr>
                    <th scope="col">{sample ? "종목" : "종목 코드"}</th>
                    <th scope="col">20일 수익률</th>
                    <th scope="col">흔들림</th>
                    <th scope="col">외국인 순매수</th>
                    <th scope="col">기관 순매수</th>
                    <th scope="col">최근 30일 공시</th>
                  </tr>
                </thead>
                <tbody>
                  {found.slice(0, count).map(stock => (
                    // 줄 어디를 눌러도 열린다. 키보드로는 코드 단추를 누르며, 그 누름도 줄로 전해진다.
                    <tr key={stock.ticker} className={stock === picked ? "is-on" : undefined} onClick={() => pick(stock.ticker)}>
                      <th scope="row"><button type="button" aria-pressed={stock === picked}>{stockLabel(stock.ticker)}</button></th>
                      <td className={`chg ${tone(returnOf(stock))}`}>{signedPct(returnOf(stock))}</td>
                      <td>{shakeOf(stock)}</td>
                      <td>{foreignOf(stock)}</td>
                      <td>{institutionOf(stock)}</td>
                      <td>{filingsOf(stock)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {found.length > count && <button type="button" className="btn btn-secondary btn-small" onClick={() => setCount(count + STEP)}>{Math.min(STEP, found.length - count)}개 더 보기</button>}
        </div>
        <aside ref={detail} className="qt-stock" aria-labelledby="qt-stock-title">
          <h3 id="qt-stock-title" aria-live="polite">{stockLabel(picked.ticker)}</h3>
          <dl className="facts">
            {factsOf(picked, stocks).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          </dl>
          {/* 예시 종목은 이 표에만 있어서 다른 실험실로 이어지지 않는다. */}
          {picked.dataSource !== "SYNTHETIC_FIXTURE" && <p>
            이 종목으로 해 보기: <Link to={`/studio?symbol=${encodeURIComponent(picked.ticker)}`}>{pageLabel("/studio")}</Link>, <Link to={`/chart-lab?symbol=${encodeURIComponent(picked.ticker)}`}>{pageLabel("/chart-lab")}</Link>
          </p>}
        </aside>
      </div>
    </section>
  );
}
